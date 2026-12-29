import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

function load(script, globals) {
  const src = new URL("../public/gen/assets/js/core/" + script + ".js", import.meta.url);
  vm.runInNewContext(readFileSync(src, "utf8"), globals);
}

test("GEN oak prevents writes, including stale actions, without elevating other views", () => {
  let mode = "radial";
  const changes = [];
  const window = { FTLayout: { getMode: () => mode } };
  const storage = { setItem: key => changes.push(key), getItem: () => null };
  load("app.permissions", {window});
  load("app.state", {window, sessionStorage: storage, localStorage: storage});
  const {canEdit} = window.FTAppPerm;
  const owner = {role: "admin"};
  const staff = {role: "user", scopeClan: true, allowedClans: ["a"]};
  const person = {id: "1", clan: "a"};
  for (const role of [owner, staff, {role: "user"}]) assert.equal(canEdit(role, person), false);
  window.FTAppState.setPeople([person]);
  window.FTAppState.setBranches([]);
  window.FTAppState.setRootId("1", {localOnly: true});
  assert.deepEqual(changes, []);
  for (mode of ["scheme", "fan", "roots"]) {
    assert.equal(canEdit(owner, person), true);
    assert.equal(canEdit({role: "viewer"}, person), false);
    assert.equal(canEdit({...owner, shareMode: "view"}, person), false);
    assert.equal(canEdit(staff, person), true);
    assert.equal(canEdit(staff, {clan: "b"}), false);
  }
  window.FTAppState.setPeople([person]);
  assert.deepEqual(changes, ["ft_people_v1"]);
});

test("GEN camera batches movement, composes from the committed origin and cancels stale work", () => {
  const events = new EventTarget();
  const eye = Object.assign(new EventTarget(), {setAttribute() {}});
  const window = new EventTarget();
  const document = Object.assign(events, {
    createElement: () => eye, body: {append() {}},
    documentElement: {classList: {toggle() {}, contains: () => false}}
  });
  let frame, idle, commits = 0;
  load("tree-view", {
    window, document, MutationObserver: class { observe() {} },
    requestAnimationFrame(callback) { assert.equal(frame, undefined); frame = callback; return 1; },
    cancelAnimationFrame() { frame = undefined; },
    setTimeout(callback) { idle = callback; }, clearTimeout() { idle = undefined; }
  });
  const style = {removeProperty(name) { delete this[name]; }};
  const viewport = {
    ownerSVGElement: {style}, classList: {toggle() {}},
    setAttribute() { commits++; }
  };
  const camera = window.FTTreeView.camera(viewport, () => camera.preview(35, 44, 2));
  camera.commit(10, 20, 1);
  for (let i = 0; i < 50; i++) camera.move();
  frame();
  assert.equal(style.transform, "translate3d(15px,4px,0) scale(2)");
  assert.equal(commits, 1);
  assert.ok(idle);
  camera.commit(0, 0, 1);
  assert.equal(style.transform, undefined);
  assert.equal(idle, undefined);
  assert.equal(commits, 2);
});
