import { NextRequest } from "next/server";
import { checkMemoryRateLimit, getClientIp } from "../../../lib/security";
import { SUPPORTED_LANGS, translateText } from "../../../lib/translate";

export async function POST(req: NextRequest) {
  if (!checkMemoryRateLimit(`translate:${getClientIp(req)}`, 60, 60).allowed) {
    return Response.json({ error: "Too many translation requests" }, { status: 429 });
  }
  try {
    const body = await req.json();
    const text = typeof body?.text === "string" ? body.text : "";
    const source = typeof body?.source === "string" && SUPPORTED_LANGS.has(body.source) ? body.source : "auto";
    const target = typeof body?.target === "string" && SUPPORTED_LANGS.has(body.target) ? body.target : "hy";

    if (!text.trim()) {
      return Response.json({ translated: "", detectedLang: "en", alternatives: [], mode: "identity" });
    }
    if (text.length > 4000) {
      return Response.json({ error: "Text exceeds 4000 characters" }, { status: 400 });
    }

    const result = await translateText({ text, source, target });
    return Response.json(result);
  } catch {
    return Response.json({ error: "Translation failed" }, { status: 400 });
  }
}

export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const text = p.get("text") ?? "";
  const source = p.get("sl") ?? "auto";
  const target = p.get("tl") ?? "hy";

  if (!text.trim()) {
    return Response.json({ translated: "", detectedLang: "en", alternatives: [], mode: "identity" });
  }
  const result = await translateText({ text: text.slice(0, 2000), source, target });
  return Response.json(result, {
    headers: { "Cache-Control": "public, max-age=600, s-maxage=3600" },
  });
}
