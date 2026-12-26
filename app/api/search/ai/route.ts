import { NextRequest } from "next/server";
import { generateGroundedAnswer, getAiProvidersStatus } from "../../../../lib/search/ai";
import { getClientIp, isAllowedOrigin } from "../../../../lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const rlMap = new Map<string, { count: number; resetAt: number }>();

function allowAiCall(ip: string): boolean {
  const now = Date.now();
  const cur = rlMap.get(ip);
  if (!cur || cur.resetAt < now) {
    rlMap.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  cur.count++;
  return cur.count <= 12;
}

export async function GET() {
  const providers = getAiProvidersStatus().map(({ id, configured, model }) => ({ id, configured, model }));
  return Response.json(
    { ok: true, available: providers.some((p) => p.configured), providers },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (origin && !isAllowedOrigin(origin)) {
    return Response.json({ ok: false, error: "Forbidden origin" }, { status: 403 });
  }
  if (!allowAiCall(getClientIp(req))) {
    return Response.json({ ok: false, error: "Շատ AI հարցումներ։ Սպասեք մեկ րոպե։" }, { status: 429 });
  }
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const query = String(body?.query || "").trim().slice(0, 200);
  const lang = body?.lang === "en" || body?.lang === "ru" ? body.lang : "hy";
  const followUp = typeof body?.followUp === "string" ? body.followUp.trim().slice(0, 300) : undefined;
  const provider = typeof body?.provider === "string" ? body.provider : undefined;
  const rawSources = Array.isArray(body?.sources) ? body.sources : [];

  if (!query) {
    return Response.json({ ok: false, error: "Empty query" }, { status: 400 });
  }

  const safeSources = rawSources
    .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === "object"))
    .map((s, idx) => ({
      index: idx + 1,
      title: String(s.title || ""),
      url: String(s.url || ""),
      snippet: String(s.snippet || ""),
    }))
    .filter((s) => s.url.startsWith("https://") && !s.url.includes("gen.royalarm.uk"));

  const out = await generateGroundedAnswer({ query, lang, sources: safeSources, followUp, provider });
  return Response.json(out, {
    status: out.ok ? 200 : out.available ? 502 : 200,
    headers: { "Cache-Control": "no-store" },
  });
}
