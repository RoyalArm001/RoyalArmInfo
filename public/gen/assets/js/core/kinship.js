/* assets/js/core/kinship.js
   Deterministic, cycle-safe, deduplicated genealogy graph & statistics engine.
   Supports GEDCOM 7-style fatherId, motherId, symmetric multiple marriages (unions),
   AND strict backward compatibility with ambiguous legacy parentId records.
*/
(function (rootScope) {
  "use strict";

  const UNION_STATUSES = ["married", "divorced", "widowed", "separated", "partner"];
  const BRANCH_PALETTE = [
    "#55C9A5", "#38BDF8", "#A78BFA", "#F59E0B",
    "#FB7185", "#34D399", "#60A5FA", "#E879F9",
    "#FBBF24", "#2DD4BF", "#F87171", "#818CF8",
  ];

  function idStr(v) {
    if (v === null || v === undefined) return null;
    const s = String(v).trim();
    return s !== "" ? s : null;
  }

  function normSex(p) {
    if (!p) return "U";
    const raw = String(p.sex ?? p.gender ?? p.g ?? "").trim().toLowerCase();
    if (
      raw === "m" || raw === "male" || raw === "man" || raw === "1" ||
      raw === "տ" || raw === "տղամարդ" || raw.includes("արա") || raw === "мужской"
    ) return "M";
    if (
      raw === "f" || raw === "female" || raw === "woman" || raw === "2" ||
      raw === "կ" || raw === "կին" || raw === "աղջիկ" || raw.includes("իգ") || raw === "женский"
    ) return "F";
    return "U";
  }

  function isDeceased(p) {
    if (!p) return false;
    if (p.deceased === true || p.isDeceased === true || p.dead === true || p.isDead === true) return true;
    const st = String(p.status || "").trim().toLowerCase();
    if (st === "deceased" || st === "dead" || st === "rip") return true;
    if (parseYear(p.deathYear ?? p.diedYear ?? p.death) !== null) return true;
    if (String(p.deathDate || "").trim() !== "") return true;
    if (p.confirmedAlive === true) return false;
    const by = parseYear(p.birthYear ?? p.birthDate);
    if (by !== null && by > 0 && (new Date().getFullYear() - by) >= 115) return true;
    return false;
  }

  function parseYear(v) {
    if (v === null || v === undefined) return null;
    const s = String(v).trim();
    if (!s) return null;
    const m = s.match(/^(\d{1,4})/);
    if (!m) return null;
    const n = parseInt(m[1], 10);
    return Number.isFinite(n) && n >= 0 && n <= 2200 ? n : null;
  }

  function isLeapYear(y) {
    return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  }

  function daysInMonth(y, m) {
    if (m === 2) return isLeapYear(y) ? 29 : 28;
    return [4, 6, 9, 11].includes(m) ? 30 : 31;
  }

  function isValidPartialDate(raw) {
    const s = String(raw || "").trim();
    if (!s) return true;
    if (/^\d{4}$/.test(s)) {
      const y = parseInt(s, 10);
      return y >= 0 && y <= 2200;
    }
    const ym = /^(\d{4})-(\d{2})$/.exec(s);
    if (ym) {
      const y = parseInt(ym[1], 10), m = parseInt(ym[2], 10);
      return y >= 0 && y <= 2200 && m >= 1 && m <= 12;
    }
    const ymd = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    if (ymd) {
      const y = parseInt(ymd[1], 10), m = parseInt(ymd[2], 10), d = parseInt(ymd[3], 10);
      return y >= 0 && y <= 2200 && m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(y, m);
    }
    return false;
  }

  function parseFullDate(dateStr, yearFallback) {
    const s = String(dateStr || "").trim();
    const full = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (full && isValidPartialDate(s)) {
      return { y: parseInt(full[1], 10), m: parseInt(full[2], 10), d: parseInt(full[3], 10), exact: true };
    }
    const ym = s.match(/^(\d{4})-(\d{2})$/);
    if (ym && isValidPartialDate(s)) {
      return { y: parseInt(ym[1], 10), m: parseInt(ym[2], 10), d: null, exact: false };
    }
    const y = parseYear(s) ?? parseYear(yearFallback);
    return y !== null ? { y, m: null, d: null, exact: false } : null;
  }

  function compareTuples(a, b) {
    if (a.y !== b.y) return a.y - b.y;
    if (a.m !== null && b.m !== null && a.m !== b.m) return a.m - b.m;
    if (a.m !== null && b.m !== null && a.d !== null && b.d !== null && a.d !== b.d) return a.d - b.d;
    return 0;
  }

  function validatePersonDates(p, todayOverride) {
    const now = todayOverride instanceof Date ? todayOverride : new Date();
    const today = { y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() };
    const bRaw = String(p?.birthDate || "").trim();
    const dRaw = String(p?.deathDate || "").trim();
    if (bRaw && !isValidPartialDate(bRaw)) {
      return { ok: false, error: `Անվավեր ծննդյան ամսաթիվ (${bRaw})` };
    }
    if (dRaw && !isValidPartialDate(dRaw)) {
      return { ok: false, error: `Անվավեր մահվան ամսաթիվ (${dRaw})` };
    }
    const bYear = p?.birthYear !== null && p?.birthYear !== undefined && String(p.birthYear).trim() !== ""
      ? parseYear(p.birthYear)
      : null;
    const dYear = p?.deathYear !== null && p?.deathYear !== undefined && String(p.deathYear).trim() !== ""
      ? parseYear(p.deathYear)
      : null;
    const bDateYear = bRaw ? parseYear(bRaw) : null;
    const dDateYear = dRaw ? parseYear(dRaw) : null;

    if (bYear !== null && bDateYear !== null && bYear !== bDateYear) {
      return { ok: false, error: `Ծննդյան տարեթիվը (${bYear}) հակասում է ամսաթվին (${bRaw})` };
    }
    if (dYear !== null && dDateYear !== null && dYear !== dDateYear) {
      return { ok: false, error: `Մահվան տարեթիվը (${dYear}) հակասում է ամսաթվին (${dRaw})` };
    }
    const birth = parseFullDate(bRaw, bYear);
    const death = parseFullDate(dRaw, dYear);
    if (birth && compareTuples(birth, today) > 0) {
      return { ok: false, error: "Ծննդյան ամսաթիվը չի կարող ապագայում լինել" };
    }
    if (death && compareTuples(death, today) > 0) {
      return { ok: false, error: "Մահվան ամսաթիվը չի կարող ապագայում լինել" };
    }
    if (birth && death) {
      if (compareTuples(death, birth) < 0) {
        return { ok: false, error: "Մահվան ամսաթիվը չի կարող նախորդել ծննդյանը" };
      }
      if (death.y - birth.y > 130) {
        return { ok: false, error: `Անտրամաբանական կյանքի տևողություն (${death.y - birth.y} տ.)` };
      }
    }
    return { ok: true };
  }

  function validateParentChildDates(parent, child, role) {
    if (!parent || !child) return { ok: true };
    const pBirth = parseFullDate(parent.birthDate, parent.birthYear);
    const cBirth = parseFullDate(child.birthDate, child.birthYear);
    const pDeath = parseFullDate(parent.deathDate, parent.deathYear);
    if (pBirth && cBirth) {
      if (compareTuples(cBirth, pBirth) <= 0 || cBirth.y - pBirth.y < 10) {
        return { ok: false, error: `Երեխայի ծննդյան տարին (${cBirth.y}) չի կարող նախորդել կամ չափազանց մոտ լինել ծնողին (${pBirth.y})` };
      }
      const maxDiff = role === "mother" ? 100 : 110;
      if (cBirth.y - pBirth.y > maxDiff) {
        return { ok: false, error: `Ծնողի և երեխայի տարիքային տարբերությունն անտրամաբանական է (${cBirth.y - pBirth.y} տ.)` };
      }
    }
    if (pDeath && cBirth) {
      const allowAfter = role === "mother" ? 0 : 1;
      if (cBirth.y > pDeath.y + allowAfter) {
        return { ok: false, error: `Երեխայի ծննդյան տարին (${cBirth.y}) ծնողի մահից (${pDeath.y}) հետո է` };
      }
    }
    return { ok: true };
  }

  function calcAge(p, todayOverride) {
    const b = parseFullDate(p?.birthDate, p?.birthYear);
    if (!b) return null;
    const dead = isDeceased(p);
    const d = dead ? parseFullDate(p?.deathDate, p?.deathYear) : null;

    if (dead && !d) return null; // deceased without death year -> cannot know age/lifespan honestly

    const now = todayOverride instanceof Date ? todayOverride : new Date();
    const ref = dead
      ? d
      : { y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate(), exact: true };

    let years = ref.y - b.y;
    let approximate = !(b.exact && ref.exact);
    if (b.m && ref.m) {
      if (ref.m < b.m || (ref.m === b.m && b.d && ref.d && ref.d < b.d)) {
        years -= 1;
      }
    }
    if (!Number.isFinite(years) || years < 0 || years > 130) return null;
    return { years, isLived: dead, approximate };
  }

  function formatDateDisplay(dateStr, yearNum) {
    const s = String(dateStr || "").trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
      const [y, m, d] = s.split("-");
      return `${d}.${m}.${y}`;
    }
    if (/^\d{4}-\d{2}$/.test(s)) {
      const [y, m] = s.split("-");
      return `${m}.${y}`;
    }
    const y = parseYear(yearNum) ?? parseYear(s);
    return y !== null ? String(y) : "";
  }

  function getFullName(p) {
    if (!p) return "";
    const n = String(p.name || "").trim();
    if (n) return n;
    return [p.firstName, p.lastName].map((x) => String(x || "").trim()).filter(Boolean).join(" ").trim();
  }

  function composeName(firstName, lastName) {
    return [firstName, lastName].map((x) => String(x || "").trim()).filter(Boolean).join(" ").trim();
  }

  function splitLegacyName(p) {
    const fn = String(p?.firstName || "").trim();
    const ln = String(p?.lastName || "").trim();
    const pat = String(p?.patronymic || "").trim();
    if (fn || ln) return { firstName: fn, lastName: ln, patronymic: pat };
    const full = String(p?.name || "").trim();
    if (!full) return { firstName: "", lastName: "", patronymic: "" };
    const parts = full.split(/\s+/).filter(Boolean);
    return {
      firstName: parts[0],
      lastName: parts.length > 1 ? parts[parts.length - 1] : "",
      patronymic: pat || parts.slice(1, -1).join(" "),
    };
  }

  // Generate Armenian "-յան" surname from a given first name (safe for Latin too).
  // Preserves multi-word trimming and avoids double "յ" / "յա" artifacts.
  function surnameFromName(firstName) {
    const raw = String(firstName || "").trim().normalize("NFC");
    if (!raw) return "";
    const first = raw.split(/\s+/)[0].replace(/[^\p{L}\-]/gu, "");
    if (!first) return "";
    if (/[\u0531-\u0587]/u.test(first)) {
      if (first.length > 2 && /իա$/iu.test(first)) return (first.slice(0, -1) + "յան").slice(0, 80);
      if (first.length > 2 && /յա$/iu.test(first)) return (first + "ն").slice(0, 80);
      if (first.length > 2 && /յ$/iu.test(first)) return (first + "ան").slice(0, 80);
      if (first.length > 2 && /ի$/iu.test(first)) return (first.slice(0, -1) + "յան").slice(0, 80);
      return (first + "յան").slice(0, 80);
    }
    if (/[a-z]/i.test(first)) {
      if (first.length > 2 && /ya$/i.test(first)) return (first + "n").slice(0, 80);
      if (first.length > 2 && /y$/i.test(first)) return (first + "an").slice(0, 80);
      if (first.length > 2 && /i$/i.test(first)) return (first.slice(0, -1) + "yan").slice(0, 80);
      return (first + "yan").slice(0, 80);
    }
    return "";
  }

  // Resolve descendants in parent-first order, including unsorted imports.
  // Explicit surnames AND lineage-founder auto surnames start a new line.
  // Marriage links never transfer names.
  function fillSurnames(people) {
    const byId = new Map(people.filter(p => p && idStr(p.id)).map(p => [idStr(p.id), p]));
    const children = new Map();
    const queue = [];
    for (const person of byId.values()) {
      const parent = byId.get(idStr(person.fatherId)) || byId.get(idStr(person.motherId)) ||
        byId.get(idStr(person.parentId));
      const ln = splitLegacyName(person).lastName;
      const isManual = person.autoLastName !== true && Boolean(ln);
      const isLineageRoot = person.autoFromLineage === true && Boolean(ln);
      if (!parent || isManual || isLineageRoot) {
        queue.push(person);
        continue;
      }
      if (!children.has(parent)) children.set(parent, []);
      children.get(parent).push(person);
    }
    // Each child depends on at most one parent. Cycles without a source stay untouched.
    for (const parent of queue) {
      const lastName = splitLegacyName(parent).lastName;
      for (const child of children.get(parent) || []) {
        if (lastName || child.autoLastName === true) {
          child.firstName = splitLegacyName(child).firstName;
          child.lastName = lastName;
          child.name = composeName(child.firstName, lastName);
          child.autoLastName = true;
          if (!lastName && child.autoFromLineage === true) {
            delete child.autoFromLineage;
          }
        }
        queue.push(child);
      }
    }
    return people;
  }

  function patronymicFromFather(father) {
    if (!father || normSex(father) === "F") return "";
    const name = splitLegacyName(father).firstName;
    if (!/[Ա-Ֆա-ֆև]$/u.test(name)) return name;
    if (/ի$/iu.test(name)) return name.slice(0, -1) + "ու";
    return (name + (/[աո]$/iu.test(name) ? "յի" : "ի")).slice(0, 80);
  }

  // Input is a fresh account snapshot. Never replace a manually supplied spelling.
  function fillPatronymics(people) {
    const byId = new Map(people.filter(p => p && idStr(p.id)).map(p => [idStr(p.id), p]));
    for (const p of people) {
      if (!p || (p.autoPatronymic !== true && splitLegacyName(p).patronymic)) continue;
      const legacy = !p.fatherId && !p.motherId && byId.get(idStr(p.parentId));
      const father = byId.get(idStr(p.fatherId)) || (legacy && normSex(legacy) === "M" ? legacy : null);
      const value = father && father !== p ? patronymicFromFather(father) : "";
      if (value || p.autoPatronymic) {
        p.patronymic = value;
        p.autoPatronymic = true;
      }
    }
    return people;
  }

  function buildGraph(people) {
    const list = Array.isArray(people) ? people.filter((p) => p && idStr(p.id)) : [];
    const byId = new Map();
    for (const p of list) byId.set(idStr(p.id), p);

    const parentsOf = new Map(); // id -> { fatherId, motherId, legacyParentId, all: [] }
    const childrenSet = new Map(); // id -> Set<childId>
    const paternalChildrenSet = new Map(); // id -> Set<childId> (strictly fatherId OR ambiguous legacy parentId)
    const unionsById = new Map(); // id -> Map<partnerId, unionObj>

    for (const p of list) {
      const id = idStr(p.id);
      childrenSet.set(id, new Set());
      paternalChildrenSet.set(id, new Set());
      unionsById.set(id, new Map());
    }

    for (const p of list) {
      const id = idStr(p.id);
      const rawFather = idStr(p.fatherId);
      const rawMother = idStr(p.motherId);
      const rawLegacy = idStr(p.parentId);

      // Enforce validity + never treat known female as father or known male as mother
      const fatherOk = rawFather && rawFather !== id && byId.has(rawFather) && normSex(byId.get(rawFather)) !== "F";
      const motherOk = rawMother && rawMother !== id && byId.has(rawMother) && normSex(byId.get(rawMother)) !== "M";
      const fatherId = fatherOk ? rawFather : null;
      const motherId = motherOk && rawMother !== fatherId ? rawMother : null;

      // Ambiguous legacy parentId is preserved strictly as legacyParentId when neither fatherId nor motherId is assigned
      const legacyOk = !fatherId && !motherId && rawLegacy && rawLegacy !== id && byId.has(rawLegacy);
      const legacyParentId = legacyOk ? rawLegacy : null;

      const all = [];
      if (fatherId) {
        all.push(fatherId);
        childrenSet.get(fatherId).add(id);
        paternalChildrenSet.get(fatherId).add(id);
      }
      if (motherId) {
        all.push(motherId);
        childrenSet.get(motherId).add(id);
      }
      if (legacyParentId) {
        all.push(legacyParentId);
        childrenSet.get(legacyParentId).add(id);
        paternalChildrenSet.get(legacyParentId).add(id);
      }
      parentsOf.set(id, { fatherId, motherId, legacyParentId, all });
    }

    // Build symmetric deduplicated union registry
    const canonicalUnions = new Map(); // "min::max" -> union
    let uSeq = 1;
    for (const p of list) {
      const id = idStr(p.id);
      if (!Array.isArray(p.unions)) continue;
      for (const u of p.unions) {
        if (!u || typeof u !== "object") continue;
        const pid = idStr(u.partnerId);
        if (!pid || pid === id || !byId.has(pid)) continue;
        const [a, b] = id < pid ? [id, pid] : [pid, id];
        const key = `${a}::${b}`;
        if (!canonicalUnions.has(key)) {
          canonicalUnions.set(key, {
            id: idStr(u.id) || `U-${String(uSeq++).padStart(4, "0")}`,
            partnerA: a,
            partnerB: b,
            status: UNION_STATUSES.includes(String(u.status || "").toLowerCase()) ? String(u.status).toLowerCase() : "married",
            startDate: String(u.startDate || "").trim(),
            startYear: parseYear(u.startYear) ?? parseYear(u.startDate),
            endDate: String(u.endDate || "").trim(),
            endYear: parseYear(u.endYear) ?? parseYear(u.endDate),
            place: String(u.place || "").trim(),
            note: String(u.note || "").trim(),
          });
        }
      }
    }

    for (const u of canonicalUnions.values()) {
      unionsById.get(u.partnerA).set(u.partnerB, { ...u, partnerId: u.partnerB });
      unionsById.get(u.partnerB).set(u.partnerA, { ...u, partnerId: u.partnerA });
    }

    const sortPeople = (a, b) => {
      const ao = Number.isFinite(+a?.orderIndex) ? +a.orderIndex : (Number.isFinite(+a?.createdAt) ? +a.createdAt : Infinity);
      const bo = Number.isFinite(+b?.orderIndex) ? +b.orderIndex : (Number.isFinite(+b?.createdAt) ? +b.createdAt : Infinity);
      if (ao !== bo) return ao - bo;
      const ay = parseYear(a?.birthYear);
      const by = parseYear(b?.birthYear);
      if (ay !== null && by !== null && ay !== by) return ay - by;
      return getFullName(a).localeCompare(getFullName(b), "hy");
    };

    const childrenOf = new Map();
    const paternalChildrenOf = new Map();
    for (const p of list) {
      const id = idStr(p.id);
      childrenOf.set(id, [...childrenSet.get(id)].map((cid) => byId.get(cid)).filter(Boolean).sort(sortPeople));
      paternalChildrenOf.set(id, [...paternalChildrenSet.get(id)].map((cid) => byId.get(cid)).filter(Boolean).sort(sortPeople));
    }

    const unionsOf = new Map();
    for (const [id, uMap] of unionsById.entries()) {
      unionsOf.set(
        id,
        [...uMap.values()].sort((a, b) => (a.startYear ?? 9999) - (b.startYear ?? 9999)),
      );
    }

    return {
      list,
      byId,
      parentsOf,
      childrenOf,
      paternalChildrenOf,
      unionsOf,
      canonicalUnions: [...canonicalUnions.values()],
    };
  }

  function computeDescendantStats(personId, graph) {
    const startId = idStr(personId);
    if (!startId || !graph.byId.has(startId)) {
      return {
        sons: 0, daughters: 0, unknownChildren: 0, childrenTotal: 0,
        grandchildren: 0, greatGrandchildren: 0,
        totalDescendants: 0, livingDescendants: 0, deceasedDescendants: 0,
      };
    }

    const visited = new Set([startId]);
    let level = [startId];
    let sons = 0, daughters = 0, unknownChildren = 0;
    let grandchildren = 0, greatGrandchildren = 0;
    let livingDescendants = 0, deceasedDescendants = 0;
    let depth = 0;

    while (level.length) {
      const next = [];
      depth += 1;
      for (const curId of level) {
        const kids = graph.childrenOf.get(curId) || [];
        for (const kid of kids) {
          const kidId = idStr(kid.id);
          if (!kidId || visited.has(kidId)) continue;
          visited.add(kidId);
          next.push(kidId);
          if (isDeceased(kid)) deceasedDescendants += 1;
          else livingDescendants += 1;
          if (depth === 1) {
            const sx = normSex(kid);
            if (sx === "M") sons += 1;
            else if (sx === "F") daughters += 1;
            else unknownChildren += 1;
          } else if (depth === 2) {
            grandchildren += 1;
          } else if (depth === 3) {
            greatGrandchildren += 1;
          }
        }
      }
      level = next;
    }

    return {
      sons,
      daughters,
      unknownChildren,
      childrenTotal: sons + daughters + unknownChildren,
      grandchildren,
      greatGrandchildren,
      totalDescendants: livingDescendants + deceasedDescendants,
      livingDescendants,
      deceasedDescendants,
    };
  }

  function pickPatriarch(graph, savedRootId) {
    const saved = idStr(savedRootId);
    if (saved && graph.byId.has(saved)) return graph.byId.get(saved);
    const flaggedHead = graph.list.find((p) => p && p.isHead === true);
    if (flaggedHead) return flaggedHead;

    const candidates = graph.list.filter((p) => {
      const info = graph.parentsOf.get(idStr(p.id));
      return info && info.all.length === 0;
    });
    const pool = candidates.length ? candidates : graph.list;
    if (!pool.length) return null;

    // Prefer non-spouse-card founders with the largest descendant tree, then earliest birth year
    let best = null;
    let bestScore = -1;
    let bestBirth = Infinity;
    for (const cand of pool) {
      const desc = computeDescendantStats(cand.id, graph).totalDescendants;
      const nonSpouseBonus = cand.isSpouseCard ? 0 : 1_000_000;
      const score = nonSpouseBonus + desc;
      const by = parseYear(cand.birthYear) ?? 9999;
      if (score > bestScore || (score === bestScore && by < bestBirth)) {
        best = cand;
        bestScore = score;
        bestBirth = by;
      }
    }
    return best;
  }

  function computeGenerations(graph, patriarchId) {
    const gen = new Map();
    const rootId = idStr(patriarchId);
    if (!rootId || !graph.byId.has(rootId)) return gen;

    // BFS from patriarch down (shortest distance = primary generation)
    const queue = [[rootId, 1]];
    gen.set(rootId, 1);

    while (queue.length) {
      const [curId, g] = queue.shift();
      // Spouses share the same generation as their partner
      for (const u of graph.unionsOf.get(curId) || []) {
        if (!gen.has(u.partnerId)) {
          gen.set(u.partnerId, g);
          queue.push([u.partnerId, g]);
        }
      }
      for (const kid of graph.childrenOf.get(curId) || []) {
        const kidId = idStr(kid.id);
        if (!gen.has(kidId)) {
          gen.set(kidId, g + 1);
          queue.push([kidId, g + 1]);
        }
      }
    }

    // Handle any unlinked ancestor chains above patriarch cleanly
    let changed = true;
    let guard = 0;
    while (changed && guard < 100) {
      changed = false;
      guard++;
      for (const p of graph.list) {
        const id = idStr(p.id);
        if (!gen.has(id)) continue;
        const pInfo = graph.parentsOf.get(id);
        if (!pInfo) continue;
        for (const parId of pInfo.all) {
          if (!gen.has(parId)) {
            gen.set(parId, gen.get(id) - 1);
            changed = true;
          }
        }
      }
    }

    // Normalize minimum generation to 1
    let minG = Infinity;
    for (const v of gen.values()) minG = Math.min(minG, v);
    if (Number.isFinite(minG) && minG < 1) {
      const shift = 1 - minG;
      for (const [k, v] of gen.entries()) gen.set(k, v + shift);
    }
    return gen;
  }

  function hashColor(str) {
    let h = 0;
    const s = String(str || "");
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return BRANCH_PALETTE[h % BRANCH_PALETTE.length];
  }

  function computeBranchMap(graph, patriarchId, branches) {
    const branchMeta = new Map();
    for (const b of Array.isArray(branches) ? branches : []) {
      if (b && b.clan) branchMeta.set(String(b.clan), b);
    }

    const rootId = idStr(patriarchId);
    const branchOfPerson = new Map(); // personId -> branchDef
    const branchDefs = new Map(); // key -> branchDef

    const rootKids = rootId ? (graph.childrenOf.get(rootId) || []) : [];
    rootKids.forEach((kid, idx) => {
      const kidId = idStr(kid.id);
      const slug = idStr(kid.clan) || `branch-${kidId}`;
      const saved = branchMeta.get(slug);
      const founderName = getFullName(kid);
      const def = {
        key: slug,
        name: saved?.name || founderName || slug,
        color: saved?.color || BRANCH_PALETTE[idx % BRANCH_PALETTE.length],
        founderId: saved?.founderId ? idStr(saved.founderId) : kidId,
        isSonLineage: normSex(kid) === "M",
        surname: String(saved?.surname || "").trim(),
        autoSurname: saved?.autoSurname === true,
        customName: saved?.customName === true,
        customColor: saved?.customColor === true,
        autoCreated: saved?.autoCreated === true,
      };
      branchDefs.set(slug, def);
      branchOfPerson.set(kidId, def);
    });

    // BFS downward from each branch founder (never double-assigning if reachable via 2 lines)
    for (const [, def] of branchDefs.entries()) {
      if (!def.founderId) continue;
      const queue = [def.founderId];
      const seen = new Set([def.founderId]);
      while (queue.length) {
        const cur = queue.shift();
        if (!branchOfPerson.has(cur)) branchOfPerson.set(cur, def);
        // Spouses marrying into this branch share its color
        for (const u of graph.unionsOf.get(cur) || []) {
          if (!seen.has(u.partnerId) && u.partnerId !== rootId && !branchOfPerson.has(u.partnerId)) {
            seen.add(u.partnerId);
            branchOfPerson.set(u.partnerId, def);
          }
        }
        for (const ch of graph.childrenOf.get(cur) || []) {
          const cid = idStr(ch.id);
          if (!seen.has(cid) && cid !== rootId) {
            seen.add(cid);
            queue.push(cid);
          }
        }
      }
    }

    // Fallback for any orphan people or saved custom branches
    for (const p of graph.list) {
      const id = idStr(p.id);
      if (id === rootId || branchOfPerson.has(id)) continue;
      const slug = idStr(p.clan);
      if (!slug) continue;
      if (!branchDefs.has(slug)) {
        const saved = branchMeta.get(slug);
        branchDefs.set(slug, {
          key: slug,
          name: saved?.name || slug,
          color: saved?.color || hashColor(slug),
          founderId: saved?.founderId ? idStr(saved.founderId) : null,
          isSonLineage: false,
          surname: String(saved?.surname || "").trim(),
          autoSurname: saved?.autoSurname === true,
          customName: saved?.customName === true,
          customColor: saved?.customColor === true,
          autoCreated: saved?.autoCreated === true,
        });
      }
      branchOfPerson.set(id, branchDefs.get(slug));
    }

    return { branchDefs, branchOfPerson };
  }

  // Idempotently create one independent lineage entry per direct SON of the patriarch.
  // Preserves custom names, colors, surnames, and existing manual clan assignments.
  function ensureSonLineages(people, branches, savedRootId) {
    const list = Array.isArray(people) ? people : [];
    const curBranches = Array.isArray(branches) ? branches.map((b) => ({ ...b })) : [];
    const graph = buildGraph(list);
    const patriarch = pickPatriarch(graph, savedRootId);
    if (!patriarch) {
      return { people: list, branches: curBranches, patriarch: null, createdCount: 0, updatedCount: 0 };
    }
    const rootId = idStr(patriarch.id);
    const sons = (graph.childrenOf.get(rootId) || []).filter((k) => normSex(k) === "M");
    const byClan = new Map(curBranches.filter((b) => b && b.clan).map((b) => [String(b.clan), b]));
    const usedColors = new Set(curBranches.map((b) => b?.color).filter(Boolean));
    let createdCount = 0;
    let updatedCount = 0;

    for (let i = 0; i < sons.length; i++) {
      const son = sons[i];
      const sonId = idStr(son.id);
      const slug = idStr(son.clan) || `branch-${sonId}`;
      let br = byClan.get(slug);
      if (!br) {
        const freeColor = BRANCH_PALETTE.find((c) => !usedColors.has(c)) || BRANCH_PALETTE[i % BRANCH_PALETTE.length];
        usedColors.add(freeColor);
        const parts = splitLegacyName(son);
        br = {
          clan: slug,
          name: parts.firstName || getFullName(son) || slug,
          color: freeColor,
          founderId: sonId,
          autoCreated: true,
          customName: false,
          customColor: false,
          surname: "",
          autoSurname: false,
        };
        curBranches.push(br);
        byClan.set(slug, br);
        createdCount += 1;
      } else if (!br.founderId) {
        br.founderId = sonId;
        updatedCount += 1;
      }
      if (!idStr(son.clan)) {
        son.clan = slug;
        updatedCount += 1;
      }
      // Assign empty descendant clan fields without overwriting explicitly reassigned clans.
      const q = [sonId];
      const seen = new Set([sonId]);
      while (q.length) {
        const cur = q.shift();
        for (const ch of graph.childrenOf.get(cur) || []) {
          const cid = idStr(ch.id);
          if (!cid || seen.has(cid) || cid === rootId) continue;
          seen.add(cid);
          if (!idStr(ch.clan)) {
            ch.clan = slug;
            updatedCount += 1;
          }
          q.push(cid);
        }
      }
    }

    return { people: list, branches: curBranches, patriarch, createdCount, updatedCount };
  }

  // Safely generate/apply lineage surnames ("-յան" or explicit branch.surname) down descendants.
  // NEVER overwrites a manually supplied lastName (autoLastName !== true && non-empty).
  function applyLineageSurnames(people, branches, savedRootId, opts = {}) {
    const dryRun = Boolean(opts.dryRun);
    const work = dryRun ? JSON.parse(JSON.stringify(people || [])) : (Array.isArray(people) ? people : []);
    const graph = buildGraph(work);
    const patriarch = pickPatriarch(graph, savedRootId);
    const rootId = patriarch ? idStr(patriarch.id) : null;
    const { branchDefs } = computeBranchMap(graph, rootId, branches);
    const onlyKey = opts.onlyBranchKey ? String(opts.onlyBranchKey) : null;
    const branchSurnames = {};

    const beforeNames = new Map(work.filter((p) => p && idStr(p.id)).map((p) => [idStr(p.id), {
      lastName: splitLegacyName(p).lastName,
      name: getFullName(p),
    }]));

    for (const [key, def] of branchDefs.entries()) {
      if (onlyKey && key !== onlyKey && def.founderId !== onlyKey) continue;
      const founder = def.founderId ? graph.byId.get(def.founderId) : null;
      if (!founder) continue;
      const explicitSurname = String(def.surname || "").trim();
      const useAutoGen = opts.generateFromName === true || def.autoSurname === true;
      const generated = explicitSurname || (useAutoGen ? surnameFromName(splitLegacyName(founder).firstName) : "");
      if (!generated) continue;
      branchSurnames[key] = generated;

      const fParts = splitLegacyName(founder);
      const isManual = founder.autoLastName !== true && Boolean(fParts.lastName);
      if (!isManual && (opts.overwriteAuto !== false || !fParts.lastName)) {
        founder.firstName = fParts.firstName;
        founder.lastName = generated;
        founder.name = composeName(fParts.firstName, generated);
        founder.autoLastName = true;
        founder.autoFromLineage = true;
      }
    }

    // Propagate updated surname roots down descendants (respecting every manual override!).
    fillSurnames(work);

    const changes = [];
    for (const p of work) {
      if (!p || !idStr(p.id)) continue;
      const prev = beforeNames.get(idStr(p.id));
      const nextLn = splitLegacyName(p).lastName;
      if (prev && prev.lastName !== nextLn) {
        changes.push({ id: idStr(p.id), name: getFullName(p), from: prev.lastName, to: nextLn });
      }
    }

    return {
      people: dryRun ? (people || []) : work,
      changedCount: changes.length,
      changes,
      branchSurnames,
    };
  }

  // Deterministic lineage filter shared by Desktop view-only mode, Mobile focus mode, and stats.
  function filterPeopleByLineage(people, branches, savedRootId, lineageKey) {
    const key = idStr(lineageKey);
    if (!key) return null;
    const graph = buildGraph(people);
    const patriarch = pickPatriarch(graph, savedRootId);
    const rootId = patriarch ? idStr(patriarch.id) : null;
    const { branchDefs } = computeBranchMap(graph, rootId, branches);

    let def = branchDefs.get(key) || null;
    if (!def) {
      for (const cand of branchDefs.values()) {
        if (cand.founderId === key) { def = cand; break; }
      }
    }
    if (!def) return null;

    const memberIds = new Set();
    if (def.founderId && graph.byId.has(def.founderId)) {
      const q = [def.founderId];
      memberIds.add(def.founderId);
      while (q.length) {
        const cur = q.shift();
        for (const u of graph.unionsOf.get(cur) || []) {
          if (u.partnerId && u.partnerId !== rootId && graph.byId.has(u.partnerId) && !memberIds.has(u.partnerId)) {
            memberIds.add(u.partnerId);
          }
        }
        for (const ch of graph.childrenOf.get(cur) || []) {
          const cid = idStr(ch.id);
          if (cid && cid !== rootId && !memberIds.has(cid)) {
            memberIds.add(cid);
            q.push(cid);
          }
        }
      }
    }

    // Include explicitly tagged members of this lineage (excluding patriarch unless founder).
    for (const p of graph.list) {
      const pid = idStr(p.id);
      if (idStr(p.clan) === def.key && (pid !== rootId || def.founderId === rootId)) {
        memberIds.add(pid);
      }
    }

    const subset = graph.list.filter((p) => memberIds.has(idStr(p.id)));
    return {
      key: def.key,
      name: def.name,
      color: def.color,
      founderId: def.founderId,
      rootId: def.founderId && memberIds.has(def.founderId) ? def.founderId : (subset[0] ? idStr(subset[0].id) : null),
      branch: def,
      memberIds,
      people: subset,
    };
  }

  function computeLineageStats(people, branches, savedRootId, lineageKey) {
    const scoped = filterPeopleByLineage(people, branches, savedRootId, lineageKey);
    if (!scoped) return null;
    const stats = computeTreeStats(scoped.people, branches, scoped.rootId);
    const surnameCounts = new Map();
    for (const p of scoped.people) {
      const ln = splitLegacyName(p).lastName;
      if (!ln) continue;
      surnameCounts.set(ln, (surnameCounts.get(ln) || 0) + 1);
    }
    const surnames = [...surnameCounts.entries()]
      .sort((a, b) => (b[1] - a[1]) || a[0].localeCompare(b[0], "hy"))
      .map(([surname, count]) => ({ surname, count }));
    return {
      ...stats,
      key: scoped.key,
      name: scoped.name,
      color: scoped.color,
      founderId: scoped.founderId,
      founder: scoped.founderId ? stats.graph.byId.get(scoped.founderId) || null : null,
      branch: scoped.branch,
      surnames,
    };
  }

  /** Returns true for a wife who married into the family (no bloodline parents
   * in this tree, never the patriarch). Bloodline daughters are never excluded. */
  function isMarriedInWife(p, graph, patriarchId) {
    if (!p) return false;
    const id = idStr(p.id);
    if (!id || id === idStr(patriarchId)) return false;
    if (normSex(p) !== "F") return false;
    const pInfo = graph?.parentsOf?.get(id);
    if (pInfo && (pInfo.fatherId || pInfo.motherId || pInfo.legacyParentId)) return false;
    if (p.isSpouseCard === true) return true;
    const unions = graph?.unionsOf?.get(id) || [];
    if (unions.length > 0) return true;
    const children = graph?.childrenOf?.get(id) || [];
    return children.some((ch) => {
      const ci = graph?.parentsOf?.get(idStr(ch.id));
      return Boolean(ci?.fatherId && ci.fatherId !== id);
    });
  }

  function computeTreeStats(people, branches, savedRootId) {
    const graph = buildGraph(people);
    const patriarch = pickPatriarch(graph, savedRootId);
    const patriarchId = patriarch ? idStr(patriarch.id) : null;
    const gens = computeGenerations(graph, patriarchId);
    const { branchDefs, branchOfPerson } = computeBranchMap(graph, patriarchId, branches);

    let male = 0, female = 0, unknownGender = 0, alive = 0, deceased = 0, excludedWives = 0;
    let maxGen = 0;
    let oldestLiving = null;
    let youngestPerson = null;
    let livingAgeSum = 0, livingAgeCount = 0;
    let lifespanSum = 0, lifespanCount = 0;
    const genCounts = new Map();
    const branchStatsMap = new Map();

    for (const [key, def] of branchDefs.entries()) {
      branchStatsMap.set(key, {
        key,
        name: def.name,
        color: def.color,
        founderId: def.founderId,
        isSonLineage: Boolean(def.isSonLineage),
        surname: def.surname || "",
        autoSurname: Boolean(def.autoSurname),
        customName: Boolean(def.customName),
        customColor: Boolean(def.customColor),
        autoCreated: Boolean(def.autoCreated),
        total: 0,
        male: 0,
        female: 0,
        unknown: 0,
        alive: 0,
        deceased: 0,
        genSet: new Set(),
      });
    }

    for (const p of graph.list) {
      if (isMarriedInWife(p, graph, patriarchId)) {
        excludedWives += 1;
        continue;
      }
      const id = idStr(p.id);
      const sx = normSex(p);
      const dead = isDeceased(p);
      if (sx === "M") male += 1;
      else if (sx === "F") female += 1;
      else unknownGender += 1;
      if (dead) deceased += 1;
      else alive += 1;

      const g = gens.get(id);
      if (g) {
        maxGen = Math.max(maxGen, g);
        genCounts.set(g, (genCounts.get(g) || 0) + 1);
      }

      const ageInfo = calcAge(p);
      const by = parseYear(p.birthYear) ?? parseYear(p.birthDate);
      if (!dead && by !== null && ageInfo) {
        livingAgeSum += ageInfo.years;
        livingAgeCount += 1;
        if (!oldestLiving || by < oldestLiving.birthYear) {
          oldestLiving = { person: p, birthYear: by, age: ageInfo.years };
        }
      }
      if (dead && ageInfo && ageInfo.isLived) {
        lifespanSum += ageInfo.years;
        lifespanCount += 1;
      }
      if (by !== null) {
        if (!youngestPerson || by > youngestPerson.birthYear || (by === youngestPerson.birthYear && !dead)) {
          youngestPerson = { person: p, birthYear: by, age: ageInfo?.years ?? null, deceased: dead };
        }
      }

      // Count BOTH males AND females in branch statistics (fixes legacy legend exclusion bug!)
      const br = branchOfPerson.get(id);
      if (br && branchStatsMap.has(br.key)) {
        const bs = branchStatsMap.get(br.key);
        bs.total += 1;
        if (sx === "M") bs.male += 1;
        else if (sx === "F") bs.female += 1;
        else bs.unknown += 1;
        if (dead) bs.deceased += 1;
        else bs.alive += 1;
        if (g) bs.genSet.add(g);
      }
    }

    const branchList = [...branchStatsMap.values()]
      .map((b) => ({
        key: b.key,
        name: b.name,
        color: b.color,
        founderId: b.founderId,
        isSonLineage: b.isSonLineage,
        surname: b.surname,
        autoSurname: b.autoSurname,
        customName: b.customName,
        customColor: b.customColor,
        autoCreated: b.autoCreated,
        total: b.total,
        male: b.male,
        female: b.female,
        unknown: b.unknown,
        alive: b.alive,
        deceased: b.deceased,
        generations: b.genSet.size,
      }))
      .sort((a, b) => (b.total - a.total) || a.name.localeCompare(b.name, "hy"));

    const generationBreakdown = [...genCounts.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([generation, count]) => ({ generation, count }));

    return {
      graph,
      patriarch,
      patriarchId,
      generations: gens,
      branchOfPerson,
      total: male + female + unknownGender,
      excludedWives,
      male,
      female,
      unknownGender,
      alive,
      deceased,
      generationsCount: maxGen,
      branchCount: branchList.length,
      branches: branchList,
      largestBranch: branchList[0] || null,
      oldestLiving,
      youngestPerson,
      averageAge: livingAgeCount ? Math.round((livingAgeSum / livingAgeCount) * 10) / 10 : null,
      averageLifespan: lifespanCount ? Math.round((lifespanSum / lifespanCount) * 10) / 10 : null,
      generationBreakdown,
      unionsCount: graph.canonicalUnions.length,
    };
  }

  function wouldCreateCycle(people, childId, candidateParentId) {
    const cid = idStr(childId);
    const pid = idStr(candidateParentId);
    if (!cid || !pid) return false;
    if (cid === pid) return true;
    const graph = buildGraph(people);
    const stack = [pid];
    const seen = new Set();
    while (stack.length) {
      const cur = stack.pop();
      if (cur === cid) return true;
      if (seen.has(cur)) continue;
      seen.add(cur);
      const pInfo = graph.parentsOf.get(cur);
      if (!pInfo) continue;
      for (const up of pInfo.all) stack.push(up);
    }
    return false;
  }

  function validateRelation(people, kind, childId, targetId) {
    const graph = buildGraph(people);
    const cid = idStr(childId);
    const tid = idStr(targetId);
    if (!cid || !tid || !graph.byId.has(cid) || !graph.byId.has(tid)) {
      return { ok: false, errorKey: "noData" };
    }
    if (cid === tid) return { ok: false, errorKey: "errCycle" };
    const target = graph.byId.get(tid);

    if (kind === "father") {
      if (normSex(target) === "F") return { ok: false, errorKey: "errFemaleFather" };
      if (wouldCreateCycle(people, cid, tid)) return { ok: false, errorKey: "errCycle" };
      return { ok: true };
    }
    if (kind === "mother") {
      if (normSex(target) === "M") return { ok: false, errorKey: "errMaleMother" };
      if (wouldCreateCycle(people, cid, tid)) return { ok: false, errorKey: "errCycle" };
      return { ok: true };
    }
    if (kind === "union") {
      const existing = graph.unionsOf.get(cid) || [];
      if (existing.some((u) => u.partnerId === tid)) {
        return { ok: false, errorKey: "errDuplicateUnion" };
      }
      return { ok: true };
    }
    return { ok: true };
  }

  function addUnionSymmetrical(people, idA, idB, meta) {
    const a = people.find((p) => p && idStr(p.id) === idStr(idA));
    const b = people.find((p) => p && idStr(p.id) === idStr(idB));
    if (!a || !b || a.id === b.id) return { ok: false, errorKey: "errCycle" };
    a.unions = Array.isArray(a.unions) ? a.unions : [];
    b.unions = Array.isArray(b.unions) ? b.unions : [];
    if (a.unions.some((u) => idStr(u.partnerId) === idStr(b.id))) {
      return { ok: false, errorKey: "errDuplicateUnion" };
    }
    const uid = "U-" + Math.random().toString(36).slice(2, 8).toUpperCase();
    const status = UNION_STATUSES.includes(meta?.status) ? meta.status : "married";
    const base = {
      id: uid,
      status,
      startDate: String(meta?.startDate || "").trim(),
      startYear: parseYear(meta?.startYear ?? meta?.startDate),
      endDate: String(meta?.endDate || "").trim(),
      endYear: parseYear(meta?.endYear ?? meta?.endDate),
      place: String(meta?.place || "").trim(),
      note: String(meta?.note || "").trim(),
    };
    a.unions.push({ ...base, partnerId: b.id });
    b.unions.push({ ...base, partnerId: a.id });
    syncSpouseLegacyString(people, a);
    syncSpouseLegacyString(people, b);
    return { ok: true, id: uid };
  }

  function removeUnionSymmetrical(people, idA, idB) {
    const a = people.find((p) => p && idStr(p.id) === idStr(idA));
    const b = people.find((p) => p && idStr(p.id) === idStr(idB));
    if (a && Array.isArray(a.unions)) {
      const had = a.unions.some((u) => idStr(u.partnerId) === idStr(idB));
      a.unions = a.unions.filter((u) => idStr(u.partnerId) !== idStr(idB));
      if (had) syncSpouseLegacyString(people, a, { forceClear: true });
    }
    if (b && Array.isArray(b.unions)) {
      const had = b.unions.some((u) => idStr(u.partnerId) === idStr(idA));
      b.unions = b.unions.filter((u) => idStr(u.partnerId) !== idStr(idA));
      if (had) syncSpouseLegacyString(people, b, { forceClear: true });
    }
  }

  function syncSpouseLegacyString(people, person, opts) {
    const unions = Array.isArray(person.unions) ? person.unions : [];
    if (!unions.length && !opts?.forceClear) {
      // Preserve legacy free-text spouse names when no structured unions exist!
      return;
    }
    const byId = new Map(people.map((p) => [idStr(p.id), p]));
    const names = unions
      .map((u) => getFullName(byId.get(idStr(u.partnerId))))
      .filter(Boolean);
    person.spouse = names.join(", ").slice(0, 160);
  }

  function findSiblingMoveTargets(people, personId) {
    const targetId = idStr(personId);
    if (!targetId) return { siblings: [], idx: -1, leftTargetId: null, rightTargetId: null };
    const graph = buildGraph(people);
    const current = graph.byId.get(targetId);
    if (!current || current.isSpouseCard || current.isHead) {
      return { siblings: [], idx: -1, leftTargetId: null, rightTargetId: null };
    }
    const pInfo = graph.parentsOf.get(targetId) || {};
    const parentId = pInfo.fatherId || pInfo.legacyParentId || pInfo.motherId || null;
    if (!parentId) return { siblings: [], idx: -1, leftTargetId: null, rightTargetId: null };

    const rawSiblings = (graph.childrenOf.get(parentId) || []).filter((s) => s && !s.isSpouseCard);
    if (rawSiblings.length < 2) return { siblings: rawSiblings, idx: -1, leftTargetId: null, rightTargetId: null };

    const siblings = rawSiblings;
    const idx = siblings.findIndex((s) => idStr(s.id) === targetId);
    if (idx < 0) return { siblings: rawSiblings, idx: -1, leftTargetId: null, rightTargetId: null };

    return {
      parentId,
      siblings,
      idx,
      allSiblings: rawSiblings,
      leftTargetId: idx > 0 ? idStr(siblings[idx - 1].id) : null,
      rightTargetId: idx < siblings.length - 1 ? idStr(siblings[idx + 1].id) : null,
    };
  }

  function getSiblingMoveState(people, personId) {
    const info = findSiblingMoveTargets(people, personId);
    return {
      canLeft: Boolean(info.leftTargetId),
      canRight: Boolean(info.rightTargetId),
      index: info.idx,
      total: info.siblings.length,
    };
  }

  function moveSiblingOrder(people, personId, direction) {
    const dir = Number(direction) < 0 ? -1 : 1;
    const info = findSiblingMoveTargets(people, personId);
    const swapId = dir < 0 ? info.leftTargetId : info.rightTargetId;
    if (!swapId) return { ok: false, people };

    const allIds = info.allSiblings.map((s) => idStr(s.id));
    const idxA = allIds.indexOf(idStr(personId));
    const idxB = allIds.indexOf(swapId);
    if (idxA < 0 || idxB < 0) return { ok: false, people };

    const reorderedIds = allIds.slice();
    const movedId = reorderedIds[idxA];
    reorderedIds[idxA] = reorderedIds[idxB];
    reorderedIds[idxB] = movedId;

    const orderMap = new Map(reorderedIds.map((sid, i) => [sid, i]));
    const nextPeople = people.map((p) => {
      if (!p) return p;
      const pid = idStr(p.id);
      if (!orderMap.has(pid)) return p;
      return { ...p, orderIndex: orderMap.get(pid) };
    });
    const after = getSiblingMoveState(nextPeople, personId);
    return { ok: true, people: nextPeople, ...after };
  }

  const API = {
    BRANCH_PALETTE,
    UNION_STATUSES,
    normSex,
    isDeceased,
    isMarriedInWife,
    parseYear,
    parseFullDate,
    isValidPartialDate,
    compareTuples,
    validatePersonDates,
    validateParentChildDates,
    calcAge,
    formatDateDisplay,
    getFullName,
    composeName,
    splitLegacyName,
    surnameFromName,
    fillSurnames,
    patronymicFromFather,
    fillPatronymics,
    buildGraph,
    computeDescendantStats,
    pickPatriarch,
    computeGenerations,
    computeBranchMap,
    ensureSonLineages,
    applyLineageSurnames,
    filterPeopleByLineage,
    computeLineageStats,
    computeTreeStats,
    wouldCreateCycle,
    validateRelation,
    addUnionSymmetrical,
    removeUnionSymmetrical,
    syncSpouseLegacyString,
    getSiblingMoveState,
    moveSiblingOrder,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = API;
  }
  if (rootScope) {
    rootScope.FTKinship = API;
  }
})(typeof window !== "undefined" ? window : globalThis);
