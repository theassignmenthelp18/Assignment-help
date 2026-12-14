// Accounts: password hashing (scrypt), login sessions (httpOnly cookie) and the user object the API returns.
import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { config } from './config.js';
import { ApiError, appendHeader, parseCookies, serializeCookie } from './http.js';
import { isHttps, safeEqual, sha256, uaFingerprint } from './security.js';
import { redis, l1Read, l1Write, invalidateCacheKeys, setCacheValue } from './redis.js';
import { User, Session } from './models.js';

const scrypt = promisify(crypto.scrypt);
const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 };
export const COOKIE = 'iah_session';
const SESSION_DAYS = 30;
const SESSION_TTL_SEC = SESSION_DAYS * 86400;
export const MIN_PASSWORD = 8;

const safeUserRecord = (row) =>
  row
    ? {
        id: row.id,
        name: row.name,
        email: row.email || null,
        country_code: row.country_code,
        phone: row.phone,
        phone_verified: row.phone_verified,
        wallet_paise: row.wallet_paise,
        phone_bonus_claimed: row.phone_bonus_claimed,
        email_verified_at: row.email_verified_at || null,
        disabled_at: row.disabled_at || null,
        role: row.role,
        created_at: row.created_at,
      }
    : null;

export function invalidateSessionCache(tokenHash) {
  if (tokenHash) invalidateCacheKeys([`sess:${tokenHash}`]);
}

export function invalidateUserCache(userId, { revokeAll = false, keepTokenHash = '' } = {}) {
  if (!userId) return;
  invalidateCacheKeys([`user:${userId}`]);
  if (revokeAll) {
    setCacheValue(
      `uinv:${userId}`,
      { revokedBeforeMs: Date.now(), keepHash: keepTokenHash || '' },
      { l1TtlMs: 10_000, staleTtlMs: 10_000, redisTtlSec: SESSION_TTL_SEC }
    );
  }
}

export function warmUserCache(row) {
  if (!row?.id) return;
  setCacheValue(`user:${row.id}`, safeUserRecord(row), { l1TtlMs: 15_000, staleTtlMs: 15_000, redisTtlSec: 300 });
}

export async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = await scrypt(String(password), salt, SCRYPT.keylen, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p });
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString('base64')}$${hash.toString('base64')}`;
}

export async function verifyPassword(password, stored) {
  if (!stored) return false;
  const [scheme, N, r, p, salt, hash] = stored.split('$');
  if (scheme !== 'scrypt') return false;
  const expected = Buffer.from(hash, 'base64');
  const actual = await scrypt(String(password), Buffer.from(salt, 'base64'), expected.length, { N: Number(N), r: Number(r), p: Number(p) });
  return crypto.timingSafeEqual(actual, expected);
}

export function checkPasswordStrength(password) {
  const pw = String(password || '');
  if (pw.length < MIN_PASSWORD) throw new ApiError(`Password must be at least ${MIN_PASSWORD} characters.`, 400);
  if (pw.length > 200) throw new ApiError('Password is too long.', 400);
}

const isoIn = (ms) => new Date(Date.now() + ms).toISOString();
const b64u = (input) => Buffer.from(input).toString('base64url');
const jwtSecret = () => process.env.JWT_SECRET || config.secret;

function signJwt(payload) {
  const header = b64u(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64u(JSON.stringify(payload));
  const data = `${header}.${body}`;
  const sig = crypto.createHmac('sha256', jwtSecret()).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifyJwt(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) return null;
  const [headerB64, bodyB64, sig] = parts;
  const expected = crypto.createHmac('sha256', jwtSecret()).update(`${headerB64}.${bodyB64}`).digest('base64url');
  if (!safeEqual(sig, expected)) return null;
  try {
    const header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8'));
    if (!header || header.alg !== 'HS256' || header.typ !== 'JWT') return null;
    const payload = JSON.parse(Buffer.from(bodyB64, 'base64url').toString('utf8'));
    if (!payload || !payload.sub || (payload.exp && Date.now() >= payload.exp * 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function createSession(req, res, userId, userRow = null) {
  const nowMs = Date.now();
  const nowSec = Math.floor(nowMs / 1000);
  const expSec = nowSec + SESSION_TTL_SEC;
  const token = signJwt({
    sub: userId,
    jti: crypto.randomBytes(16).toString('base64url'),
    ua: uaFingerprint(req),
    iat: nowSec,
    mts: nowMs,
    exp: expSec,
  });
  const tokenHash = sha256(token);
  const expiresAt = isoIn(SESSION_TTL_SEC * 1000);
  await Session.create({
    token_hash: tokenHash,
    user_id: userId,
    created_at: new Date().toISOString(),
    expires_at: expiresAt,
  });
  setCacheValue(
    `sess:${tokenHash}`,
    { user_id: userId, expires_at: expiresAt },
    { l1TtlMs: 15_000, staleTtlMs: 15_000, redisTtlSec: 1800 }
  );
  if (userRow) {
    setCacheValue(`user:${userId}`, safeUserRecord(userRow), { l1TtlMs: 15_000, staleTtlMs: 15_000, redisTtlSec: 300 });
  }
  appendHeader(res, 'Set-Cookie', serializeCookie(COOKIE, token, { maxAge: SESSION_TTL_SEC, secure: isHttps(req) }));
  return token;
}

export function clearSessionCookie(req, res) {
  appendHeader(res, 'Set-Cookie', serializeCookie(COOKIE, '', { maxAge: 0, secure: isHttps(req) }));
}

const sessionToken = (req) => {
  const auth = String(req.headers.authorization || '');
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim();
  return parseCookies(req.headers.cookie)[COOKIE] || '';
};

/** Owners: accounts listed in ADMIN_EMAILS (always staff, cannot be removed in the panel). */
/** The email is listed in ADMIN_EMAILS. */
export const isOwner = (email) => Boolean(email) && config.adminEmails.includes(String(email).toLowerCase());
/**
 * An owner whose email is confirmed. Registration does not prove the address, so a listed email only
 * gives owner rights after a reset link sent to it was used, or the login was made with `npm run create-admin`.
 */
export const isVerifiedOwner = (row) => isOwner(row.email) && Boolean(row.email_verified_at);
/** Staff = confirmed owner, or an account given staff access (role "admin" in the database). */
export const effectiveRole = (row) => (row.role === 'admin' || isVerifiedOwner(row) ? 'admin' : 'customer');

/** The signed-in user's row (with its effective role), or null. */
export async function sessionUser(req) {
  const token = sessionToken(req);
  if (!token) return null;
  const payload = verifyJwt(token);
  if (!payload) return null;
  const reqUa = uaFingerprint(req);
  if (payload.ua && reqUa && !safeEqual(payload.ua, reqUa)) return null;

  const tokenHash = sha256(token);
  const issuedMs = Number(payload.mts) || Number(payload.iat || 0) * 1000;
  const uinvKey = `uinv:${payload.sub}`;
  const sessKey = `sess:${tokenHash}`;
  const userKey = `user:${payload.sub}`;

  let uinv = l1Read(uinvKey);
  let sess = l1Read(sessKey);
  let row = l1Read(userKey);

  if (redis && (uinv === undefined || sess === undefined || row === undefined)) {
    const missing = [];
    if (uinv === undefined) missing.push(uinvKey);
    if (sess === undefined) missing.push(sessKey);
    if (row === undefined) missing.push(userKey);
    try {
      const vals = await redis.mget(...missing.map((k) => `iah:${k}`));
      missing.forEach((k, idx) => {
        const v = vals?.[idx];
        if (k === uinvKey) {
          uinv = v && typeof v === 'object' && !v.__iahNull ? v : null;
          l1Write(uinvKey, uinv, 5_000);
        } else if (k === sessKey && v && typeof v === 'object' && !v.__iahNull) {
          sess = v;
          l1Write(sessKey, v, 15_000);
        } else if (k === userKey && v && typeof v === 'object' && !v.__iahNull) {
          row = v;
          l1Write(userKey, v, 15_000);
        }
      });
    } catch {
      /* Fall back to MongoDB on Redis timeout/error */
    }
  }

  if (uinv && issuedMs <= uinv.revokedBeforeMs && (!uinv.keepHash || !safeEqual(uinv.keepHash, tokenHash))) {
    return null;
  }

  if (!sess) {
    const found = await Session.findOne({
      token_hash: tokenHash,
      user_id: payload.sub,
      expires_at: { $gt: new Date().toISOString() },
    }).lean();
    if (!found) return null;
    sess = { user_id: found.user_id, expires_at: found.expires_at };
    setCacheValue(sessKey, sess, { l1TtlMs: 15_000, staleTtlMs: 15_000, redisTtlSec: 1800 });
  }
  if (sess.user_id !== payload.sub || sess.expires_at <= new Date().toISOString()) return null;

  if (!row) {
    const foundUser = await User.findOne({ id: sess.user_id }).lean();
    row = safeUserRecord(foundUser);
    if (!row) return null;
    warmUserCache(foundUser);
  }
  if (row.disabled_at) return null;
  return { ...row, role: effectiveRole(row) };
}

export async function destroySession(req, res) {
  const token = sessionToken(req);
  if (token) {
    const tokenHash = sha256(token);
    invalidateSessionCache(tokenHash);
    await Session.deleteOne({ token_hash: tokenHash });
  }
  clearSessionCookie(req, res);
}

/** Signs the user out everywhere except (optionally) the current browser. */
export async function revokeOtherSessions(req, userId) {
  const token = sessionToken(req);
  const hash = token ? sha256(token) : '';
  await Session.deleteMany({ user_id: userId, token_hash: { $ne: hash } });
  invalidateUserCache(userId, { revokeAll: true, keepTokenHash: hash });
}

export const paiseToInr = (paise) => Math.round(paise) / 100;
export const inrToPaise = (inr) => Math.round(Number(inr) * 100);

export function publicUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email || '',
    countryCode: row.country_code,
    phone: row.phone,
    phoneVerified: Boolean(row.phone_verified),
    walletBalance: paiseToInr(row.wallet_paise),
    role: effectiveRole(row),
    // Listed in ADMIN_EMAILS but the email is not confirmed yet (the staff panel explains how).
    ownerPending: isOwner(row.email) && effectiveRole(row) !== 'admin',
    createdAt: row.created_at,
  };
}

export { safeEqual };
