import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { fileURLToPath } from "node:url";
import chart from "../public/gen/assets/js/core/scheme.js";
import { validateAndNormalizeTree } from "../lib/gen-tree.ts";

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

const K = (await import("../public/gen/assets/js/core/kinship.js")).default || (await import("../public/gen/assets/js/core/kinship.js"));
const {
  GEN_UPDATE_NOTICE_KEY,
  readUpdateNotice,
  sanitizeUpdateNotice,
  updateNoticeSchema,
  writeUpdateNotice,
} = await import("../lib/gen-update.ts");

test("moveSiblingOrder moves branches left and right, updates scheme positions, and survives backend normalization", () => {
  const initial = [
    { id: "M-0001", name: "Մարտիրոս", sex: "M", isHead: true },
    { id: "M-0002", name: "Արամ", fatherId: "M-0001", parentId: "M-0001", sex: "M", clan: "branch-M-0002" },
    { id: "M-0003", name: "Աննա", fatherId: "M-0001", parentId: "M-0001", sex: "F" },
    { id: "M-0004", name: "Ստեփան", fatherId: "M-0001", parentId: "M-0001", sex: "M", clan: "branch-M-0004" },
    { id: "M-0005", name: "Հայկ", fatherId: "M-0004", parentId: "M-0004", sex: "M", clan: "branch-M-0004" },
  ];

  // Patriarch cannot move
  assert.deepEqual(K.getSiblingMoveState(initial, "M-0001").canLeft, false);
  assert.deepEqual(K.getSiblingMoveState(initial, "M-0001").canRight, false);

  // Ստեփան (slot 3) moves left 1 step past Աննա, then 1 more step past Արամ
  const mvStateBefore = K.getSiblingMoveState(initial, "M-0004");
  assert.equal(mvStateBefore.canLeft, true);
  assert.equal(mvStateBefore.canRight, false);

  const movedOnce = K.moveSiblingOrder(initial, "M-0004", -1);
  assert.equal(movedOnce.ok, true);
  assert.equal(movedOnce.canLeft, true);
  assert.equal(movedOnce.canRight, true);

  const moved = K.moveSiblingOrder(movedOnce.people, "M-0004", -1);
  assert.equal(moved.ok, true);
  assert.equal(moved.canLeft, false);
  assert.equal(moved.canRight, true);

  const graphAfter = K.buildGraph(moved.people);
  const rootChildren = graphAfter.childrenOf.get("M-0001").map((c) => c.id);
  assert.ok(rootChildren.indexOf("M-0004") < rootChildren.indexOf("M-0002"));

  // Verify FTScheme places Ստեփան left of Արամ horizontally
  const schemePos = chart.layout("M-0001", graphAfter.childrenOf, new Map());
  assert.ok(schemePos.get("M-0004").x < schemePos.get("M-0002").x);

  // Verify validateAndNormalizeTree persists orderIndex cleanly
  const normalized = validateAndNormalizeTree(moved.people, []);
  const normGraph = K.buildGraph(normalized.people);
  const normChildren = normGraph.childrenOf.get("M-0001").map((c) => c.id);
  assert.ok(normChildren.indexOf("M-0004") < normChildren.indexOf("M-0002"));

  // Move Ստեփան back right -> returns right of Աննա, then right of Արամ
  const movedBackOnce = K.moveSiblingOrder(normalized.people, "M-0004", 1);
  assert.equal(movedBackOnce.ok, true);
  const movedBack = K.moveSiblingOrder(movedBackOnce.people, "M-0004", 1);
  assert.equal(movedBack.ok, true);
  const backGraph = K.buildGraph(movedBack.people);
  const backChildren = backGraph.childrenOf.get("M-0001").map((c) => c.id);
  assert.ok(backChildren.indexOf("M-0002") < backChildren.indexOf("M-0004"));
});

test("pre-update notice helper validates schemas, stores countdown window, expires, and clears", async () => {
  const settings = new Map();
  const db = async (action, params = {}) => {
    if (action === "push.get_setting") return { value: settings.get(params.key) ?? null };
    if (action === "push.set_setting") {
      settings.set(params.key, params.value);
      return { ok: true };
    }
    throw new Error(action);
  };

  assert.equal(updateNoticeSchema.safeParse({ action: "announce", minutes: 0 }).success, false);
  assert.equal(updateNoticeSchema.safeParse({ action: "announce", minutes: 10, message: "Թարմացում" }).success, true);

  const idle = await readUpdateNotice(db);
  assert.equal(idle.active, false);
  assert.equal(idle.phase, "idle");

  const now = 1_798_500_000_000;
  const announced = await writeUpdateNotice(db, "sipan", {
    action: "announce",
    message: "Շուտով կկատարվի թարմացում, սպասեք",
    minutes: 5,
  }, now);
  assert.equal(announced.active, true);
  assert.equal(announced.phase, "preparing");
  assert.equal(announced.expiresAt, now + 300_000);
  assert.equal(settings.get(GEN_UPDATE_NOTICE_KEY)?.updatedBy, "sipan");

  // Expired notices auto-clear to idle
  const expired = sanitizeUpdateNotice(settings.get(GEN_UPDATE_NOTICE_KEY), now + 300_001);
  assert.equal(expired.active, false);
  assert.equal(expired.phase, "idle");

  const cleared = await writeUpdateNotice(db, "sipan", { action: "clear" });
  assert.equal(cleared.active, false);
});

test("desktop and mobile HTML wire bulk-child, branch-move, and pre-update watcher without inline scripts", () => {
  const indexHtml = readFileSync(new URL("../public/gen/index.html", import.meta.url), "utf8");
  const mobileHtml = readFileSync(new URL("../public/gen/mobile.html", import.meta.url), "utf8");
  const statsHtml = readFileSync(new URL("../public/gen/mobile-stats.html", import.meta.url), "utf8");
  const backupHtml = readFileSync(new URL("../public/gen/backup.html", import.meta.url), "utf8");

  for (const id of ["panel-bulk-bar", "panel-order-row", "btn-move-left", "btn-move-right", "m-count-wrap", "m-bulk-children", "m-single-fields"]) {
    assert.ok(indexHtml.includes(`id="${id}"`), `Missing #${id} in index.html`);
  }
  for (const id of ["mBulkBar", "mBulkChildren", "mAddSingle", "mPsAddMulti", "mPsMoveLeft", "mPsMoveRight"]) {
    assert.ok(mobileHtml.includes(`id="${id}"`), `Missing #${id} in mobile.html`);
  }
  for (const [name, html] of [["index.html", indexHtml], ["mobile.html", mobileHtml], ["mobile-stats.html", statsHtml], ["backup.html", backupHtml]]) {
    assert.match(html, /core\/update-watch\.js/, `Missing update-watch.js in ${name}`);
    assert.equal(/<script(?![^>]*\bsrc=)[^>]*>/i.test(html), false, `Forbidden inline script in ${name}`);
  }
});
