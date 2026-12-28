import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

function script(name, env) {
  const path = new URL("../public/gen/assets/js/" + name + ".js", import.meta.url);
  runInNewContext(readFileSync(path, "utf8"), env, { filename: path.pathname });
}

function tab() {
  const data = new Map();
  const sessionStorage = {
    setItem: (key, value) => data.set(key, value),
    getItem: key => data.get(key) ?? null,
    removeItem: key => data.delete(key),
  };
  const location = { replace(url) { this.url = url; } };
  const document = {
    documentElement: { setAttribute() {}, removeAttribute() {} },
    getElementById: () => ({ remove() {}, addEventListener() {} }),
    addEventListener() {},
  };
  const window = { addEventListener() {}, dispatchEvent() {} };
  return { document, window, location, sessionStorage, Event, setTimeout, clearTimeout };
}

test("registration sends only account fields and verifies the session before navigation", async () => {
  const env = tab();
  const calls = [];
  env.AbortSignal = AbortSignal;
  env.fetch = async (url, init) => {
    calls.push([url, init.body && JSON.parse(init.body)]);
    return Response.json({ ok: true, user: { id: "7" } });
  };
  const values = { username: "anna", fullName: "Աննա", email: "anna@example.test", password: "account-example-123" };
  env.FormData = class { get(key) { return values[key]; } };
  const handlers = {};
  const form = {
    querySelector: () => ({ addEventListener() {} }),
    addEventListener: (type, fn) => { handlers[type] = fn; },
    setAttribute() {}, removeAttribute() {}, reset() {},
  };
  const repeat = { value: "wrong", focus() {} };
  const fields = { "register-form": form, repeat, notice: {} };
  env.document.documentElement.dataset = { view: "register" };
  env.document.getElementById = id => fields[id];
  env.document.querySelector = () => form;
  script("modules/users", env);
  script("account", env);
  await handlers.submit({ preventDefault() {} });
  assert.equal(calls.length, 0);
  repeat.value = values.password;
  await handlers.submit({ preventDefault() {} });
  assert.equal(calls.length, 0);
  values.policyVersion = "2026-12-28";
  await handlers.submit({ preventDefault() {} });
  assert.deepEqual(calls, [["/api/gen/auth/register", values], ["/api/gen/auth/me", undefined]]);
  assert.equal(env.location.url, "/");
});

test("stale tab data cannot open a private tree or bypass an account mismatch", async () => {
  for (const user of [null, { id: "2" }]) {
    const env = tab();
    env.sessionStorage.setItem("ft_people_v1", '[{"name":"previous"}]');
    env.window.FTUsers = {
      me: async () => ({ user }),
      fetchTree: async () => ({ userId: "1", people: [{ name: "other" }] }),
    };
    script("modules/users-ui", env);
    assert.equal(await env.window.FTGenSync.ready, false);
    assert.equal(env.location.url, "/login");
    assert.equal(env.sessionStorage.getItem("ft_people_v1"), null);
  }
});

test("the owner's first edit saves under the verified account ID", async () => {
  const env = tab();
  const writes = [];
  env.window.FTUsers = {
    me: async () => ({ user: { id: "7", fullName: "Աննա" } }),
    fetchTree: async () => ({ userId: "7", people: null, branches: null }),
    saveTree: async (...args) => writes.push(args),
  };
  script("modules/users-ui", env);
  script("core/app.state", env);
  assert.equal(await env.window.FTGenSync.ready, true);
  const state = env.window.FTAppState;
  const people = state.getPeople();
  assert.equal(people[0].name, "Աննա");
  assert.equal(writes.length, 0);
  state.setPeople([...people, { id: "M-0002", name: "Եվա", parentId: people[0].id }]);
  await env.window.FTGenSync.pushNow();
  assert.equal(writes[0][0][1].name, "Եվա");
  assert.equal(writes[0][2], "7");
});
