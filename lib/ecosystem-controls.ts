import { ECOSYSTEM_SITES } from "./ecosystem";
import { callMainDb, isMainDbConfigured } from "./main-db";

export const CONTROLS_KEY = "royalarm:ecosystem-controls";
const CACHE_TTL_MS = 30_000;

export interface AppControlState {
  maintenance: boolean;
  note: string;
}

export interface EcosystemControls {
  apps: Record<string, AppControlState>;
  registrations: {
    genealogy: boolean;
    haylingo: boolean;
  };
  announcement: {
    enabled: boolean;
    text: string;
    level: "info" | "warning";
  };
  updatedAt: string | null;
}

let cachedControls: { value: EcosystemControls; expiresAt: number } | null = null;

export function defaultEcosystemControls(): EcosystemControls {
  const apps: Record<string, AppControlState> = {};
  for (const site of ECOSYSTEM_SITES) {
    apps[site.key] = { maintenance: false, note: "" };
  }
  return {
    apps,
    registrations: {
      genealogy: true,
      haylingo: true,
    },
    announcement: {
      enabled: false,
      text: "",
      level: "info",
    },
    updatedAt: null,
  };
}

export function sanitizeControls(raw: unknown): EcosystemControls {
  const base = defaultEcosystemControls();
  if (!raw || typeof raw !== "object") return base;
  const obj = raw as Record<string, unknown>;

  if (obj.apps && typeof obj.apps === "object") {
    const rawApps = obj.apps as Record<string, unknown>;
    for (const site of ECOSYSTEM_SITES) {
      const entry = rawApps[site.key];
      if (entry && typeof entry === "object") {
        const e = entry as Record<string, unknown>;
        base.apps[site.key] = {
          maintenance: Boolean(e.maintenance),
          note: String(e.note || "").trim().slice(0, 240),
        };
      }
    }
  }

  if (obj.registrations && typeof obj.registrations === "object") {
    const r = obj.registrations as Record<string, unknown>;
    base.registrations = {
      genealogy: r.genealogy !== false,
      haylingo: r.haylingo !== false,
    };
  }

  if (obj.announcement && typeof obj.announcement === "object") {
    const a = obj.announcement as Record<string, unknown>;
    base.announcement = {
      enabled: Boolean(a.enabled),
      text: String(a.text || "").trim().slice(0, 320),
      level: a.level === "warning" ? "warning" : "info",
    };
  }

  if (typeof obj.updatedAt === "string" && obj.updatedAt.trim()) {
    base.updatedAt = obj.updatedAt.trim().slice(0, 40);
  }
  return base;
}

export async function getEcosystemControls({ bypassCache = false } = {}): Promise<EcosystemControls> {
  if (!bypassCache && cachedControls && cachedControls.expiresAt > Date.now()) {
    return cachedControls.value;
  }
  if (!isMainDbConfigured()) {
    return defaultEcosystemControls();
  }
  try {
    const res = await callMainDb("push.get_setting", { key: CONTROLS_KEY });
    const value = sanitizeControls(res?.value);
    cachedControls = { value, expiresAt: Date.now() + CACHE_TTL_MS };
    return value;
  } catch {
    return cachedControls?.value || defaultEcosystemControls();
  }
}

export async function saveEcosystemControls(input: unknown): Promise<EcosystemControls> {
  const clean = sanitizeControls(input);
  clean.updatedAt = new Date().toISOString();
  await callMainDb("push.set_setting", { key: CONTROLS_KEY, value: clean });
  cachedControls = { value: clean, expiresAt: Date.now() + CACHE_TTL_MS };
  return clean;
}

export async function isRegistrationOpen(app: "genealogy" | "haylingo"): Promise<boolean> {
  try {
    const controls = await getEcosystemControls();
    return controls.registrations[app] !== false;
  } catch {
    return true;
  }
}
