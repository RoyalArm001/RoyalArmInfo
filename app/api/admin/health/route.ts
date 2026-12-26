import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "../../../../lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Strictly allowlisted hosts (prevents SSRF).
const TARGETS = [
  { key: "apex", label: "Portfolio (Apex)", url: "https://royalarm.uk/", expect: [200, 301, 302, 308] },
  { key: "www", label: "Portfolio (www)", url: "https://www.royalarm.uk/", expect: [200] },
  { key: "ai", label: "Search", url: "https://ai.royalarm.uk/", expect: [200] },
  { key: "shop", label: "Software Catalog", url: "https://shop.royalarm.uk/", expect: [200] },
  { key: "it", label: "IT Support", url: "https://it.royalarm.uk/", expect: [200] },
  { key: "kinoarm", label: "KinoArm", url: "https://kinoarm.royalarm.uk/", expect: [200] },
  { key: "film", label: "Film", url: "https://film.royalarm.uk/", expect: [200] },
  { key: "armeng", label: "HayLingo", url: "https://armeng.royalarm.uk/", expect: [200] },
  { key: "gen", label: "RoyalArm GEN", url: "https://gen.royalarm.uk/", expect: [200] },
  { key: "sysadmin", label: "SysAdmin Panel", url: "https://sysadmin.royalarm.uk/", expect: [200, 302, 401] },
  { key: "db", label: "MySQL Bridge", url: "https://db.royalarm.uk/bridge.php", expect: [405] },
] as const;

export async function GET(request: NextRequest) {
  if (!isAdmin(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const results = await Promise.all(
    TARGETS.map(async (t) => {
      const started = Date.now();
      try {
        const res = await fetch(t.url, {
          method: "GET",
          redirect: "manual",
          cache: "no-store",
          signal: AbortSignal.timeout(6000),
          headers: { "User-Agent": "RoyalArmAdminHealth/1.0" },
        });
        const ok = (t.expect as readonly number[]).includes(res.status);
        return {
          key: t.key,
          label: t.label,
          url: t.url,
          status: res.status,
          ok,
          latencyMs: Date.now() - started,
        };
      } catch {
        return {
          key: t.key,
          label: t.label,
          url: t.url,
          status: 0,
          ok: false,
          latencyMs: Date.now() - started,
        };
      }
    }),
  );

  return NextResponse.json(
    {
      ok: true,
      checkedAt: new Date().toISOString(),
      healthy: results.filter((r) => r.ok).length,
      total: results.length,
      results,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
