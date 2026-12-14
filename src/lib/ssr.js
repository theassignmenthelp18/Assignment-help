import { useSyncExternalStore } from 'react';
import { ApiError } from '../api/errors.js';

/*
 * Multi-page rendering helpers.
 *
 * Every page is rendered to HTML on the server for each request (server/site.js in
 * production, vite.config.js in development). The browser then "hydrates" that HTML: React
 * attaches to it instead of drawing the page again.
 *
 * Two rules keep the server HTML and the browser's first render identical:
 *  1. Browser-only values (URL query, sessionStorage, screen size) are read only after
 *     hydration: see useHydrated().
 *  2. API data the server used is embedded in the page (#iah-ssr JSON), and
 *     useApi() starts from that copy instead of showing a loader.
 */

export const IS_SERVER = typeof window === 'undefined';

/* ---------------------------------------------------------------- hydration */

const noSubscribe = () => () => {};
/** false on the server and during the browser's first (hydration) render, true afterwards. */
export function useHydrated() {
  return useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false
  );
}

/* ------------------------------------------------------- data snapshot */

export class SsrSkip extends Error {
  constructor() {
    super('Not fetched during server rendering');
    this.name = 'SsrSkip';
  }
}

/** Stable key for a GET request: path plus sorted, non-empty query values. */
export function cacheKey(path, query) {
  const entries = Object.entries(query || {})
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => [k, String(v)])
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return entries.length ? `${path}?${new URLSearchParams(entries)}` : path;
}

/** The data the server put in the page: <script type="application/json" id="iah-ssr">. */
export function readPageSnapshot() {
  if (IS_SERVER) return null;
  try {
    const el = document.getElementById('iah-ssr');
    return el ? JSON.parse(el.textContent) : null;
  } catch {
    return null;
  }
}
const snapshot = readPageSnapshot();
const clientData = new Map(Object.entries(snapshot?.data || {}));

// Server rendering: the API is called in-process (set by src/entry-server.jsx for each page).
let serverApi = null;
export const setServerApi = (fn) => {
  serverApi = fn;
};
export const getServerApi = () => serverApi;

// Server-side state for the page being rendered (pages are rendered one at a time).
let serverData = new Map(); // key -> { value } | { error }
let usedKeys = new Set();
let pendingLoads = [];
let head = {};

// "Peek": run a loader without side effects, only to learn which GET it would make.
let peeking = null;
export const isPeeking = () => peeking !== null;
export const notePeek = (key) => peeking.push(key);

/** Returns { value } or { error } if the loader's single GET is in the page's data snapshot. */
export function peekData(loader) {
  peeking = [];
  let keys;
  try {
    const result = loader();
    if (result && typeof result.catch === 'function') result.catch(() => {});
  } catch {
    /* the loader could not run yet: no snapshot */
  } finally {
    keys = peeking;
    peeking = null;
  }
  if (keys.length !== 1 || !keys[0]) return null;
  const key = keys[0];
  const store = IS_SERVER ? serverData : clientData;
  if (!store.has(key)) return null;
  if (IS_SERVER) usedKeys.add(key);
  const entry = store.get(key);
  if (entry.error) return { error: new ApiError(entry.error.message, entry.error.status, entry.error.data) };
  return { value: entry.value };
}

/* Server-only API used by src/entry-server.jsx */
export function storeServerData(key, entry) {
  serverData.set(key, entry);
}
export function trackServerLoad(promise) {
  pendingLoads.push(Promise.resolve(promise).catch(() => {}));
}
export function setServerHead(title, description) {
  head = { title, description };
}
export function resetServerData() {
  serverData = new Map();
}
export function startServerPass() {
  usedKeys = new Set();
  pendingLoads = [];
  head = {};
}
export function takeServerLoads() {
  const loads = pendingLoads;
  pendingLoads = [];
  return loads;
}
export const serverDataSize = () => serverData.size;
export function serverPageResult() {
  const data = {};
  usedKeys.forEach((key) => {
    data[key] = serverData.get(key);
  });
  return { data, head };
}
