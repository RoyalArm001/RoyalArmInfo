import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { isValidPartialDate, validateAndNormalizeTree, validateTreeDatesAndLinks } from "../lib/gen-tree.ts";

const require = createRequire(import.meta.url);
const K = require("../public/gen/assets/js/core/kinship.js");

test("partial & leap-year date validation matches across backend and frontend", () => {
  const fixedToday = new Date("2026-12-27T12:00:00Z");

  // Calendar & leap year rules
  assert.equal(isValidPartialDate("1960"), true);
  assert.equal(isValidPartialDate("1960-05"), true);
  assert.equal(isValidPartialDate("2024-02-29"), true);
  assert.equal(isValidPartialDate("2023-02-29"), false);
  assert.equal(isValidPartialDate("2000-02-29"), true);
  assert.equal(isValidPartialDate("1900-02-29"), false);
  assert.equal(isValidPartialDate("1960-13"), false);
  assert.equal(isValidPartialDate("1960-04-31"), false);
  assert.equal(K.isValidPartialDate("2024-02-29"), true);
  assert.equal(K.isValidPartialDate("2023-02-29"), false);

  // Contradicting birthYear vs birthDate rejected
  assert.equal(
    validateTreeDatesAndLinks([{ id: "M-1", name: "Ա", birthYear: 1965, birthDate: "1960-05-12" }], fixedToday).ok,
    false,
  );
  assert.equal(
    K.validatePersonDates({ birthYear: 1965, birthDate: "1960-05-12" }, fixedToday).ok,
    false,
  );

  // Future dates rejected
  assert.equal(
    validateTreeDatesAndLinks([{ id: "M-1", name: "Ա", birthDate: "2027-01-01" }], fixedToday).ok,
    false,
  );
  assert.equal(
    K.validatePersonDates({ deathDate: "2030-06" }, fixedToday).ok,
    false,
  );

  // Death before birth rejected
  assert.equal(
    validateTreeDatesAndLinks([{ id: "M-1", name: "Ա", birthDate: "1980-06", deathDate: "1980-05" }], fixedToday).ok,
    false,
  );
  assert.equal(
    K.validatePersonDates({ birthDate: "1980-06", deathDate: "1980-05" }, fixedToday).ok,
    false,
  );

  // Child born before parent rejected (1940 child for 1960 father)
  assert.equal(
    validateTreeDatesAndLinks([
      { id: "M-1", name: "Հայր", sex: "M", birthYear: 1960 },
      { id: "M-2", name: "Երեխա", fatherId: "M-1", birthYear: 1940 },
    ], fixedToday).ok,
    false,
  );
  assert.equal(
    K.validateParentChildDates({ birthYear: 1960 }, { birthYear: 1940 }, "father").ok,
    false,
  );

  // Partial dates allowed & accurate
  assert.equal(
    validateTreeDatesAndLinks([{ id: "M-1", name: "Պատմական", birthDate: "1960-05", birthYear: 1960 }], fixedToday).ok,
    true,
  );
  const age = K.calcAge({ birthDate: "1960-05", birthYear: 1960 }, fixedToday);
  assert.equal(age.years, 66);
  assert.equal(age.approximate, true);
});

test("validateAndNormalizeTree preserves partial dates, full document metadata, branch flags, and single rootId", () => {
  const res = validateAndNormalizeTree(
    [
      {
        id: "M-1",
        name: "Հայր",
        sex: "M",
        birthDate: "1960-05",
        birthYear: 1960,
        spouse: "Հին Կին",
        documents: [{ id: "DOC-42", title: "Անձնագիր", url: "", docType: "image", note: "original" }],
      },
      { id: "M-2", name: "Արամ Դանիելյան", sex: "M", fatherId: "M-1", clan: "branch-M-2" },
      { id: "M-3", name: "Արամ Դանիելյան", sex: "M", fatherId: "M-1", clan: "branch-M-3" },
    ],
    [
      { clan: "branch-M-2", name: "Առաջին ճյուղ", color: "#55C9A5", founderId: "M-2", customName: true, autoCreated: true },
      { clan: "branch-M-3", name: "Արամ Դանիելյան", color: "#38BDF8", founderId: "M-3", autoCreated: true },
    ],
    [],
    "M-2",
  );
  assert.equal(res.rootId, "M-2");
  assert.equal(res.people.find((p) => p.id === "M-1").birthDate, "1960-05");
  assert.deepEqual(res.people.find((p) => p.id === "M-1").documents, [
    { id: "DOC-42", title: "Անձնագիր", url: "", docType: "image", note: "original" },
  ]);
  assert.equal(res.people.find((p) => p.id === "M-1").spouse, "Հին Կին");
  assert.equal(res.people.find((p) => p.id === "M-2").isHead, true);
  assert.equal(res.people.find((p) => p.id === "M-1").isHead, false);
  assert.equal(res.branches.length, 2);
  assert.equal(res.branches[0].customName, true);
  assert.equal(res.branches[0].autoCreated, true);
  assert.equal(res.branches[0].founderId, "M-2");
});

test("syncSpouseLegacyString preserves legacy free-text spouse when person has no structured unions", () => {
  const people = [
    { id: "M-1", name: "Հայր", spouse: "Մարիամ Հակոբյան", unions: [] },
    { id: "M-2", name: "Երեխա", fatherId: "M-1", unions: [] },
  ];
  K.syncSpouseLegacyString(people, people[0]);
  assert.equal(people[0].spouse, "Մարիամ Հակոբյան");

  // Force clear works only when explicitly requested
  K.syncSpouseLegacyString(people, people[0], { forceClear: true });
  assert.equal(people[0].spouse, "");
});

test("pickPatriarch respects persisted isHead flag and three marriages stay unique & symmetric", () => {
  const people = [
    { id: "M-1", name: "Պապ", sex: "M", birthYear: 1900, unions: [] },
    { id: "M-2", name: "Կին 1", sex: "F", isSpouseCard: true, unions: [] },
    { id: "M-3", name: "Կին 2", sex: "F", isSpouseCard: true, unions: [] },
    { id: "M-4", name: "Կին 3", sex: "F", isSpouseCard: true, unions: [] },
    { id: "M-5", name: "Որդի", sex: "M", fatherId: "M-1", birthYear: 1930, isHead: true, unions: [] },
  ];
  K.addUnionSymmetrical(people, "M-1", "M-2", { status: "widowed", startYear: 1922, endYear: 1935 });
  K.addUnionSymmetrical(people, "M-1", "M-3", { status: "divorced", startYear: 1937, endYear: 1945 });
  K.addUnionSymmetrical(people, "M-1", "M-4", { status: "married", startYear: 1947 });

  const graph = K.buildGraph(people);
  assert.equal(graph.canonicalUnions.length, 3);
  assert.equal(K.pickPatriarch(graph, null).id, "M-5");
});
