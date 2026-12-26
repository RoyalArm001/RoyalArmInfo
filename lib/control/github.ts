import { createHmac, timingSafeEqual } from "node:crypto";

export interface GitHubRepoSummary {
  name: string;
  fullName: string;
  defaultBranch: string;
  pushedAt: string;
  homepage: string;
  description: string;
  private: boolean;
  htmlUrl: string;
}

export interface GitHubCommitSummary {
  sha: string;
  shortSha: string;
  message: string;
  author: string;
  date: string;
  htmlUrl: string;
}

let repoCache: { expiresAt: number; data: GitHubRepoSummary[] } | null = null;
const commitCache = new Map<string, { expiresAt: number; data: GitHubCommitSummary[] }>();

function ghHeaders(): Record<string, string> {
  const h: Record<string, string> = {
    "User-Agent": "RoyalArmControl/2.0",
    Accept: "application/vnd.github+json",
  };
  const token = process.env.GITHUB_TOKEN?.trim();
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

export async function fetchRoyalArmRepos(): Promise<{
  available: boolean;
  authenticated: boolean;
  repos: GitHubRepoSummary[];
  error?: string;
}> {
  const authenticated = Boolean(process.env.GITHUB_TOKEN?.trim());
  if (repoCache && repoCache.expiresAt > Date.now()) {
    return { available: true, authenticated, repos: repoCache.data };
  }
  try {
    const endpoint = authenticated
      ? "https://api.github.com/user/repos?per_page=50&sort=updated&affiliation=owner"
      : "https://api.github.com/users/RoyalArm001/repos?per_page=50&sort=updated";
    const res = await fetch(endpoint, {
      headers: ghHeaders(),
      cache: "no-store",
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) {
      return { available: false, authenticated, repos: [], error: `GitHub API HTTP ${res.status}` };
    }
    const raw = (await res.json()) as Array<Record<string, unknown>>;
    const repos: GitHubRepoSummary[] = (Array.isArray(raw) ? raw : []).map((r) => ({
      name: String(r.name || ""),
      fullName: String(r.full_name || ""),
      defaultBranch: String(r.default_branch || "main"),
      pushedAt: String(r.pushed_at || ""),
      homepage: String(r.homepage || ""),
      description: String(r.description || ""),
      private: Boolean(r.private),
      htmlUrl: String(r.html_url || ""),
    }));
    repoCache = { expiresAt: Date.now() + 300_000, data: repos };
    return { available: true, authenticated, repos };
  } catch (err) {
    return {
      available: false,
      authenticated,
      repos: [],
      error: err instanceof Error ? err.message : "GitHub unavailable",
    };
  }
}

export async function fetchRepoCommits(
  fullRepo: string,
  branch = "main",
  limit = 10,
): Promise<{ available: boolean; commits: GitHubCommitSummary[]; error?: string }> {
  const cleanRepo = fullRepo.replace(/[^a-zA-Z0-9._/-]/g, "");
  if (!cleanRepo.includes("/")) return { available: false, commits: [], error: "No repository configured" };
  const key = `${cleanRepo}:${branch}:${limit}`;
  const hit = commitCache.get(key);
  if (hit && hit.expiresAt > Date.now()) return { available: true, commits: hit.data };

  try {
    const res = await fetch(
      `https://api.github.com/repos/${cleanRepo}/commits?sha=${encodeURIComponent(branch)}&per_page=${limit}`,
      { headers: ghHeaders(), cache: "no-store", signal: AbortSignal.timeout(7000) },
    );
    if (!res.ok) return { available: false, commits: [], error: `GitHub HTTP ${res.status}` };
    const raw = (await res.json()) as Array<Record<string, any>>;
    const commits: GitHubCommitSummary[] = (Array.isArray(raw) ? raw : []).map((c) => ({
      sha: String(c.sha || ""),
      shortSha: String(c.sha || "").slice(0, 7),
      message: String(c.commit?.message || "").split("\n")[0].slice(0, 140),
      author: String(c.commit?.author?.name || c.author?.login || "unknown"),
      date: String(c.commit?.author?.date || ""),
      htmlUrl: String(c.html_url || ""),
    }));
    commitCache.set(key, { expiresAt: Date.now() + 180_000, data: commits });
    return { available: true, commits };
  } catch (err) {
    return { available: false, commits: [], error: err instanceof Error ? err.message : "GitHub unavailable" };
  }
}

export function verifyGitHubWebhookSignature(rawBody: string, signatureHeader: string | null): boolean {
  const secret = process.env.GITHUB_WEBHOOK_SECRET?.trim();
  if (!secret || !signatureHeader || !signatureHeader.startsWith("sha256=")) return false;
  const expected = "sha256=" + createHmac("sha256", secret).update(rawBody).digest("hex");
  const a = Buffer.from(signatureHeader);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function isCloudflareApiConfigured(): boolean {
  return Boolean(process.env.CLOUDFLARE_API_TOKEN?.trim() && process.env.CLOUDFLARE_ACCOUNT_ID?.trim());
}

export async function fetchCloudflareDeployments(): Promise<{
  configured: boolean;
  deployments: Array<{
    id: string;
    source: string;
    createdOn: string;
    versions: Array<{ versionId: string; percentage: number }>;
    message: string;
  }>;
  error?: string;
}> {
  if (!isCloudflareApiConfigured()) {
    return { configured: false, deployments: [] };
  }
  const token = process.env.CLOUDFLARE_API_TOKEN!.trim();
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID!.trim();
  const worker = (process.env.CLOUDFLARE_WORKER_NAME || "royalarminfo").trim();
  try {
    const res = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/workers/scripts/${encodeURIComponent(worker)}/deployments`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
        signal: AbortSignal.timeout(7000),
      },
    );
    const data = (await res.json().catch(() => ({}))) as any;
    if (!res.ok || data?.success === false) {
      return { configured: true, deployments: [], error: data?.errors?.[0]?.message || `Cloudflare HTTP ${res.status}` };
    }
    const list = Array.isArray(data?.result?.deployments) ? data.result.deployments : [];
    return {
      configured: true,
      deployments: list.slice(0, 15).map((d: any) => ({
        id: String(d.id || ""),
        source: String(d.source || ""),
        createdOn: String(d.created_on || ""),
        versions: Array.isArray(d.versions)
          ? d.versions.map((v: any) => ({
              versionId: String(v.version_id || ""),
              percentage: Number(v.percentage || 0),
            }))
          : [],
        message: String(d.annotations?.["workers/message"] || d.annotations?.["workers/triggered_by"] || ""),
      })),
    };
  } catch (err) {
    return { configured: true, deployments: [], error: err instanceof Error ? err.message : "Cloudflare unreachable" };
  }
}

export async function promoteCloudflareVersion(versionId: string, message: string): Promise<{ ok: boolean; id?: string; error?: string }> {
  if (!isCloudflareApiConfigured()) return { ok: false, error: "CLOUDFLARE_API_TOKEN / CLOUDFLARE_ACCOUNT_ID not configured" };
  const token = process.env.CLOUDFLARE_API_TOKEN!.trim();
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID!.trim();
  const worker = (process.env.CLOUDFLARE_WORKER_NAME || "royalarminfo").trim();
  try {
    const res = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/workers/scripts/${encodeURIComponent(worker)}/deployments`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          strategy: "percentage",
          versions: [{ version_id: versionId, percentage: 100 }],
          annotations: { "workers/message": message.slice(0, 200) },
        }),
        signal: AbortSignal.timeout(10000),
      },
    );
    const data = (await res.json().catch(() => ({}))) as any;
    if (!res.ok || data?.success === false) {
      return { ok: false, error: data?.errors?.[0]?.message || `Cloudflare HTTP ${res.status}` };
    }
    return { ok: true, id: String(data?.result?.id || "") };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Cloudflare request failed" };
  }
}
