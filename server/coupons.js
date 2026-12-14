// Discount codes, managed in the staff panel (Coupons).
import { ApiError } from './http.js';
import { now, text } from './util.js';
import { OFFERS } from './content.js';
import { Coupon, Order, nextId } from './models.js';
import { cachedData, invalidateCacheKeys, invalidatePublicData } from './redis.js';

export const AUDIENCES = { any: 'Everyone', first: 'First order only', returning: 'Returning customers only' };

export const couponJson = (row) => ({
  id: row.id,
  code: row.code,
  title: row.title,
  percent: row.percent,
  description: row.description,
  terms: row.terms,
  audience: row.audience,
  active: Boolean(row.active),
  showOnSite: Boolean(row.show_on_site),
  maxUses: row.max_uses,
  usedCount: row.used_count,
  expiresAt: row.expires_at,
  sort: row.sort,
  createdAt: row.created_at,
});

const usable = (row) => row.active && (!row.expires_at || row.expires_at > now()) && (row.max_uses === null || row.used_count < row.max_uses);

/** Codes listed on the public Offers page. */
export async function publicOffers() {
  const rows = await cachedData(
    'offers:public',
    () => Coupon.find({ show_on_site: 1 }).sort({ sort: 1, id: 1 }).lean(),
    { l1TtlMs: 30_000, staleTtlMs: 120_000, redisTtlSec: 300, versioned: true }
  );
  return rows
    .filter(usable)
    .map(({ code, title, percent, description, terms }) => ({ code, title, percent, description, terms }));
}

export function invalidateCouponCache(code, { bumpPublic = false } = {}) {
  const norm = text(code, 40).toUpperCase();
  if (norm) invalidateCacheKeys([`coupon:${norm}`]);
  if (bumpPublic) invalidatePublicData();
}

/** Checks a code for this customer. Returns { code, percent, title }. */
export async function validateCoupon(code, user) {
  const clean = text(code, 40).toUpperCase();
  const row = clean
    ? await cachedData(
        `coupon:${clean}`,
        () => Coupon.findOne({ code: clean }).lean(),
        { l1TtlMs: 15_000, staleTtlMs: 30_000, redisTtlSec: 120, versioned: false }
      )
    : null;
  if (!row || !row.active) throw new ApiError('This coupon code is not valid.', 400);
  if (row.expires_at && row.expires_at <= now()) throw new ApiError('This coupon code has expired.', 400);
  if (row.max_uses !== null && row.used_count >= row.max_uses) throw new ApiError('This coupon code has been fully used.', 400);
  if (user && row.audience !== 'any') {
    const paid = await Order.countDocuments({ user_id: user.id, paid_at: { $ne: null } });
    if (row.audience === 'first' && paid > 0) throw new ApiError(`${row.code} is for first orders only.`, 400);
    if (row.audience === 'returning' && paid === 0) throw new ApiError(`${row.code} is for returning customers.`, 400);
  }
  return { code: row.code, percent: row.percent, title: row.title };
}

/** Validates staff input for a coupon (create or update). */
export function couponInput(body, existing = null) {
  const pick = (key, fallback) => (body[key] === undefined ? fallback : body[key]);
  const code = text(pick('code', existing?.code), 30).toUpperCase();
  if (!/^[A-Z0-9_-]{3,30}$/.test(code)) throw new ApiError('Use 3 to 30 letters, numbers, - or _ for the code.', 400);
  const percent = Math.round(Number(pick('percent', existing?.percent)));
  if (!(percent >= 1 && percent <= 90)) throw new ApiError('The discount must be between 1% and 90%.', 400);
  const title = text(pick('title', existing?.title), 120);
  if (!title) throw new ApiError('Please give the offer a title.', 400);
  const audience = pick('audience', existing?.audience || 'any');
  if (!AUDIENCES[audience]) throw new ApiError('Choose who can use the code.', 400);
  const maxRaw = pick('maxUses', existing?.max_uses ?? null);
  const maxUses = maxRaw === null || maxRaw === '' ? null : Math.round(Number(maxRaw));
  if (maxUses !== null && !(maxUses >= 1)) throw new ApiError('The usage limit must be at least 1, or empty for no limit.', 400);
  const expRaw = pick('expiresAt', existing?.expires_at ?? null);
  const expiresAt = expRaw ? new Date(expRaw) : null;
  if (expiresAt && Number.isNaN(expiresAt.getTime())) throw new ApiError('The expiry date is not valid.', 400);
  return {
    code,
    title,
    percent,
    description: text(pick('description', existing?.description || ''), 300),
    terms: text(pick('terms', existing?.terms || ''), 300),
    audience,
    active: pick('active', existing ? Boolean(existing.active) : true) ? 1 : 0,
    showOnSite: pick('showOnSite', existing ? Boolean(existing.show_on_site) : true) ? 1 : 0,
    maxUses,
    expiresAt: expiresAt ? expiresAt.toISOString() : null,
    sort: Math.round(Number(pick('sort', existing?.sort ?? 0))) || 0,
  };
}

/** First run: the offers the site launched with. */
export async function seedCoupons() {
  const audience = { INSTANT25: 'first', LOYAL15: 'returning' };
  for (let i = 0; i < OFFERS.length; i++) {
    const o = OFFERS[i];
    const code = o.code.toUpperCase();
    const exists = await Coupon.findOne({ code }).lean();
    if (!exists) {
      await Coupon.create({
        id: await nextId('coupons'),
        code,
        title: o.title,
        percent: o.percent,
        description: o.description,
        terms: o.terms,
        audience: audience[o.code] || 'any',
        sort: i,
        created_at: now(),
        updated_at: now(),
      });
    }
  }
}
