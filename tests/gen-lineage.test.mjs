import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { createRequire } from "node:module";
import { validateAndNormalizeTree } from "../lib/gen-tree.ts";
import {
  authorizeShareLink,
  manageShareLinks,
  mergeScopedTreeEdit,
  resolveLineageScope,
  scopeTreeToClan,
} from "../lib/gen-share.ts";

const require = createRequire(import.meta.url);
const K = require("../public/gen/assets/js/core/kinship.js");

function makeFixtureTree() {
  const people = [
    { id: "M-0001", firstName: "Մարտիրոս", lastName: "", name: "Մարտիրոս", sex: "M", isHead: true, birthYear: 1806, deathYear: 1885, deceased: true, fatherId: null, motherId: null, parentId: null, clan: null, unions: [] },
    { id: "M-0002", firstName: "Ստեփան", lastName: "", name: "Ստեփան", sex: "M", birthYear: 1837, deathYear: 1910, deceased: true, fatherId: "M-0001", motherId: null, parentId: "M-0001", clan: null, unions: [] },
    { id: "M-0003", firstName: "Հովսեփ", lastName: "", name: "Հովսեփ", sex: "M", birthYear: 1844, deathYear: 1920, deceased: true, fatherId: "M-0001", motherId: null, parentId: "M-0001", clan: null, unions: [] },
    { id: "M-0004", firstName: "Անահիտ", lastName: "", name: "Անահիտ", sex: "F", birthYear: 1842, deathYear: 1915, deceased: true, fatherId: "M-0001", motherId: null, parentId: "M-0001", clan: null, unions: [] },
    { id: "M-0005", firstName: "Գրիգոր", lastName: "", name: "Գրիգոր", sex: "M", birthYear: 1865, deathYear: 1940, deceased: true, fatherId: "M-0002", motherId: null, parentId: "M-0002", clan: null, unions: [] },
    { id: "M-0006", firstName: "Լիլիթ", lastName: "Հակոբյան", name: "Լիլիթ Հակոբյան", sex: "F", birthYear: 1870, deathYear: 1945, deceased: true, isSpouseCard: true, fatherId: null, motherId: null, parentId: null, clan: null, unions: [] },
    { id: "M-0007", firstName: "Արամ", lastName: "Կարապետյան", name: "Արամ Կարապետյան", sex: "M", birthYear: 1895, deathYear: 1970, deceased: true, fatherId: "M-0005", motherId: "M-0006", parentId: "M-0005", clan: null, unions: [] },
    { id: "M-0008", firstName: "Անի", lastName: "", name: "Անի", sex: "F", birthYear: 1898, deathYear: 1980, deceased: true, fatherId: "M-0005", motherId: "M-0006", parentId: "M-0005", clan: null, unions: [] },
    { id: "M-0009", firstName: "Վազգեն", lastName: "", name: "Վազգեն", sex: "M", birthYear: 1922, fatherId: "M-0007", motherId: null, parentId: "M-0007", clan: null, unions: [] },
    { id: "M-0010", firstName: "Աշոտ", lastName: "", name: "Աշոտ", sex: "M", birthYear: 1872, deathYear: 1950, deceased: true, fatherId: "M-0003", motherId: null, parentId: "M-0003", clan: null, unions: [] },
    { id: "M-0011", firstName: "Կարինե", lastName: "", name: "Կարինե", sex: "F", birthYear: 1899, fatherId: "M-0010", motherId: null, parentId: "M-0010", clan: null, unions: [] },
  ];
  K.addUnionSymmetrical(people, "M-0005", "M-0006", { status: "married", startYear: 1890 });
  return people;
}

test("surnameFromName generates accurate Armenian and Latin -յան surnames without double յ", () => {
  assert.equal(K.surnameFromName("Ստեփան"), "Ստեփանյան");
  assert.equal(K.surnameFromName("Հովսեփ"), "Հովսեփյան");
  assert.equal(K.surnameFromName("Առաքել"), "Առաքելյան");
  assert.equal(K.surnameFromName("Թովմաս"), "Թովմասյան");
  assert.equal(K.surnameFromName("Ղևոնդ"), "Ղևոնդյան");
  assert.equal(K.surnameFromName("Վարդան"), "Վարդանյան");
  assert.equal(K.surnameFromName("Կարո"), "Կարոյան");
  assert.equal(K.surnameFromName("Արա"), "Արայան");
  assert.equal(K.surnameFromName("Անի"), "Անյան");
  assert.equal(K.surnameFromName("Սերգեյ"), "Սերգեյան");
  assert.equal(K.surnameFromName("Սոֆյա"), "Սոֆյան");
  assert.equal(K.surnameFromName("Stepan"), "Stepanyan");
  assert.equal(K.surnameFromName("Ali"), "Alyan");
  assert.equal(K.surnameFromName("Alya"), "Alyan");
  assert.equal(K.surnameFromName(""), "");
});

test("ensureSonLineages detects patriarch, creates lineages for sons only, and keeps clan independent of surname", () => {
  const people = makeFixtureTree();
  const res = K.ensureSonLineages(people, [], null);

  assert.equal(res.patriarch?.id, "M-0001");
  assert.equal(res.createdCount, 2); // Stepan & Hovsep (NOT daughter Anahit!)
  assert.equal(res.branches.length, 2);
  const clans = res.branches.map((b) => b.clan).sort();
  assert.deepEqual(clans, ["branch-M-0002", "branch-M-0003"]);
  assert.notEqual(res.branches[0].color, res.branches[1].color);

  // Idempotent on second run
  const res2 = K.ensureSonLineages(res.people, res.branches, "M-0001");
  assert.equal(res2.createdCount, 0);
  assert.equal(res2.branches.length, 2);

  // Surnames were NOT modified when creating lineages
  const byId = Object.fromEntries(res.people.map((p) => [p.id, p]));
  assert.equal(byId["M-0002"].lastName, "");
  assert.equal(byId["M-0003"].lastName, "");
  assert.equal(byId["M-0004"].clan, null); // daughter stayed independent
  assert.equal(byId["M-0005"].clan, "branch-M-0002");
  assert.equal(byId["M-0009"].clan, "branch-M-0002");
  assert.equal(byId["M-0010"].clan, "branch-M-0003");
});

test("applyLineageSurnames generates -յան surnames, propagates across descendants, protects manual overrides, and persists flags", () => {
  const raw = makeFixtureTree();
  const lined = K.ensureSonLineages(raw, [], "M-0001");

  // Dry run does not mutate original people
  const preview = K.applyLineageSurnames(lined.people, lined.branches, "M-0001", {
    generateFromName: true,
    dryRun: true,
  });
  assert.ok(preview.changedCount >= 5);
  assert.equal(lined.people.find((p) => p.id === "M-0002").lastName, "");

  // Real apply
  const applied = K.applyLineageSurnames(lined.people, lined.branches, "M-0001", {
    generateFromName: true,
  });
  const byId = Object.fromEntries(applied.people.map((p) => [p.id, p]));

  assert.equal(byId["M-0002"].lastName, "Ստեփանյան");
  assert.equal(byId["M-0002"].autoFromLineage, true);
  assert.equal(byId["M-0005"].lastName, "Ստեփանյան");
  assert.equal(byId["M-0008"].lastName, "Ստեփանյան"); // daughter inherits from Stepan line
  assert.equal(byId["M-0006"].lastName, "Հակոբյան"); // spouse untouched!
  assert.equal(byId["M-0007"].lastName, "Կարապետյան"); // manual override preserved!
  assert.equal(byId["M-0009"].lastName, "Կարապետյան"); // grandson inherits manual override!
  assert.equal(byId["M-0003"].lastName, "Հովսեփյան");
  assert.equal(byId["M-0010"].lastName, "Հովսեփյան");
  assert.equal(byId["M-0011"].lastName, "Հովսեփյան");

  // Verify flags survive DB normalization cleanly (backward compatible!)
  const norm = validateAndNormalizeTree(applied.people, lined.branches, [], "M-0001");
  const nStep = norm.people.find((p) => p.id === "M-0002");
  const nAram = norm.people.find((p) => p.id === "M-0007");
  assert.equal(nStep.autoLastName, true);
  assert.equal(nStep.autoFromLineage, true);
  assert.equal(nAram.lastName, "Կարապետյան");
  assert.equal(nAram.autoLastName, undefined); // manual!

  // Re-running fillSurnames keeps lineage root surname even when patriarch has empty lastName!
  K.fillSurnames(norm.people);
  assert.equal(norm.people.find((p) => p.id === "M-0002").lastName, "Ստեփանյան");
  assert.equal(norm.people.find((p) => p.id === "M-0008").lastName, "Ստեփանյան");
  assert.equal(norm.people.find((p) => p.id === "M-0007").lastName, "Կարապետյան");
  assert.equal(norm.people.find((p) => p.id === "M-0009").lastName, "Կարապետյան");

  // Independence: renaming lineage does NOT touch any surname!
  lined.branches[0].name = "Ստեփանենք";
  const norm2 = validateAndNormalizeTree(norm.people, lined.branches, [], "M-0001");
  assert.equal(norm2.branches.find((b) => b.clan === "branch-M-0002").name, "Ստեփանենք");
  assert.equal(norm2.people.find((p) => p.id === "M-0002").lastName, "Ստեփանյան");
});

test("filterPeopleByLineage and computeLineageStats isolate one lineage cleanly with exact counts", () => {
  const { people, branches } = K.ensureSonLineages(makeFixtureTree(), [], "M-0001");
  K.applyLineageSurnames(people, branches, "M-0001", { generateFromName: true });

  const scoped = K.filterPeopleByLineage(people, branches, "M-0001", "branch-M-0002");
  assert.ok(scoped);
  assert.equal(scoped.rootId, "M-0002");
  assert.equal(scoped.people.length, 6); // M-0002, M-0005, M-0006(spouse), M-0007, M-0008, M-0009
  assert.equal(scoped.people.some((p) => p.id === "M-0001"), false); // patriarch excluded
  assert.equal(scoped.people.some((p) => p.id === "M-0003"), false); // Hovsep excluded

  const ls = K.computeLineageStats(people, branches, "M-0001", "branch-M-0002");
  // Married-in wife M-0006 stays in scoped.people/tree data, but is excluded from list/stats headcounts.
  assert.equal(ls.total, 5);
  assert.equal(ls.excludedWives, 1);
  assert.equal(ls.male, 4);
  assert.equal(ls.female, 1); // Bloodline daughter M-0008 stays counted!
  assert.equal(ls.generationsCount, 4);
  assert.ok(ls.surnames.some((s) => s.surname === "Ստեփանյան" && s.count === 3));
  assert.ok(ls.surnames.some((s) => s.surname === "Կարապետյան" && s.count === 2));

  // Married bloodline daughter stays counted; unflagged wife (union only, no parents) is excluded.
  const extra = makeFixtureTree();
  extra.push(
    { id: "M-0012", firstName: "Մարիամ", lastName: "Պետրոսյան", name: "Մարիամ Պետրոսյան", sex: "F", fatherId: null, motherId: null, parentId: null, clan: null, unions: [] },
    { id: "M-0013", firstName: "Սարգիս", lastName: "Գրիգորյան", name: "Սարգիս Գրիգորյան", sex: "M", isSpouseCard: true, fatherId: null, motherId: null, parentId: null, clan: null, unions: [] },
  );
  K.addUnionSymmetrical(extra, "M-0009", "M-0012", { status: "married" });
  K.addUnionSymmetrical(extra, "M-0008", "M-0013", { status: "married" }); // daughter M-0008 marries
  const eStats = K.computeTreeStats(extra, branches, "M-0001");
  assert.equal(eStats.excludedWives, 2); // M-0006 + M-0012
  assert.equal(eStats.total, extra.length - 2);
  const stepBranch = eStats.branches.find((b) => b.key === "branch-M-0002");
  assert.ok(stepBranch);
  assert.equal(stepBranch.female, 1); // daughter M-0008 still counted, wives M-0006 & M-0012 excluded
  assert.equal(eStats.graph.byId.has("M-0006"), true);
  assert.equal(eStats.graph.byId.has("M-0012"), true);
});

test("scoped share links enforce zero-leak GET projection and safe isolated POST merges", async () => {
  const settings = new Map();
  const db = async (action, { key, value, id }) => {
    if (action === "push.get_setting") return { value: settings.get(key) ?? null };
    if (action === "push.set_setting") { settings.set(key, value); return { ok: true }; }
    if (action === "genealogy.find_user_by_id") {
      return { user: id === "42" ? { id: "42", username: "sipan", full_name: "Սիփան", disabled: 0 } : null };
    }
    throw new Error(action);
  };

  const { people, branches } = K.ensureSonLineages(makeFixtureTree(), [], "M-0001");
  const scopeInfo = resolveLineageScope(people, branches, "branch-M-0002");
  assert.ok(scopeInfo);
  assert.equal(scopeInfo.founderId, "M-0002");

  const created = await manageShareLinks(db, "42", {
    action: "create",
    label: "Ստեփանենք",
    mode: "edit",
    days: 30,
    scopeClan: scopeInfo.scopeClan,
    scopeName: scopeInfo.scopeName,
  });
  const auth = await authorizeShareLink(db, `Bearer ${created.token}`);
  assert.equal(auth?.scopeClan, "branch-M-0002");
  assert.equal(auth?.scopeName, "Ստեփան");

  // GET projection MUST contain ZERO members of other lineages or patriarch IDs!
  const view = scopeTreeToClan(people, branches, "branch-M-0002");
  assert.ok(view);
  assert.equal(view.rootId, "M-0002");
  assert.equal(view.people.length, 6);
  const viewFounder = view.people.find((p) => p.id === "M-0002");
  assert.equal(viewFounder.fatherId, null); // stripped so private ancestor ID does not leak
  assert.equal(viewFounder.parentId, null);
  assert.equal(view.people.some((p) => p.id === "M-0003"), false);
  assert.equal(view.branches.length, 1);

  // POST edit inside scope: rename M-0008 and add new child M-0099 under M-0009
  const edited = JSON.parse(JSON.stringify(view.people));
  edited.find((p) => p.id === "M-0008").note = "Ստուգված է";
  edited.push({
    id: "M-0099",
    firstName: "Նարեկ",
    lastName: "Կարապետյան",
    name: "Նարեկ Կարապետյան",
    sex: "M",
    fatherId: "M-0009",
    birthYear: 1955,
    clan: "branch-M-0003", // malicious clan spoof -> server overrides to branch-M-0002!
  });
  const merged = mergeScopedTreeEdit(people, branches, edited, view.branches, "branch-M-0002", {
    normalizeTree: (p, b, u, r) => validateAndNormalizeTree(p, b, u, r),
  });
  assert.equal(merged.ok, true);
  assert.equal(merged.people.length, people.length + 1);
  // Founder's real link to patriarch MUST be restored!
  assert.equal(merged.people.find((p) => p.id === "M-0002").fatherId, "M-0001");
  // Other lineage member M-0003 / M-0010 completely untouched!
  assert.equal(merged.people.find((p) => p.id === "M-0003").fatherId, "M-0001");
  assert.equal(merged.people.find((p) => p.id === "M-0010").name, "Աշոտ");
  // New record forced into scoped clan!
  assert.equal(merged.people.find((p) => p.id === "M-0099").clan, "branch-M-0002");
  assert.equal(merged.people.find((p) => p.id === "M-0008").note, "Ստուգված է");

  // Reject tampering with someone outside scope (M-0003)
  const tamperOther = [...view.people, { id: "M-0003", name: "HACKED", sex: "M" }];
  const badOther = mergeScopedTreeEdit(people, branches, tamperOther, view.branches, "branch-M-0002");
  assert.equal(badOther.ok, false);
  assert.equal(badOther.status, 403);

  // Reject deleting the lineage founder
  const dropFounder = view.people.filter((p) => p.id !== "M-0002");
  const badDrop = mergeScopedTreeEdit(people, branches, dropFounder, view.branches, "branch-M-0002");
  assert.equal(badDrop.ok, false);
  assert.equal(badDrop.status, 403);
});

test("backward compatibility with 500-person RoyalArm GEN fixture (read-only)", (t) => {
  const fixturePath = "E:\\WEB Stile\\royalarm-gen-fixed-2026-12-27.json";
  if (!fs.existsSync(fixturePath)) {
    t.skip("500-person fixture not present on this machine");
    return;
  }
  const raw = JSON.parse(fs.readFileSync(fixturePath, "utf8"));
  const peopleSrc = raw?.data?.people || raw?.people || [];
  const branchesSrc = raw?.data?.branches || raw?.branches || [];
  assert.ok(peopleSrc.length >= 490, `Expected ~500 people, got ${peopleSrc.length}`);

  const copy = JSON.parse(JSON.stringify(peopleSrc));
  const manualCountBefore = copy.filter((p) => K.splitLegacyName(p).lastName && p.autoLastName !== true).length;
  const lined = K.ensureSonLineages(copy, JSON.parse(JSON.stringify(branchesSrc)), raw?.data?.rootId || null);

  assert.ok(lined.patriarch, "Patriarch must be detected");
  assert.ok(lined.branches.length >= 6, `Expected son lineages created, got ${lined.branches.length}`);

  const manualCountAfter = lined.people.filter((p) => K.splitLegacyName(p).lastName && p.autoLastName !== true).length;
  assert.equal(manualCountAfter, manualCountBefore, "No manual surnames may ever be overwritten");

  const stats = K.computeTreeStats(lined.people, lined.branches, lined.patriarch.id);
  assert.equal(stats.total, peopleSrc.length);
  const firstBranch = stats.branches[0];
  const scoped = K.filterPeopleByLineage(lined.people, lined.branches, lined.patriarch.id, firstBranch.key);
  assert.ok(scoped && scoped.people.length > 0 && scoped.people.length < stats.total);

  const norm = validateAndNormalizeTree(lined.people, lined.branches, [], lined.patriarch.id);
  assert.equal(norm.people.length, peopleSrc.length);
});
