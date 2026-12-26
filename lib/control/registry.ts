import { ECOSYSTEM_SITES } from "../ecosystem";
import { getEcosystemControls } from "../ecosystem-controls";
import { callMainDb, isMainDbConfigured } from "../main-db";
import { isSafePublicHttpsUrl } from "../security";

export interface ControlAppRecord {
  id: string;
  name: string;
  domain: string;
  url: string;
  healthUrl: string;
  apiHealthUrl: string | null;
  category: "core" | "web" | "media" | "education" | "infrastructure" | "external";
  repo: string;
  branch: string;
  publicIndex: boolean;
  standalone: boolean;
  enabled: boolean;
  maintenance: boolean;
  maintenanceNote: string;
  registrationsOpen: boolean;
  supportsUsers: boolean;
  supportsCacheClear: boolean;
  featureFlags: Record<string, boolean>;
  config: Record<string, string | number | boolean>;
  builtIn: boolean;
  updatedAt: string | null;
}

const APP_METADATA_MAP: Record<
  string,
  {
    apiHealthUrl: string | null;
    category: ControlAppRecord["category"];
    repo: string;
    supportsUsers: boolean;
    supportsCacheClear: boolean;
  }
> = {
  portfolio: {
    apiHealthUrl: "https://www.royalarm.uk/api/ecosystem-status",
    category: "core",
    repo: "RoyalArm001/RoyalArmInfo",
    supportsUsers: false,
    supportsCacheClear: false,
  },
  search: {
    apiHealthUrl: "https://ai.royalarm.uk/api/weather?city=Yerevan",
    category: "core",
    repo: "RoyalArm001/RoyalArmInfo",
    supportsUsers: false,
    supportsCacheClear: true,
  },
  translate: {
    apiHealthUrl: "https://ai.royalarm.uk/translate",
    category: "web",
    repo: "RoyalArm001/RoyalArmInfo",
    supportsUsers: false,
    supportsCacheClear: false,
  },
  software: {
    apiHealthUrl: "https://shop.royalarm.uk/sitemap.xml",
    category: "web",
    repo: "RoyalArm001/RoyalArmInfo",
    supportsUsers: false,
    supportsCacheClear: false,
  },
  it: {
    apiHealthUrl: "https://it.royalarm.uk/api/specialists",
    category: "core",
    repo: "RoyalArm001/RoyalArmInfo",
    supportsUsers: false,
    supportsCacheClear: false,
  },
  haylingo: {
    apiHealthUrl: "https://armeng.royalarm.uk/api/armeng/auth/status",
    category: "education",
    repo: "RoyalArm001/AMEnglishapp",
    supportsUsers: true,
    supportsCacheClear: false,
  },
  kinoarm: {
    apiHealthUrl: "https://kinoarm.royalarm.uk/api/kino/catalog?limit=1",
    category: "media",
    repo: "RoyalArm001/RoyalArmInfo",
    supportsUsers: true,
    supportsCacheClear: false,
  },
  film: {
    apiHealthUrl: "https://film.royalarm.uk/api/kino/catalog?limit=1",
    category: "media",
    repo: "RoyalArm001/RoyalArmInfo",
    supportsUsers: false,
    supportsCacheClear: false,
  },
  genealogy: {
    apiHealthUrl: "https://gen.royalarm.uk/api/gen/auth/me",
    category: "core",
    repo: "RoyalArm001/RoyalArmGN",
    supportsUsers: true,
    supportsCacheClear: false,
  },
};

const DISCOVERED_INFRA_APPS: readonly ControlAppRecord[] = [
  {
    id: "sysadmin",
    name: "RoyalArm Control (SysAdmin)",
    domain: "sysadmin.royalarm.uk",
    url: "https://sysadmin.royalarm.uk/",
    healthUrl: "https://sysadmin.royalarm.uk/",
    apiHealthUrl: "https://sysadmin.royalarm.uk/manifest.webmanifest",
    category: "infrastructure",
    repo: "RoyalArm001/RoyalArmInfo",
    branch: "main",
    publicIndex: false,
    standalone: false,
    enabled: true,
    maintenance: false,
    maintenanceNote: "",
    registrationsOpen: false,
    supportsUsers: false,
    supportsCacheClear: false,
    featureFlags: { twoFactor: true, auditLog: true },
    config: {},
    builtIn: true,
    updatedAt: null,
  },
  {
    id: "db-bridge",
    name: "MySQL / MariaDB Bridge (cPanel)",
    domain: "db.royalarm.uk",
    url: "https://db.royalarm.uk/bridge.php",
    healthUrl: "https://db.royalarm.uk/bridge.php",
    apiHealthUrl: null,
    category: "infrastructure",
    repo: "RoyalArm001/RoyalArmInfo",
    branch: "main",
    publicIndex: false,
    standalone: true,
    enabled: true,
    maintenance: false,
    maintenanceNote: "",
    registrationsOpen: false,
    supportsUsers: false,
    supportsCacheClear: false,
    featureFlags: {},
    config: { expectedHttpStatus: 405 },
    builtIn: true,
    updatedAt: null,
  },
  {
    id: "immich",
    name: "Immich Media Server (Tunnel)",
    domain: "immich.royalarm.uk",
    url: "https://immich.royalarm.uk/",
    healthUrl: "https://immich.royalarm.uk/",
    apiHealthUrl: null,
    category: "external",
    repo: "",
    branch: "main",
    publicIndex: false,
    standalone: true,
    enabled: true,
    maintenance: false,
    maintenanceNote: "",
    registrationsOpen: false,
    supportsUsers: false,
    supportsCacheClear: false,
    featureFlags: {},
    config: { tunnelHost: true },
    builtIn: true,
    updatedAt: null,
  },
  {
    id: "smartcloud",
    name: "SmartCloud (Tunnel)",
    domain: "smartcloud.royalarm.uk",
    url: "https://smartcloud.royalarm.uk/",
    healthUrl: "https://smartcloud.royalarm.uk/",
    apiHealthUrl: null,
    category: "external",
    repo: "",
    branch: "main",
    publicIndex: false,
    standalone: true,
    enabled: true,
    maintenance: false,
    maintenanceNote: "",
    registrationsOpen: false,
    supportsUsers: false,
    supportsCacheClear: false,
    featureFlags: {},
    config: { tunnelHost: true },
    builtIn: true,
    updatedAt: null,
  },
];

export function buildDefaultRegistry(): ControlAppRecord[] {
  const core: ControlAppRecord[] = ECOSYSTEM_SITES.map((s) => {
    const meta = APP_METADATA_MAP[s.key] || {
      apiHealthUrl: null,
      category: "web" as const,
      repo: "RoyalArm001/RoyalArmInfo",
      supportsUsers: false,
      supportsCacheClear: false,
    };
    let domain = "";
    try {
      domain = new URL(s.url).hostname;
    } catch {
      domain = s.key;
    }
    return {
      id: s.key,
      name: s.name,
      domain,
      url: s.url,
      healthUrl: s.url,
      apiHealthUrl: meta.apiHealthUrl,
      category: meta.category,
      repo: meta.repo,
      branch: "main",
      publicIndex: s.publicIndex !== false,
      standalone: Boolean(s.standalone),
      enabled: true,
      maintenance: false,
      maintenanceNote: "",
      registrationsOpen: s.key === "genealogy" || s.key === "haylingo" || s.key === "kinoarm",
      supportsUsers: meta.supportsUsers,
      supportsCacheClear: meta.supportsCacheClear,
      featureFlags: {},
      config: {},
      builtIn: true,
      updatedAt: null,
    };
  });
  return [...core, ...DISCOVERED_INFRA_APPS];
}

function safeJsonObj<T>(raw: unknown, fallback: T): T {
  if (raw && typeof raw === "object") return raw as T;
  if (typeof raw === "string" && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") return parsed as T;
    } catch {
      return fallback;
    }
  }
  return fallback;
}

export async function listControlApps(): Promise<{ apps: ControlAppRecord[]; dynamicBacked: boolean }> {
  const defaults = buildDefaultRegistry();
  const byId = new Map<string, ControlAppRecord>(defaults.map((a) => [a.id, { ...a }]));

  // Merge legacy ecosystem-controls settings (maintenance & registrations)
  const ecoControls = await getEcosystemControls().catch(() => null);
  if (ecoControls) {
    for (const [key, rawState] of Object.entries(ecoControls.apps || {})) {
      const state = rawState as { maintenance?: boolean; note?: string };
      const target = byId.get(key);
      if (target) {
        target.maintenance = Boolean(state?.maintenance);
        target.maintenanceNote = String(state?.note || "");
      }
    }
    const gen = byId.get("genealogy");
    if (gen) gen.registrationsOpen = ecoControls.registrations.genealogy !== false;
    const hl = byId.get("haylingo");
    if (hl) hl.registrationsOpen = ecoControls.registrations.haylingo !== false;
  }

  let dynamicBacked = false;
  if (isMainDbConfigured()) {
    try {
      const res = await callMainDb("control.apps.list");
      const rows = Array.isArray(res?.apps) ? res.apps : [];
      dynamicBacked = true;
      for (const row of rows) {
        const id = String(row.id || "").trim();
        if (!id) continue;
        const existing = byId.get(id);
        const rec: ControlAppRecord = {
          id,
          name: String(row.name || existing?.name || id),
          domain: String(row.domain || existing?.domain || ""),
          url: String(row.url || existing?.url || ""),
          healthUrl: String(row.health_url || existing?.healthUrl || row.url || ""),
          apiHealthUrl: existing?.apiHealthUrl || null,
          category: (row.category || existing?.category || "web") as ControlAppRecord["category"],
          repo: String(row.repo ?? existing?.repo ?? ""),
          branch: String(row.branch || existing?.branch || "main"),
          publicIndex: Boolean(Number(row.public_index ?? (existing?.publicIndex ? 1 : 0))),
          standalone: Boolean(Number(row.standalone ?? (existing?.standalone ? 1 : 0))),
          enabled: Boolean(Number(row.enabled ?? 1)),
          maintenance: Boolean(Number(row.maintenance ?? 0)),
          maintenanceNote: String(row.maintenance_note || ""),
          registrationsOpen: Boolean(Number(row.registrations_open ?? 1)),
          supportsUsers: Boolean(existing?.supportsUsers),
          supportsCacheClear: Boolean(existing?.supportsCacheClear),
          featureFlags: safeJsonObj<Record<string, boolean>>(row.feature_flags_json, existing?.featureFlags || {}),
          config: safeJsonObj<Record<string, string | number | boolean>>(row.config_json, existing?.config || {}),
          builtIn: Boolean(existing?.builtIn),
          updatedAt: row.updated_at ? String(row.updated_at) : null,
        };
        byId.set(id, rec);
      }
    } catch {
      // control_apps table may not be migrated yet; fall back cleanly to built-in + app_settings
    }
  }

  return { apps: Array.from(byId.values()), dynamicBacked };
}

export async function getControlApp(id: string): Promise<ControlAppRecord | null> {
  const { apps } = await listControlApps();
  return apps.find((a) => a.id === id) || null;
}

export function validateAppUrl(url: string): boolean {
  return isSafePublicHttpsUrl(url);
}
