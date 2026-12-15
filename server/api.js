// The site's API (mounted at /api). Same contract as src/api/index.js.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { config, absoluteUrl } from './config.js';
import { ApiError, createRouter, readBody, parseJson, parseMultipart, sendJson, redirect } from './http.js';
import {
  clientIp,
  rateLimit,
  rateLimitAsync,
  countLimitAsync,
  clearRateLimit,
  recordStrike,
  assertIpNotBanned,
  assertIpNotBannedAsync,
  checkAutomationAgent,
  checkRequestSafety,
  hmac,
  sha256,
  safeEqual,
} from './security.js';
import {
  hashPassword,
  verifyPassword,
  checkPasswordStrength,
  createSession,
  destroySession,
  sessionUser,
  revokeOtherSessions,
  invalidateUserCache,
  warmUserCache,
  publicUser,
  paiseToInr,
  inrToPaise,
} from './auth.js';
import { sendEmail, sendSms, notifyStaff, emailCustomer } from './notify.js';
import * as payments from './payments.js';
import { saveUploads, sendStoredFile, sendDownload, hasStoredFile, MAX_UPLOAD_BYTES } from './files.js';
import { buildPdf } from './pdf.js';
import { SAMPLES, SAMPLE_FILTERS, ANSWERS, BLOGS, BLOG_CATEGORIES, COUNTRIES, pageContent, searchSite } from './content.js';
import { now, isoIn, text, normEmail, isEmail, round2, HOUR, requireText, requirePhone, paginate, matches } from './util.js';
import { ORDER_STATUSES, orderJson, orderByCode, addMessage, markPaid } from './orders.js';
import { validateCoupon, publicOffers } from './coupons.js';
import { activeWriters, writerBySlug } from './writers.js';
import { registerAdminRoutes } from './admin.js';
import { redis, cachedData, invalidatePublicData, invalidateAdminData } from './redis.js';
import { runTool, UNAVAILABLE_TOOLS } from './tools.js';
import {
  User,
  Session,
  WalletTransaction,
  Order,
  OrderTimeline,
  OrderFile,
  Payment,
  Lead,
  Review,
  PasswordReset,
  OtpCode,
  nextId,
} from './models.js';
import { calculator, modules } from '../src/data/siteData.js';
import { LEVELS, URGENCY_HOURS, MAX_PAGES, quotePrice } from '../src/lib/pricing.js';
import { findServicePage } from '../src/data/routes.js';

/* --------------------------------------------------------------- captcha */
// Stateless "what is a + b" checks, signed with SESSION_SECRET. Each one works once, for 10 minutes.
const usedCaptchas = new Map();
setInterval(() => {
  const t = Date.now();
  usedCaptchas.forEach((exp, id) => exp < t && usedCaptchas.delete(id));
}, 60_000).unref();

function newCaptcha() {
  const a = crypto.randomInt(1, 10);
  const b = crypto.randomInt(1, 10);
  const id = crypto.randomBytes(9).toString('base64url');
  const exp = Date.now() + 10 * 60e3;
  return { token: `${id}.${exp}.${hmac(`captcha.${id}.${exp}.${a + b}`)}`, question: `What is ${a} + ${b}?` };
}

async function checkCaptcha(token, answer) {
  const [id, exp, sig] = String(token || '').split('.');
  if (!id || !sig || !(Number(exp) > Date.now()) || usedCaptchas.has(id)) {
    throw new ApiError('The security check expired. Please try again.', 400);
  }
  if (!safeEqual(hmac(`captcha.${id}.${exp}.${Number(answer)}`), sig)) {
    usedCaptchas.set(id, Number(exp));
    throw new ApiError('The security answer is not right. Please try again.', 400);
  }
  usedCaptchas.set(id, Number(exp));
  if (redis) {
    try {
      const ok = await redis.set(`iah:captcha:${id}`, 1, { nx: true, ex: 600 });
      if (ok === null) throw new ApiError('The security check expired. Please try again.', 400);
    } catch (error) {
      if (error instanceof ApiError) throw error;
    }
  }
}

/* ------------------------------------------------------------ mobile codes */

const codeHash = (code) => sha256(`${config.secret}:otp:${code}`);

async function sendCode({ purpose, countryCode, phone, userId = null, ip }) {
  if (!config.smsReady) throw new ApiError('Mobile verification is not available yet. Please use your email instead.', 503);
  await rateLimitAsync(`otp:${countryCode}${phone}`, 3, 10 * 60e3, 'Too many codes requested for this number. Please wait 10 minutes.');
  await rateLimitAsync(`otp-ip:${ip}`, 10, HOUR, 'Too many codes requested. Please try again later.');
  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
  await OtpCode.deleteMany({ country_code: countryCode, phone, purpose });
  await OtpCode.create({
    id: await nextId('otp_codes'),
    purpose,
    country_code: countryCode,
    phone,
    user_id: userId,
    code_hash: codeHash(code),
    expires_at: isoIn(10 * 60e3),
    created_at: now(),
  });
  try {
    await sendSms({ to: `${countryCode}${phone}`, body: `${code} is your ${config.siteName} code. It expires in 10 minutes.` });
  } catch (error) {
    console.error('[sms]', error.message);
    throw new ApiError('We could not send a text message to this number. Please check it and try again.', 502);
  }
  return { sent: true, to: `${countryCode} ${phone}` };
}

async function checkCode({ purpose, countryCode, phone, code, userId = null }) {
  const row = await OtpCode.findOne({ country_code: countryCode, phone, purpose }).sort({ id: -1 }).lean();
  if (!row || row.expires_at < now() || (userId && row.user_id !== userId)) throw new ApiError('This code has expired. Please request a new one.', 400);
  if (row.attempts >= 5) throw new ApiError('Too many wrong codes. Please request a new one.', 429);
  if (!safeEqual(row.code_hash, codeHash(text(code, 10)))) {
    await OtpCode.updateOne({ id: row.id }, { $inc: { attempts: 1 } });
    throw new ApiError('That code is not right. Please check it and try again.', 400);
  }
  await OtpCode.deleteOne({ id: row.id });
}

/* --------------------------------------------------------------- content */

const writerSummary = ({ slug, name, subject, subjects, rating, orders, bio, degree, featured }) => ({ slug, name, subject, subjects, rating, orders, bio, degree, featured });
const sampleSummary = ({ slug, title, type, subject, pages, words, downloads, level }) => ({ slug, title, type, subject, pages, words, downloads, level });
const blogSummary = ({ slug, title, tag, date, read, views, image, excerpt }) => ({ slug, title, tag, date, read, views, image, excerpt });
const reviewJson = (r) => ({ id: r.id, name: r.name, rating: r.rating, text: r.text, location: r.location, date: r.created_at.slice(0, 10) });

/* ------------------------------------------------------------------- API */

export { ORDER_STATUSES };

export function createApi() {
  const router = createRouter();
  const { add } = router;
  const changeListeners = new Set();
  const publicChanged = () => {
    invalidatePublicData();
    changeListeners.forEach((fn) => fn());
  };
  const leadLimit = (c, type) => rateLimitAsync(`lead:${type}:${c.ip}`, 10, HOUR, 'You have sent this form several times. Please try again later.');

  async function saveLead(c, type, fields) {
    await Lead.create({
      id: await nextId('leads'),
      type,
      name: fields.name || '',
      email: fields.email || '',
      country_code: fields.countryCode || '',
      phone: fields.phone || '',
      subject: fields.subject || '',
      message: fields.message || '',
      details_json: JSON.stringify(fields.details || {}),
      user_id: c.user?.id ?? null,
      ip: c.ip,
      created_at: now(),
    });
    invalidateAdminData();
    notifyStaff(`New ${type} request`, [
      fields.name,
      fields.email,
      fields.phone && `${fields.countryCode} ${fields.phone}`,
      fields.subject,
      fields.message,
      fields.details && JSON.stringify(fields.details),
    ]);
  }

  async function ownOrder(c) {
    const user = c.requireUser();
    const order = await Order.findOne({ code: c.params.id, user_id: user.id }).lean();
    if (!order) throw new ApiError('Order not found.', 404);
    return { user, order };
  }

  /* ---------- site settings the pages need ---------- */
  add('GET', '/config', () => ({
    payments: config.payments,
    otpLogin: config.smsReady,
    phoneVerification: config.smsReady,
    passwordReset: config.mailReady,
    unavailableTools: Object.keys(UNAVAILABLE_TOOLS),
  }));
  add('GET', '/health', () => ({ ok: true }));

  /* ---------- meta ---------- */
  add('GET', '/countries', () => COUNTRIES);
  add('GET', '/captcha', () => newCaptcha());

  /* ---------- pricing ---------- */
  add('GET', '/services', () => calculator.services.map(({ label }) => ({ label })));
  add('GET', '/subjects', () => modules);
  add('GET', '/urgencies', () => calculator.urgency.map(({ label }) => ({ label, hours: URGENCY_HOURS[label] })));
  add('GET', '/levels', () => LEVELS.map(({ label }) => ({ label })));
  add('POST', '/price/calculate', async (c) => {
    const offer = c.body.coupon ? await validateCoupon(c.body.coupon, c.user) : null;
    const quote = quotePrice({
      service: c.body.service,
      level: c.body.level,
      pages: c.body.pages,
      urgency: c.body.urgency,
      couponPercent: offer?.percent || 0,
      walletUsed: c.body.useWallet && c.user ? paiseToInr(c.user.wallet_paise) : 0,
    });
    return { ...quote, coupon: offer ? { code: offer.code, percent: offer.percent } : null };
  });
  add('GET', '/price/table', () => {
    const urgencies = calculator.urgency.map((u) => u.label);
    return { urgencies, rows: LEVELS.map((l) => ({ level: l.label, prices: urgencies.map((u) => quotePrice({ level: l.label, urgency: u }).perPage) })) };
  });
  add('POST', '/coupons/validate', async (c) => {
    const offer = await validateCoupon(c.body.code, c.user);
    return { code: offer.code, percent: offer.percent, description: offer.title };
  });

  /* ---------- auth ---------- */
  add('POST', '/auth/check-email', async (c) => {
    await rateLimitAsync(`check-email:${c.ip}`, 30, 10 * 60e3);
    const email = normEmail(c.body.email);
    if (!isEmail(email)) throw new ApiError('Please enter a valid email address.', 400);
    return { exists: Boolean(await User.findOne({ email }).select('id').lean()) };
  });
  add('POST', '/auth/login', async (c) => {
    const email = normEmail(c.body.email);
    await rateLimitAsync(`login:${c.ip}`, 20, 15 * 60e3, 'Too many login attempts. Please wait 15 minutes.');
    await rateLimitAsync(`login:${email}`, 10, 15 * 60e3, 'Too many login attempts. Please wait 15 minutes.');
    const user = email ? await User.findOne({ email }).lean() : null;
    if (!user || !(await verifyPassword(c.body.password || '', user.password_hash))) {
      await countLimitAsync(`login-fail:${email}:${c.ip}`, 5, 15 * 60e3, 'Account login temporarily locked due to repeated failed attempts. Try again in 15 minutes.');
      recordStrike(c.ip, 2);
      throw new ApiError('Incorrect email or password.', 401);
    }
    if (user.disabled_at) throw new ApiError('This account has been disabled. Please contact our support team.', 403);
    clearRateLimit(`login-fail:${email}:${c.ip}`);
    await User.updateOne({ id: user.id }, { $set: { last_login_at: now() } });
    invalidateAdminData();
    await createSession(c.req, c.res, user.id, user);
    return { user: publicUser(user) };
  });
  add('POST', '/auth/register', async (c) => {
    await rateLimitAsync(`register:${c.ip}`, 10, HOUR, 'Too many accounts created from this network. Please try again later.');
    const name = requireText(c.body.name, 'Please enter your name.', 100);
    const email = normEmail(c.body.email);
    if (!isEmail(email)) throw new ApiError('Please enter a valid email address.', 400);
    checkPasswordStrength(c.body.password);
    if (await User.findOne({ email }).select('id').lean()) throw new ApiError('An account with this email already exists. Please log in.', 409);
    const rawPhone = String(c.body.phone ?? '').trim();
    const phone = rawPhone ? requirePhone(c.body.countryCode, rawPhone) : { countryCode: requirePhone(c.body.countryCode || '+91', '0000000').countryCode, phone: '' };
    const id = await nextId('users');
    const ts = now();
    const created = await User.create({
      id,
      name,
      email,
      country_code: phone.countryCode,
      phone: phone.phone,
      password_hash: await hashPassword(c.body.password),
      role: 'customer',
      created_at: ts,
      last_login_at: ts,
    });
    const createdObj = created.toObject();
    invalidateAdminData();
    await createSession(c.req, c.res, id, createdObj);
    return { user: publicUser(createdObj) };
  });
  add('POST', '/auth/otp/send', async (c) => {
    const { countryCode, phone } = requirePhone(c.body.countryCode, c.body.phone);
    return sendCode({ purpose: 'login', countryCode, phone, ip: c.ip });
  });
  add('POST', '/auth/otp/verify', async (c) => {
    await rateLimitAsync(`otp-verify:${c.ip}`, 15, 15 * 60e3, 'Too many verification attempts. Please wait 15 minutes.');
    const { countryCode, phone } = requirePhone(c.body.countryCode, c.body.phone);
    await checkCode({ purpose: 'login', countryCode, phone, code: c.body.code });
    let user = await User.findOne({ country_code: countryCode, phone, phone_verified: 1 }).lean();
    if (!user) {
      const id = await nextId('users');
      const created = await User.create({
        id,
        name: 'Student',
        country_code: countryCode,
        phone,
        phone_verified: 1,
        role: 'customer',
        created_at: now(),
      });
      user = created.toObject();
    }
    if (user.disabled_at) throw new ApiError('This account has been disabled. Please contact our support team.', 403);
    await User.updateOne({ id: user.id }, { $set: { last_login_at: now() } });
    invalidateAdminData();
    await createSession(c.req, c.res, user.id, user);
    return { user: publicUser(user) };
  });
  add('POST', '/auth/forgot-password', async (c) => {
    if (!config.mailReady) throw new ApiError('Password reset by email is not available yet. Please contact our support team.', 503);
    await rateLimitAsync(`forgot:${c.ip}`, 5, HOUR, 'Too many reset requests. Please try again later.');
    const email = normEmail(c.body.email);
    if (!isEmail(email)) throw new ApiError('Please enter a valid email address.', 400);
    const user = await User.findOne({ email }).lean();
    if (user) {
      const token = crypto.randomBytes(32).toString('base64url');
      await PasswordReset.create({ token_hash: sha256(token), user_id: user.id, expires_at: isoIn(HOUR) });
      try {
        await sendEmail({
          to: user.email,
          subject: `Reset your ${config.siteName} password`,
          text: `Hi ${user.name},\n\nUse this link to choose a new password (it works for 1 hour):\n${absoluteUrl(`/reset-password?token=${token}`, c.req)}\n\nIf you did not ask for this, you can ignore this email.\n\n${config.siteName}`,
        });
      } catch (error) {
        console.error('[mail]', error.message);
        throw new ApiError('We could not send the email right now. Please try again in a few minutes.', 502);
      }
    }
    return { message: 'If an account exists for this email, we have sent a password reset link.' };
  });
  add('POST', '/auth/reset-password', async (c) => {
    await rateLimitAsync(`reset-pw:${c.ip}`, 10, 15 * 60e3, 'Too many password reset attempts. Please wait 15 minutes.');
    checkPasswordStrength(c.body.password);
    const row = await PasswordReset.findOne({ token_hash: sha256(text(c.body.token, 200)) }).lean();
    if (!row || row.used_at || row.expires_at < now()) throw new ApiError('This reset link is invalid or has expired. Please request a new one.', 400);
    const hash = await hashPassword(c.body.password);
    const ts = now();
    const user = await User.findOne({ id: row.user_id }).lean();
    await User.updateOne(
      { id: row.user_id },
      { $set: { password_hash: hash, ...(user?.email_verified_at ? {} : { email_verified_at: ts }) } }
    );
    await PasswordReset.updateOne({ token_hash: row.token_hash }, { $set: { used_at: ts } });
    await Session.deleteMany({ user_id: row.user_id });
    invalidateUserCache(row.user_id, { revokeAll: true });
    return { message: 'Your password has been changed. You can now log in.' };
  });
  add('POST', '/auth/change-password', async (c) => {
    await rateLimitAsync(`change-pw:${c.ip}`, 10, 15 * 60e3, 'Too many password change attempts. Please wait 15 minutes.');
    const user = c.requireUser();
    const authRow = await User.findOne({ id: user.id }).select('password_hash').lean();
    if (authRow?.password_hash && !(await verifyPassword(c.body.currentPassword || '', authRow.password_hash))) {
      throw new ApiError('Your current password is not right.', 400);
    }
    checkPasswordStrength(c.body.newPassword);
    await User.updateOne({ id: user.id }, { $set: { password_hash: await hashPassword(c.body.newPassword) } });
    await revokeOtherSessions(c.req, user.id);
    return { message: 'Your password has been updated. Other devices have been signed out.' };
  });
  add('GET', '/auth/me', (c) => publicUser(c.requireUser()));
  add('POST', '/auth/logout', async (c) => {
    await destroySession(c.req, c.res);
    return { ok: true };
  });

  /* ---------- profile and wallet ---------- */
  add('PATCH', '/users/me', async (c) => {
    const user = c.requireUser();
    const name = c.body.name !== undefined ? requireText(c.body.name, 'Please enter your name.', 100) : user.name;
    let { country_code: countryCode, phone, phone_verified: verified } = user;
    if (c.body.phone !== undefined && text(c.body.phone)) {
      const next = requirePhone(c.body.countryCode, c.body.phone);
      if (next.phone !== phone || next.countryCode !== countryCode) verified = 0;
      ({ countryCode, phone } = next);
    }
    const updated = await User.findOneAndUpdate(
      { id: user.id },
      { $set: { name, country_code: countryCode, phone, phone_verified: verified } },
      { returnDocument: 'after' }
    ).lean();
    warmUserCache(updated);
    invalidateAdminData();
    return publicUser(updated);
  });
  add('POST', '/users/me/phone', async (c) => {
    const user = c.requireUser();
    const { countryCode, phone } = requirePhone(c.body.countryCode, c.body.phone);
    const owner = await User.findOne({ country_code: countryCode, phone, phone_verified: 1 }).select('id').lean();
    if (owner && owner.id !== user.id) throw new ApiError('This number is already linked to another account.', 409);
    return sendCode({ purpose: 'phone', countryCode, phone, userId: user.id, ip: c.ip });
  });
  add('POST', '/users/me/phone/verify', async (c) => {
    const user = c.requireUser();
    const { countryCode, phone } = requirePhone(c.body.countryCode, c.body.phone);
    await checkCode({ purpose: 'phone', countryCode, phone, code: c.body.code, userId: user.id });
    const BONUS = 50000; // INR 500
    await User.updateOne({ id: user.id }, { $set: { country_code: countryCode, phone, phone_verified: 1 } });
    let bonus = 0;
    if (!user.phone_bonus_claimed) {
      await User.updateOne({ id: user.id }, { $inc: { wallet_paise: BONUS }, $set: { phone_bonus_claimed: 1 } });
      await WalletTransaction.create({
        id: await nextId('wallet_transactions'),
        user_id: user.id,
        type: 'credit',
        amount_paise: BONUS,
        note: 'Mobile number bonus',
        created_at: now(),
      });
      bonus = BONUS;
    }
    const fresh = await User.findOne({ id: user.id }).lean();
    warmUserCache(fresh);
    invalidateAdminData();
    return { user: publicUser(fresh), bonus: paiseToInr(bonus) };
  });
  add('GET', '/wallet', async (c) => {
    const user = c.requireUser();
    const rows = await WalletTransaction.find({ user_id: user.id }).sort({ id: -1 }).limit(100).lean();
    const transactions = rows.map((t) => ({ id: t.id, type: t.type, amount: paiseToInr(t.amount_paise), note: t.note, at: t.created_at }));
    return { balance: paiseToInr(user.wallet_paise), currency: 'INR', transactions, phoneBonusAvailable: config.smsReady && !user.phone_bonus_claimed };
  });

  /* ---------- orders ---------- */
  add('POST', '/orders', async (c) => {
    const user = c.requireUser();
    await rateLimitAsync(`order:${user.id}`, 20, HOUR, 'You have created many orders in a short time. Please try again later.');
    const service = requireText(c.body.service, 'Please choose a service.', 100);
    if (!calculator.services.some((s) => s.label === service)) throw new ApiError('Please choose a valid service.', 400);
    const urgency = calculator.urgency.some((u) => u.label === c.body.urgency) ? c.body.urgency : '10 Days';
    const level = LEVELS.some((l) => l.label === c.body.level) ? c.body.level : 'Undergraduate';
    const pages = Math.round(Number(c.body.pages));
    if (!(pages >= 1 && pages <= MAX_PAGES)) throw new ApiError(`Please choose between 1 and ${MAX_PAGES} pages.`, 400);
    const offer = c.body.coupon ? await validateCoupon(c.body.coupon, user) : null;
    const price = quotePrice({ service, level, pages, urgency, couponPercent: offer?.percent || 0 });
    delete price.deadline;
    const writer = c.body.writer ? await writerBySlug(c.body.writer) : null;
    const created = now();
    const fallbackDeadline = new Date(Date.now() + (URGENCY_HOURS[urgency] || 240) * HOUR).toISOString();
    let deadline = fallbackDeadline;
    if (c.body.deadline) {
      const parsed = new Date(c.body.deadline);
      const maxAhead = Date.now() + 130 * 24 * HOUR;
      if (!Number.isNaN(parsed.getTime()) && parsed.getTime() > Date.now() && parsed.getTime() <= maxAhead) {
        deadline = parsed.toISOString();
      }
    }

    const orderId = await nextId('orders');
    const orderCode = `IAH-${10230 + orderId}`;
    const orderDoc = await Order.create({
      id: orderId,
      code: orderCode,
      user_id: user.id,
      status: 'pending_payment',
      service,
      subject: text(c.body.subject, 100),
      level,
      pages: price.pages,
      words: price.words,
      urgency,
      deadline,
      topic: text(c.body.topic, 200),
      instructions: text(c.body.instructions, 5000),
      writer_slug: writer?.slug ?? null,
      writer_name: writer?.name ?? null,
      coupon_code: offer?.code ?? null,
      coupon_percent: offer?.percent ?? 0,
      price_json: JSON.stringify(price),
      created_at: created,
      updated_at: created,
    });
    await OrderTimeline.create({ id: await nextId('order_timeline'), order_id: orderId, status: 'pending_payment', at: created });
    await addMessage(orderId, 'support', 'Thanks for your order! Complete the payment and we will assign your writer right away.');
    invalidateAdminData();

    notifyStaff(`New order ${orderCode} (awaiting payment)`, [
      `${service}, ${price.pages} page(s), ${urgency}, INR ${price.total}`,
      `Customer: ${user.name} <${user.email || `${user.country_code} ${user.phone}`}>`,
    ]);
    return orderJson(orderDoc.toObject());
  });
  add('GET', '/orders', async (c) => {
    const user = c.requireUser();
    const filter = { user_id: user.id };
    if (c.query.status === 'active') filter.status = { $in: ['pending_payment', 'in_progress', 'quality_check'] };
    else if (c.query.status === 'completed') filter.status = { $in: ['delivered', 'completed'] };
    const rows = await Order.find(filter).sort({ id: -1 }).lean();
    return Promise.all(rows.map((o) => orderJson(o)));
  });
  add('GET', '/orders/:id', async (c) => {
    const { order } = await ownOrder(c);
    return orderJson(order);
  });
  add(
    'POST',
    '/orders/:id/files',
    async (c) => {
      const { user, order } = await ownOrder(c);
      if (['completed', 'cancelled'].includes(order.status)) throw new ApiError('Files can no longer be added to this order.', 400);
      if (!c.form) throw new ApiError('Please choose at least one file.', 400);
      const saved = await saveUploads(config.dataDir, order.code, c.form);
      for (const f of saved) {
        await OrderFile.create({
          id: await nextId('order_files'),
          public_id: f.publicId,
          order_id: order.id,
          kind: 'attachment',
          name: f.name,
          size: f.size,
          stored_name: f.storedName,
          gridfs_id: f.gridfsId,
          content_type: f.contentType,
          uploaded_by: user.id,
          created_at: now(),
        });
      }
      notifyStaff(`Files added to ${order.code}`, saved.map((f) => f.name));
      invalidateAdminData();
      return orderJson(order);
    },
    { upload: true }
  );
  add('GET', '/orders/:id/files/:fileId', async (c) => {
    const { order } = await ownOrder(c);
    const file = await OrderFile.findOne({ order_id: order.id, public_id: c.params.fileId }).lean();
    if (!file) throw new ApiError('File not found.', 404);
    if (!(await hasStoredFile(config.dataDir, order.code, file))) throw new ApiError('This file is no longer available.', 404);
    return { url: `/api/orders/${order.code}/files/${file.public_id}/download`, name: file.name };
  });
  add('GET', '/orders/:id/files/:fileId/download', async (c) => {
    const user = c.requireUser();
    const order = user.role === 'admin' ? await orderByCode(c.params.id) : (await ownOrder(c)).order;
    const file = await OrderFile.findOne({ order_id: order.id, public_id: c.params.fileId }).lean();
    if (!file) throw new ApiError('File not found.', 404);
    await sendStoredFile(c.res, config.dataDir, order.code, file);
  });
  add('POST', '/orders/:id/messages', async (c) => {
    const { user, order } = await ownOrder(c);
    await rateLimitAsync(`msg:${user.id}`, 30, HOUR, 'You have sent many messages. Please wait a little before sending more.');
    const message = requireText(c.body.text, 'Please type a message.', 2000);
    await addMessage(order.id, 'customer', message, user.id);
    notifyStaff(`Message on ${order.code}`, [`${user.name}: ${message}`]);
    return orderJson(order);
  });
  add('POST', '/orders/:id/pay', async (c) => {
    const { user, order } = await ownOrder(c);
    if (order.paid_at || order.status !== 'pending_payment') throw new ApiError('This order has already been paid.', 400);
    const price = JSON.parse(order.price_json);
    const totalPaise = inrToPaise(price.total);
    const walletPaise = c.body.useWallet ? Math.min(user.wallet_paise, totalPaise) : 0;
    const gatewayPaise = totalPaise - walletPaise;
    if (gatewayPaise <= 0) {
      await markPaid(order.id, { walletPaise });
      return { status: 'paid', order: await orderJson(await orderByCode(order.code)) };
    }
    if (!config.payments) {
      notifyStaff(`Order ${order.code} is waiting for payment`, [
        'Online payment is not set up: please contact the customer to arrange payment.',
        `${user.name} <${user.email || `${user.country_code} ${user.phone}`}>`,
      ]);
      throw new ApiError("Online payment isn't available yet. Your order is saved and our team will contact you about payment.", 503);
    }
    const paymentId = await nextId('payments');
    if (config.payments === 'razorpay_demo') {
      const reference = `rzp_demo_${crypto.randomBytes(6).toString('hex')}`;
      await Payment.create({
        id: paymentId,
        order_id: order.id,
        provider: 'razorpay',
        reference,
        method: 'Demo checkout',
        amount_paise: gatewayPaise,
        wallet_paise: walletPaise,
        status: 'created',
        created_at: now(),
      });
      invalidateAdminData();
      return {
        demoRazorpay: {
          orderId: order.code,
          paymentId,
          reference,
          amountPaise: gatewayPaise,
          currency: 'INR',
          siteName: config.siteName,
          description: `Order ${order.code}: ${order.service}`,
          customer: {
            name: user.name,
            email: user.email || '',
            contact: user.phone ? `${user.country_code}${user.phone}` : '',
          },
        },
      };
    }
    await Payment.create({
      id: paymentId,
      order_id: order.id,
      provider: config.payments,
      amount_paise: gatewayPaise,
      wallet_paise: walletPaise,
      status: 'created',
      created_at: now(),
    });
    invalidateAdminData();
    try {
      if (config.payments === 'razorpay') {
        const rzpOrder = await payments.createRazorpayOrder({ order, amountPaise: gatewayPaise, paymentId });
        await Payment.updateOne({ id: paymentId }, { $set: { reference: rzpOrder.id } });
        return {
          razorpayCheckout: {
            key: config.razorpay.keyId,
            amount: rzpOrder.amount,
            currency: rzpOrder.currency,
            name: config.siteName,
            description: `Order ${order.code}: ${order.service}`,
            orderId: rzpOrder.id,
            localOrderId: order.code,
            paymentId,
            prefill: {
              name: user.name,
              email: user.email || '',
              contact: user.phone ? `${user.country_code}${user.phone}` : '',
            },
          },
        };
      }
      const { reference, redirectUrl } = await payments.createCheckout({
        order,
        user,
        amountPaise: gatewayPaise,
        paymentId,
        urls: {
          stripeReturn: absoluteUrl(`/api/payments/stripe/return?order=${encodeURIComponent(order.code)}`, c.req),
          razorpayReturn: absoluteUrl(`/api/payments/razorpay/return?order=${encodeURIComponent(order.code)}`, c.req),
          cancel: absoluteUrl(`/dashboard/orders/${encodeURIComponent(order.code)}`, c.req),
        },
      });
      await Payment.updateOne({ id: paymentId }, { $set: { reference } });
      return { redirectUrl };
    } catch (error) {
      console.error('[payments]', error.message);
      await Payment.updateOne({ id: paymentId }, { $set: { status: 'failed' } });
      invalidateAdminData();
      throw new ApiError('The payment page could not be opened. Please try again in a moment.', 502);
    }
  });
  add('POST', '/orders/:id/pay/razorpay-verify', async (c) => {
    if (config.payments !== 'razorpay') throw new ApiError('Razorpay is not enabled.', 403);
    const { order } = await ownOrder(c);
    if (order.paid_at || order.status !== 'pending_payment') {
      return { status: 'paid', order: await orderJson(order) };
    }
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = c.body || {};
    if (!payments.verifyRazorpaySignature({ razorpay_order_id, razorpay_payment_id, razorpay_signature })) {
      throw new ApiError('Payment signature verification failed.', 400);
    }
    const payment = await Payment.findOne({
      order_id: order.id,
      provider: 'razorpay',
      reference: String(razorpay_order_id),
    }).lean();
    if (!payment) throw new ApiError('Payment record not found.', 404);
    await Payment.updateOne(
      { id: payment.id },
      { $set: { method: 'Razorpay', note: `Payment ID: ${text(razorpay_payment_id, 100)}` } }
    );
    await settle(payment, { paid: true, amountPaise: payment.amount_paise });
    return { status: 'paid', order: await orderJson(await orderByCode(order.code)) };
  });
  add('POST', '/orders/:id/pay/demo-confirm', async (c) => {
    if (config.payments !== 'razorpay_demo') throw new ApiError('Demo payments are disabled.', 403);
    const { order } = await ownOrder(c);
    if (order.paid_at || order.status !== 'pending_payment') {
      return { status: 'paid', order: await orderJson(order) };
    }
    const paymentId = Number(c.body?.paymentId);
    if (!Number.isFinite(paymentId)) throw new ApiError('Invalid payment session.', 400);
    const payment = await Payment.findOne({
      id: paymentId,
      order_id: order.id,
      provider: 'razorpay',
    }).lean();
    if (!payment) throw new ApiError('Payment session not found.', 404);
    const method = text(c.body.method, 60) || 'UPI (Demo)';
    await Payment.updateOne({ id: payment.id }, { $set: { method } });
    await settle(payment, { paid: true, amountPaise: payment.amount_paise });
    return { status: 'paid', order: await orderJson(await orderByCode(order.code)) };
  });

  /* ---------- payment returns and webhooks ---------- */
  async function settle(payment, { paid, amountPaise }) {
    if (!payment || !paid) return false;
    if (Number(amountPaise) < payment.amount_paise) {
      notifyStaff(`Payment amount mismatch on order #${payment.order_id}`, [`Expected ${payment.amount_paise} paise, received ${amountPaise}.`]);
      return false;
    }
    await markPaid(payment.order_id, { paymentId: payment.id, walletPaise: payment.wallet_paise });
    return true;
  }
  const afterPayment = (c, code, ok) => redirect(c.res, ok ? `/order/success/${encodeURIComponent(code)}` : `/dashboard/orders/${encodeURIComponent(code)}`);

  add(
    'GET',
    '/payments/stripe/return',
    async (c) => {
      const code = text(c.query.order, 40);
      let ok = false;
      try {
        if (config.payments === 'stripe' && c.query.session_id) {
          const status = await payments.stripeSessionStatus(text(c.query.session_id, 200));
          const order = await Order.findOne({ code }).lean();
          const payment = order ? await Payment.findOne({ order_id: order.id, provider: 'stripe', reference: status.reference }).lean() : null;
          ok = (await settle(payment, status)) || Boolean(order?.paid_at);
        }
      } catch (error) {
        console.error('[payments] stripe return:', error.message);
      }
      afterPayment(c, code, ok);
    },
    { external: true }
  );
  add(
    'GET',
    '/payments/razorpay/return',
    async (c) => {
      const code = text(c.query.order, 40);
      let ok = false;
      try {
        if (config.payments === 'razorpay' && payments.razorpayCallbackValid(c.query)) {
          const status = await payments.razorpayLinkStatus(text(c.query.razorpay_payment_link_id, 100));
          const order = await Order.findOne({ code }).lean();
          const payment = order ? await Payment.findOne({ order_id: order.id, provider: 'razorpay', reference: status.reference }).lean() : null;
          ok = (await settle(payment, status)) || Boolean(order?.paid_at);
        }
      } catch (error) {
        console.error('[payments] razorpay return:', error.message);
      }
      afterPayment(c, code, ok);
    },
    { external: true }
  );
  add(
    'POST',
    '/payments/stripe/webhook',
    async (c) => {
      let event;
      try {
        event = payments.stripeWebhookEvent(c.raw, String(c.req.headers['stripe-signature'] || ''));
      } catch (error) {
        throw new ApiError(error.message, 400);
      }
      const session = event.data?.object;
      if (['checkout.session.completed', 'checkout.session.async_payment_succeeded'].includes(event.type) && session?.payment_status === 'paid') {
        const payment = await Payment.findOne({ provider: 'stripe', reference: session.id }).lean();
        await settle(payment, { paid: true, amountPaise: session.amount_total });
      }
      return { received: true };
    },
    { external: true, raw: true }
  );
  add(
    'POST',
    '/payments/razorpay/webhook',
    async (c) => {
      let event;
      try {
        event = payments.razorpayWebhookEvent(c.raw, String(c.req.headers['x-razorpay-signature'] || ''));
      } catch (error) {
        throw new ApiError(error.message, 400);
      }
      const link = event.payload?.payment_link?.entity;
      if (event.event === 'payment_link.paid' && link) {
        const payment = await Payment.findOne({ provider: 'razorpay', reference: link.id }).lean();
        await settle(payment, { paid: link.status === 'paid', amountPaise: link.amount_paid });
      }
      return { received: true };
    },
    { external: true, raw: true }
  );

  /* ---------- leads and contact ---------- */
  add('POST', '/leads/callback', async (c) => {
    await leadLimit(c, 'callback');
    const name = requireText(c.body.name, 'Please enter your name.', 100);
    const phone = requirePhone(c.body.countryCode, c.body.phone);
    await checkCaptcha(c.body.captchaToken, c.body.captchaAnswer);
    await saveLead(c, 'callback', { name, ...phone });
    return { message: 'Thank you! One of our experts will call you shortly.' };
  });
  add('POST', '/leads/click-to-call', async (c) => {
    await leadLimit(c, 'call');
    const phone = requirePhone(c.body.countryCode, c.body.phone);
    await saveLead(c, 'call', { ...phone });
    return { status: 'requested', message: `Thanks! Our team will call you on ${phone.countryCode} ${phone.phone} in a few minutes.` };
  });
  add('POST', '/leads/whatsapp', async (c) => {
    await leadLimit(c, 'whatsapp');
    const phone = requirePhone(c.body.countryCode, c.body.phone);
    await saveLead(c, 'whatsapp', { ...phone, message: text(c.body.message, 500) });
    return { message: "Thank you! We will contact you on WhatsApp as soon as we're available." };
  });
  add('POST', '/leads/offer', async (c) => {
    await leadLimit(c, 'offer');
    const name = requireText(c.body.name, 'Please enter your name.', 100);
    const phone = requirePhone(c.body.countryCode, c.body.phone);
    await saveLead(c, 'offer', { name, ...phone, details: { whatsappOptIn: Boolean(c.body.whatsappOptIn) } });
    return { message: 'You are in! Use code INSTANT25 at checkout to claim your discount.' };
  });
  add('POST', '/contact', async (c) => {
    await leadLimit(c, 'contact');
    const name = requireText(c.body.name, 'Please enter your name.', 100);
    const email = normEmail(c.body.email);
    if (!isEmail(email)) throw new ApiError('Please enter a valid email address.', 400);
    const message = requireText(c.body.message, 'Please write a message.', 5000);
    await checkCaptcha(c.body.captchaToken, c.body.captchaAnswer);
    await saveLead(c, 'contact', { name, email, phone: text(c.body.phone, 30), subject: text(c.body.subject, 200), message });
    return { message: 'Thanks for getting in touch! We will reply within a few hours.' };
  });

  /* ---------- writers, samples, answers, blog ---------- */
  add('GET', '/writers', async (c) => {
    const q = c.query;
    const all = await activeWriters();
    if (q.featured) {
      const featured = all.filter((w) => w.featured).map(writerSummary);
      return { items: featured, total: featured.length, page: 1, pages: 1, subjects: [] };
    }
    let list = all.filter(
      (w) => (!q.q || matches(w.name, q.q) || matches(w.subject, q.q)) && (!q.subject || w.subjects.includes(q.subject)) && (!q.minRating || w.rating >= Number(q.minRating))
    );
    const sorts = { orders: (a, b) => b.orders - a.orders, name: (a, b) => a.name.localeCompare(b.name), rating: (a, b) => b.rating - a.rating || b.orders - a.orders };
    list = [...list].sort(sorts[q.sort] || sorts.rating);
    return { ...paginate(list.map(writerSummary), q.page, 9), subjects: [...new Set(all.flatMap((w) => w.subjects))].sort() };
  });
  add('GET', '/writers/:slug', async (c) => {
    const writer = await writerBySlug(c.params.slug);
    if (!writer) throw new ApiError('Writer not found.', 404);
    return writer;
  });
  add('POST', '/writers/:slug/hire', async (c) => {
    await leadLimit(c, 'hire');
    const writer = await writerBySlug(c.params.slug);
    if (!writer) throw new ApiError('Writer not found.', 404);
    const details = requireText(c.body.details, 'Please describe your task.', 3000);
    await saveLead(c, 'hire', {
      name: c.user?.name || '',
      email: c.user?.email || '',
      subject: `Hire ${writer.name}`,
      message: details,
      details: { writer: writer.slug, service: text(c.body.service, 100) },
    });
    return { message: `Your request has been sent to ${writer.name}. We will confirm availability shortly.` };
  });
  add('GET', '/samples', (c) => {
    const q = c.query;
    const list = SAMPLES.filter((s) => (!q.q || matches(s.title, q.q)) && (!q.type || s.type === q.type) && (!q.subject || s.subject === q.subject));
    return { ...paginate(list.map(sampleSummary), q.page, 12), filters: SAMPLE_FILTERS };
  });
  add('GET', '/samples/:slug', (c) => {
    const sample = SAMPLES.find((s) => s.slug === c.params.slug);
    if (!sample) throw new ApiError('Sample not found.', 404);
    const related = SAMPLES.filter((s) => s.slug !== sample.slug && (s.subject === sample.subject || s.type === sample.type)).slice(0, 3).map(sampleSummary);
    return { ...sample, related };
  });
  add('GET', '/samples/:slug/download', (c) => {
    c.requireUser();
    const sample = SAMPLES.find((s) => s.slug === c.params.slug);
    if (!sample) throw new ApiError('Sample not found.', 404);
    return { url: `/api/samples/${sample.slug}/file`, name: `${sample.slug}.pdf` };
  });
  add('GET', '/samples/:slug/file', (c) => {
    c.requireUser();
    const s = SAMPLES.find((x) => x.slug === c.params.slug);
    if (!s) throw new ApiError('Sample not found.', 404);
    const real = path.join(config.dataDir, 'samples', `${s.slug}.pdf`);
    if (fs.existsSync(real)) return sendDownload(c.res, fs.readFileSync(real), `${s.slug}.pdf`, fs.statSync(real).size, 'application/pdf');
    const pdf = buildPdf([
      { text: s.title, size: 17, bold: true, gap: 4 },
      { text: `${s.type} | ${s.subject} | ${s.level} | ${s.style} referencing | ${s.words.toLocaleString('en-GB')} words`, size: 10, gap: 14 },
      { text: 'Abstract', size: 13, bold: true },
      { text: s.abstract, gap: 12 },
      { text: 'Contents', size: 13, bold: true },
      { text: s.toc.map((h, i) => `${i + 1}. ${h}`).join('\n'), gap: 12 },
      { text: s.toc[0] === 'Abstract' ? s.toc[1] : s.toc[0], size: 13, bold: true },
      ...s.preview.map((p) => ({ text: p, gap: 8 })),
      { text: `This sample is provided by ${config.siteName} for reference and study only. Do not submit it as your own work.`, size: 9, gap: 0 },
    ]);
    return sendDownload(c.res, pdf, `${s.slug}.pdf`, pdf.length, 'application/pdf');
  });
  add('GET', '/answers', (c) => {
    const q = c.query;
    const list = ANSWERS.filter((a) => (!q.q || matches(a.question, q.q)) && (!q.subject || a.subject === q.subject));
    return {
      ...paginate(list.map(({ slug, question, subject, answer }) => ({ slug, question, subject, excerpt: answer[0] })), q.page, 10),
      subjects: [...new Set(ANSWERS.map((a) => a.subject))].sort(),
    };
  });
  add('GET', '/answers/:slug', (c) => {
    const answer = ANSWERS.find((a) => a.slug === c.params.slug);
    if (!answer) throw new ApiError('Answer not found.', 404);
    const related = ANSWERS.filter((a) => a.slug !== answer.slug).slice(0, 4).map(({ slug, question, subject }) => ({ slug, question, subject }));
    return { ...answer, related };
  });
  add('GET', '/blogs', (c) => {
    const q = c.query;
    const list = BLOGS.filter((b) => (!q.q || matches(b.title, q.q)) && (!q.category || b.tag === q.category));
    return { ...paginate(list.map(blogSummary), q.page, 9), categories: BLOG_CATEGORIES };
  });
  add('GET', '/blogs/:path*', (c) => {
    const post = BLOGS.find((b) => b.slug === c.params.path);
    if (!post) throw new ApiError('Article not found.', 404);
    const related = BLOGS.filter((b) => b.slug !== post.slug)
      .sort((a) => (a.tag === post.tag ? -1 : 1))
      .slice(0, 3)
      .map(blogSummary);
    return { ...post, related };
  });

  /* ---------- reviews (only real, approved reviews are shown) ---------- */
  add('GET', '/reviews/summary', () =>
    cachedData(
      'reviews:summary',
      async () => {
        const agg = await Review.aggregate([
          { $match: { status: 'approved' } },
          { $group: { _id: '$rating', n: { $sum: 1 } } },
        ]);
        const total = agg.reduce((s, r) => s + r.n, 0);
        const sum = agg.reduce((s, r) => s + r._id * r.n, 0);
        return {
          average: total ? round2(sum / total) : 0,
          total,
          distribution: [5, 4, 3, 2, 1].map((stars) => ({ stars, count: agg.find((r) => r._id === stars)?.n || 0 })),
        };
      },
      { l1TtlMs: 30_000, staleTtlMs: 120_000, redisTtlSec: 600, versioned: true }
    )
  );
  add('GET', '/reviews', async (c) => {
    const rating = Number(c.query.rating) || 0;
    const all = await cachedData(
      'reviews:approved',
      async () => {
        const rows = await Review.find({ status: 'approved' }).sort({ id: -1 }).limit(500).lean();
        return rows.map(reviewJson);
      },
      { l1TtlMs: 30_000, staleTtlMs: 120_000, redisTtlSec: 600, versioned: true }
    );
    const list = rating ? all.filter((r) => r.rating === rating) : all;
    return paginate(list, c.query.page, 9);
  });
  add('POST', '/reviews', async (c) => {
    await rateLimitAsync(`review:${c.ip}`, 3, HOUR, 'Thanks! You have already sent reviews recently.');
    const name = requireText(c.body.name, 'Please enter your name.', 80);
    const rating = Number(c.body.rating);
    if (!(rating >= 1 && rating <= 5)) throw new ApiError('Please choose a star rating.', 400);
    const review = requireText(c.body.text, 'Please write your review.', 2000);
    if (review.length < 20) throw new ApiError('Please write at least 20 characters.', 400);
    await Review.create({
      id: await nextId('reviews'),
      name,
      rating: Math.round(rating),
      text: review,
      location: text(c.body.location, 80),
      status: 'pending',
      user_id: c.user?.id ?? null,
      created_at: now(),
    });
    invalidateAdminData();
    notifyStaff('New review to approve', [`${name} (${rating}/5): ${review}`]);
    return { message: 'Thank you! Your review will appear once it has been checked.' };
  });

  /* ---------- offers, pages, search, tools ---------- */
  add('GET', '/offers', () => publicOffers());
  add('GET', '/pages/:slug', (c) => {
    const entry = findServicePage(c.params.slug, c.query.region);
    if (!entry) throw new ApiError('Page not found.', 404);
    return pageContent(entry, c.query.region);
  });
  add('GET', '/search', async (c) => {
    const writerItems = (await activeWriters()).map((w) => ({
      type: 'Writer',
      title: `${w.name} (${w.subject})`,
      url: `/writers/${w.slug}`,
      snippet: w.degree,
    }));
    return { query: text(c.query.q, 200), results: searchSite(text(c.query.q, 200), writerItems) };
  });
  add('POST', '/tools/:tool', async (c) => {
    await rateLimitAsync(`tool:${c.ip}`, 30, 10 * 60e3, 'You have used the tools a lot in a short time. Please wait a few minutes.');
    const input = Object.fromEntries(Object.entries(c.body || {}).map(([k, v]) => [k, typeof v === 'string' ? v.slice(0, 20000) : v]));
    return runTool(c.params.tool, input);
  });

  /* ---------- staff panel (server/admin.js) ---------- */
  registerAdminRoutes({ add, publicChanged });

  /* ------------------------------------------------------------ dispatch */

  function context(req, res, params, query, user = null, extra = {}) {
    return {
      req,
      res,
      params,
      query,
      body: {},
      form: null,
      raw: null,
      ip: req ? clientIp(req) : '',
      user,
      requireUser() {
        if (!this.user) throw new ApiError('Please log in to continue.', 401);
        return this.user;
      },
      requireAdmin() {
        const u = this.requireUser();
        if (u.role !== 'admin') throw new ApiError('You do not have access to this page.', 403);
        return u;
      },
      ...extra,
    };
  }

  /** Handles a request under /api (pathname without the /api prefix). */
  async function handle(req, res, pathname, query) {
    const ip = clientIp(req);
    try {
      const method = req.method === 'HEAD' ? 'GET' : req.method;
      if (method !== 'GET' || pathname.startsWith('/admin') || pathname.startsWith('/auth')) {
        await assertIpNotBannedAsync(ip);
      } else {
        assertIpNotBanned(ip);
      }
      const match = router.match(method, pathname);
      if (!match) throw new ApiError('Not found.', 404);
      if (match.methodNotAllowed) throw new ApiError('Method not allowed.', 405);
      const { route, params } = match;
      if (!route.options.external) {
        checkRequestSafety(req, pathname, query, ip);
        checkAutomationAgent(req, pathname, ip);
        if (ip) {
          rateLimit(`api:${ip}`, 200, 60e3, 'Too many requests. Please slow down and try again shortly.');
          if (pathname.startsWith('/admin')) {
            rateLimit(`admin:${ip}`, 120, 60e3, 'Too many admin requests. Please slow down.');
          }
        }
      }
      if (method !== 'GET' && !route.options.external) {
        if (req.headers['x-iah-client'] !== 'web') throw new ApiError('This request was blocked.', 403);
        const origin = req.headers.origin || req.headers.referer;
        if (origin) {
          const reqHost = req.headers.host;
          const fwdHost = String(req.headers['x-forwarded-host'] || '').split(',')[0].trim();
          const pubHost = config.publicUrl ? new URL(config.publicUrl).host : '';
          const extraHosts = String(process.env.ALLOWED_ORIGINS || 'theassignmenthelp18.vercel.app')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
          try {
            const originHost = new URL(origin).host;
            const allowed =
              originHost === reqHost ||
              (fwdHost && originHost === fwdHost) ||
              (pubHost && originHost === pubHost) ||
              extraHosts.includes(originHost);
            if (!allowed) throw new ApiError('Cross-origin request blocked.', 403);
          } catch (e) {
            if (e instanceof ApiError) throw e;
            throw new ApiError('Invalid request origin.', 403);
          }
        }
      }
      const user = await sessionUser(req);
      const c = context(req, res, params, query, user);
      if (method !== 'GET') {
        const raw = await readBody(req, route.options.upload ? MAX_UPLOAD_BYTES : 1024 * 1024);
        const type = String(req.headers['content-type'] || '');
        c.raw = raw;
        if (route.options.raw) {
          /* webhooks verify the raw bytes */
        } else if (type.startsWith('multipart/form-data')) c.form = await parseMultipart(raw, type);
        else c.body = await parseJson(raw);
      }
      const result = await route.handler(c);
      if (
        method === 'GET' &&
        !res.responded &&
        !res.headersSent &&
        !res.getHeader('Cache-Control') &&
        /^\/(config|countries|services|subjects|urgencies|levels|price\/table|pages\/|writers|samples|answers|blogs|offers)/.test(pathname) &&
        !pathname.includes('/download') &&
        !pathname.includes('/file')
      ) {
        res.setHeader('Cache-Control', 'public, max-age=120, stale-while-revalidate=300');
      }
      if (!res.responded && !res.headersSent && !res.writableEnded) sendJson(res, 200, result);
    } catch (error) {
      if (res.headersSent) {
        res.destroy();
        return;
      }
      if (error instanceof ApiError) {
        if ([403, 405].includes(error.status)) recordStrike(ip, 1);
        sendJson(res, error.status || 400, { message: error.message });
      } else {
        console.error('[api]', req.method, pathname, error);
        sendJson(res, 500, { message: 'Something went wrong on our side. Please try again.' });
      }
    }
  }

  /** In-process GET for server-side page rendering (anonymous visitor, public data only). */
  async function call(method, pathname, query = {}) {
    const match = router.match(method, pathname);
    if (!match || match.methodNotAllowed) throw new ApiError('Not found.', 404);
    return match.route.handler(context(null, null, match.params, query, null));
  }

  return { handle, call, onPublicChange: (fn) => changeListeners.add(fn) };
}
