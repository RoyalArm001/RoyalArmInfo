import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { validateAndNormalizeTree } from "../lib/gen-tree.ts";

const require = createRequire(import.meta.url);
const K = require("../public/gen/assets/js/core/kinship.js");

test("surnames follow ancestors across unsorted generations and respect manual overrides", () => {
  const people = [
    { id: "daughter", name: "Անի", fatherId: "son" },
    { id: "son", name: "Ստեփան", fatherId: "root", motherId: "wife", sex: "M" },
    { id: "root", name: "Յուրիկ Դանիելյան", sex: "M" },
    { id: "wife", name: "Լիլիթ", sex: "F", unions: [{ partnerId: "root" }] },
    { id: "other", name: "Գոռ Հայկյան", fatherId: "root" },
    { id: "legacy", name: "Հայկ", parentId: "other" },
    { id: "grandchild", name: "Եվա", motherId: "daughter" },
  ];
  K.fillSurnames(people);
  assert.equal(people[0].name, "Անի Դանիելյան");
  assert.equal(people[1].name, "Ստեփան Դանիելյան");
  assert.equal(people[3].name, "Լիլիթ");
  assert.equal(people[5].name, "Հայկ Հայկյան");
  assert.equal(people[6].lastName, "Դանիելյան");
  const saved = validateAndNormalizeTree(people, [], [], "root").people;
  const person = id => saved.find(p => p.id === id);
  Object.assign(person("root"), {firstName: "Յուրիկ", lastName: "Պետրոսյան", name: "Յուրիկ Պետրոսյան"});
  K.fillSurnames(saved);
  assert.equal(person("daughter").name, "Անի Պետրոսյան");
  assert.equal(person("other").name, "Գոռ Հայկյան");
});

test("patronymics follow the father for sons and daughters while manual spellings survive edits", () => {
  const people = [
    { id: "f", name: "Ստեփան Դանիելյան", sex: "M" },
    { id: "m", name: "Անի", sex: "F" },
    { id: "s", name: "Սիմոն Դանիելյան", fatherId: "f", sex: "M" },
    { id: "d", name: "Եվա", fatherId: "f", sex: "F" },
    { id: "e", name: "Գոռ", fatherId: "f", patronymic: "Ստեփանոսի" },
    { id: "u", name: "Նարե", parentId: "m" },
  ];
  K.fillPatronymics(people);
  assert.equal(people[2].patronymic, "Ստեփանի");
  assert.equal(people[3].patronymic, "Ստեփանի");
  assert.equal(people[5].patronymic, undefined);
  assert.equal(K.splitLegacyName(people[2]).firstName, "Սիմոն");
  const saved = validateAndNormalizeTree(people, []).people;
  saved[0].name = "Արա Դանիելյան";
  K.fillPatronymics(saved);
  assert.equal(saved[2].patronymic, "Արայի");
  assert.equal(saved[3].patronymic, "Արայի");
  assert.equal(saved[4].patronymic, "Ստեփանոսի");
  saved[2].fatherId = saved[2].parentId = null;
  K.fillPatronymics(saved);
  assert.equal(saved[2].patronymic, "");
});

export function buildFiveGenTree56() {
  const people = [];
  const branches = [
    { clan: "aram", name: "Արամյան", color: "#55C9A5" },
    { clan: "hayk", name: "Հայկյան", color: "#38BDF8" },
    { clan: "anahit", name: "Անահիտի ճյուղ", color: "#A78BFA" },
  ];

  const add = (obj) => {
    people.push({
      id: obj.id,
      firstName: obj.firstName,
      lastName: obj.lastName || "Դանիելյան",
      patronymic: obj.patronymic || "",
      name: `${obj.firstName} ${obj.lastName || "Դանիելյան"}`.trim(),
      sex: obj.sex,
      gender: obj.sex.toLowerCase(),
      fatherId: obj.fatherId || null,
      motherId: obj.motherId || null,
      parentId: obj.fatherId || obj.motherId || null,
      clan: obj.clan || null,
      birthYear: obj.birthYear ?? null,
      birthDate: obj.birthDate || "",
      deathYear: obj.deathYear ?? null,
      deceased: Boolean(obj.deathYear) || Boolean(obj.deceased),
      birthPlace: obj.birthPlace || "Երևան",
      residence: obj.residence || "Երևան",
      occupation: obj.occupation || "",
      isSpouseCard: Boolean(obj.isSpouseCard),
      unions: [],
    });
  };

  // Generation 1: Patriarch (married twice!) + 2 wives = 3
  add({ id: "M-0001", firstName: "Մարտիրոս", sex: "M", birthYear: 1915, deathYear: 1998, birthPlace: "Ջերմուկ", occupation: "Դարբին" });
  add({ id: "M-0002", firstName: "Անահիտ", lastName: "Հակոբյան", sex: "F", birthYear: 1918, deathYear: 1972, isSpouseCard: true });
  add({ id: "M-0003", firstName: "Սիրանուշ", lastName: "Պետրոսյան", sex: "F", birthYear: 1928, deathYear: 2010, isSpouseCard: true });
  K.addUnionSymmetrical(people, "M-0001", "M-0002", { status: "widowed", startYear: 1936, endYear: 1972, place: "Ջերմուկ" });
  K.addUnionSymmetrical(people, "M-0001", "M-0003", { status: "married", startYear: 1974, place: "Երևան" });

  // Generation 2: 3 primary branch founders (2 sons, 1 daughter) + spouses = 6 (total 9)
  add({ id: "M-0004", firstName: "Արամ", patronymic: "Մարտիրոսի", sex: "M", fatherId: "M-0001", motherId: "M-0002", clan: "aram", birthYear: 1938, deathYear: 2018 });
  add({ id: "M-0005", firstName: "Նունե", lastName: "Սարգսյան", sex: "F", clan: "aram", birthYear: 1940, isSpouseCard: true });
  K.addUnionSymmetrical(people, "M-0004", "M-0005", { status: "widowed", startYear: 1960 });

  add({ id: "M-0006", firstName: "Հայկ", patronymic: "Մարտիրոսի", sex: "M", fatherId: "M-0001", motherId: "M-0002", clan: "hayk", birthYear: 1942 });
  add({ id: "M-0007", firstName: "Մարիամ", lastName: "Գևորգյան", sex: "F", clan: "hayk", birthYear: 1945, isSpouseCard: true });
  K.addUnionSymmetrical(people, "M-0006", "M-0007", { status: "married", startYear: 1965 });

  add({ id: "M-0008", firstName: "Անահիտ", patronymic: "Մարտիրոսի", sex: "F", fatherId: "M-0001", motherId: "M-0003", clan: "anahit", birthYear: 1950 });
  add({ id: "M-0009", firstName: "Վարդան", lastName: "Մելքոնյան", sex: "M", clan: "anahit", birthYear: 1948, isSpouseCard: true });
  K.addUnionSymmetrical(people, "M-0008", "M-0009", { status: "married", startYear: 1972 });

  // Generation 3: 10 grandchildren + 5 spouses = 15 (total 24)
  let seq = 10;
  const nid = () => "M-" + String(seq++).padStart(4, "0");
  const g3 = [];
  const specG3 = [
    { fn: "Գոռ", sex: "M", f: "M-0004", m: "M-0005", c: "aram", by: 1962, sp: { fn: "Լուսինե", sx: "F", by: 1964 } },
    { fn: "Անի", sex: "F", f: "M-0004", m: "M-0005", c: "aram", by: 1964, sp: { fn: "Տիգրան", sx: "M", by: 1962 } },
    { fn: "Սևակ", sex: "M", f: "M-0004", m: "M-0005", c: "aram", by: 1968 },
    { fn: "Արմենուհի", sex: "F", f: "M-0004", m: "M-0005", c: "aram", by: 1971 },
    { fn: "Աշոտ", sex: "M", f: "M-0006", m: "M-0007", c: "hayk", by: 1967, sp: { fn: "Գայանե", sx: "F", by: 1969 } },
    { fn: "Դավիթ", sex: "M", f: "M-0006", m: "M-0007", c: "hayk", by: 1970, sp: { fn: "Էլեն", sx: "F", by: 1972 } },
    { fn: "Կարինե", sex: "F", f: "M-0006", m: "M-0007", c: "hayk", by: 1974 },
    { fn: "Սամվել", sex: "M", f: "M-0009", m: "M-0008", c: "anahit", by: 1974, ln: "Մելքոնյան", sp: { fn: "Արփի", sx: "F", by: 1976 } },
    { fn: "Լիլիթ", sex: "F", f: "M-0009", m: "M-0008", c: "anahit", by: 1978, ln: "Մելքոնյան" },
    { fn: "Արսեն", sex: "M", f: "M-0009", m: "M-0008", c: "anahit", by: 1981, ln: "Մելքոնյան" },
  ];
  for (const s of specG3) {
    const id = nid();
    add({ id, firstName: s.fn, lastName: s.ln || "Դանիելյան", sex: s.sex, fatherId: s.f, motherId: s.m, clan: s.c, birthYear: s.by });
    let spId = null;
    if (s.sp) {
      spId = nid();
      add({ id: spId, firstName: s.sp.fn, lastName: "Հարությունյան", sex: s.sp.sx, clan: s.c, birthYear: s.sp.by, isSpouseCard: true });
      K.addUnionSymmetrical(people, id, spId, { status: "married", startYear: s.by + 23 });
    }
    g3.push({ id, spId, ...s });
  }

  // Generation 4: 18 great-grandchildren + 2 spouses = 20 (total 44)
  const g4 = [];
  for (let i = 0; i < 18; i++) {
    const parent = g3[i % g3.length];
    const isMale = i % 2 === 0;
    const id = nid();
    const fId = parent.sex === "M" ? parent.id : (parent.spId || null);
    const mId = parent.sex === "F" ? parent.id : (parent.spId || null);
    add({
      id,
      firstName: isMale ? `Նարեկ${i + 1}` : `Միլա${i + 1}`,
      lastName: parent.ln || "Դանիելյան",
      sex: isMale ? "M" : "F",
      fatherId: fId,
      motherId: mId,
      clan: parent.c,
      birthYear: 1988 + i,
    });
    let spId = null;
    if (i < 2) {
      spId = nid();
      add({ id: spId, firstName: `Ալիս${i + 1}`, lastName: "Ղազարյան", sex: isMale ? "F" : "M", clan: parent.c, birthYear: 1990 + i, isSpouseCard: true });
      K.addUnionSymmetrical(people, id, spId, { status: "married", startYear: 2014 + i });
    }
    g4.push({ id, spId, sex: isMale ? "M" : "F", c: parent.c, by: 1988 + i });
  }

  // Generation 5: 12 great-great-grandchildren (total 56 people!)
  for (let i = 0; i < 12; i++) {
    const parent = g4[i % 6];
    const isMale = i % 2 === 0;
    const id = nid();
    const fId = parent.sex === "M" ? parent.id : (parent.spId || null);
    const mId = parent.sex === "F" ? parent.id : (parent.spId || null);
    add({
      id,
      firstName: isMale ? `Հրանտ${i + 1}` : `Սոֆի${i + 1}`,
      sex: isMale ? "M" : "F",
      fatherId: fId,
      motherId: mId,
      clan: parent.c,
      birthYear: 2014 + i,
      birthDate: `${2014 + i}-05-12`,
    });
  }

  return { people, branches };
}

test("5-generation 56-person tree computes accurate generations, descendants, branches (incl. women), and ages without double counting", () => {
  const { people, branches } = buildFiveGenTree56();
  assert.equal(people.length, 56);

  const normalized = validateAndNormalizeTree(people, branches);
  assert.equal(normalized.people.length, 56);
  assert.equal(normalized.unions.length, 12); // 2 + 3 + 5 + 2 unique marriages, deduplicated!

  const stats = K.computeTreeStats(normalized.people, normalized.branches, "M-0001");
  // 56 people in DB minus 9 married-in wives (excluded from list/stats headcounts) = 47.
  assert.equal(stats.total, 47);
  assert.equal(stats.excludedWives, 9);
  assert.equal(stats.generationsCount, 5);
  assert.equal(stats.patriarchId, "M-0001");
  assert.equal(stats.branchCount, 3);
  assert.equal(stats.unionsCount, 12);

  // Patriarch direct children = 3 (2 sons: Aram & Hayk, 1 daughter: Anahit)
  const patDesc = K.computeDescendantStats("M-0001", stats.graph);
  assert.equal(patDesc.sons, 2);
  assert.equal(patDesc.daughters, 1);
  assert.equal(patDesc.childrenTotal, 3);
  assert.equal(patDesc.grandchildren, 10); // NEVER double-counted via father & mother!
  assert.equal(patDesc.greatGrandchildren, 18); // NEVER double-counted via father & mother!
  // Total blood descendants = 3 + 10 + 18 + 12 = 43 (spouses are NOT descendants!)
  assert.equal(patDesc.totalDescendants, 43);

  // Both men AND bloodline women counted in branch stats; married-in wives excluded!
  const sumBranchTotals = stats.branches.reduce((a, b) => a + b.total, 0);
  const sumBranchFemales = stats.branches.reduce((a, b) => a + b.female, 0);
  assert.equal(sumBranchTotals, 46); // 47 counted minus Patriarch = 46 (2 patriarch wives + 7 branch wives excluded)
  assert.ok(sumBranchFemales > 15, `Expected bloodline women counted in branches, got ${sumBranchFemales}`);

  // Male + Female + Unknown === Total
  assert.equal(stats.male + stats.female + stats.unknownGender, stats.total);
  assert.equal(stats.alive + stats.deceased, stats.total);

  // Age, oldest living, youngest, average lifespan (M-0005 is a married-in wife, excluded)
  assert.equal(stats.oldestLiving.person.id, "M-0006");
  assert.equal(stats.youngestPerson.birthYear, 2025); // 2014 + 11
  assert.ok(stats.averageAge > 0 && stats.averageAge < 100);
  assert.ok(stats.averageLifespan > 50 && stats.averageLifespan < 100);
  assert.equal(stats.largestBranch.key, "aram");

  // Spouses inherit their partner's generation
  assert.equal(stats.generations.get("M-0001"), 1);
  assert.equal(stats.generations.get("M-0002"), 1);
  assert.equal(stats.generations.get("M-0003"), 1);
  assert.equal(stats.generations.get("M-0004"), 2);
  assert.equal(stats.generations.get("M-0005"), 2);
});

test("validateAndNormalizeTree preserves ambiguous legacy parentId and enforces father/mother gender rules", () => {
  const { people, unions } = validateAndNormalizeTree(
    [
      { id: "1", name: "Legacy Parent", parentId: null }, // unknown sex
      { id: "2", name: "Legacy Child", parentId: "1" }, // ambiguous parentId ONLY
      { id: "3", name: "Mother", sex: "F", birthYear: 1970 },
      { id: "4", name: "Father", sex: "M", birthYear: 1968 },
      { id: "5", name: "Wrong Father Role", fatherId: "3", motherId: "4" }, // female as father, male as mother -> BOTH rejected!
      { id: "6", name: "Proper Child", fatherId: "4", motherId: "3", birthYear: 1995 },
      { id: "7", name: "No Birth Year", sex: "F" },
    ],
    [],
    [
      { partnerA: "3", partnerB: "4", status: "married", startYear: 1992 },
      { partnerA: "4", partnerB: "3", status: "married", startYear: 1992 }, // duplicate reversed pair!
      { partnerA: "3", partnerB: "3", status: "married" }, // self-marriage!
    ],
  );

  const byId = Object.fromEntries(people.map((p) => [p.id, p]));
  // Ambiguous legacy parent MUST stay in parentId, NEVER auto-assigned to fatherId or motherId!
  assert.equal(byId["2"].parentId, "1");
  assert.equal(byId["2"].fatherId, null);
  assert.equal(byId["2"].motherId, null);

  // Female cannot be fatherId, male cannot be motherId!
  assert.equal(byId["5"].fatherId, null);
  assert.equal(byId["5"].motherId, null);

  // Proper child keeps both fatherId and motherId distinctly
  assert.equal(byId["6"].fatherId, "4");
  assert.equal(byId["6"].motherId, "3");
  assert.equal(byId["6"].parentId, "4"); // paternal primary line

  // Unions deduplicated symmetrically, self-marriage dropped
  assert.equal(unions.length, 1);
  assert.equal(byId["3"].unions.length, 1);
  assert.equal(byId["4"].unions.length, 1);
  assert.equal(byId["3"].unions[0].partnerId, "4");
  assert.equal(byId["4"].unions[0].partnerId, "3");

  // Missing birth year returns null age (never 0)
  assert.equal(K.calcAge(byId["7"]), null);
});

test("validateRelation blocks cycles, female father, male mother, and duplicate marriages", () => {
  const people = [
    { id: "F1", name: "Գոռ", sex: "M", fatherId: null, motherId: null, unions: [] },
    { id: "M1", name: "Անի", sex: "F", fatherId: null, motherId: null, unions: [] },
    { id: "C1", name: "Արամ", sex: "M", fatherId: "F1", motherId: "M1", parentId: "F1", unions: [] },
  ];
  K.addUnionSymmetrical(people, "F1", "M1", { status: "married" });

  assert.equal(K.validateRelation(people, "father", "F1", "C1").ok, false); // cycle
  assert.equal(K.validateRelation(people, "father", "C1", "M1").ok, false); // female as father
  assert.equal(K.validateRelation(people, "mother", "C1", "F1").ok, false); // male as mother
  assert.equal(K.validateRelation(people, "union", "F1", "M1").ok, false); // duplicate marriage
  assert.equal(K.validateRelation(people, "union", "M1", "F1").ok, false); // reversed duplicate
});

test("extended biographical fields, documents, and social links sanitize XSS safely", () => {
  const { people } = validateAndNormalizeTree(
    [
      {
        id: "1",
        firstName: "Արամ",
        lastName: "Դանիելյան",
        patronymic: "Մարտիրոսի",
        birthDate: "1985-04-20",
        birthPlace: "Ջերմուկ",
        residence: "Երևան",
        occupation: "Ճարտարագետ",
        biography: "Երկար կենսագրություն",
        source: "Ընտանեկան արխիվ",
        socialLinks: [
          { label: "Bad", url: "javascript:alert(1)" },
          { label: "Site", url: "https://royalarm.uk" },
        ],
        documents: [
          { title: "Ծննդյան վկայական", url: "https://example.com/cert.pdf" },
          { title: "XSS Doc", url: "javascript:alert(2)" },
        ],
      },
    ],
    [],
  );

  const p = people[0];
  assert.equal(p.name, "Արամ Դանիելյան");
  assert.equal(p.birthYear, 1985);
  assert.equal(p.birthPlace, "Ջերմուկ");
  assert.equal(p.residence, "Երևան");
  assert.equal(p.occupation, "Ճարտարագետ");
  assert.equal(p.socialLinks.length, 1);
  assert.equal(p.socialLinks[0].url, "https://royalarm.uk");
  assert.equal(p.documents.length, 2);
  assert.equal(p.documents[1].url, ""); // javascript URL stripped!
});
