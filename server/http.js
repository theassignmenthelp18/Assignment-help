// Small HTTP helpers on top of node:http (routing, bodies, cookies, responses).
import { ApiError } from '../src/api/errors.js';

export { ApiError };

/** Routes like '/orders/:id' or '/blogs/:path*' (the * part may contain slashes). */
export function createRouter() {
  const routes = [];
  return {
    add(method, pattern, handler, options = {}) {
      const keys = [];
      const source = pattern.replace(/:(\w+)(\*?)/g, (_, key, star) => {
        keys.push(key);
        return star ? '(.+)' : '([^/]+)';
      });
      routes.push({ method, re: new RegExp(`^${source}$`), keys, handler, options });
    },
    match(method, pathname) {
      let pathMatched = false;
      for (const route of routes) {
        const m = pathname.match(route.re);
        if (!m) continue;
        pathMatched = true;
        if (route.method !== method) continue;
        const params = {};
        route.keys.forEach((key, i) => {
          params[key] = decodeURIComponent(m[i + 1]);
        });
        return { route, params };
      }
      return pathMatched ? { methodNotAllowed: true } : null;
    },
  };
}

/** Reads the request body, refusing anything larger than `limit` bytes. */
export function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const declared = Number(req.headers['content-length'] || 0);
    if (declared > limit) {
      reject(new ApiError(`The upload is too large (limit ${Math.round(limit / 1024 / 1024)} MB).`, 413));
      req.resume();
      return;
    }
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(new ApiError(`The upload is too large (limit ${Math.round(limit / 1024 / 1024)} MB).`, 413));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function stripUnsafeKeys(value) {
  if (Array.isArray(value)) return value.map(stripUnsafeKeys);
  if (value && typeof value === 'object') {
    const clean = {};
    for (const [k, v] of Object.entries(value)) {
      if (!UNSAFE_KEYS.has(k)) clean[k] = stripUnsafeKeys(v);
    }
    return clean;
  }
  return value;
}

export async function parseJson(buffer) {
  if (!buffer.length) return {};
  try {
    return stripUnsafeKeys(JSON.parse(buffer.toString('utf8')));
  } catch {
    throw new ApiError('The request could not be read.', 400);
  }
}

/** multipart/form-data -> FormData (uses the web-standard parser built into Node). */
export async function parseMultipart(buffer, contentType) {
  try {
    return await new Request('http://local/upload', { method: 'POST', headers: { 'content-type': contentType }, body: buffer }).formData();
  } catch {
    throw new ApiError('The upload could not be read. Please try again.', 400);
  }
}

export function parseCookies(header = '') {
  const out = {};
  header.split(';').forEach((part) => {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  });
  return out;
}

export function serializeCookie(name, value, { maxAge, secure, httpOnly = true, sameSite = 'Lax', path = '/' } = {}) {
  const parts = [`${name}=${encodeURIComponent(value)}`, `Path=${path}`, `SameSite=${sameSite}`];
  if (maxAge !== undefined) parts.push(`Max-Age=${maxAge}`);
  if (httpOnly) parts.push('HttpOnly');
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

export function appendHeader(res, name, value) {
  const current = res.getHeader(name);
  res.setHeader(name, current ? [].concat(current, value) : value);
}

export function sendJson(res, status, value) {
  const body = JSON.stringify(value ?? null);
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (!res.getHeader('Cache-Control')) res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Length', Buffer.byteLength(body));
  res.end(body);
}

export function redirect(res, location, status = 302) {
  res.responded = true;
  res.statusCode = status;
  res.setHeader('Location', location);
  res.setHeader('Cache-Control', 'no-store');
  res.end();
}
