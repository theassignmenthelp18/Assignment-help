// Accounts: password hashing (scrypt), login sessions (httpOnly cookie) and the user object the API returns.
import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { config } from './config.js';
import { ApiError, appendHeader, parseCookies, serializeCookie } from './http.js';
import { isHttps, safeEqual, sha256, uaFingerprint } from './security.js';
import { User, Session } from './models.js';

const scrypt = promisify(crypto.scrypt);
const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 };
export const COOKIE = 'iah_session';
const SESSION_DAYS = 30;
export const MIN_PASSWORD = 8;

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

export async function createSession(req, res, userId) {
  const nowSec = Math.floor(Date.now() / 1000);
  const expSec = nowSec + SESSION_DAYS * 86400;
  const token = signJwt({
    sub: userId,
    jti: crypto.randomBytes(16).toString('base64url'),
    ua: uaFingerprint(req),
    iat: nowSec,
    exp: expSec,
  });
  await Session.create({
    token_hash: sha256(token),
    user_id: userId,
    created_at: new Date().toISOString(),
    expires_at: isoIn(SESSION_DAYS * 864e5),
  });
  appendHeader(res, 'Set-Cookie', serializeCookie(COOKIE, token, { maxAge: SESSION_DAYS * 86400, secure: isHttps(req) }));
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
  const sess = await Session.findOne({
    token_hash: sha256(token),
    user_id: payload.sub,
    expires_at: { $gt: new Date().toISOString() },
  }).lean();
  if (!sess) return null;
  const row = await User.findOne({ id: sess.user_id }).lean();
  if (!row || row.disabled_at) return null;
  return { ...row, role: effectiveRole(row) };
}

export async function destroySession(req, res) {
  const token = sessionToken(req);
  if (token) await Session.deleteOne({ token_hash: sha256(token) });
  clearSessionCookie(req, res);
}

/** Signs the user out everywhere except (optionally) the current browser. */
export async function revokeOtherSessions(req, userId) {
  const token = sessionToken(req);
  const hash = token ? sha256(token) : '';
  await Session.deleteMany({ user_id: userId, token_hash: { $ne: hash } });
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
