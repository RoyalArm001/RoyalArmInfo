// HTTPS client for the hosting-panel MySQL/MariaDB bridge (works on Cloudflare Workers & Node.js).
// Configure MAIN_DB_API_URL and MAIN_DB_API_TOKEN as Secrets (never commit real values).

function localGen() {
  return process.env.NODE_ENV === "development" && process.env.GEN_LOCAL_STORE === "1";
}

export function isMainDbConfigured() {
  const url = process.env.MAIN_DB_API_URL?.trim();
  const token = process.env.MAIN_DB_API_TOKEN?.trim();
  return localGen() || Boolean(url && token && url.startsWith("https://"));
}

const RETRYABLE_ACTIONS = /^(?:ping|specialists\.public|genealogy\.(?:find_user|find_user_by_id|get_tree|login_touch|list_share_links|get_mcp_access)|haylingo\.(?:find_user|find_user_by_id|get_progress)|admin\.(?:stats|audit_list))$/;
const RETRYABLE_HTTP = new Set([429, 500, 502, 503, 504, 508, 520, 521, 522, 524]);

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function callMainDb(action, payload = {}) {
  const url = process.env.MAIN_DB_API_URL?.trim();
  const token = process.env.MAIN_DB_API_TOKEN?.trim();
  if (localGen()) return require("./gen-local.cjs")(action, payload);
  if (!url || !token || !url.startsWith("https://")) {
    throw new Error("Main database bridge is not configured");
  }

  const maxAttempts = RETRYABLE_ACTIONS.test(action) ? 3 : 1;
  let lastErr = null;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action, payload }),
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      });

      const ct = res.headers.get("content-type") || "";
      const data = ct.includes("json") ? await res.json().catch(() => ({})) : {};
      if (!res.ok || data?.ok === false) {
        const msg = typeof data?.error === "string" ? data.error : `Main DB HTTP ${res.status}`;
        const err = new Error(msg);
        err.status = res.status;
        lastErr = err;
        console.error(`[main-db] action=${action} attempt=${attempt}/${maxAttempts} status=${res.status} msg=${msg.slice(0, 80)}`);
        if (attempt < maxAttempts && RETRYABLE_HTTP.has(res.status)) {
          await sleep(attempt === 1 ? 180 : 420);
          continue;
        }
        throw err;
      }
      return data;
    } catch (err) {
      lastErr = err;
      if (err?.status && !RETRYABLE_HTTP.has(err.status)) throw err;
      if (!err?.status) {
        console.error(`[main-db] action=${action} attempt=${attempt}/${maxAttempts} net_err=${String(err?.name || "Error")}`);
      }
      if (attempt < maxAttempts) {
        await sleep(attempt === 1 ? 180 : 420);
        continue;
      }
      throw lastErr;
    }
  }
  throw lastErr || new Error("Main DB request failed");
}
