// Staff panel API calls (server/admin.js). Uses the same secure client as the website:
// the login cookie is sent automatically and every change carries the site's CSRF header.
import { request } from '../api/client.js';
import { cacheKey, isPeeking } from '../lib/ssr.js';

const enc = encodeURIComponent;
const CACHE_TTL_MS = 25_000;
const MAX_CACHE = 80;
const cache = new Map();
const inflight = new Map();
const mutateListeners = new Set();
let cacheEpoch = 0;

function pruneCache() {
  const now = Date.now();
  for (const [k, entry] of cache) {
    if (entry.expiresAt <= now) cache.delete(k);
  }
  while (cache.size > MAX_CACHE) {
    const oldest = cache.keys().next().value;
    if (oldest === undefined) break;
    cache.delete(oldest);
  }
}

export function clearAdminCache() {
  cacheEpoch += 1;
  cache.clear();
  inflight.clear();
}

export function onAdminMutate(fn) {
  mutateListeners.add(fn);
  return () => mutateListeners.delete(fn);
}

export function prefetchAdmin(fn) {
  try {
    const p = fn?.();
    if (p && typeof p.catch === 'function') p.catch(() => {});
  } catch {
    /* ignore */
  }
}

function readCached(key) {
  const entry = cache.get(key);
  if (!entry) return undefined;
  if (entry.expiresAt <= Date.now()) {
    cache.delete(key);
    return undefined;
  }
  cache.delete(key);
  cache.set(key, entry);
  return entry.value;
}

function writeCached(key, value) {
  pruneCache();
  cache.delete(key);
  cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
}

function raceAbort(promise, signal) {
  if (!signal) return promise;
  if (signal.aborted) return Promise.reject(new DOMException('Aborted', 'AbortError'));
  return new Promise((resolve, reject) => {
    const onAbort = () => reject(new DOMException('Aborted', 'AbortError'));
    signal.addEventListener('abort', onAbort, { once: true });
    promise.then(
      (value) => {
        signal.removeEventListener('abort', onAbort);
        resolve(value);
      },
      (err) => {
        signal.removeEventListener('abort', onAbort);
        reject(err);
      }
    );
  });
}

function get(path, query, opts) {
  if (isPeeking() || opts?.cache === false) return request('GET', path, { query, ...opts });
  const key = cacheKey(path, query);
  if (opts?.peek) {
    const hit = readCached(key);
    if (hit !== undefined) opts.onCached?.(hit);
    return Promise.resolve(hit);
  }
  if (!opts?.fresh && !opts?.revalidate) {
    const hit = readCached(key);
    if (hit !== undefined) return Promise.resolve(hit);
  }
  if (!opts?.fresh && inflight.has(key)) {
    return raceAbort(inflight.get(key), opts?.signal);
  }
  const myEpoch = cacheEpoch;
  const pending = request('GET', path, { query })
    .then((data) => {
      if (cacheEpoch === myEpoch) writeCached(key, data);
      return data;
    })
    .catch((err) => {
      if (err?.status === 401 || err?.status === 403) clearAdminCache();
      throw err;
    })
    .finally(() => {
      if (inflight.get(key) === pending) inflight.delete(key);
    });
  inflight.set(key, pending);
  return raceAbort(pending, opts?.signal);
}

async function mutate(method, path, { body, opts, notify = true } = {}) {
  const res = await request(method, path, { body, ...opts });
  clearAdminCache();
  if (notify) mutateListeners.forEach((fn) => fn());
  return res;
}

const post = (path, body, opts) => mutate('POST', path, { body: body ?? {}, opts });
const patch = (path, body, opts) => mutate('PATCH', path, { body, opts });
const del = (path, opts) => mutate('DELETE', path, { opts });
const upload = (path, files) => {
  const form = new FormData();
  files.forEach((file) => form.append('files', file));
  return mutate('POST', path, { body: form });
};

export const adminApi = {
  // session
  me: (opts) => get('/auth/me', null, { cache: false, ...opts }),
  login: (data) => {
    clearAdminCache();
    return mutate('POST', '/auth/login', { body: data ?? {}, notify: false });
  },
  logout: () => {
    clearAdminCache();
    return mutate('POST', '/auth/logout', { body: {}, notify: false });
  },

  // overview
  badges: (opts) => get('/admin/badges', null, opts),
  summary: (days, opts) => get('/admin/summary', { days }, opts),

  // orders
  orders: (query, opts) => get('/admin/orders', query, opts),
  order: (id, opts) => get(`/admin/orders/${enc(id)}`, null, opts),
  updateOrder: (id, data) => patch(`/admin/orders/${enc(id)}`, data),
  markPaid: (id, data) => post(`/admin/orders/${enc(id)}/mark-paid`, data),
  addNote: (id, text) => post(`/admin/orders/${enc(id)}/notes`, { text }),
  uploadDeliverables: (id, files) => upload(`/admin/orders/${enc(id)}/files`, files),
  deleteFile: (id, fileId) => del(`/admin/orders/${enc(id)}/files/${enc(fileId)}`),
  sendMessage: (id, data) => post(`/admin/orders/${enc(id)}/messages`, data),
  fileUrl: (id, fileId) => `/api/orders/${enc(id)}/files/${enc(fileId)}/download`,

  // customers and staff
  customers: (query, opts) => get('/admin/customers', query, opts),
  customer: (id, opts) => get(`/admin/customers/${enc(id)}`, null, opts),
  updateCustomer: (id, data) => patch(`/admin/customers/${enc(id)}`, data),
  adjustWallet: (id, data) => post(`/admin/customers/${enc(id)}/wallet`, data),
  sendPasswordReset: (id) => post(`/admin/customers/${enc(id)}/password-reset`),
  staff: (opts) => get('/admin/staff', null, opts),
  addStaff: (email) => post('/admin/staff', { email }),
  removeStaff: (id) => del(`/admin/staff/${enc(id)}`),

  // money and messages
  payments: (query, opts) => get('/admin/payments', query, opts),
  inbox: (query, opts) => get('/admin/inbox', query, opts),
  updateLead: (id, data) => patch(`/admin/inbox/${enc(id)}`, data),
  deleteLead: (id) => del(`/admin/inbox/${enc(id)}`),
  reviews: (query, opts) => get('/admin/reviews', query, opts),
  updateReview: (id, status) => patch(`/admin/reviews/${enc(id)}`, { status }),
  deleteReview: (id) => del(`/admin/reviews/${enc(id)}`),

  // site content
  coupons: (opts) => get('/admin/coupons', null, opts),
  createCoupon: (data) => post('/admin/coupons', data),
  updateCoupon: (id, data) => patch(`/admin/coupons/${enc(id)}`, data),
  deleteCoupon: (id) => del(`/admin/coupons/${enc(id)}`),
  writers: (opts) => get('/admin/writers', null, opts),
  createWriter: (data) => post('/admin/writers', data),
  updateWriter: (id, data) => patch(`/admin/writers/${enc(id)}`, data),
  deleteWriter: (id) => del(`/admin/writers/${enc(id)}`),
  subjects: (opts) => get('/subjects', null, opts),

  // system
  activity: (query, opts) => get('/admin/activity', query, opts),
  settings: (opts) => get('/admin/settings', null, opts),
  testEmail: () => post('/admin/settings/test-email'),
  exportUrl: (kind) => `/api/admin/export/${kind}.csv`,
};
