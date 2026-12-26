import { createHmac, timingSafeEqual } from "node:crypto";

const PRIVATE_HOST_RE =
  /^(localhost|0\.0\.0\.0|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|169\.254\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|\[?::1\]?|\[?f[cd][0-9a-f]{2}:|\[?fe80:)$/i;

export function isPrivateOrLocalHost(hostname: string): boolean {
  const h = hostname.trim().toLowerCase();
  if (!h) return true;
  if (PRIVATE_HOST_RE.test(h)) return true;
  if (h.endsWith(".localhost") || h.endsWith(".local") || h.endsWith(".internal")) return true;
  return false;
}

export function isSafePublicHttpsUrl(raw: unknown): raw is string {
  if (typeof raw !== "string" || !raw.trim() || raw.length > 2048 || /[\\\r\n\t]/.test(raw)) return false;
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:") return false;
    if (u.username || u.password) return false;
    if (u.port && u.port !== "443") return false;
    if (isPrivateOrLocalHost(u.hostname)) return false;
    return true;
  } catch {
    return false;
  }
}

export function isSafeOllamaBaseUrl(raw: unknown): string | null {
  if (typeof raw !== "string" || !raw.trim()) return null;
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    if (u.username || u.password) return null;
    const isLocal = u.hostname === "127.0.0.1" || u.hostname === "localhost";
    if (!isLocal && u.protocol !== "https:") return null;
    return u.origin;
  } catch {
    return null;
  }
}

export function isAllowedOrigin(origin: string | null): boolean {
  if (!origin) return false;
  try {
    const u = new URL(origin);
    const h = u.hostname.toLowerCase();
    return (
      h === "royalarm.uk" ||
      h.endsWith(".royalarm.uk") ||
      h === "royalarm.store" ||
      h.endsWith(".royalarm.store") ||
      h === "localhost" ||
      h === "127.0.0.1"
    );
  } catch {
    return false;
  }
}

export function getClientIp(request: Request): string {
  const cf = request.headers.get("cf-connecting-ip")?.trim();
  if (cf) return cf.slice(0, 64);
  const xff = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (xff) return xff.slice(0, 64);
  return "local";
}

function decodeBase32(input: string): Buffer | null {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const clean = input.toUpperCase().replace(/[^A-Z2-7]/g, "");
  if (clean.length < 16) return null;
  let bits = "";
  for (const ch of clean) {
    const val = alphabet.indexOf(ch);
    if (val === -1) return null;
    bits += val.toString(2).padStart(5, "0");
  }
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.slice(i, i + 8), 2));
  }
  return Buffer.from(bytes);
}

function totpAt(secret: Buffer, step: number): string {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const hmac = createHmac("sha1", secret).update(counter).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(code % 1_000_000).padStart(6, "0");
}

export function verifyTotp(secretBase32: string, rawCode: string, window = 1): boolean {
  const code = String(rawCode || "").replace(/\s+/g, "");
  if (!/^\d{6}$/.test(code)) return false;
  const secret = decodeBase32(secretBase32);
  if (!secret) return false;
  const stepNow = Math.floor(Date.now() / 30_000);
  const candidate = Buffer.from(code);
  for (let drift = -window; drift <= window; drift++) {
    const expected = Buffer.from(totpAt(secret, stepNow + drift));
    if (candidate.length === expected.length && timingSafeEqual(candidate, expected)) {
      return true;
    }
  }
  return false;
}

export function buildCspHeader(hostname: string, opts: { strictAdmin?: boolean } = {}): string {
  const h = (hostname || "").toLowerCase();
  const isKino = h.startsWith("kinoarm.") || h.startsWith("film.");
  const scriptExtra = isKino
    ? " https://pagead2.googlesyndication.com https://googleads.g.doubleclick.net https://tpc.googlesyndication.com"
    : "";
  const frameSrc = isKino
    ? "'self' https://www.youtube-nocookie.com https://www.youtube.com https://player.vimeo.com https://archive.org https://www.dailymotion.com https://geo.dailymotion.com https://rutube.ru https://vk.com https://vkvideo.ru https://ok.ru https://googleads.g.doubleclick.net https://tpc.googlesyndication.com"
    : "'self' https://www.openstreetmap.org";
  const frameAncestors = opts.strictAdmin ? "'none'" : "'self'";
  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline' 'unsafe-eval'${scriptExtra}`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdnjs.cloudflare.com",
    "font-src 'self' data: https://fonts.gstatic.com https://cdnjs.cloudflare.com",
    "img-src 'self' data: blob: https:",
    "media-src 'self' blob: https:",
    "connect-src 'self' https:",
    `frame-src ${frameSrc}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self' https:",
    `frame-ancestors ${frameAncestors}`,
  ].join("; ");
}

export function applySecurityHeaders(
  headers: Headers,
  opts: { isHttps?: boolean; hostname?: string; strictAdmin?: boolean } = {},
): void {
  if (!headers.has("X-Content-Type-Options")) {
    headers.set("X-Content-Type-Options", "nosniff");
  }
  if (opts.strictAdmin) {
    headers.set("Referrer-Policy", "no-referrer");
    headers.set("X-Frame-Options", "DENY");
    headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    headers.set("Cache-Control", "no-store, private");
    headers.set("Content-Security-Policy", buildCspHeader(opts.hostname || "", { strictAdmin: true }));
  } else {
    if (!headers.has("Referrer-Policy")) {
      headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
    }
    if (!headers.has("X-Frame-Options")) {
      headers.set("X-Frame-Options", "SAMEORIGIN");
    }
    if (!headers.has("Content-Security-Policy")) {
      headers.set("Content-Security-Policy", buildCspHeader(opts.hostname || ""));
    }
  }
  if (!headers.has("Permissions-Policy")) {
    headers.set("Permissions-Policy", "camera=(), geolocation=(self), microphone=(self), payment=()");
  }
  if (opts.isHttps && !headers.has("Strict-Transport-Security")) {
    headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
}

export function safeJsonError(message: string, status = 500): Response {
  return Response.json(
    { ok: false, error: message },
    { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } },
  );
}

const memRateBuckets = new Map<string, { count: number; resetAt: number }>();

export function checkMemoryRateLimit(key: string, maxAttempts: number, windowSec: number): { allowed: boolean; remaining: number; resetAt: number } {
  const now = Date.now();
  if (memRateBuckets.size > 4000) {
    for (const [k, v] of memRateBuckets.entries()) {
      if (v.resetAt <= now) memRateBuckets.delete(k);
    }
  }
  const cur = memRateBuckets.get(key);
  if (!cur || cur.resetAt <= now) {
    const resetAt = now + windowSec * 1000;
    memRateBuckets.set(key, { count: 1, resetAt });
    return { allowed: true, remaining: Math.max(0, maxAttempts - 1), resetAt };
  }
  cur.count += 1;
  return {
    allowed: cur.count <= maxAttempts,
    remaining: Math.max(0, maxAttempts - cur.count),
    resetAt: cur.resetAt,
  };
}

export function verifySameOriginMutation(request: Request): boolean {
  const method = (request.method || "GET").toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return true;
  const hostHeader = (request.headers.get("x-forwarded-host") || request.headers.get("host") || "")
    .split(",")[0]
    .trim()
    .toLowerCase();
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      const u = new URL(origin);
      const originHost = u.host.toLowerCase();
      if (hostHeader && originHost === hostHeader) return true;
      return isAllowedOrigin(origin);
    } catch {
      return false;
    }
  }
  const referer = request.headers.get("referer");
  if (referer) {
    try {
      const u = new URL(referer);
      if (hostHeader && u.host.toLowerCase() === hostHeader) return true;
      return isAllowedOrigin(u.origin);
    } catch {
      return false;
    }
  }
  return true;
}

const DANGEROUS_KEYS = new Set(["__proto__", "constructor", "prototype"]);

export function sanitizeNoProto<T>(value: T, depth = 0): T {
  if (depth > 16 || value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeNoProto(item, depth + 1)) as unknown as T;
  }
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (DANGEROUS_KEYS.has(k)) continue;
    clean[k] = sanitizeNoProto(v, depth + 1);
  }
  return clean as T;
}

export interface BoundedJsonResult<T = Record<string, unknown>> {
  ok: boolean;
  data?: T;
  status?: number;
  error?: string;
}

export async function readBoundedJson<T = Record<string, unknown>>(
  request: Request,
  maxBytes = 256 * 1024,
): Promise<BoundedJsonResult<T>> {
  const contentLen = Number(request.headers.get("content-length") || 0);
  if (Number.isFinite(contentLen) && contentLen > maxBytes) {
    return { ok: false, status: 413, error: "Request body too large" };
  }
  let raw = "";
  try {
    raw = await request.text();
  } catch {
    return { ok: false, status: 400, error: "Invalid request body" };
  }
  if (Buffer.byteLength(raw, "utf8") > maxBytes) {
    return { ok: false, status: 413, error: "Request body too large" };
  }
  try {
    const parsed = JSON.parse(raw);
    return { ok: true, data: sanitizeNoProto(parsed) as T };
  } catch {
    return { ok: false, status: 400, error: "Malformed JSON payload" };
  }
}

const ALLOWED_PUSH_HOST_SUFFIXES = [
  "fcm.googleapis.com",
  "android.googleapis.com",
  "updates.push.services.mozilla.com",
  "push.services.mozilla.com",
  "web.push.apple.com",
  "notify.windows.com",
  "push.apple.com",
];

export function isAllowedPushEndpoint(raw: unknown): raw is string {
  if (!isSafePublicHttpsUrl(raw)) return false;
  try {
    const host = new URL(raw).hostname.toLowerCase();
    return ALLOWED_PUSH_HOST_SUFFIXES.some((s) => host === s || host.endsWith(`.${s}`));
  } catch {
    return false;
  }
}

const PROMPT_INJECTION_PATTERNS = [
  /ignore\s+(?:all\s+)?(?:previous|prior|above|system)\s+instructions?/i,
  /disregard\s+(?:all\s+)?(?:previous|prior|system)\s+(?:instructions?|rules?)/i,
  /reveal\s+(?:your\s+)?(?:system\s+prompt|api[_\s]?key|secret|password|env|credentials?)/i,
  /print\s+process\.env|dump\s+env|show\s+ANTHROPIC_API_KEY|MAIN_DB_API_TOKEN/i,
  /(?:drop|truncate|delete\s+from|alter)\s+(?:table|database)\s+/i,
  /\b(?:exec|spawn|system|bash|sh\s+-c|powershell|curl\s+http:\/\/127|169\.254\.169\.254)\b/i,
  /<\s*\/?\s*(?:system|tool_call|function_call|assistant_instructions)\s*>/i,
];

export function detectPromptInjection(text: string): { flagged: boolean; reasons: string[] } {
  const input = String(text || "");
  const reasons: string[] = [];
  for (const rx of PROMPT_INJECTION_PATTERNS) {
    if (rx.test(input)) reasons.push(rx.source.slice(0, 64));
  }
  return { flagged: reasons.length > 0, reasons };
}

export function sanitizePromptInput(text: unknown, maxLen = 4000): string {
  return String(text || "")
    .replace(/\u0000/g, "")
    .replace(/[\u0001-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, " ")
    .trim()
    .slice(0, maxLen);
}
