/** GEN & SysAdmin run behind a private Cloudflare Tunnel / Worker. Only that edge
 * may supply location headers. Never expose the Next listener directly to the internet. */
export const GEN_POLICY_VERSION = "2026-12-28";
export const ARMENIA_NOTICE = "RoyalArm GEN-ը և SysAdmin-ը հասանելի են միայն Հայաստանից։";

const RESTRICTED_HOST_RE = /^(?:gen|sysadmin)\./i;
const RESTRICTED_EXACT_HOSTS = new Set(["gen.royalarm.uk", "sysadmin.royalarm.uk"]);
const RESTRICTED_PATH_RE = /^\/(?:gen|admin|api\/gen|api\/admin|api\/v1|assets\/sysadmin)(?:\/|$)/i;

/** Returns true strictly for gen.royalarm.uk, sysadmin.royalarm.uk, and their
 * alternative entrypoints/APIs. All other RoyalArm sites remain global. */
export function isArmeniaRestrictedRequest(hostname: string, pathname: string): boolean {
  const host = String(hostname || "").trim().toLowerCase().split(":")[0];
  if (RESTRICTED_EXACT_HOSTS.has(host) || RESTRICTED_HOST_RE.test(host)) return true;
  return RESTRICTED_PATH_RE.test(String(pathname || ""));
}

export function renderPrivacyNotice(template: string, name?: string, address?: string, email?: string) {
  const fields: Record<string, string> = {
    operator: name?.trim() || "RoyalArm",
    address: address?.trim() || "Մշակողի հասցեն դեռ չի հաստատվել։",
    contact: email?.trim() || "royalarm001@gmail.com",
    version: GEN_POLICY_VERSION,
  };
  return template.replace(/\{\{(operator|address|contact|version)\}\}/g, (_, key: string) =>
    fields[key].replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;").replaceAll("'", "&#39;"));
}

export function allowArmenia(headers: Headers, development: boolean) {
  const host = headers.get("host") || "";
  const local = /^(?:(?:[\w-]+\.)*localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i;
  if (development && local.test(host) && local.test(headers.get("x-forwarded-host") || host)
    && !headers.has("cf-ray") && !headers.has("cf-ipcountry") && !headers.has("cf-connecting-ip")) return true;
  return headers.get("cf-ipcountry") === "AM" && Boolean(headers.get("cf-ray") && headers.get("cf-connecting-ip"));
}

export function genHeaders(headers: Headers) {
  headers.set("Cache-Control", "private, no-store");
  headers.set("Referrer-Policy", "no-referrer");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Frame-Options", "DENY");
  headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  headers.set("Cross-Origin-Resource-Policy", "same-origin");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
  headers.set("Content-Security-Policy", [
    "default-src 'self'", "script-src 'self'", "script-src-attr 'none'",
    "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob: https:",
    "connect-src 'self'", "font-src 'self' data:", "worker-src 'self'",
    "frame-ancestors 'none'", "frame-src 'none'", "object-src 'none'",
    "base-uri 'none'", "form-action 'self'",
  ].join("; "));
  return headers;
}

// Browser mutations are same-origin. Non-browser MCP requests still pass
// through the API's own bearer token and role checks.
export function allowGenWrite(request: Request) {
  if (["GET", "HEAD", "OPTIONS"].includes(request.method)) return true;
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return false;
  const origin = request.headers.get("origin");
  if (!origin) return !request.headers.has("cookie") || site === "same-origin";
  try {
    const url = new URL(origin);
    const host = request.headers.get("host")?.toLowerCase();
    return url.host === host && (url.protocol === "https:" ||
      (url.protocol === "http:" && /^(?:[\w-]+\.)*localhost$|^127\.0\.0\.1$|^\[::1\]$/.test(url.hostname)));
  } catch {
    return false;
  }
}

export function regionDenied(api: boolean, head: boolean) {
  const headers = genHeaders(new Headers());
  headers.set("Content-Type", api ? "application/json; charset=utf-8" : "text/html; charset=utf-8");
  const body = api ? JSON.stringify({ ok: false, code: "REGION_RESTRICTED", error: ARMENIA_NOTICE })
    : `<!doctype html><html lang="hy"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>RoyalArm · Մուտքը սահմանափակ է</title>
    <style>body{margin:0;min-height:100svh;display:grid;place-items:center;background:#091b20;color:#effbf8;font:16px/1.65 system-ui}main{max-width:32rem;padding:2rem}b{color:#88e5c4}h1{font-size:1.55rem}p{color:#c5d9dd}</style>
    <main><b>RoyalArm GEN / SysAdmin</b><h1>${ARMENIA_NOTICE}</h1>
    <p>Ձեր կապի IP հասցեն չի ճանաչվել որպես հայկական։ Այս սահմանափակումը վերաբերում է միայն <code>gen.royalarm.uk</code> և <code>sysadmin.royalarm.uk</code> ենթադոմեյններին։ RoyalArm-ի մյուս բոլոր կայքերը հասանելի են ամբողջ աշխարհից։</p>
    <p lang="en">Access to gen.royalarm.uk and sysadmin.royalarm.uk is limited to connections identified as originating in Armenia. All other RoyalArm public websites remain accessible worldwide.</p>
    <p>Անձնական տվյալների վերաբերյալ հարցումներ՝ royalarm001@gmail.com</p></main></html>`;
  return new Response(head ? null : body, { status: 403, headers });
}
