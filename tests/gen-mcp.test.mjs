import assert from "node:assert/strict";
import test from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { authorizeMcp, manageAccess } from "../lib/gen-mcp.ts";
import { serveMcp } from "../lib/gen-mcp-server.ts";
import { validateAndNormalizeTree } from "../lib/gen-tree.ts";

function fixture(initialPeople) {
  const settings = new Map();
  let tree = {
    people: initialPeople ?? [
      { id: "1", name: "Անի", note: "sensitive" },
      { id: "2", name: "Արմեն", parentId: "1", social: "private", photoUrl: "hidden" },
    ],
    branches: [],
  };
  const db = async (action, { key, value, id, userId, people, branches, updatedAt }) => {
    if (action === "push.get_setting") return { value: settings.get(key) };
    if (action === "push.set_setting") {
      settings.set(key, value);
      return { ok: true };
    }
    if (action === "genealogy.find_user_by_id") return { user: { id, disabled: 0, full_name: "Սիփան" } };
    if (action === "genealogy.get_tree") {
      assert.equal(userId, "7");
      return { people: structuredClone(tree.people), branches: structuredClone(tree.branches) };
    }
    if (action === "genealogy.save_tree") {
      assert.equal(userId, "7");
      tree = { people: structuredClone(people), branches: structuredClone(branches), updatedAt };
      return { ok: true };
    }
    throw Error(action);
  };
  const issue = (role, slot = 1, label = "A") =>
    manageAccess(db, "7", { action: "issue", label, slot, role, days: 1 });
  const rpc = async (access, method, params) => {
    const request = new Request("https://gen.royalarm.uk/api/gen/mcp", {
      method: "POST",
      headers: { Accept: "application/json, text/event-stream", "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    });
    const res = await serveMcp(request, db, access, validateAndNormalizeTree);
    assert.equal(res.status, 200);
    assert.match(res.headers.get("cache-control"), /no-store/);
    return res.json();
  };
  const callTool = (access, name, args = {}) => rpc(access, "tools/call", { name, arguments: args });
  return { db, settings, issue, rpc, callTool, getTree: () => tree };
}

const unpack = (msg) => JSON.parse(msg.result.content[0].text);

test("access is off by default, one-time credentials are scoped, expire and stay revoked", async () => {
  const { db, settings, issue } = fixture();
  const toggle = (enabled) => manageAccess(db, "7", { action: "toggle", enabled });
  const check = (token) => authorizeMcp(db, "Bearer " + token);
  assert.equal((await issue("reader")).token, undefined);
  await toggle(true);
  const { token } = await issue("reader");
  assert.equal((await check(token)).id, "7");
  assert.equal(await check(token.replace(".7.", ".8.")), null);
  assert.equal(await check(token.slice(0, -2) + "XX!"), null);
  assert.equal(JSON.stringify([...settings]).includes(token), false);
  const status = await manageAccess(db, "7", { action: "status" });
  assert.equal(status.grants[0].hash, undefined);
  assert.equal(status.token, undefined);
  assert.equal((await issue("reader")).conflict, true);
  await manageAccess(db, "8", { action: "revoke", slot: 1 });
  assert.ok(await check(token));
  await toggle(false);
  await toggle(true);
  assert.equal(await check(token), null);
  const next = await issue("summary");
  await manageAccess(db, "7", { action: "revoke", slot: 1 });
  assert.equal(await check(next.token), null);
  const last = await issue("editor");
  assert.equal((await check(last.token)).role, "editor");
  assert.equal((await check(last.token)).slot, 1);
  assert.equal((await check(last.token)).label, "A");
  settings.get("gen-mcp:v1:7:1").expires = Date.now() - 1;
  assert.equal(await check(last.token), null);
});

test("real MCP transport limits tools by role and preserves tree_summary + privacy", async () => {
  const { rpc, callTool } = fixture();
  const hello = await rpc({ id: "7", role: "summary", ownerName: "Սիփան" }, "initialize", {
    protocolVersion: "2025-06-18",
    capabilities: {},
    clientInfo: { name: "test", version: "1.0" },
  });
  assert.equal(hello.result.serverInfo.name, "gen-family-tree");

  const sumTools = await rpc({ id: "7", role: "summary", ownerName: "Սիփան" }, "tools/list", {});
  assert.deepEqual(sumTools.result.tools.map((t) => t.name), ["tree_summary"]);

  const readerTools = await rpc({ id: "7", role: "reader", ownerName: "Սիփան" }, "tools/list", {});
  assert.deepEqual(
    readerTools.result.tools.map((t) => t.name).sort(),
    ["family_links", "find_people", "get_person", "search_people", "tree_summary"],
  );

  const editorTools = await rpc({ id: "7", role: "editor", ownerName: "Սիփան" }, "tools/list", {});
  assert.deepEqual(
    editorTools.result.tools.map((t) => t.name).sort(),
    [
      "add_person",
      "delete_person",
      "family_links",
      "find_people",
      "get_person",
      "remove_parent",
      "remove_union",
      "restore_person",
      "search_people",
      "set_parent",
      "set_union",
      "tree_summary",
      "update_person",
    ],
  );

  // Summary cannot call read or write tools.
  const deniedRead = await callTool({ id: "7", role: "summary", ownerName: "Սիփան" }, "find_people", { name: "Անի" });
  assert.ok(deniedRead.error || deniedRead.result.isError);
  const deniedWrite = await callTool({ id: "7", role: "reader", ownerName: "Սիփան" }, "add_person", { firstName: "Նոր" });
  assert.ok(deniedWrite.error || deniedWrite.result.isError);

  // tree_summary unchanged behavior.
  const summary = await callTool({ id: "7", role: "summary", ownerName: "Սիփան" }, "tree_summary", { userId: "8" });
  assert.deepEqual(unpack(summary), { people: 2, links: 1, missingParents: 0 });
  assert.deepEqual(unpack(await callTool({ id: "7", role: "reader", ownerName: "Սիփան" }, "find_people", { name: "անի" })), [
    { id: "1", name: "Անի" },
  ]);
  const links = unpack(await callTool({ id: "7", role: "reader", ownerName: "Սիփան" }, "family_links", { id: "1" }));
  assert.deepEqual(links.children, [{ id: "2", name: "Արմեն" }]);
  assert.doesNotMatch(JSON.stringify(links), /sensitive|private|hidden/);
});

test("editor CRUD, Armenian UTF-8 search, cycle prevention, logical dates, soft delete/restore & audit history", async () => {
  const { settings, callTool, getTree } = fixture([
    { id: "M-0001", firstName: "Մարտիրոս", lastName: "Դանիելյան", name: "Մարտիրոս Դանիելյան", sex: "M", birthYear: 1920, isHead: true },
  ]);
  const editor = { id: "7", role: "editor", ownerName: "Սիփան", slot: 2, label: "Claude-Desktop" };
  const reader = { id: "7", role: "reader", ownerName: "Սիփան", slot: 1, label: "Viewer" };

  // add_person with Armenian UTF-8 (including decomposed NFC normalization check)
  const addSon = unpack(await callTool(editor, "add_person", {
    firstName: "Արամ".normalize("NFD"),
    lastName: "Դանիելյան",
    patronymic: "Մարտիրոսի",
    sex: "M",
    birthYear: 1950,
    note: "Ծնվել է Ջերմուկում",
    isHead: false,
  }));
  assert.equal(addSon.created, true);
  const sonId = addSon.person.id;
  assert.equal(addSon.person.firstName, "Արամ");
  assert.equal(addSon.person.note, "Ծնվել է Ջերմուկում");

  const addGrand = unpack(await callTool(editor, "add_person", {
    firstName: "Սիփան",
    lastName: "Դանիելյան",
    sex: "M",
    birthYear: 1980,
  }));
  const grandId = addGrand.person.id;

  const addWife = unpack(await callTool(editor, "add_person", {
    firstName: "Անահիտ",
    lastName: "Հակոբյան",
    sex: "F",
    birthYear: 1924,
    deathYear: 1990,
  }));
  const wifeId = addWife.person.id;

  // Reject impossible own dates
  const badDates = await callTool(editor, "add_person", { firstName: "Սխալ", birthYear: 1990, deathYear: 1980 });
  assert.equal(badDates.result.isError, true);
  const badSpan = await callTool(editor, "add_person", { firstName: "Սխալ", birthYear: 1800, deathYear: 1990 });
  assert.equal(badSpan.result.isError, true);

  // search_people (Armenian case-insensitive + birthYear + range)
  const byName = unpack(await callTool(reader, "search_people", { query: "արամ" }));
  assert.equal(byName.total, 1);
  assert.equal(byName.results[0].id, sonId);

  const byYear = unpack(await callTool(reader, "search_people", { birthYear: 1980 }));
  assert.deepEqual(byYear.results.map((r) => r.id), [grandId]);

  const byRange = unpack(await callTool(reader, "search_people", { birthYearFrom: 1920, birthYearTo: 1950 }));
  assert.equal(byRange.total, 3);

  // set_parent valid links
  const link1 = unpack(await callTool(editor, "set_parent", { childId: sonId, parentId: "M-0001" }));
  assert.equal(link1.linked, true);
  assert.equal(link1.role, "father");
  const link2 = unpack(await callTool(editor, "set_parent", { childId: sonId, parentId: wifeId }));
  assert.equal(link2.role, "mother");
  const link3 = unpack(await callTool(editor, "set_parent", { childId: grandId, parentId: sonId }));
  assert.equal(link3.linked, true);

  // Reject circular ancestry (grandchild cannot become parent of grandfather)
  const cycleErr = await callTool(editor, "set_parent", { childId: "M-0001", parentId: grandId });
  assert.equal(cycleErr.result.isError, true);
  assert.match(cycleErr.result.content[0].text, /ancestor|circular/i);

  // Reject self-parenting
  const selfErr = await callTool(editor, "set_parent", { childId: sonId, parentId: sonId });
  assert.equal(selfErr.result.isError, true);

  // Reject female as father
  const sexErr = await callTool(editor, "set_parent", { childId: grandId, parentId: wifeId, role: "father" });
  assert.equal(sexErr.result.isError, true);

  // Reject implausible parent/child birth years
  const tooYoung = await callTool(editor, "add_person", { firstName: "Երեխա", birthYear: 1955 });
  const badAge = await callTool(editor, "set_parent", {
    childId: unpack(tooYoung).person.id,
    parentId: sonId,
  });
  assert.equal(badAge.result.isError, true);

  // get_person returns parents, children, no base64 photo leak
  const info = unpack(await callTool(reader, "get_person", { id: sonId }));
  assert.equal(info.found, true);
  assert.equal(info.parents.father.id, "M-0001");
  assert.equal(info.parents.mother.id, wifeId);
  assert.deepEqual(info.children.map((c) => c.id), [grandId]);
  assert.equal(info.person.hasPhoto, false);

  // update_person updates ONLY sent fields (preserves note & patronymic)
  const upd = unpack(await callTool(editor, "update_person", { id: sonId, birthYear: 1949, isHead: true }));
  assert.equal(upd.updated, true);
  assert.deepEqual(upd.changedFields.sort(), ["birthYear", "isHead"]);
  assert.equal(upd.person.note, "Ծնվել է Ջերմուկում");
  assert.equal(upd.person.patronymic, "Մարտիրոսի");
  assert.equal(upd.person.isHead, true);
  assert.equal(getTree().people.find((p) => p.id === "M-0001").isHead, false);

  // Block changing sex to F while linked as father of grandId
  const sexUpdErr = await callTool(editor, "update_person", { id: sonId, sex: "F" });
  assert.equal(sexUpdErr.result.isError, true);

  // Block changing birthYear to make child older than parent
  const badParentYr = await callTool(editor, "update_person", { id: sonId, birthYear: 1985 });
  assert.equal(badParentYr.result.isError, true);

  // delete_person preview (no confirm=true -> nothing deleted!)
  const preview = unpack(await callTool(editor, "delete_person", { id: sonId }));
  assert.equal(preview.deleted, false);
  assert.equal(preview.requiresConfirmation, true);
  assert.equal(preview.preview.parentLinksToBreak.length, 2);
  assert.equal(preview.preview.childLinksToBreak.some((c) => c.child.id === grandId), true);
  assert.ok(getTree().people.some((p) => p.id === sonId));

  // delete_person confirm=true -> soft delete!
  const del = unpack(await callTool(editor, "delete_person", { id: sonId, confirm: true }));
  assert.equal(del.deleted, true);
  assert.equal(del.softDeleted, true);
  assert.equal(del.restorable, true);
  assert.equal(getTree().people.some((p) => p.id === sonId), false);

  // Deleted person hidden from normal search, visible with includeDeleted=true for editor
  assert.equal(unpack(await callTool(reader, "search_people", { query: "արամ", includeDeleted: true })).total, 0);
  const trashSearch = unpack(await callTool(editor, "search_people", { query: "արամ", includeDeleted: true }));
  assert.equal(trashSearch.total, 1);
  assert.equal(trashSearch.results[0].deleted, true);

  // restore_person recovers person + parent & child links
  const rest = unpack(await callTool(editor, "restore_person", { id: sonId }));
  assert.equal(rest.restored, true);
  assert.equal(rest.person.note, "Ծնվել է Ջերմուկում");
  const afterRestore = unpack(await callTool(reader, "get_person", { id: sonId }));
  assert.equal(afterRestore.parents.father.id, "M-0001");
  assert.equal(afterRestore.parents.mother.id, wifeId);
  assert.equal(afterRestore.children[0].id, grandId);

  // set_union links symmetrically and syncs spouse display string
  const uLink = unpack(await callTool(editor, "set_union", { partnerA: "M-0001", partnerB: wifeId, status: "married" }));
  assert.equal(uLink.linked, true);
  assert.equal(getTree().people.find((p) => p.id === "M-0001").unions[0].partnerId, wifeId);
  assert.equal(getTree().people.find((p) => p.id === wifeId).unions[0].partnerId, "M-0001");
  assert.match(getTree().people.find((p) => p.id === "M-0001").spouse, /Անահիտ/);
  assert.equal(unpack(await callTool(reader, "get_person", { id: "M-0001" })).person.unionsCount, 1);

  // remove_union unlinks cleanly
  const uRm = unpack(await callTool(editor, "remove_union", { partnerA: "M-0001", partnerB: wifeId }));
  assert.equal(uRm.removed, true);
  assert.equal(getTree().people.find((p) => p.id === "M-0001").unions.length, 0);

  // deceased / isSpouseCard update cleanly
  const markDead = unpack(await callTool(editor, "update_person", { id: "M-0001", deceased: true, isSpouseCard: true }));
  assert.equal(markDead.person.deceased, true);
  assert.equal(markDead.person.isSpouseCard, true);

  // remove_parent unlinks cleanly
  const rm = unpack(await callTool(editor, "remove_parent", { childId: sonId, parentId: wifeId }));
  assert.equal(rm.removed, true);
  assert.equal(unpack(await callTool(reader, "get_person", { id: sonId })).parents.mother, null);

  // Audit history captured who, when, and what
  const audit = settings.get("gen-mcp:v1:7:audit");
  assert.ok(Array.isArray(audit) && audit.length >= 8);
  assert.ok(audit.every((e) => e.at && e.actor.label === "Claude-Desktop" && e.actor.slot === 2 && e.action));
  assert.ok(audit.some((e) => e.action === "delete_person" && e.targetId === sonId));
  assert.ok(audit.some((e) => e.action === "restore_person" && e.targetId === sonId));
});

test("an MCP client can connect, call tools and loses access after revocation", async () => {
  const { db, issue } = fixture();
  await manageAccess(db, "7", { action: "toggle", enabled: true });
  const { token } = await issue("reader");
  const client = new Client({ name: "gen-integration", version: "1.0" });
  const transport = new StreamableHTTPClientTransport(new URL("https://gen.example.test/api/gen/mcp"), {
    requestInit: { headers: { Authorization: "Bearer " + token } },
    fetch: async (input, init) => {
      const request = new Request(input, init);
      if (request.method !== "POST") return new Response(null, { status: 405 });
      const access = await authorizeMcp(db, request.headers.get("authorization"));
      if (!access) return new Response(null, { status: 401 });
      return serveMcp(request, db, access, validateAndNormalizeTree);
    },
  });
  try {
    await client.connect(transport);
    assert.equal((await client.listTools()).tools.length, 5);
    const response = await client.callTool({ name: "tree_summary", arguments: {} });
    assert.equal(JSON.parse(response.content[0].text).people, 2);
    await manageAccess(db, "7", { action: "revoke", slot: 1 });
    await assert.rejects(client.listTools(), { code: 401 });
  } finally {
    await client.close();
  }
});
