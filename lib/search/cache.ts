import "server-only";
import { getRedis } from "../redis";

type CacheEntry = {
  at: number;
  ttlMs: number;
  staleMs: number;
  value: unknown;
};

type ProviderMetric = {
  ok: number;
  err: number;
  timeouts: number;
  totalMs: number;
  lastErrorAt: number | null;
  lastMs: number;
};

declare global {
  // eslint-disable-next-line no-var
  var __raSearchCache: Map<string, CacheEntry> | undefined;
  // eslint-disable-next-line no-var
  var __raSearchMetrics:
    | {
        totalQueries: number;
        cacheHits: number;
        cacheMisses: number;
        suggestCount: number;
        latencies: number[];
        suggestLatencies: number[];
        providers: Record<string, ProviderMetric>;
      }
    | undefined;
}

const MAX_ENTRIES = 600;
const MAX_SAMPLES = 500;

function cacheMap() {
  if (!global.__raSearchCache) global.__raSearchCache = new Map();
  return global.__raSearchCache;
}

function metrics() {
  if (!global.__raSearchMetrics) {
    global.__raSearchMetrics = {
      totalQueries: 0,
      cacheHits: 0,
      cacheMisses: 0,
      suggestCount: 0,
      latencies: [],
      suggestLatencies: [],
      providers: {},
    };
  }
  return global.__raSearchMetrics;
}

function redisReady(): boolean {
  return Boolean(process.env.ROYALARM_IT_REDIS_REST_URL && process.env.ROYALARM_IT_REDIS_REST_TOKEN);
}

function percentile(arr: number[], p: number): number | null {
  if (!arr.length) return null;
  const sorted = [...arr].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.round((p / 100) * (sorted.length - 1)));
  return Math.round(sorted[idx]);
}

export function recordSearchLatency(ms: number, hit: boolean): void {
  const m = metrics();
  m.totalQueries++;
  if (hit) m.cacheHits++;
  else m.cacheMisses++;
  m.latencies.push(ms);
  if (m.latencies.length > MAX_SAMPLES) m.latencies.shift();
}

export function recordSuggestLatency(ms: number): void {
  const m = metrics();
  m.suggestCount++;
  m.suggestLatencies.push(ms);
  if (m.suggestLatencies.length > MAX_SAMPLES) m.suggestLatencies.shift();
}

export function recordProviderCall(name: string, ms: number, outcome: "ok" | "err" | "timeout"): void {
  const m = metrics();
  if (!m.providers[name]) {
    m.providers[name] = { ok: 0, err: 0, timeouts: 0, totalMs: 0, lastErrorAt: null, lastMs: 0 };
  }
  const st = m.providers[name];
  st.totalMs += ms;
  st.lastMs = Math.round(ms);
  if (outcome === "ok") st.ok++;
  else if (outcome === "timeout") {
    st.timeouts++;
    st.lastErrorAt = Date.now();
  } else {
    st.err++;
    st.lastErrorAt = Date.now();
  }
}

export async function cachedTiered<T>(
  key: string,
  ttlMs: number,
  load: () => Promise<T>,
  opts: { staleMs?: number; useRedis?: boolean } = {},
): Promise<{ value: T; cacheHit: boolean; stale?: boolean }> {
  const store = cacheMap();
  const now = Date.now();
  const staleMs = opts.staleMs ?? ttlMs * 3;
  const hit = store.get(key);

  if (hit) {
    const age = now - hit.at;
    if (age < hit.ttlMs) {
      // Touch LRU order
      store.delete(key);
      store.set(key, hit);
      return { value: hit.value as T, cacheHit: true };
    }
    if (age < hit.ttlMs + hit.staleMs) {
      // Serve stale instantly and refresh in background
      void load()
        .then((fresh) => {
          store.set(key, { at: Date.now(), ttlMs, staleMs, value: fresh });
          if (opts.useRedis && redisReady()) {
            void getRedis().set(`ra:search:${key}`, JSON.stringify(fresh), { ex: Math.ceil(ttlMs / 1000) }).catch(() => {});
          }
        })
        .catch(() => {});
      return { value: hit.value as T, cacheHit: true, stale: true };
    }
  }

  // Optional L2 Redis lookup
  if (opts.useRedis && redisReady()) {
    try {
      const raw = await getRedis().get<string>(`ra:search:${key}`);
      if (raw) {
        const parsed = (typeof raw === "string" ? JSON.parse(raw) : raw) as T;
        if (store.size >= MAX_ENTRIES) store.delete(store.keys().next().value!);
        store.set(key, { at: now, ttlMs, staleMs, value: parsed });
        return { value: parsed, cacheHit: true };
      }
    } catch {
      // Redis errors must never break search
    }
  }

  const value = await load();
  if (store.size >= MAX_ENTRIES) store.delete(store.keys().next().value!);
  store.set(key, { at: Date.now(), ttlMs, staleMs, value });
  if (opts.useRedis && redisReady()) {
    void getRedis()
      .set(`ra:search:${key}`, JSON.stringify(value), { ex: Math.max(60, Math.ceil(ttlMs / 1000)) })
      .catch(() => {});
  }
  return { value, cacheHit: false };
}

export function clearSearchCache(): number {
  const store = cacheMap();
  const n = store.size;
  store.clear();
  return n;
}

export function getSearchStats() {
  const m = metrics();
  const total = m.cacheHits + m.cacheMisses;
  const providers = Object.entries(m.providers).map(([name, s]) => {
    const calls = s.ok + s.err + s.timeouts;
    return {
      name,
      ok: s.ok,
      err: s.err,
      timeouts: s.timeouts,
      avgMs: calls ? Math.round(s.totalMs / calls) : 0,
      lastMs: s.lastMs,
      lastErrorAt: s.lastErrorAt,
    };
  });
  return {
    totalQueries: m.totalQueries,
    suggestCount: m.suggestCount,
    cacheHits: m.cacheHits,
    cacheMisses: m.cacheMisses,
    cacheHitRate: total ? Math.round((m.cacheHits / total) * 100) : 0,
    cacheEntries: cacheMap().size,
    redisEnabled: redisReady(),
    p50Ms: percentile(m.latencies, 50),
    p95Ms: percentile(m.latencies, 95),
    suggestP50Ms: percentile(m.suggestLatencies, 50),
    suggestP95Ms: percentile(m.suggestLatencies, 95),
    providers: providers.sort((a, b) => a.name.localeCompare(b.name)),
  };
}
