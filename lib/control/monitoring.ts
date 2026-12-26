import { callMainDb, isMainDbConfigured } from "../main-db";
import { isSafePublicHttpsUrl } from "../security";
import type { ControlAppRecord } from "./registry";

export interface AppHealthResult {
  appId: string;
  name: string;
  url: string;
  status: "online" | "degraded" | "offline";
  httpStatus: number;
  latencyMs: number;
  apiCheck: {
    url: string;
    ok: boolean;
    status: number;
    latencyMs: number;
  } | null;
  dbConnectivity: "connected" | "unavailable" | "n/a";
  sslDaysRemaining: number | null;
  message: string;
  checkedAt: string;
}

async function probeUrl(
  url: string,
  expectedStatuses: readonly number[],
  timeoutMs = 6000,
): Promise<{ ok: boolean; status: number; latencyMs: number; error?: string }> {
  if (!isSafePublicHttpsUrl(url)) {
    return { ok: false, status: 0, latencyMs: 0, error: "Blocked by SSRF policy" };
  }
  const started = Date.now();
  try {
    const res = await fetch(url, {
      method: "GET",
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
      headers: { "User-Agent": "RoyalArmControlProbe/2.0" },
    });
    const latencyMs = Date.now() - started;
    const ok = expectedStatuses.includes(res.status) || (res.status >= 200 && res.status < 400);
    return { ok, status: res.status, latencyMs };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      latencyMs: Date.now() - started,
      error: err instanceof Error ? err.message.slice(0, 120) : "Network error",
    };
  }
}

async function checkTlsDays(hostname: string): Promise<number | null> {
  // TLS peer-certificate check works on Node.js runtime; skipped gracefully on edge/Workers.
  if (typeof process === "undefined" || !process.versions?.node) return null;
  try {
    const tls = await import("node:tls");
    if (typeof tls.connect !== "function") return null;
    return await new Promise<number | null>((resolve) => {
      const timer = setTimeout(() => {
        try { sock.destroy(); } catch {}
        resolve(null);
      }, 2500);
      const sock = tls.connect({ host: hostname, port: 443, servername: hostname, rejectUnauthorized: false }, () => {
        clearTimeout(timer);
        try {
          const cert = sock.getPeerCertificate();
          if (cert?.valid_to) {
            const exp = Date.parse(cert.valid_to);
            if (Number.isFinite(exp)) {
              const days = Math.floor((exp - Date.now()) / 86_400_000);
              sock.end();
              resolve(days);
              return;
            }
          }
        } catch {
          // ignore
        }
        sock.end();
        resolve(null);
      });
      sock.on("error", () => {
        clearTimeout(timer);
        resolve(null);
      });
    });
  } catch {
    return null;
  }
}

export async function probeAppHealth(
  app: ControlAppRecord,
  opts: { includeTls?: boolean } = {},
): Promise<AppHealthResult> {
  const checkedAt = new Date().toISOString();
  const expected =
    app.id === "db-bridge"
      ? [405]
      : app.id === "sysadmin"
        ? [200, 302, 401]
        : [200, 301, 302, 308];

  const primary = await probeUrl(app.healthUrl || app.url, expected);

  let apiCheck: AppHealthResult["apiCheck"] = null;
  if (app.apiHealthUrl && isSafePublicHttpsUrl(app.apiHealthUrl)) {
    const apiRes = await probeUrl(app.apiHealthUrl, [200]);
    apiCheck = {
      url: app.apiHealthUrl,
      ok: apiRes.ok,
      status: apiRes.status,
      latencyMs: apiRes.latencyMs,
    };
  }

  let dbConnectivity: AppHealthResult["dbConnectivity"] = "n/a";
  if (app.id === "db-bridge" || app.id === "genealogy" || app.id === "haylingo" || app.id === "it") {
    if (isMainDbConfigured()) {
      try {
        const ping = await callMainDb("ping");
        dbConnectivity = ping?.ok ? "connected" : "unavailable";
      } catch {
        dbConnectivity = "unavailable";
      }
    } else {
      dbConnectivity = "unavailable";
    }
  }

  let status: AppHealthResult["status"] = "online";
  let message = "OK";
  if (!primary.ok) {
    status = "offline";
    message = primary.error || `HTTP ${primary.status}`;
  } else if ((apiCheck && !apiCheck.ok) || dbConnectivity === "unavailable" || primary.latencyMs > 2500) {
    status = "degraded";
    message =
      apiCheck && !apiCheck.ok
        ? `API check failed (${apiCheck.status})`
        : dbConnectivity === "unavailable"
          ? "Database unavailable"
          : `High latency (${primary.latencyMs}ms)`;
  }

  let sslDaysRemaining: number | null = null;
  if (opts.includeTls && app.domain) {
    sslDaysRemaining = await checkTlsDays(app.domain);
  }

  return {
    appId: app.id,
    name: app.name,
    url: app.healthUrl || app.url,
    status,
    httpStatus: primary.status,
    latencyMs: primary.latencyMs,
    apiCheck,
    dbConnectivity,
    sslDaysRemaining,
    message,
    checkedAt,
  };
}

export async function probeAllApps(
  apps: readonly ControlAppRecord[],
  opts: { persist?: boolean; includeTls?: boolean } = {},
): Promise<AppHealthResult[]> {
  const results = await Promise.all(
    apps.filter((a) => a.enabled).map((a) => probeAppHealth(a, { includeTls: opts.includeTls })),
  );

  if (opts.persist && isMainDbConfigured() && results.length > 0) {
    try {
      await callMainDb("control.incidents.record_batch", {
        items: results.map((r) => ({
          appId: r.appId,
          status: r.status,
          httpStatus: r.httpStatus,
          latencyMs: r.latencyMs,
          message: r.message,
          checkedAt: r.checkedAt,
        })),
      });
    } catch {
      // control_incidents table may not exist yet; keep probe working.
    }
  }
  return results;
}
