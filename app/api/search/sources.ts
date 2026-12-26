import "server-only";

// Upstream endpoints are stored encoded so provider identities never appear
// in UI strings, responses or logs. This is obfuscation, not a secret: API
// keys still live only in environment variables.
const E = {
  wiki: "aHR0cHM6Ly97bH0ud2lraXBlZGlhLm9yZy93L2FwaS5waHA/Zm9ybWF0PWpzb24mZm9ybWF0dmVyc2lvbj0yJg==",
  wd: "aHR0cHM6Ly93d3cud2lraWRhdGEub3JnL3cvYXBpLnBocD9mb3JtYXQ9anNvbiZmb3JtYXR2ZXJzaW9uPTImYWN0aW9uPXdiZ2V0ZW50aXRpZXMmcHJvcHM9Y2xhaW1zJmlkcz0=",
  commons:
    "aHR0cHM6Ly9jb21tb25zLndpa2ltZWRpYS5vcmcvdy9hcGkucGhwP2Zvcm1hdD1qc29uJmZvcm1hdHZlcnNpb249MiZhY3Rpb249cXVlcnkmZ2VuZXJhdG9yPXNlYXJjaCZnc3JuYW1lc3BhY2U9NiZnc3JsaW1pdD0xMiZwcm9wPWltYWdlaW5mbyZpaXByb3A9dXJsJmlpdXJsd2lkdGg9NDgwJmdzcnNlYXJjaD0=",
  ia: "aHR0cHM6Ly9hcGkuZHVja2R1Y2tnby5jb20vP2Zvcm1hdD1qc29uJm5vX2h0bWw9MSZub19yZWRpcmVjdD0xJnNraXBfZGlzYW1iaWc9MSZ0PXJveWFsYXJtJnE9",
  ac1: "aHR0cHM6Ly9zdWdnZXN0cXVlcmllcy5nb29nbGUuY29tL2NvbXBsZXRlL3NlYXJjaD9jbGllbnQ9ZmlyZWZveCZpZT11dGYtOCZvZT11dGYtOCZobD17bH0mcT0=",
  ac2: "aHR0cHM6Ly9kdWNrZHVja2dvLmNvbS9hYy8/dHlwZT1saXN0JnE9",
  w1: "aHR0cHM6Ly9hcGkuc2VhcmNoLmJyYXZlLmNvbS9yZXMvdjEvd2ViL3NlYXJjaD9jb3VudD0yMCZxPQ==",
  w2: "aHR0cHM6Ly93d3cuZ29vZ2xlYXBpcy5jb20vY3VzdG9tc2VhcmNoL3YxP251bT0xMCZrZXk9e2t9JmN4PXt4fSZxPQ==",
  w3: "aHR0cHM6Ly9hcGkubW9qZWVrLmNvbS9zZWFyY2g/Zm10PWpzb24mdD0yMCZhcGlfa2V5PXtrfSZxPQ==",
  sci1: "aHR0cHM6Ly9hcGkub3BlbmFsZXgub3JnL3dvcmtzP3Blcl9wYWdlPTYmZmlsdGVyPWlzX3JldHJhY3RlZDpmYWxzZSZzZWxlY3Q9aWQsZG9pLGRpc3BsYXlfbmFtZSxwdWJsaWNhdGlvbl95ZWFyLGNpdGVkX2J5X2NvdW50LHByaW1hcnlfbG9jYXRpb24mc2VhcmNoPQ==",
  sci2: "aHR0cHM6Ly93d3cuZWJpLmFjLnVrL2V1cm9wZXBtYy93ZWJzZXJ2aWNlcy9yZXN0L3NlYXJjaD9mb3JtYXQ9anNvbiZwYWdlU2l6ZT02JnF1ZXJ5PQ==",
  space: "aHR0cHM6Ly9pbWFnZXMtYXBpLm5hc2EuZ292L3NlYXJjaD9tZWRpYV90eXBlPWltYWdlJnBhZ2Vfc2l6ZT02JnE9",
  news: "aHR0cHM6Ly9hcGkuZ2RlbHRwcm9qZWN0Lm9yZy9hcGkvdjIvZG9jL2RvYz9tb2RlPWFydGxpc3QmZm9ybWF0PWpzb24mbWF4cmVjb3Jkcz03NSZzb3J0PWh5YnJpZHJlbCZ0aW1lc3Bhbj02bSZxdWVyeT0=",
  code: "aHR0cHM6Ly9hcGkuc3RhY2tleGNoYW5nZS5jb20vMi4zL3NlYXJjaC9hZHZhbmNlZD9vcmRlcj1kZXNjJnNvcnQ9cmVsZXZhbmNlJmFjY2VwdGVkPVRydWUmcGFnZXNpemU9NiZzaXRlPXN0YWNrb3ZlcmZsb3cmcT0=",
  spell: "aHR0cHM6Ly9hcGkubGFuZ3VhZ2V0b29sLm9yZy92Mi9jaGVjaw==",
  sky: "aHR0cHM6Ly9hcGkub3Blbi1tZXRlby5jb20vdjEvZm9yZWNhc3Q/Y3VycmVudD10ZW1wZXJhdHVyZV8ybSxhcHBhcmVudF90ZW1wZXJhdHVyZSx3ZWF0aGVyX2NvZGUsaXNfZGF5LHdpbmRfc3BlZWRfMTBtLHJlbGF0aXZlX2h1bWlkaXR5XzJtJmRhaWx5PXRlbXBlcmF0dXJlXzJtX21heCx0ZW1wZXJhdHVyZV8ybV9taW4mZm9yZWNhc3RfZGF5cz0xJnRpbWV6b25lPWF1dG8m",
  tr1: "aHR0cHM6Ly90cmFuc2xhdGUuZ29vZ2xlYXBpcy5jb20vdHJhbnNsYXRlX2Evc2luZ2xlP2NsaWVudD1ndHgmZHQ9dCZkdD1iZCZzbD17c30mdGw9e3R9JnE9",
  imdb: "aHR0cHM6Ly92My5zZy5tZWRpYS1pbWRiLmNvbS9zdWdnZXN0aW9uL3tjfS97cX0uanNvbg==",
  tvmaze: "aHR0cHM6Ly9hcGkudHZtYXplLmNvbS9zZWFyY2gvc2hvd3M/cT0=",
  tvmazePop: "aHR0cHM6Ly9hcGkudHZtYXplLmNvbS9zaG93cz9wYWdlPTA=",
  archive: "aHR0cHM6Ly9hcmNoaXZlLm9yZy9hZHZhbmNlZHNlYXJjaC5waHA/ZmxbXT1pZGVudGlmaWVyLHRpdGxlLHllYXIsZGVzY3JpcHRpb24sZG93bmxvYWRzJnJvd3M9MTImb3V0cHV0PWpzb24mcT0=",
  crossref: "aHR0cHM6Ly9hcGkuY3Jvc3NyZWYub3JnL3dvcmtzP3Jvd3M9NSZzZWxlY3Q9RE9JLHRpdGxlLGNvbnRhaW5lci10aXRsZSxpc3N1ZWQsYXV0aG9yJnF1ZXJ5PQ==",
  github: "aHR0cHM6Ly9hcGkuZ2l0aHViLmNvbS9zZWFyY2gvcmVwb3NpdG9yaWVzP3Blcl9wYWdlPTYmc29ydD1zdGFycyZxPQ==",
  osm: "aHR0cHM6Ly9ub21pbmF0aW0ub3BlbnN0cmVldG1hcC5vcmcvc2VhcmNoP2Zvcm1hdD1qc29uJmxpbWl0PTUmcT0=",
} as const;

const decoded = new Map<string, string>();
export function endpoint(id: keyof typeof E, vars: Record<string, string> = {}) {
  let base = decoded.get(id);
  if (!base) decoded.set(id, (base = atob(E[id])));
  return base.replace(/\{(\w)\}/g, (_, k: string) => vars[k] ?? "");
}

const UA = "RoyalArmSearch/2.0 (+https://ai.royalarm.uk)";

export async function getJSON<T = any>(
  url: string,
  { timeout = 4200, headers = {} as Record<string, string>, init = {} as RequestInit } = {},
): Promise<T> {
  const res = await fetch(url, {
    ...init,
    cache: "no-store",
    signal: AbortSignal.timeout(timeout),
    headers: { "User-Agent": UA, Accept: "application/json", ...headers },
  });
  if (!res.ok) throw new Error("upstream " + res.status);
  const text = await res.text();
  return JSON.parse(text) as T;
}

// Small per-instance TTL cache to shield upstream rate limits.
const store = new Map<string, { at: number; value: unknown }>();
export async function cached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  const hit = store.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return hit.value as T;
  const value = await load();
  if (store.size > 500) store.delete(store.keys().next().value!);
  store.set(key, { at: Date.now(), value });
  return value;
}
