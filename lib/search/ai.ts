import "server-only";
import { isSafeOllamaBaseUrl } from "../security";

export type AiProviderId = "claude" | "openai" | "gemini" | "ollama";

export type GroundedSource = {
  index: number;
  title: string;
  url: string;
  snippet: string;
};

export type AiProviderStatus = {
  id: AiProviderId;
  configured: boolean;
  envKey: string;
  model: string;
};

export function getAiProvidersStatus(): AiProviderStatus[] {
  return [
    {
      id: "claude",
      configured: Boolean(process.env.ANTHROPIC_API_KEY?.trim()),
      envKey: "ANTHROPIC_API_KEY",
      model: process.env.ANTHROPIC_MODEL?.trim() || "claude-3-5-sonnet-latest",
    },
    {
      id: "openai",
      configured: Boolean(process.env.OPENAI_API_KEY?.trim()),
      envKey: "OPENAI_API_KEY",
      model: process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
    },
    {
      id: "gemini",
      configured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      envKey: "GEMINI_API_KEY",
      model: process.env.GEMINI_MODEL?.trim() || "gemini-2.0-flash",
    },
    {
      id: "ollama",
      configured: Boolean(isSafeOllamaBaseUrl(process.env.OLLAMA_BASE_URL)),
      envKey: "OLLAMA_BASE_URL",
      model: process.env.OLLAMA_MODEL?.trim() || "llama3.2",
    },
  ];
}

export function getActiveAiProvider(preferred?: string): AiProviderStatus | null {
  const all = getAiProvidersStatus();
  if (preferred) {
    const pick = all.find((p) => p.id === preferred && p.configured);
    if (pick) return pick;
  }
  return all.find((p) => p.configured) ?? null;
}

function buildSystemPrompt(lang: string): string {
  const langName = lang === "ru" ? "Russian" : lang === "en" ? "English" : "Armenian";
  return [
    `You are RoyalArm Search Assistant. Answer concisely in ${langName}.`,
    "CRITICAL RULES:",
    "- Use ONLY the numbered search results provided below.",
    "- Cite supporting results inline as [1], [2], etc.",
    "- NEVER invent facts, prices, specifications, URLs, or sources.",
    "- If the provided sources do not contain enough information, state clearly what is missing.",
  ].join("\n");
}

function buildUserPrompt(query: string, sources: GroundedSource[], followUp?: string): string {
  const list = sources
    .slice(0, 8)
    .map((s) => `[${s.index}] ${s.title}\nURL: ${s.url}\nSnippet: ${s.snippet}`)
    .join("\n\n");
  return `Query: ${query}${followUp ? `\nFollow-up question: ${followUp}` : ""}\n\nRetrieved sources:\n${list}`;
}

export async function generateGroundedAnswer(args: {
  query: string;
  lang: string;
  sources: GroundedSource[];
  followUp?: string;
  provider?: string;
}): Promise<{
  ok: boolean;
  available: boolean;
  provider?: AiProviderId;
  model?: string;
  answer?: string;
  sources?: GroundedSource[];
  error?: string;
}> {
  const active = getActiveAiProvider(args.provider);
  if (!active) {
    return {
      ok: false,
      available: false,
      error: "AI պատասխանողը դեռ միացված չէ (պահանջվում է ANTHROPIC_API_KEY, OPENAI_API_KEY, GEMINI_API_KEY կամ OLLAMA_BASE_URL)։ Սովորական որոնումն աշխատում է անվճար։",
    };
  }
  const sources = args.sources.slice(0, 8).map((s, i) => ({
    index: i + 1,
    title: String(s.title || "").slice(0, 180),
    url: String(s.url || "").slice(0, 500),
    snippet: String(s.snippet || "").slice(0, 360),
  }));
  if (!sources.length) {
    return { ok: false, available: true, provider: active.id, error: "Չկան բավարար աղբյուրներ պատասխան կազմելու համար։" };
  }

  const sys = buildSystemPrompt(args.lang);
  const usr = buildUserPrompt(args.query, sources, args.followUp);

  try {
    let answer = "";
    if (active.id === "claude") {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": process.env.ANTHROPIC_API_KEY!.trim(),
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: active.model,
          max_tokens: 512,
          system: sys,
          messages: [{ role: "user", content: usr }],
        }),
        signal: AbortSignal.timeout(15_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const d = (await res.json()) as { content?: { text?: string }[] };
      answer = d.content?.map((c) => c.text || "").join("").trim() || "";
    } else if (active.id === "openai") {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${process.env.OPENAI_API_KEY!.trim()}`,
        },
        body: JSON.stringify({
          model: active.model,
          max_tokens: 512,
          temperature: 0.2,
          messages: [
            { role: "system", content: sys },
            { role: "user", content: usr },
          ],
        }),
        signal: AbortSignal.timeout(15_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const d = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      answer = d.choices?.[0]?.message?.content?.trim() || "";
    } else if (active.id === "gemini") {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(active.model)}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY!.trim())}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: sys }] },
          contents: [{ parts: [{ text: usr }] }],
          generationConfig: { maxOutputTokens: 512, temperature: 0.2 },
        }),
        signal: AbortSignal.timeout(15_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const d = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
      answer = d.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("").trim() || "";
    } else if (active.id === "ollama") {
      const base = isSafeOllamaBaseUrl(process.env.OLLAMA_BASE_URL);
      if (!base) throw new Error("Invalid OLLAMA_BASE_URL");
      const res = await fetch(`${base}/api/chat`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          model: active.model,
          stream: false,
          messages: [
            { role: "system", content: sys },
            { role: "user", content: usr },
          ],
        }),
        signal: AbortSignal.timeout(20_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const d = (await res.json()) as { message?: { content?: string } };
      answer = d.message?.content?.trim() || "";
    }

    if (!answer) throw new Error("Empty response");
    return { ok: true, available: true, provider: active.id, model: active.model, answer, sources };
  } catch (err) {
    return {
      ok: false,
      available: true,
      provider: active.id,
      error: `AI հարցումը ձախողվեց (${err instanceof Error ? err.message : "սխալ"})։`,
    };
  }
}
