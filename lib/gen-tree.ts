import { createHmac, timingSafeEqual } from "node:crypto";

const SAFE_DATA_IMG_RE = /^data:image\/(?:jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i;
const MAX_PHOTO_CHARS = 240_000;
const ALLOWED_UNION_STATUSES = new Set(["married", "divorced", "widowed", "separated", "partner"]);
const SAFE_DATE_RE = /^\d{4}(?:-(?:0[1-9]|1[0-2])(?:-(?:0[1-9]|[12]\d|3[01]))?)?$/;

function sanitizeNoProto<T extends Record<string, unknown>>(obj: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (k === "__proto__" || k === "constructor" || k === "prototype") continue;
    out[k] = v;
  }
  return out as T;
}

export function sanitizeGenPhotoUrl(raw: unknown): string {
  const s = String(raw || "").trim();
  if (!s) return "";
  if (s.length > MAX_PHOTO_CHARS) return "";
  if (SAFE_DATA_IMG_RE.test(s)) return s;
  if (/^https?:\/\//i.test(s) && s.length <= 2048) return s;
  return "";
}

export function sanitizeGenSocialUrl(raw: unknown): string {
  const s = String(raw || "").trim();
  if (!s || s.length > 1024) return "";
  if (/^https?:\/\//i.test(s)) return s;
  return "";
}

function cleanStr(raw: unknown, maxLen: number): string {
  return typeof raw === "string" ? raw.trim().slice(0, maxLen) : "";
}

function cleanYear(raw: unknown): number | null {
  if (raw === null || raw === undefined) return null;
  const s = String(raw).trim();
  if (!s) return null;
  const n = Number(s);
  if (!Number.isFinite(n) || n < 0 || n > 2200) return null;
  return Math.round(n);
}

function isLeapYear(y: number): boolean {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

function daysInMonth(y: number, m: number): number {
  if (m === 2) return isLeapYear(y) ? 29 : 28;
  return [4, 6, 9, 11].includes(m) ? 30 : 31;
}

export function isValidPartialDate(raw: unknown): boolean {
  const s = typeof raw === "string" ? raw.trim() : "";
  if (!s) return true;
  if (/^\d{4}$/.test(s)) {
    const y = Number(s);
    return y >= 0 && y <= 2200;
  }
  const ym = /^(\d{4})-(\d{2})$/.exec(s);
  if (ym) {
    const y = Number(ym[1]), m = Number(ym[2]);
    return y >= 0 && y <= 2200 && m >= 1 && m <= 12;
  }
  const ymd = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (ymd) {
    const y = Number(ymd[1]), m = Number(ymd[2]), d = Number(ymd[3]);
    return y >= 0 && y <= 2200 && m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(y, m);
  }
  return false;
}

function parsePartialTuple(dateStr: string, yearVal: number | null): { y: number; m: number | null; d: number | null } | null {
  const s = typeof dateStr === "string" ? dateStr.trim() : "";
  const ymd = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (ymd) return { y: Number(ymd[1]), m: Number(ymd[2]), d: Number(ymd[3]) };
  const ym = /^(\d{4})-(\d{2})$/.exec(s);
  if (ym) return { y: Number(ym[1]), m: Number(ym[2]), d: null };
  if (/^\d{4}$/.test(s)) return { y: Number(s), m: null, d: null };
  return yearVal !== null ? { y: yearVal, m: null, d: null } : null;
}

function compareTuples(
  a: { y: number; m: number | null; d: number | null },
  b: { y: number; m: number | null; d: number | null },
): number {
  if (a.y !== b.y) return a.y - b.y;
  if (a.m !== null && b.m !== null && a.m !== b.m) return a.m - b.m;
  if (a.m !== null && b.m !== null && a.d !== null && b.d !== null && a.d !== b.d) return a.d - b.d;
  return 0;
}

function cleanPartialDate(raw: unknown): string {
  const s = cleanStr(raw, 20);
  if (!s) return "";
  return SAFE_DATE_RE.test(s) && isValidPartialDate(s) ? s : "";
}

export function validateTreeDatesAndLinks(
  rawPeople: unknown[],
  todayOverride?: Date,
): { ok: boolean; error?: string } {
  const now = todayOverride instanceof Date ? todayOverride : new Date();
  const today = { y: now.getUTCFullYear(), m: now.getUTCMonth() + 1, d: now.getUTCDate() };
  const byId = new Map<string, Record<string, unknown>>();

  for (const item of rawPeople) {
    if (!item || typeof item !== "object") continue;
    const p = sanitizeNoProto(item as Record<string, unknown>);
    const id = hasExplicitStringId(p.id);
    if (!id) continue;
    byId.set(id, p);

    const bRaw = typeof p.birthDate === "string" ? p.birthDate.trim() : "";
    const dRaw = typeof p.deathDate === "string" ? p.deathDate.trim() : "";
    if (bRaw && !isValidPartialDate(bRaw)) {
      return { ok: false, error: `Անվավեր ծննդյան ամսաթիվ (${bRaw})՝ ${cleanStr(p.name, 80) || id}` };
    }
    if (dRaw && !isValidPartialDate(dRaw)) {
      return { ok: false, error: `Անվավեր մահվան ամսաթիվ (${dRaw})՝ ${cleanStr(p.name, 80) || id}` };
    }

    const bYear = cleanYear(p.birthYear);
    const dYear = cleanYear(p.deathYear);
    const bDateYear = yearFromPartialDate(bRaw);
    const dDateYear = yearFromPartialDate(dRaw);

    if (bYear !== null && bDateYear !== null && bYear !== bDateYear) {
      return { ok: false, error: `Ծննդյան տարեթիվը (${bYear}) հակասում է ամսաթվին (${bRaw})՝ ${cleanStr(p.name, 80) || id}` };
    }
    if (dYear !== null && dDateYear !== null && dYear !== dDateYear) {
      return { ok: false, error: `Մահվան տարեթիվը (${dYear}) հակասում է ամսաթվին (${dRaw})՝ ${cleanStr(p.name, 80) || id}` };
    }

    const birth = parsePartialTuple(bRaw, bYear);
    const death = parsePartialTuple(dRaw, dYear);

    if (birth && compareTuples(birth, today) > 0) {
      return { ok: false, error: `Ծննդյան ամսաթիվը չի կարող ապագայում լինել՝ ${cleanStr(p.name, 80) || id}` };
    }
    if (death && compareTuples(death, today) > 0) {
      return { ok: false, error: `Մահվան ամսաթիվը չի կարող ապագայում լինել՝ ${cleanStr(p.name, 80) || id}` };
    }
    if (birth && death) {
      if (compareTuples(death, birth) < 0) {
        return { ok: false, error: `Մահվան ամսաթիվը չի կարող նախորդել ծննդյանը՝ ${cleanStr(p.name, 80) || id}` };
      }
      if (death.y - birth.y > 130) {
        return { ok: false, error: `Անտրամաբանական կյանքի տևողություն (${death.y - birth.y} տ.)՝ ${cleanStr(p.name, 80) || id}` };
      }
    }
  }

  // Parent vs child logical date checks
  for (const [id, p] of byId.entries()) {
    const childName = cleanStr(p.name, 80) || id;
    const cBirth = parsePartialTuple(
      typeof p.birthDate === "string" ? p.birthDate : "",
      cleanYear(p.birthYear),
    );
    if (!cBirth) continue;

    const checks: Array<[string | null, "father" | "mother" | "parent"]> = [
      [hasExplicitStringId(p.fatherId), "father"],
      [hasExplicitStringId(p.motherId), "mother"],
    ];
    const leg = hasExplicitStringId(p.parentId);
    if (leg && leg !== hasExplicitStringId(p.fatherId) && leg !== hasExplicitStringId(p.motherId)) {
      checks.push([leg, "parent"]);
    }

    for (const [parId, role] of checks) {
      if (!parId || parId === id) continue;
      const par = byId.get(parId);
      if (!par) continue;
      const pBirth = parsePartialTuple(
        typeof par.birthDate === "string" ? par.birthDate : "",
        cleanYear(par.birthYear),
      );
      const pDeath = parsePartialTuple(
        typeof par.deathDate === "string" ? par.deathDate : "",
        cleanYear(par.deathYear),
      );
      if (pBirth) {
        if (compareTuples(cBirth, pBirth) <= 0 || cBirth.y - pBirth.y < 10) {
          return {
            ok: false,
            error: `Երեխայի ծննդյան տարին (${cBirth.y}) չի կարող նախորդել կամ չափազանց մոտ լինել ծնողին (${pBirth.y})՝ ${childName}`,
          };
        }
        const maxDiff = role === "mother" ? 100 : 110;
        if (cBirth.y - pBirth.y > maxDiff) {
          return {
            ok: false,
            error: `Ծնողի և երեխայի տարիքային տարբերությունն անտրամաբանական է (${cBirth.y - pBirth.y} տ.)՝ ${childName}`,
          };
        }
      }
      if (pDeath) {
        const allowAfter = role === "mother" ? 0 : 1;
        if (cBirth.y > pDeath.y + allowAfter) {
          return {
            ok: false,
            error: `Երեխայի ծննդյան տարին (${cBirth.y}) ծնողի մահից (${pDeath.y}) հետո է՝ ${childName}`,
          };
        }
      }
    }
  }

  return { ok: true };
}

function yearFromPartialDate(dateStr: string): number | null {
  if (!dateStr) return null;
  const m = dateStr.match(/^(\d{4})/);
  if (!m) return null;
  return cleanYear(m[1]);
}

function normalizeSex(rawSex: unknown, rawGender: unknown): { sex: "M" | "F" | ""; gender: "m" | "f" | "" } {
  const combined = String(rawSex || rawGender || "").trim().toLowerCase();
  if (
    combined === "m" ||
    combined === "male" ||
    combined === "man" ||
    combined === "1" ||
    combined === "տ" ||
    combined === "տղամարդ" ||
    combined === "мужской"
  ) {
    return { sex: "M", gender: "m" };
  }
  if (
    combined === "f" ||
    combined === "female" ||
    combined === "woman" ||
    combined === "2" ||
    combined === "կ" ||
    combined === "կին" ||
    combined === "աղջիկ" ||
    combined === "женский"
  ) {
    return { sex: "F", gender: "f" };
  }
  return { sex: "", gender: "" };
}

function sanitizeSocialLinks(raw: unknown, primaryUrl: string): Array<{ label: string; url: string }> {
  const out: Array<{ label: string; url: string }> = [];
  const seen = new Set<string>();
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (!item || typeof item !== "object") continue;
      const obj = sanitizeNoProto(item as Record<string, unknown>);
      const url = sanitizeGenSocialUrl(obj.url);
      if (!url || seen.has(url)) continue;
      seen.add(url);
      out.push({ label: cleanStr(obj.label, 80), url });
      if (out.length >= 10) break;
    }
  }
  if (primaryUrl && !seen.has(primaryUrl)) {
    out.unshift({ label: "", url: primaryUrl });
  }
  return out;
}

function sanitizeDocuments(raw: unknown): Array<{ id: string; title: string; url: string; docType: string; note: string }> {
  if (!Array.isArray(raw)) return [];
  const out: Array<{ id: string; title: string; url: string; docType: string; note: string }> = [];
  const seen = new Set<string>();
  for (let i = 0; i < raw.length && out.length < 20; i++) {
    const item = raw[i];
    if (!item || typeof item !== "object") continue;
    const obj = sanitizeNoProto(item as Record<string, unknown>);
    const title = cleanStr(obj.title, 160);
    const url = sanitizeGenSocialUrl(obj.url);
    const note = cleanStr(obj.note, 500);
    if (!title && !url) continue;
    const id = cleanStr(obj.id, 64) || `DOC-${i + 1}`;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({
      id,
      title: title || url,
      url,
      docType: cleanStr(obj.docType, 64),
      note,
    });
  }
  return out;
}

function hasExplicitStringId(v: unknown): string | null {
  if (v === null || v === undefined) return null;
  const s = String(v).trim().slice(0, 64);
  return s !== "" ? s : null;
}

export interface NormalizedUnion {
  id: string;
  partnerA: string;
  partnerB: string;
  status: string;
  startDate: string;
  startYear: number | null;
  endDate: string;
  endYear: number | null;
  place: string;
  note: string;
}

export function validateAndNormalizeTree(
  rawPeople: unknown[],
  rawBranches: unknown[],
  rawUnions: unknown[] = [],
  requestedRootId?: unknown,
) {
  const seen = new Set<string>();
  const cleanPeople: Record<string, unknown>[] = [];
  const rawUnionEntries: Array<{
    id: string;
    a: string;
    b: string;
    status: string;
    startDate: string;
    startYear: number | null;
    endDate: string;
    endYear: number | null;
    place: string;
    note: string;
  }> = [];

  for (const item of rawPeople) {
    if (!item || typeof item !== "object") continue;
    const p = sanitizeNoProto(item as Record<string, unknown>);
    const id = hasExplicitStringId(p.id);
    if (!id || seen.has(id)) continue;

    const firstName = cleanStr(p.firstName, 80);
    const lastName = cleanStr(p.lastName, 80);
    const patronymic = cleanStr(p.patronymic, 80);
    const fallbackName = [firstName, lastName].filter(Boolean).join(" ").trim();
    const name = (cleanStr(p.name, 160) || fallbackName).slice(0, 160);
    if (!name) continue;
    seen.add(id);

    // IMPORTANT: Keep legacy parentId strictly separate from explicit fatherId / motherId!
    // Never automatically promote an ambiguous legacy parentId to fatherId or motherId.
    let fatherId = hasExplicitStringId(p.fatherId);
    let motherId = hasExplicitStringId(p.motherId);
    let parentId = hasExplicitStringId(p.parentId);

    if (fatherId === id) fatherId = null;
    if (motherId === id) motherId = null;
    if (parentId === id) parentId = null;
    if (fatherId && motherId && fatherId === motherId) motherId = null;

    const { sex, gender } = normalizeSex(p.sex, p.gender);

    const birthDate = cleanPartialDate(p.birthDate);
    const deathDate = cleanPartialDate(p.deathDate);
    const birthYear = cleanYear(p.birthYear) ?? yearFromPartialDate(birthDate);
    const deathYear = cleanYear(p.deathYear) ?? yearFromPartialDate(deathDate);
    const deceased = Boolean(p.deceased) || p.status === "deceased" || deathYear !== null || Boolean(deathDate);

    const primarySocialUrl = sanitizeGenSocialUrl(p.socialUrl ?? p.social);
    const socialLinks = sanitizeSocialLinks(p.socialLinks, primarySocialUrl);
    const documents = sanitizeDocuments(p.documents);

    const biography = cleanStr(p.biography, 4000);
    const note = cleanStr(p.note, 2000);

    // Collect embedded symmetric union entries (deduplicated later)
    if (Array.isArray(p.unions)) {
      for (const u of p.unions) {
        if (!u || typeof u !== "object") continue;
        const uObj = sanitizeNoProto(u as Record<string, unknown>);
        const partnerId = hasExplicitStringId(uObj.partnerId);
        if (!partnerId || partnerId === id) continue;
        const stRaw = cleanStr(uObj.status, 24).toLowerCase();
        const startDate = cleanPartialDate(uObj.startDate);
        const endDate = cleanPartialDate(uObj.endDate);
        rawUnionEntries.push({
          id: cleanStr(uObj.id, 64),
          a: id,
          b: partnerId,
          status: ALLOWED_UNION_STATUSES.has(stRaw) ? stRaw : "married",
          startDate,
          startYear: cleanYear(uObj.startYear) ?? yearFromPartialDate(startDate),
          endDate,
          endYear: cleanYear(uObj.endYear) ?? yearFromPartialDate(endDate),
          place: cleanStr(uObj.place, 160),
          note: cleanStr(uObj.note, 500),
        });
      }
    }

    const cleanPerson: Record<string, unknown> = {
      ...p,
      id,
      name,
      firstName,
      lastName,
      patronymic,
      parentId,
      fatherId,
      motherId,
      spouse: cleanStr(p.spouse, 160),
      unions: [],
      isSpouseCard: Boolean(p.isSpouseCard),
      isHead: Boolean(p.isHead),
      birthDate,
      birthYear,
      birthPlace: cleanStr(p.birthPlace, 160),
      residence: cleanStr(p.residence, 160),
      deathDate,
      deathYear,
      deceased,
      status: deceased ? "deceased" : "alive",
      burialPlace: cleanStr(p.burialPlace, 160),
      occupation: cleanStr(p.occupation, 160),
      biography,
      source: cleanStr(p.source, 320),
      sex,
      gender,
      photoUrl: sanitizeGenPhotoUrl(p.photoUrl ?? p.photo),
      socialUrl: primarySocialUrl || (socialLinks[0]?.url ?? ""),
      socialLinks,
      documents,
      note,
      clan: hasExplicitStringId(p.clan) ? String(p.clan).trim().slice(0, 80) : null,
      ...(p.orderIndex !== null && p.orderIndex !== "" && p.orderIndex !== undefined && Number.isFinite(Number(p.orderIndex))
        ? { orderIndex: Math.trunc(Number(p.orderIndex)) }
        : {}),
    };
    if (typeof p.autoLastName === "boolean") cleanPerson.autoLastName = p.autoLastName;
    if (typeof p.autoFromLineage === "boolean") cleanPerson.autoFromLineage = p.autoFromLineage;
    if (typeof p.autoPatronymic === "boolean") cleanPerson.autoPatronymic = p.autoPatronymic;
    cleanPeople.push(cleanPerson);
  }

  // Also collect optional top-level GEDCOM-style unions array
  if (Array.isArray(rawUnions)) {
    for (const u of rawUnions) {
      if (!u || typeof u !== "object") continue;
      const uObj = sanitizeNoProto(u as Record<string, unknown>);
      const a = hasExplicitStringId(uObj.partnerA ?? uObj.a);
      const b = hasExplicitStringId(uObj.partnerB ?? uObj.b);
      if (!a || !b || a === b) continue;
      const stRaw = cleanStr(uObj.status, 24).toLowerCase();
      const startDate = cleanPartialDate(uObj.startDate);
      const endDate = cleanPartialDate(uObj.endDate);
      rawUnionEntries.push({
        id: cleanStr(uObj.id, 64),
        a,
        b,
        status: ALLOWED_UNION_STATUSES.has(stRaw) ? stRaw : "married",
        startDate,
        startYear: cleanYear(uObj.startYear) ?? yearFromPartialDate(startDate),
        endDate,
        endYear: cleanYear(uObj.endYear) ?? yearFromPartialDate(endDate),
        place: cleanStr(uObj.place, 160),
        note: cleanStr(uObj.note, 500),
      });
    }
  }

  const byId = new Map(cleanPeople.map((p) => [String(p.id), p]));

  // Validate parent existence + gender rules (never store mother as father, or father as mother)
  for (const p of cleanPeople) {
    if (p.fatherId) {
      const f = byId.get(String(p.fatherId));
      if (!f || f.sex === "F") {
        p.fatherId = null;
      }
    }
    if (p.motherId) {
      const m = byId.get(String(p.motherId));
      if (!m || m.sex === "M") {
        p.motherId = null;
      }
    }
    if (p.parentId && !byId.has(String(p.parentId))) {
      p.parentId = null;
    }
    // Keep legacy parentId aligned when explicit father/mother is set,
    // while leaving ambiguous legacy parentId untouched if neither fatherId nor motherId is set.
    if (p.fatherId) {
      p.parentId = p.fatherId;
    } else if (!p.parentId && p.motherId) {
      p.parentId = p.motherId;
    }
  }

  // Break any circular references across ALL parent links (fatherId, motherId, parentId)
  const breakFieldCycle = (field: "fatherId" | "motherId" | "parentId") => {
    for (const p of cleanPeople) {
      const start = p[field] ? String(p[field]) : null;
      if (!start) continue;
      const visited = new Set<string>([String(p.id)]);
      const stack: string[] = [start];
      let hasCycle = false;
      while (stack.length) {
        const cur = stack.pop()!;
        if (cur === String(p.id)) {
          hasCycle = true;
          break;
        }
        if (visited.has(cur)) continue;
        visited.add(cur);
        const node = byId.get(cur);
        if (!node) continue;
        if (node.fatherId) stack.push(String(node.fatherId));
        if (node.motherId) stack.push(String(node.motherId));
        if (node.parentId) stack.push(String(node.parentId));
      }
      if (hasCycle) {
        p[field] = null;
      }
    }
  };
  breakFieldCycle("fatherId");
  breakFieldCycle("motherId");
  breakFieldCycle("parentId");

  // Re-ensure primary legacy link remains valid if fatherId survived and parentId got nulled
  for (const p of cleanPeople) {
    if (p.fatherId && !p.parentId) p.parentId = p.fatherId;
  }

  // Deduplicate and symmetrically attach marriage/union records
  const unionMap = new Map<string, NormalizedUnion>();
  let uSeq = 1;
  for (const entry of rawUnionEntries) {
    if (!byId.has(entry.a) || !byId.has(entry.b)) continue;
    const [partnerA, partnerB] = entry.a < entry.b ? [entry.a, entry.b] : [entry.b, entry.a];
    const key = `${partnerA}::${partnerB}`;
    const existing = unionMap.get(key);
    if (!existing) {
      unionMap.set(key, {
        id: entry.id || `U-${String(uSeq++).padStart(4, "0")}`,
        partnerA,
        partnerB,
        status: entry.status,
        startDate: entry.startDate,
        startYear: entry.startYear,
        endDate: entry.endDate,
        endYear: entry.endYear,
        place: entry.place,
        note: entry.note,
      });
    } else {
      // Merge richer non-empty metadata without duplicating the union
      if (!existing.startDate && entry.startDate) existing.startDate = entry.startDate;
      if (existing.startYear == null && entry.startYear != null) existing.startYear = entry.startYear;
      if (!existing.endDate && entry.endDate) existing.endDate = entry.endDate;
      if (existing.endYear == null && entry.endYear != null) existing.endYear = entry.endYear;
      if (!existing.place && entry.place) existing.place = entry.place;
      if (!existing.note && entry.note) existing.note = entry.note;
    }
  }

  const unions = Array.from(unionMap.values());
  const unionsByPerson = new Map<string, Array<Record<string, unknown>>>();
  for (const u of unions) {
    const aRec = {
      id: u.id,
      partnerId: u.partnerB,
      status: u.status,
      startDate: u.startDate,
      startYear: u.startYear,
      endDate: u.endDate,
      endYear: u.endYear,
      place: u.place,
      note: u.note,
    };
    const bRec = {
      id: u.id,
      partnerId: u.partnerA,
      status: u.status,
      startDate: u.startDate,
      startYear: u.startYear,
      endDate: u.endDate,
      endYear: u.endYear,
      place: u.place,
      note: u.note,
    };
    if (!unionsByPerson.has(u.partnerA)) unionsByPerson.set(u.partnerA, []);
    if (!unionsByPerson.has(u.partnerB)) unionsByPerson.set(u.partnerB, []);
    unionsByPerson.get(u.partnerA)!.push(aRec);
    unionsByPerson.get(u.partnerB)!.push(bRec);
  }

  for (const p of cleanPeople) {
    const list = unionsByPerson.get(String(p.id)) || [];
    p.unions = list;
    // Sync legacy spouse display string from linked spouse cards (if any exist)
    if (list.length) {
      const names = list
        .map((u) => String(byId.get(String(u.partnerId))?.name || "").trim())
        .filter(Boolean);
      if (names.length) p.spouse = names.join(", ").slice(0, 160);
    }
  }

  const seenClan = new Set<string>();
  const cleanBranches: Record<string, unknown>[] = [];
  for (const b of rawBranches) {
    if (!b || typeof b !== "object") continue;
    const obj = sanitizeNoProto(b as Record<string, unknown>);
    const clan = cleanStr(obj.clan, 80);
    if (!clan || seenClan.has(clan)) continue;
    seenClan.add(clan);
    const outBranch: Record<string, unknown> = {
      clan,
      name: cleanStr(obj.name, 120) || clan,
      color:
        /^#[0-9a-f]{3,8}$/i.test(String(obj.color || "")) || /^hsl\(/i.test(String(obj.color || ""))
          ? String(obj.color)
          : "#55C9A5",
    };
    const founderId = hasExplicitStringId(obj.founderId);
    if (founderId) outBranch.founderId = founderId;
    const surname = cleanStr(obj.surname, 80);
    if (surname) outBranch.surname = surname;
    if (obj.autoSurname === true) outBranch.autoSurname = true;
    if (obj.customName === true) outBranch.customName = true;
    if (obj.customColor === true) outBranch.customColor = true;
    if (obj.autoCreated === true) outBranch.autoCreated = true;
    cleanBranches.push(outBranch);
  }

  // Normalize single persisted patriarch / rootId (account-scoped inside people_json)
  let resolvedRootId: string | null = null;
  const reqRoot = hasExplicitStringId(requestedRootId);
  if (reqRoot && byId.has(reqRoot)) {
    resolvedRootId = reqRoot;
  } else {
    const flagged = cleanPeople.find((p) => p.isHead === true);
    if (flagged) resolvedRootId = String(flagged.id);
  }
  for (const p of cleanPeople) {
    p.isHead = resolvedRootId !== null && String(p.id) === resolvedRootId;
  }

  return { people: cleanPeople, branches: cleanBranches, unions, rootId: resolvedRootId };
}

function resetKey(): Buffer {
  const base =
    process.env.GEN_SESSION_SECRET?.trim() ||
    process.env.ROYALARM_IT_SESSION_SECRET?.trim() ||
    process.env.MAIN_DB_API_TOKEN?.trim() ||
    "gen-reset-fallback";
  return createHmac("sha256", base).update("royalarm-gen-reset-v1").digest();
}

export function signGenResetToken(userId: string, hashPrefix: string, ttlMs = 60 * 60 * 1000): string {
  const exp = Date.now() + ttlMs;
  const payload = `${userId}.${exp}`;
  const sig = createHmac("sha256", resetKey()).update(`${payload}.${hashPrefix}`).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyGenResetToken(token: string, hashPrefix: string): string | null {
  const parts = String(token || "").trim().split(".");
  if (parts.length !== 3) return null;
  const [userId, expStr, sig] = parts;
  if (!/^\d+$/.test(userId)) return null;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Date.now()) return null;
  const expected = createHmac("sha256", resetKey()).update(`${userId}.${expStr}.${hashPrefix}`).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return userId;
}
