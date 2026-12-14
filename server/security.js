// Security helpers: client IP, https detection, rate limits and HTTP security headers.
import crypto from 'node:crypto';
import { config } from './config.js';
import { ApiError } from './http.js';
import {
  redis,
  ratelimitRedis,
  l1Read,
  l1Write,
  getRateLimiter,
  incrClearableCounter,
  delClearableCounter,
} from './redis.js';

export function clientIp(req) {
  if (config.trustProxy) {
    const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
    if (forwarded) return forwarded;
  }
  return req.socket.remoteAddress || '';
}

export function isHttps(req) {
  if (req.socket.encrypted) return true;
  return config.trustProxy && String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https';
}

/* ---------------- rate limiting & IP quarantine (in memory: one server process) ---------------- */
const buckets = new Map();
const strikes = new Map();
const bannedIps = new Map();

setInterval(() => {
  const now = Date.now();
  buckets.forEach((b, key) => b.reset <= now && buckets.delete(key));
  strikes.forEach((s, key) => s.reset <= now && strikes.delete(key));
  bannedIps.forEach((exp, ip) => exp <= now && bannedIps.delete(ip));
}, 60_000).unref();

/** Throws 429 once `key` was used more than `limit` times within `windowMs`. */
export function rateLimit(key, limit, windowMs, message = 'Too many attempts. Please wait a few minutes and try again.') {
  const now = Date.now();
  let bucket = buckets.get(key);
  if (!bucket || bucket.reset <= now) {
    bucket = { count: 0, reset: now + windowMs };
    buckets.set(key, bucket);
  }
  bucket.count += 1;
  if (bucket.count > limit) throw new ApiError(message, 429);
}

/**
 * Distributed sliding-window rate limit backed by @upstash/ratelimit + ephemeralCache.
 * Falls back transparently to the in-memory bucket if Redis is off or times out.
 */
export async function rateLimitAsync(
  key,
  limit,
  windowMs,
  message = 'Too many attempts. Please wait a few minutes and try again.'
) {
  const limiter = getRateLimiter(limit, windowMs);
  if (!limiter) return rateLimit(key, limit, windowMs, message);
  try {
    const res = await limiter.limit(key);
    if (res.reason === 'timeout') return rateLimit(key, limit, windowMs, message);
    if (!res.success) throw new ApiError(message, 429);
    return undefined;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    return rateLimit(key, limit, windowMs, message);
  }
}

/**
 * Distributed clearable counter (atomic INCR+EXPIRE Lua script, no SCAN on clear).
 * Ideal for counters reset on success, such as failed login lockouts.
 */
export async function countLimitAsync(
  key,
  limit,
  windowMs,
  message = 'Too many attempts. Please wait a few minutes and try again.'
) {
  const count = await incrClearableCounter(key, windowMs / 1000);
  if (count === null) return rateLimit(key, limit, windowMs, message);
  if (count > limit) throw new ApiError(message, 429);
  return undefined;
}

export function clearRateLimit(key) {
  buckets.delete(key);
  delClearableCounter(key);
}

const isLoopback = (ip) => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(ip);

/** Records abusive behaviour for an IP; bans the IP for 15 minutes after 20 strikes in 10 minutes. */
export function recordStrike(ip, weight = 1) {
  if (!ip || (!config.isProd && isLoopback(ip))) return;
  const now = Date.now();
  let entry = strikes.get(ip);
  if (!entry || entry.reset <= now) {
    entry = { count: 0, reset: now + 10 * 60_000 };
    strikes.set(ip, entry);
  }
  entry.count += weight;
  if (entry.count >= 20) {
    bannedIps.set(ip, now + 15 * 60_000);
    strikes.delete(ip);
    l1Write(`ban:${ip}`, 1, 30_000);
    if (ratelimitRedis) void ratelimitRedis.set(`iah:ban:${ip}`, 1, { ex: 900 }).catch(() => {});
    console.warn(`[security] Quarantined suspicious IP ${ip} for 15 minutes.`);
  }
}

export function assertIpNotBanned(ip) {
  if (!ip || (!config.isProd && isLoopback(ip))) return;
  const exp = bannedIps.get(ip);
  if (exp && exp > Date.now()) {
    throw new ApiError('Access temporarily blocked due to suspicious activity.', 403);
  }
  if (exp) bannedIps.delete(ip);
}

export async function assertIpNotBannedAsync(ip) {
  assertIpNotBanned(ip);
  if (!ip || !ratelimitRedis || (!config.isProd && isLoopback(ip))) return;
  const cached = l1Read(`ban:${ip}`);
  if (cached === 1) throw new ApiError('Access temporarily blocked due to suspicious activity.', 403);
  if (cached === 0) return;
  try {
    const remote = await ratelimitRedis.get(`iah:ban:${ip}`);
    if (remote) {
      bannedIps.set(ip, Date.now() + 15 * 60_000);
      l1Write(`ban:${ip}`, 1, 30_000);
      throw new ApiError('Access temporarily blocked due to suspicious activity.', 403);
    }
    l1Write(`ban:${ip}`, 0, 30_000);
  } catch (error) {
    if (error instanceof ApiError) throw error;
  }
}

/* ---------------- bot / automated agent & payload inspection ---------------- */
const AUTOMATION_UA_RE =
  /(sqlmap|nikto|nmap|masscan|gobuster|dirbuster|wfuzz|hydra|nuclei|python-requests|python-urllib|aiohttp|httpx|curl\/|wget\/|scrapy|headlesschrome|puppeteer|playwright|selenium|phantomjs|webdriver|zgrab|censys|shodan)/i;

const DANGEROUS_INPUT_RE =
  /(\.\.[\\/]|%2e%2e|%00|\x00|<\s*script\b|javascript:|onerror\s*=|onload\s*=|\bunion\s+(all\s+)?select\b|;\s*drop\s+table\b|\bwaitfor\s+delay\b|\bsleep\s*\(\s*\d+\s*\))/i;

export function checkAutomationAgent(req, pathname, ip) {
  const ua = String(req.headers['user-agent'] || '').trim();
  const isSensitive =
    req.method !== 'GET' ||
    pathname.startsWith('/admin') ||
    pathname.startsWith('/auth');
  if (!isSensitive) return;
  if (!ua || AUTOMATION_UA_RE.test(ua)) {
    recordStrike(ip, 3);
    throw new ApiError('Automated requests are not permitted on this endpoint.', 403);
  }
  if (req.headers['sec-fetch-site'] === 'cross-site') {
    recordStrike(ip, 4);
    throw new ApiError('Cross-site requests are not permitted.', 403);
  }
}

export function checkRequestSafety(req, pathname, query, ip) {
  let rawUrl = '';
  try {
    rawUrl = decodeURIComponent(String(req.url || ''));
  } catch {
    recordStrike(ip, 3);
    throw new ApiError('Malformed request URL.', 400);
  }
  const queryValues = Object.values(query || {}).join(' ');
  if (DANGEROUS_INPUT_RE.test(rawUrl) || DANGEROUS_INPUT_RE.test(pathname) || DANGEROUS_INPUT_RE.test(queryValues)) {
    recordStrike(ip, 4);
    throw new ApiError('Blocked potentially unsafe request pattern.', 403);
  }
}

export function uaFingerprint(req) {
  const ua = String(req?.headers?.['user-agent'] || '').trim();
  return ua ? crypto.createHash('sha256').update(ua).digest('hex').slice(0, 16) : '';
}

/* ---------------- headers ---------------- */
export const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex');
export const hmac = (value) => crypto.createHmac('sha256', config.secret).update(value).digest('base64url');
export function safeEqual(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

/** Headers for every response. */
export function baseHeaders(req, res) {
  res.removeHeader('X-Powered-By');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  res.setHeader('X-DNS-Prefetch-Control', 'off');
  res.setHeader('Origin-Agent-Cluster', '?1');
  if (isHttps(req)) res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
}

/**
 * Content-Security-Policy for pages: only this site's own scripts plus the inline scripts
 * whose exact content is allowed by hash (computed from the HTML that is sent).
 */
export function pageCsp(html) {
  const hashes = [];
  const re = /<script(?![^>]*\bsrc=)(?![^>]*type="application\/json")[^>]*>([\s\S]*?)<\/script>/g;
  let m;
  while ((m = re.exec(html))) hashes.push(`'sha256-${crypto.createHash('sha256').update(m[1]).digest('base64')}'`);
  return [
    "default-src 'self'",
    `script-src 'self' https://checkout.razorpay.com ${hashes.join(' ')}`.trim(),
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https://*.razorpay.com",
    "font-src 'self' data:",
    "media-src 'self'",
    "connect-src 'self' https://api.razorpay.com https://lumberjack.razorpay.com",
    "frame-src 'self' https://api.razorpay.com https://checkout.razorpay.com",
    "worker-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ].join('; ');
}
