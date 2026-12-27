import assert from "node:assert/strict";
import test from "node:test";
import { authorizeShareLink, listShareLinks, manageShareLinks } from "../lib/gen-share.ts";

function fixture() {
  const settings = new Map();
  let disabled = 0;
  const db = async (action, { key, value, id }) => {
    if (action === "push.get_setting") return { value: settings.get(key) ?? null };
    if (action === "push.set_setting") {
      settings.set(key, value);
      return { ok: true };
    }
    if (action === "genealogy.find_user_by_id") {
      return { user: id === "42" ? { id: "42", username: "sipan", full_name: "Սիփան Դանիելյան", disabled } : null };
    }
    throw new Error(action);
  };
  return {
    db,
    settings,
    setDisabled: (v) => { disabled = v; },
  };
}

test("share links support view and edit modes, hash tokens, enforce expiry, disable, and revocation", async () => {
  const { db, settings, setDisabled } = fixture();

  const createdView = await manageShareLinks(db, "42", {
    action: "create",
    label: "Ընտանիքի դիտում".normalize("NFD"),
    mode: "view",
    days: 7,
  });
  assert.match(createdView.token, /^sh1\.42\.1\.[\w-]{43}$/);
  assert.equal(createdView.link.mode, "view");
  assert.equal(createdView.link.label, "Ընտանիքի դիտում");
  assert.equal(JSON.stringify([...settings]).includes(createdView.token), false);

  const createdEdit = await manageShareLinks(db, "42", {
    action: "create",
    label: "Խմբագրի հղում",
    mode: "edit",
    days: 0,
  });
  assert.match(createdEdit.token, /^sh1\.42\.2\.[\w-]{43}$/);
  assert.equal(createdEdit.link.mode, "edit");
  assert.equal(createdEdit.link.expiresAt, null);

  // Listing hides hashes and tokens
  const listed = await listShareLinks(db, "42");
  assert.equal(listed.length, 2);
  assert.equal("hash" in listed[0], false);
  assert.equal("token" in listed[0], false);

  // Authorize both modes accurately
  const authView = await authorizeShareLink(db, `Bearer ${createdView.token}`);
  assert.equal(authView?.ownerId, "42");
  assert.equal(authView?.mode, "view");
  assert.equal(authView?.ownerName, "Սիփան Դանիելյան");

  const authEdit = await authorizeShareLink(db, `Bearer ${createdEdit.token}`);
  assert.equal(authEdit?.ownerId, "42");
  assert.equal(authEdit?.mode, "edit");

  // Reject tampered tokens, wrong owner ID, wrong slot
  assert.equal(await authorizeShareLink(db, `Bearer ${createdView.token.replace(".42.", ".43.")}`), null);
  assert.equal(await authorizeShareLink(db, `Bearer ${createdView.token.replace(".1.", ".2.")}`), null);
  assert.equal(await authorizeShareLink(db, `Bearer ${createdView.token.slice(0, -2)}XX`), null);

  // Disabled owner blocks share links immediately
  setDisabled(1);
  assert.equal(await authorizeShareLink(db, `Bearer ${createdEdit.token}`), null);
  setDisabled(0);
  assert.ok(await authorizeShareLink(db, `Bearer ${createdEdit.token}`));

  // Expiration blocks access
  settings.get("gen-share:v1:42:1").expiresAt = Date.now() - 1;
  assert.equal(await authorizeShareLink(db, `Bearer ${createdView.token}`), null);
  assert.equal((await listShareLinks(db, "42")).length, 1);

  // Revoke removes access cleanly without touching other slots
  await manageShareLinks(db, "42", { action: "revoke", slot: 2 });
  assert.equal(await authorizeShareLink(db, `Bearer ${createdEdit.token}`), null);
  assert.equal((await listShareLinks(db, "42")).length, 0);
});

test("share links enforce maximum of 10 active slots", async () => {
  const { db } = fixture();
  for (let i = 1; i <= 10; i++) {
    const res = await manageShareLinks(db, "42", {
      action: "create",
      label: `Հղում ${i}`,
      mode: i % 2 === 0 ? "edit" : "view",
      days: 30,
    });
    assert.ok(res.token);
  }
  const overflow = await manageShareLinks(db, "42", {
    action: "create",
    label: "11-րդ",
    mode: "view",
    days: 30,
  });
  assert.equal(overflow.full, true);
  assert.equal(overflow.token, undefined);
  assert.equal(overflow.links.length, 10);
});
