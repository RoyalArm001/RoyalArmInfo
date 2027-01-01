import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if ((specifier.startsWith("./") || specifier.startsWith("../")) && !/\.[a-z0-9]+$/i.test(specifier) && context.parentURL?.startsWith("file:")) {
      for (const ext of [".ts", ".js", ".mjs"]) {
        const candidate = new URL(specifier + ext, context.parentURL);
        if (existsSync(fileURLToPath(candidate))) {
          return { url: candidate.href, shortCircuit: true };
        }
      }
    }
    return nextResolve(specifier, context);
  },
});

const {
  GEN_SESSION_COOKIE,
  getGenSessionActor,
  getGenSessionUserId,
  signGenActorToken,
  signGenSessionToken,
  verifyGenActorToken,
  verifyGenSessionToken,
} = await import("../lib/gen-auth.ts");
const {
  authenticateCollaborator,
  authorizeCollaboratorSession,
  collaboratorManageSchema,
  isCollaboratorUsernameTaken,
  listCollaborators,
  manageCollaborators,
  publicCollaboratorUser,
} = await import("../lib/gen-collaborators.ts");
const { mergeScopedTreeEdit, scopeTreeToClan } = await import("../lib/gen-share.ts");

function fixture() {
  const settings = new Map();
  let disabled = 0;
  const people = [
    { id: "M-0001", name: "Մարտիրոս Դանիելյան", parentId: null, sex: "M" },
    { id: "M-0003", name: "Ստեփան", parentId: "M-0001", clan: "branch-M-0003", sex: "M" },
    { id: "M-0010", name: "Կարապետ", parentId: "M-0003", fatherId: "M-0003", clan: "branch-M-0003", sex: "M" },
    { id: "M-0004", name: "Ղևոնդ", parentId: "M-0001", clan: "branch-M-0004", sex: "M" },
    { id: "M-0020", name: "Գևորգ", parentId: "M-0004", fatherId: "M-0004", clan: "branch-M-0004", sex: "M" },
  ];
  const branches = [
    { clan: "branch-M-0003", founderId: "M-0003", name: "Ստեփանենք", color: "#55C9A5" },
    { clan: "branch-M-0004", founderId: "M-0004", name: "Ղևոնդյաններ", color: "#38BDF8" },
  ];

  const db = async (action, params = {}) => {
    if (action === "push.get_setting") return { value: settings.get(params.key) ?? null };
    if (action === "push.set_setting") {
      settings.set(params.key, params.value);
      return { ok: true };
    }
    if (action === "genealogy.find_user") {
      const id = String(params.identifier || "").toLowerCase();
      return { user: id === "sipan" ? { id: "42", username: "sipan", full_name: "Սիփան Դանիելյան", disabled } : null };
    }
    if (action === "genealogy.find_user_by_id") {
      return { user: String(params.id) === "42" ? { id: "42", username: "sipan", full_name: "Սիփան Դանիելյան", disabled } : null };
    }
    if (action === "genealogy.get_tree") {
      return { userId: params.userId, people, branches, rootId: "M-0001" };
    }
    throw new Error(`Unexpected action: ${action}`);
  };

  return {
    db,
    settings,
    people,
    branches,
    setDisabled: (v) => { disabled = v; },
  };
}

test("collaboratorManageSchema enforces username, min 10-char password, and valid role/days", () => {
  assert.equal(
    collaboratorManageSchema.safeParse({
      action: "create",
      fullName: "Անահիտ",
      username: "anahit.gen",
      password: "StrongPassword1!",
      role: "edit",
      days: 30,
    }).success,
    true,
  );
  assert.equal(
    collaboratorManageSchema.safeParse({
      action: "create",
      fullName: "Անահիտ",
      username: "bad user!",
      password: "StrongPassword1!",
      role: "view",
      days: 7,
    }).success,
    false,
  );
  assert.equal(
    collaboratorManageSchema.safeParse({
      action: "create",
      fullName: "Անահիտ",
      username: "anahit",
      password: "short",
      role: "view",
      days: 7,
    }).success,
    false,
  );
});

test("collaborator accounts support create, auth, scoping, token isolation, reset, disable, expiry, and revoke", async () => {
  const { db, settings, people, branches, setDisabled } = fixture();

  // Conflict with existing owner account
  const ownerDup = await manageCollaborators(db, "42", {
    action: "create",
    fullName: "Fake Sipan",
    username: "Sipan",
    password: "StrongPassword1!",
    role: "view",
    days: 30,
  });
  assert.equal(ownerDup.ok, false);
  assert.equal(ownerDup.status, 409);

  // Invalid scope clan rejected
  const badScope = await manageCollaborators(db, "42", {
    action: "create",
    fullName: "Արամ",
    username: "aram.branch",
    password: "StrongPassword1!",
    role: "edit",
    days: 30,
    scopeClan: "branch-NONEXISTENT",
  });
  assert.equal(badScope.ok, false);
  assert.equal(badScope.status, 400);

  // Create scoped editor + global viewer
  const createdEdit = await manageCollaborators(db, "42", {
    action: "create",
    fullName: "Ստեփանի Խմբագիր",
    username: "Stepan.Edit",
    password: "StepanPass123!",
    role: "edit",
    days: 30,
    scopeClan: "branch-M-0003",
    scopeName: "Ստեփանենք",
  });
  assert.equal(createdEdit.ok, true);
  assert.equal(createdEdit.collaborator.slot, 1);
  assert.equal(createdEdit.collaborator.role, "edit");
  assert.equal(createdEdit.collaborator.scopeClan, "branch-M-0003");
  // Password plaintext never stored in DB
  assert.equal(JSON.stringify([...settings]).includes("StepanPass123!"), false);

  // Duplicate username blocked across collaborators & registration checks
  assert.equal(await isCollaboratorUsernameTaken(db, "stepan.edit"), true);
  const collabDup = await manageCollaborators(db, "42", {
    action: "create",
    fullName: "Dup",
    username: "stepan.edit",
    password: "AnotherStrongPassword1!",
    role: "view",
    days: 7,
  });
  assert.equal(collabDup.ok, false);
  assert.equal(collabDup.status, 409);

  const createdView = await manageCollaborators(db, "42", {
    action: "create",
    fullName: "Դիտորդ Անի",
    username: "ani.viewer",
    password: "ViewerPass123!",
    role: "view",
    days: 0,
  });
  assert.equal(createdView.ok, true);
  assert.equal(createdView.collaborator.slot, 2);

  // Authenticate succeeds case-insensitively on username, fails on wrong password
  assert.equal(await authenticateCollaborator(db, "stepan.edit", "wrong-password"), null);
  const authEdit = await authenticateCollaborator(db, "stepan.edit", "StepanPass123!");
  assert.ok(authEdit);
  assert.equal(authEdit.ownerId, "42");
  assert.equal(authEdit.slot, 1);
  assert.equal(authEdit.rev, 1);

  // Token isolation: collaborator token identifies actor, NEVER grants owner userId
  const collabTok = signGenActorToken({ kind: "collaborator", ownerId: "42", slot: 1, rev: authEdit.rev });
  const ownerTok = signGenSessionToken("42");
  assert.deepEqual(verifyGenActorToken(collabTok), {
    kind: "collaborator",
    ownerId: "42",
    slot: 1,
    rev: 1,
    sessionUserId: "collab:42:1",
  });
  assert.equal(verifyGenSessionToken(collabTok), null);
  assert.equal(verifyGenSessionToken(ownerTok), "42");

  const collabReq = new Request("https://gen.royalarm.uk/api/gen/collaborators", {
    headers: { cookie: `${GEN_SESSION_COOKIE}=${collabTok}` },
  });
  assert.deepEqual(getGenSessionActor(collabReq), {
    kind: "collaborator",
    ownerId: "42",
    slot: 1,
    rev: 1,
    sessionUserId: "collab:42:1",
  });
  assert.equal(getGenSessionUserId(collabReq), null);

  // Authorize session + public profile mapping
  const sessOk = await authorizeCollaboratorSession(db, { ownerId: "42", slot: 1, rev: 1 });
  assert.ok(sessOk);
  const pubEdit = publicCollaboratorUser(sessOk);
  assert.equal(pubEdit.role, "user");
  assert.deepEqual(pubEdit.allowedClans, ["branch-M-0003"]);
  assert.equal(pubEdit.accessType, "collaborator");

  // Lineage scoping enforces edit containment on backend
  const scoped = scopeTreeToClan(people, branches, "branch-M-0003");
  assert.ok(scoped?.ok);
  assert.deepEqual(scoped.people.map((p) => p.id), ["M-0003", "M-0010"]);
  const blockedCrossEdit = mergeScopedTreeEdit(
    people,
    branches,
    [...scoped.people, { id: "M-0020", name: "HACKED OUTSIDE LINEAGE", parentId: "M-0004", clan: "branch-M-0004", sex: "M" }],
    scoped.branches,
    "branch-M-0003",
  );
  assert.equal(blockedCrossEdit.ok, false);
  assert.equal(blockedCrossEdit.status, 403);

  const validMerge = mergeScopedTreeEdit(
    people,
    branches,
    [...scoped.people, { id: "M-0099", name: "Նոր Զավակ", fatherId: "M-0010", parentId: "M-0010", sex: "M" }],
    scoped.branches,
    "branch-M-0003",
  );
  assert.equal(validMerge.ok, true);
  assert.equal(validMerge.people.find((p) => p.id === "M-0020")?.name, "Գևորգ");
  assert.equal(validMerge.people.find((p) => p.id === "M-0099")?.clan, "branch-M-0003");

  // Updating role increments rev and invalidates old token immediately
  await manageCollaborators(db, "42", { action: "update", slot: 1, role: "view" });
  assert.equal(await authorizeCollaboratorSession(db, { ownerId: "42", slot: 1, rev: 1 }), null);
  const authAfterRole = await authenticateCollaborator(db, "stepan.edit", "StepanPass123!");
  assert.equal(authAfterRole?.rev, 2);
  const pubNowView = publicCollaboratorUser(
    await authorizeCollaboratorSession(db, { ownerId: "42", slot: 1, rev: 2 }),
  );
  assert.equal(pubNowView.role, "viewer");
  assert.deepEqual(pubNowView.allowedClans, []);

  // Reset password increments rev & invalidates previous password
  await manageCollaborators(db, "42", { action: "reset_password", slot: 1, password: "NewResetPassword1!" });
  assert.equal(await authenticateCollaborator(db, "stepan.edit", "StepanPass123!"), null);
  assert.equal(await authorizeCollaboratorSession(db, { ownerId: "42", slot: 1, rev: 2 }), null);
  const authReset = await authenticateCollaborator(db, "stepan.edit", "NewResetPassword1!");
  assert.ok(authReset);
  assert.equal(authReset.rev, 3);

  // Disabled collaborator or disabled owner rejects immediately
  await manageCollaborators(db, "42", { action: "update", slot: 1, disabled: true });
  assert.equal(await authenticateCollaborator(db, "stepan.edit", "NewResetPassword1!"), null);
  assert.equal(await authorizeCollaboratorSession(db, { ownerId: "42", slot: 1, rev: 4 }), null);

  setDisabled(1);
  assert.equal(await authenticateCollaborator(db, "ani.viewer", "ViewerPass123!"), null);
  setDisabled(0);
  assert.ok(await authenticateCollaborator(db, "ani.viewer", "ViewerPass123!"));

  // Revoke deletes slot and releases username
  await manageCollaborators(db, "42", { action: "revoke", slot: 1 });
  assert.equal(await isCollaboratorUsernameTaken(db, "stepan.edit"), false);
  const remaining = await listCollaborators(db, "42");
  assert.equal(remaining.length, 1);
  assert.equal(remaining[0].username, "ani.viewer");
});

test("FTAppPerm.canEdit enforces viewer & scoped collaborator boundaries", () => {
  const window = {};
  vm.runInNewContext(readFileSync(new URL("../public/gen/assets/js/core/app.permissions.js", import.meta.url), "utf8"), { window });
  const { canEdit } = window.FTAppPerm;

  const pInBranch = { id: "M-0010", clan: "branch-M-0003" };
  const pOtherBranch = { id: "M-0020", clan: "branch-M-0004" };
  const pRoot = { id: "M-0001" };

  assert.equal(canEdit({ role: "viewer", accessRole: "view", allowedClans: [] }, pInBranch), false);
  assert.equal(canEdit({ role: "user", shareMode: "view", allowedClans: ["branch-M-0003"] }, pInBranch), false);

  const scopedCollab = { role: "user", accessType: "collaborator", accessRole: "edit", scopeClan: "branch-M-0003", allowedClans: ["branch-M-0003"] };
  assert.equal(canEdit(scopedCollab, pInBranch), true);
  assert.equal(canEdit(scopedCollab, pOtherBranch), false);
  assert.equal(canEdit(scopedCollab, pRoot), false);

  const fullCollab = { role: "user", accessType: "collaborator", accessRole: "edit", scopeClan: null, allowedClans: ["*"] };
  assert.equal(canEdit(fullCollab, pOtherBranch), true);
  assert.equal(canEdit(fullCollab, pRoot), true);
});

test("mobile charts and desktop collaborator UI wire cleanly without inline scripts", () => {
  const mobileHtml = readFileSync(new URL("../public/gen/mobile.html", import.meta.url), "utf8");
  const indexHtml = readFileSync(new URL("../public/gen/index.html", import.meta.url), "utf8");
  for (const id of ["mModeBar", "mRadialTree", "mRadialSvg", "mPersonSheet"]) {
    assert.ok(mobileHtml.includes(`id="${id}"`), `Missing #${id} in mobile.html`);
  }
  assert.equal(mobileHtml.includes('id="mCollabOpen"'), false);
  assert.equal(mobileHtml.includes('id="gm-open"'), false);
  assert.match(mobileHtml, /core\/radial\.js/);
  assert.match(indexHtml, /core\/radial\.js/);
  assert.match(indexHtml, /id="btn-collab-users"/);
  assert.equal(/<script(?![^>]*\bsrc=)[^>]*>/i.test(mobileHtml), false);
  assert.doesNotMatch(mobileHtml, /\son\w+\s*=|\bhref\s*=\s*["']javascript:/i);
  for (const [, src, body] of mobileHtml.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*>([\s\S]*?)<\/script>/gi)) {
    assert.match(src, /^\/gen\/assets\/js\//);
    assert.equal(body.trim(), "");
  }
  assert.deepEqual([...mobileHtml.matchAll(/data-mview="([^"]+)"/g)].map(m => m[1]), ["focus", "roots", "fan"]);
  assert.doesNotMatch(mobileHtml, /botanical\.(css|js)/);
  assert.match(mobileHtml, /<aside class="m-drawer"[^>]*>[\s\S]*?id="mAccessBannerSlot"[\s\S]*?<\/aside>/);
  for (const [tag] of mobileHtml.matchAll(/<(?:div|aside) class="m-(?:drawer|sheet|modal)"[^>]*>/g)) {
    assert.match(tag, /\binert\b/);
    assert.match(tag, /aria-hidden="true"/);
  }
});
