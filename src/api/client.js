import { ApiError } from './errors.js';
import { cacheKey, isPeeking, notePeek, storeServerData, getServerApi, SsrSkip } from '../lib/ssr.js';

/*
 * HTTP client for the site's API (server/api.js), served from the same address under /api.
 * Login uses a secure httpOnly cookie, so no token is ever stored in the page.
 * VITE_API_BASE_URL only needs to be set if the API runs on a different address.
 */
const BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');
const TIMEOUT_MS = 30000;

function buildUrl(path, query) {
  const url = new URL(BASE_URL + path, window.location.origin);
  Object.entries(query || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, value);
  });
  return url;
}

/**
 * @param {object} [options]
 * @param {boolean} [options.ssr=true] false for GETs that must never be baked into a page
 *   (e.g. single-use captcha questions).
 */
export async function request(method, path, { body, query, signal, ssr = true, peek = false } = {}) {
  const key = method === 'GET' && ssr ? cacheKey(path, query) : null;
  // useApi() asking which request a loader makes (see src/lib/ssr.js): no side effects.
  if (isPeeking() || peek) {
    if (isPeeking()) notePeek(key);
    return new Promise(() => {});
  }
  if (import.meta.env.SSR) return serverRequest(path, query, key);
  return httpRequest(method, path, { body, query, signal });
}

// Server rendering only loads public GET data, in-process (there is no visitor session).
async function serverRequest(path, query, key) {
  const api = getServerApi();
  if (!key || !api) throw new SsrSkip();
  try {
    const value = await api('GET', path, query || {});
    storeServerData(key, { value });
    return value;
  } catch (error) {
    // "Not found"-type answers are part of the page (e.g. an unknown writer shows an error box).
    const status = error?.status;
    if (status >= 400 && status < 500) {
      storeServerData(key, { error: { message: error.message, status, data: error.data ?? null } });
      throw new ApiError(error.message, status, error.data);
    }
    throw error;
  }
}

async function httpRequest(method, path, { body, query, signal } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort, { once: true });

  // The custom header marks requests from this site's own pages (the API rejects
  // state-changing requests without it, which blocks cross-site request forgery).
  const headers = { Accept: 'application/json', 'X-IAH-Client': 'web' };
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';

  try {
    const res = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
      signal: controller.signal,
      credentials: 'same-origin',
    });
    const type = res.headers.get('content-type') || '';
    const isJson = type.includes('application/json');
    const data = isJson ? await res.json() : await res.text();
    if (!res.ok) {
      const message = (data && typeof data === 'object' && (data.message || data.error)) || res.statusText;
      throw new ApiError(message || 'Request failed', res.status, data);
    }
    if (!isJson) {
      throw new ApiError('The API service is temporarily unavailable.', 503);
    }
    return data;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error?.name === 'AbortError') {
      if (signal?.aborted) throw error; // cancelled by the page
      throw new ApiError('The server took too long to respond. Please try again.', 0);
    }
    throw new ApiError('Could not reach the server. Check your connection and try again.', 0);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}
