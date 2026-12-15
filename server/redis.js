// Upstash Redis client (HTTP/REST) + bounded L1 memory cache, stale-while-revalidate,
// singleflight request coalescing, and distributed rate limiting via @upstash/ratelimit.
import { Redis } from '@upstash/redis';
import { Ratelimit } from '@upstash/ratelimit';
import { config } from './config.js';

const CACHE_MAX_ENTRIES = 500;
const PUB_VER_KEY = 'iah:pub:ver';
const ADM_VER_KEY = 'iah:adm:ver';
const NULL_SENTINEL = { __iahNull: true };

const l1 = new Map();
const inFlight = new Map();
const limiters = new Map();
const pendingWrites = new Set();

const versionStates = {
  pub: { redisKey: PUB_VER_KEY, prefix: 'pub:', syncMs: 5_000, localVer: 1, lastSyncAt: 0, promise: null },
  adm: { redisKey: ADM_VER_KEY, prefix: 'adm:', syncMs: 1_500, localVer: 1, lastSyncAt: 0, promise: null },
};
let lastErrorAt = 0;

function logRedisError(scope, error) {
  const now = Date.now();
  if (now - lastErrorAt < 60_000) return;
  lastErrorAt = now;
  console.warn(`[redis:${scope}]`, error?.message || error);
}

function createRedisClient({ timeoutMs, retries }) {
  if (!config.redisReady) return null;
  return new Redis({
    url: config.redis.url,
    token: config.redis.token,
    keepAlive: true,
    enableAutoPipelining: retries > 0,
    signal: () => AbortSignal.timeout(timeoutMs),
    retry: retries > 0 ? { retries, backoff: (count) => count * 100 } : false,
  });
}

export const redis = createRedisClient({ timeoutMs: 1500, retries: 1 });
export const ratelimitRedis = createRedisClient({ timeoutMs: 800, retries: 0 });
export const redisReady = Boolean(redis);

/** Adds +/- 10% jitter to TTL seconds to avoid synchronized cache stampedes. */
export function ttlWithJitter(seconds) {
  const base = Math.max(5, Math.round(seconds));
  const jittered = base * (0.9 + Math.random() * 0.2);
  return Math.max(5, Math.round(jittered));
}

export function trackBgWrite(promise) {
  const tracked = Promise.resolve(promise)
    .catch((error) => logRedisError('write', error))
    .finally(() => pendingWrites.delete(tracked));
  pendingWrites.add(tracked);
}

export function writeRemoteKey(redisKey, value, ttlSec) {
  if (!redis) return;
  trackBgWrite(redis.set(redisKey, value, { ex: ttlWithJitter(ttlSec) }));
}

export async function flushRedisWrites() {
  if (pendingWrites.size) await Promise.allSettled([...pendingWrites]);
}

function l1Get(key) {
  const entry = l1.get(key);
  if (!entry) return null;
  // Refresh LRU order
  l1.delete(key);
  l1.set(key, entry);
  return entry;
}

function l1Set(key, entry) {
  if (l1.has(key)) l1.delete(key);
  else if (l1.size >= CACHE_MAX_ENTRIES) l1.delete(l1.keys().next().value);
  l1.set(key, entry);
}

export function l1Delete(key) {
  l1.delete(key);
}

export function l1Read(key) {
  const clean = key.startsWith('iah:') ? key.slice(4) : key;
  const hit = l1Get(clean);
  if (!hit || Date.now() >= hit.expiresAt) return undefined;
  return hit.value;
}

export function l1Write(key, value, ttlMs = 15_000) {
  const clean = key.startsWith('iah:') ? key.slice(4) : key;
  const now = Date.now();
  l1Set(clean, { value, expiresAt: now + ttlMs, staleUntil: now + ttlMs, pubVer: 0 });
}

/** Verifies connectivity once on startup and logs latency without exposing credentials. */
export async function verifyRedisConnection() {
  if (!redis) return null;
  const started = Date.now();
  try {
    await redis.ping();
    const vals = await redis.mget(PUB_VER_KEY, ADM_VER_KEY);
    const states = [versionStates.pub, versionStates.adm];
    const initPipe = redis.pipeline();
    let needsInit = false;
    states.forEach((st, idx) => {
      const n = Number(vals?.[idx]);
      if (Number.isFinite(n) && n >= 1) {
        st.localVer = n;
        st.lastSyncAt = Date.now();
      } else {
        initPipe.set(st.redisKey, st.localVer, { nx: true });
        needsInit = true;
      }
    });
    if (needsInit) await initPipe.exec();
    const ms = Date.now() - started;
    if (!globalThis.__iahRedisLogged) {
      globalThis.__iahRedisLogged = true;
      const host = new URL(config.redis.url).host;
      console.log(`[redis] Connected to Upstash Redis (${host}) in ${ms}ms`);
    }
    return { ok: true, ms };
  } catch (error) {
    logRedisError('startup', error);
    return { ok: false, error: error?.message || 'ping failed' };
  }
}

function clearL1Prefix(prefix) {
  for (const k of l1.keys()) {
    if (k.startsWith(prefix)) l1.delete(k);
  }
}

function syncVersionInBackground(state) {
  if (!redis || state.promise || Date.now() - state.lastSyncAt < state.syncMs) return;
  state.promise = Promise.resolve(redis.get(state.redisKey))
    .then((remote) => {
      const n = Number(remote);
      if (Number.isFinite(n) && n > state.localVer) {
        state.localVer = n;
        clearL1Prefix(state.prefix);
      }
      state.lastSyncAt = Date.now();
    })
    .catch((error) => logRedisError('ver', error))
    .finally(() => {
      state.promise = null;
    });
}

function getScopedVersion(name) {
  const state = versionStates[name];
  if (!state) return 0;
  syncVersionInBackground(state);
  return state.localVer;
}

function invalidateScopedData(name, keys = []) {
  const state = versionStates[name];
  if (!state) return;
  state.localVer += 1;
  state.lastSyncAt = Date.now();
  clearL1Prefix(state.prefix);
  if (!redis) return;
  const pipeline = redis.pipeline();
  pipeline.incr(state.redisKey);
  if (keys.length) pipeline.unlink(...keys);
  trackBgWrite(pipeline.exec());
}

export const getPublicVersion = () => getScopedVersion('pub');
export const getAdminVersion = () => getScopedVersion('adm');
export const invalidatePublicData = (keys = []) => invalidateScopedData('pub', keys);
export const invalidateAdminData = (keys = []) => invalidateScopedData('adm', keys);

export function invalidateCacheKeys(keys = []) {
  if (!keys.length) return;
  const normalized = keys.map((k) => (k.startsWith('iah:') ? k.slice(4) : k));
  normalized.forEach((k) => l1.delete(k));
  if (!redis) return;
  trackBgWrite(redis.unlink(...normalized.map((k) => `iah:${k}`)));
}

/** Writes a non-versioned value into L1 and Upstash Redis immediately (used for auth warming/revocation). */
export function setCacheValue(key, value, { l1TtlMs = 15_000, staleTtlMs = 15_000, redisTtlSec = 300 } = {}) {
  const clean = key.startsWith('iah:') ? key.slice(4) : key;
  const now = Date.now();
  l1Set(clean, {
    value,
    expiresAt: now + l1TtlMs,
    staleUntil: now + staleTtlMs,
    pubVer: 0,
  });
  if (!redis) return;
  const stored = value === null || value === undefined ? NULL_SENTINEL : value;
  trackBgWrite(redis.set(`iah:${clean}`, stored, { ex: ttlWithJitter(redisTtlSec) }));
}

async function fetchAndStore(
  cacheKey,
  redisKey,
  loader,
  { l1TtlMs, staleTtlMs, redisTtlSec, versioned, pubVer, cacheNull }
) {
  if (inFlight.has(cacheKey)) return inFlight.get(cacheKey);
  const task = (async () => {
    if (redis) {
      try {
        const remote = await redis.get(redisKey);
        if (remote !== null && remote !== undefined) {
          const val = remote && typeof remote === 'object' && remote.__iahNull ? null : remote;
          const now = Date.now();
          l1Set(cacheKey, {
            value: val,
            expiresAt: now + l1TtlMs,
            staleUntil: now + staleTtlMs,
            pubVer,
          });
          return val;
        }
      } catch (error) {
        logRedisError('get', error);
      }
    }

    const fresh = await loader();
    if (fresh === null || fresh === undefined) {
      if (!cacheNull) return fresh;
    }
    const now = Date.now();
    l1Set(cacheKey, {
      value: fresh,
      expiresAt: now + l1TtlMs,
      staleUntil: now + staleTtlMs,
      pubVer,
    });
    if (redis) {
      const stored = fresh === null || fresh === undefined ? NULL_SENTINEL : fresh;
      trackBgWrite(redis.set(redisKey, stored, { ex: ttlWithJitter(redisTtlSec) }));
    }
    return fresh;
  })().finally(() => inFlight.delete(cacheKey));

  inFlight.set(cacheKey, task);
  return task;
}

/**
 * Two-tier cache-aside helper (fast L1 memory + Upstash Redis L2) with singleflight coalescing,
 * stale-while-revalidate on L1 expiry, and +/-10% TTL jitter in Redis.
 */
export async function cachedData(
  key,
  loader,
  { l1TtlMs = 20_000, staleTtlMs = 60_000, redisTtlSec = 600, versioned = true, scope = versioned ? 'pub' : 'none', cacheNull = false } = {}
) {
  const isVersioned = scope !== 'none' && Boolean(versionStates[scope]);
  const pubVer = isVersioned ? getScopedVersion(scope) : 0;
  const scopedKey = scope === 'adm' ? `adm:${key}` : isVersioned ? `pub:${key}` : key;
  const cacheKey = isVersioned ? `${scopedKey}:v${pubVer}` : scopedKey;
  const redisKey = `iah:${cacheKey}`;
  const hit = l1Get(cacheKey);

  if (hit && (!isVersioned || hit.pubVer === pubVer)) {
    const now = Date.now();
    if (now < hit.expiresAt) return hit.value;
    if (now < hit.staleUntil) {
      // Serve stale immediately and refresh L1/L2 in the background
      void fetchAndStore(cacheKey, redisKey, loader, {
        l1TtlMs,
        staleTtlMs,
        redisTtlSec,
        versioned: isVersioned,
        pubVer,
        cacheNull,
      }).catch((error) => logRedisError('swr', error));
      return hit.value;
    }
  }

  return fetchAndStore(cacheKey, redisKey, loader, {
    l1TtlMs,
    staleTtlMs,
    redisTtlSec,
    versioned: isVersioned,
    pubVer,
    cacheNull,
  });
}

/** Lightweight Upstash sliding-window limiter factory backed by ephemeralCache + 800ms timeout. */
export function getRateLimiter(limit, windowMs) {
  if (!ratelimitRedis) return null;
  const windowSec = Math.max(1, Math.round(windowMs / 1000));
  const id = `${limit}:${windowSec}`;
  if (!limiters.has(id)) {
    limiters.set(
      id,
      new Ratelimit({
        redis: ratelimitRedis,
        limiter: Ratelimit.slidingWindow(limit, `${windowSec} s`),
        prefix: `iah:rl:${id}`,
        ephemeralCache: new Map(),
        timeout: 800,
      })
    );
  }
  return limiters.get(id);
}

// Atomic O(1) key-locked counter script for clearable limits (e.g. login-fail) without SCAN.
const CLEARABLE_COUNTER_SCRIPT =
  "#!lua flags=allow-key-locking\nlocal c = redis.call('INCR', KEYS[1])\nif c == 1 then redis.call('EXPIRE', KEYS[1], tonumber(ARGV[1])) end\nreturn c";

export async function incrClearableCounter(key, windowSec) {
  if (!ratelimitRedis) return null;
  try {
    const count = await ratelimitRedis.eval(CLEARABLE_COUNTER_SCRIPT, [`iah:cnt:${key}`], [Math.max(1, Math.round(windowSec))]);
    return Number(count);
  } catch (error) {
    logRedisError('counter', error);
    return null;
  }
}

export async function delClearableCounter(key) {
  if (!ratelimitRedis) return;
  trackBgWrite(ratelimitRedis.unlink(`iah:cnt:${key}`));
}
