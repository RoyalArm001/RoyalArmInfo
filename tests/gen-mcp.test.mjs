import assert from "node:assert/strict";
import test from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { authorizeMcp, manageAccess } from "../lib/gen-mcp.ts";
import { serveMcp } from "../lib/gen-mcp-server.ts";

function fixture() {
  const settings = new Map();
  const db = async (action, { key, value, id, userId }) => {
    if (action === "push.get_setting") return { value: settings.get(key) };
    if (action === "push.set_setting") return settings.set(key, value);
    if (action === "genealogy.find_user_by_id") return { user: { id, disabled: 0 } };
    if (action === "genealogy.get_tree") {
      assert.equal(userId, "7");
      return { people: [
        { id: "1", name: "Անի", note: "sensitive" },
        { id: "2", name: "Արմեն", parentId: "1", social: "private", photoUrl: "hidden" },
      ] };
    }
    throw Error(action);
  };
  const issue = role => manageAccess(db, "7", { action: "issue", label: "A", slot: 1, role, days: 1 });
  return { db, settings, issue };
}

test("access is off by default, one-time credentials are scoped, expire and stay revoked", async () => {
  const { db, settings, issue } = fixture();
  const toggle = enabled => manageAccess(db, "7", { action: "toggle", enabled });
  const check = token => authorizeMcp(db, "Bearer " + token);
  assert.equal((await issue("reader")).token, undefined);
  await toggle(true);
  const { token } = await issue("reader");
  assert.equal((await check(token)).id, "7");
  assert.equal(await check(token.replace(".7.", ".8.")), null);
  assert.equal(await check(token.slice(0,-2) + "XX!"), null);
  assert.equal(JSON.stringify([...settings]).includes(token), false);
  const status = await manageAccess(db, "7", {action:"status"});
  assert.equal(status.grants[0].hash, undefined);
  assert.equal(status.token, undefined);
  assert.equal((await issue("reader")).conflict, true);
  await manageAccess(db, "8", { action:"revoke", slot:1 });
  assert.ok(await check(token));
  await toggle(false);
  await toggle(true);
  assert.equal(await check(token), null);
  const next = await issue("summary");
  await manageAccess(db, "7", {action:"revoke", slot:1});
  assert.equal(await check(next.token), null);
  const last = await issue("summary");
  settings.get("gen-mcp:v1:7:1").expires = Date.now()-1;
  assert.equal(await check(last.token), null);
});

test("real MCP transport limits tools by role and strips private fields", async () => {
  const {db} = fixture();
  async function rpc(role, method, params) {
    const request = new Request("https://gen.royalarm.uk/api/gen/mcp", {
      method:"POST", headers: {Accept:"application/json, text/event-stream","Content-Type":"application/json"},
      body: JSON.stringify({ jsonrpc:"2.0", id:1, method, params }),
    });
    const res = await serveMcp(request, db, {id:"7", role});
    assert.equal(res.status, 200);
    assert.match(res.headers.get("cache-control"),/no-store/);
    return res.json();
  }
  const hello = await rpc("summary","initialize",{ protocolVersion:"2025-06-18", capabilities:{}, clientInfo:{name:"test",version:"1.0"} });
  assert.equal(hello.result.serverInfo.name, "gen-family-tree");
  const tools = await rpc("summary","tools/list",{});
  assert.deepEqual(tools.result.tools.map(t=>t.name), ["tree_summary"]);
  const call = (role,name,args) => rpc(role,"tools/call",{name,arguments:args});
  const denied = await call("summary","find_people",{name:"Անի"});
  assert.ok(denied.error || denied.result.isError);
  const summary = await call("summary","tree_summary",{userId:"8"});
  const unpack = msg => JSON.parse(msg.result.content[0].text);
  assert.deepEqual(unpack(summary), {people:2,links:1,missingParents:0});
  assert.deepEqual(unpack(await call("reader","find_people",{name:"անի"})), [{id:"1",name:"Անի"}]);
  const links = unpack(await call("reader","family_links",{id:"1"}));
  assert.deepEqual(links.children, [{id:"2",name:"Արմեն"}]);
  assert.doesNotMatch(JSON.stringify(links),/sensitive|private|hidden/);
});

test("an MCP client can connect, call tools and loses access after revocation", async () => {
  const { db, issue } = fixture();
  await manageAccess(db, "7", {action:"toggle", enabled:true});
  const {token} = await issue("reader");
  const client = new Client({name:"gen-integration", version:"1.0"});
  const transport = new StreamableHTTPClientTransport(new URL("https://gen.example.test/api/gen/mcp"), {
    requestInit: { headers: { Authorization: "Bearer " + token } },
    fetch: async (input, init) => {
      const request = new Request(input, init);
      if (request.method !== "POST") return new Response(null, {status:405});
      const access = await authorizeMcp(db, request.headers.get("authorization"));
      if (!access) return new Response(null, {status:401});
      return serveMcp(request, db, access);
    },
  });
  try {
    await client.connect(transport);
    assert.equal((await client.listTools()).tools.length, 3);
    const response = await client.callTool({name:"tree_summary", arguments:{}});
    assert.equal(JSON.parse(response.content[0].text).people, 2);
    await manageAccess(db, "7", {action:"revoke",slot:1});
    await assert.rejects(client.listTools(), { code: 401 });
  } finally {
    await client.close();
  }
});
