// HTTPS client for the hosting-panel MySQL/MariaDB bridge (works on Cloudflare Workers & Node.js).
// Configure MAIN_DB_API_URL and MAIN_DB_API_TOKEN as Secrets (never commit real values).

export function isMainDbConfigured() {
  const url = process.env.MAIN_DB_API_URL?.trim();
  const token = process.env.MAIN_DB_API_TOKEN?.trim();
  return Boolean(url && token && url.startsWith("https://"));
}

export async function callMainDb(action, payload = {}) {
  const url = process.env.MAIN_DB_API_URL?.trim();
  const token = process.env.MAIN_DB_API_TOKEN?.trim();
  if (!url || !token || !url.startsWith("https://")) {
    throw new Error("Main database bridge is not configured");
  }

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

  const data = await res.json().catch(() => ({}));
  if (!res.ok || data?.ok === false) {
    const err = new Error(data?.error || `Main DB HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}
