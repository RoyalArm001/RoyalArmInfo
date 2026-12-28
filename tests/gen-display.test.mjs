import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import chart from "../public/gen/assets/js/core/scheme.js";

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
        assert.ok(pt.y > positions.get(parent).y);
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
  assert.ok(pos.get("1").y - pos.get("2").y >= chart.height);
});
