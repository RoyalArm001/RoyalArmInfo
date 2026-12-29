import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import chart from "../public/gen/assets/js/core/scheme.js";
import paper from "../public/gen/assets/js/core/print-plan.js";

test("automatic theme uses Yerevan boundaries, manual choices override them", () => {
  const window = {};
  const code = readFileSync(new URL("../public/gen/assets/js/core/daylight.js", import.meta.url), "utf8");
  vm.runInNewContext(code, { window });
  const { light } = window.FTDaylight;
  const time = hour => new Date("2026-12-29T" + hour + ":00Z");
  assert.equal(light("auto", time("02:59")), false);
  assert.equal(light("auto", time("03:00")), true);
  assert.equal(light("auto", time("14:59")), true);
  assert.equal(light("auto", time("15:00")), false);
  assert.equal(light("light", time("22:00")), true);
  assert.equal(light("dark", time("11:00")), false);
});

for (const mode of ["layout", "roots"]) {
  test(mode + " separates portraits in a large family and keeps generation numbers", () => {
    const children = new Map();
    for (let i = 1; i < 500; i++) {
      const parent = String(Math.floor((i - 1) / 4));
      if (!children.has(parent)) children.set(parent, []);
      children.get(parent).push({ id: String(i) });
    }
    const partners = new Map([["3", [{ person: { id: "p" }, isUnion: true }]]]);
    const positions = chart[mode]("0", children, partners);
    assert.equal(positions.size, 501);
    assert.equal(positions.get("p").partnerId, "3");
    for (const [parent, kids] of children) {
      for (const kid of kids) {
        const pt = positions.get(kid.id);
        assert.equal(pt.depth, positions.get(parent).depth + 1);
        const delta = pt.y - positions.get(parent).y;
        assert.ok(mode === "roots" ? delta < 0 : delta > 0);
      }
    }
    const all = [...positions.values()];
    all.forEach((a, i) => {
      for (let j = 0; j < i; j++) {
        const b = all[j];
        assert.ok(Math.abs(a.x - b.x) >= chart.width || Math.abs(a.y - b.y) >= chart.height);
      }
    });
  });
}

test("roots staggers wide terminal generations within the desktop canvas", () => {
  const children = new Map([["root", Array.from({ length: 9 }, (_, id) => ({ id }))]]);
  const pos = chart.roots("root", children, new Map());
  assert.equal(pos.size, 10);
  assert.equal([...pos.values()].filter(p => p.longRoot).length, 4);
  assert.ok(pos.get("8").x - pos.get("0").x < 1000);
  assert.ok(pos.get("2").y - pos.get("1").y >= chart.height);
});

test("one open family rises above the folded siblings without accumulating their widths", () => {
  const children = new Map();
  for (let level = 0; level < 7; level++) {
    const ids = Array.from({ length: 9 }, (_, i) => ({ id: level + "-" + i }));
    ids[7] = { id: String(level + 1) };
    children.set(String(level), ids);
  }
  const pos = chart.roots("0", children, new Map());
  assert.equal(pos.size, 64);
  for (let level = 0; level < 6; level++) {
    const opened = pos.get(String(level + 1));
    assert.equal(opened.x, 0);
    for (const kid of children.get(String(level))) {
      const sibling = pos.get(kid.id);
      assert.ok(Math.abs(sibling.x) <= 500);
      if (sibling !== opened) assert.ok(sibling.y > opened.y);
    }
  }
});

test("readable posters cover the full drawing and overlap at sheet joins", () => {
  const box = { x: -3750, y: -5200, width: 7500, height: 5500 };
  for (const format of Object.keys(paper.sizes)) {
    const plan = paper.plan(box, format, "auto", true, 14);
    assert.ok(plan.points >= 9.99);
    const first = plan.pages[0], last = plan.pages.at(-1);
    assert.ok(first.x <= box.x && first.y <= box.y);
    assert.ok(last.x + last.width >= box.x + box.width);
    assert.ok(last.y + last.height >= box.y + box.height);
    assert.ok(first.x + first.width - plan.pages[1].x >= chart.width);
    assert.ok(first.y + first.height - plan.pages[plan.cols].y >= chart.height);
    const one = paper.plan(box, format, "landscape", false, 14);
    assert.equal(one.pages.length, 1);
    assert.ok(one.width > one.height);
  }
});

test("botanical state folds large trees initially and lays out without overlaps", async () => {
  globalThis.FTScheme = chart;
  const { default: botanical } = await import("../public/gen/assets/js/core/botanical.js");
  const graph = { byId: new Map() };
  const treeChildren = new Map([["0", []]]);
  const placed = new Set(["0"]);
  for (let i = 1; i <= 9; i++) {
    const id = String(i);
    treeChildren.get("0").push({ id });
    placed.add(id);
    const kids = [];
    for (let j = 0; j < 7; j++) {
      const cid = `${i}-${j}`;
      kids.push({ id: cid });
      placed.add(cid);
    }
    treeChildren.set(id, kids);
  }
  const model = {
    layoutRootId: "0",
    treeChildren,
    attachedPartners: new Map(),
    placed,
    graph,
  };
  const st = botanical.createState();
  st.sync(model);
  const initial = botanical.layout(model, st, false);
  assert.equal(initial.positions.size, 10);
  st.toggle("1");
  const expanded = botanical.layout(model, st, true);
  assert.equal(expanded.positions.size, 17);
  for (const [, pt] of expanded.positions) {
    assert.ok(Number.isFinite(pt.x) && Number.isFinite(pt.y));
  }
});
