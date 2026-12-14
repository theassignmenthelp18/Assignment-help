// Server settings, read from environment variables (or a .env file in the project folder).
// See .env.example for every option.
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

try {
  process.loadEnvFile(path.join(ROOT, '.env'));
} catch {
  /* no .env file: the real environment variables are used */
}

const env = process.env;
const str = (name, fallback = '') => (env[name] ?? fallback).trim().replace(/^['"]|['"]$/g, '');
const list = (name) =>
  str(name)
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

const isProd = env.NODE_ENV === 'production';
const publicUrl = str('PUBLIC_URL').replace(/\/+$/, '');

export const config = {
  isProd,
  port: Number(env.PORT) || 3000,
  host: str('HOST', '0.0.0.0'),
  // The site's public address, e.g. https://www.yoursite.com (used in emails, payment returns, sitemap).
  publicUrl,
  // Long random string used to sign security checks. Generate with: node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
  secret: str('SESSION_SECRET') || (isProd ? '' : crypto.randomBytes(32).toString('hex')),
  mongoUri: str('MONGODB_URI', 'mongodb://127.0.0.1:27017/assignment_help'),
  dataDir: path.resolve(ROOT, str('DATA_DIR', 'server-data')),
  // Set to 1 when running behind a proxy/load balancer (Render, Railway, Nginx) so client IPs and https are detected.
  trustProxy: ['1', 'true', 'yes'].includes(str('TRUST_PROXY').toLowerCase()),
  // Accounts with these emails get the admin area (comma separated).
  adminEmails: list('ADMIN_EMAILS'),
  // New orders, leads and messages are emailed here (needs email to be configured).
  staffEmail: str('STAFF_EMAIL'),
  siteName: str('SITE_NAME', 'Assignment Help'),
  mail: {
    resendKey: str('RESEND_API_KEY'),
    from: str('MAIL_FROM'),
    apiBase: str('RESEND_API_BASE', 'https://api.resend.com'),
  },
  sms: {
    sid: str('TWILIO_ACCOUNT_SID'),
    token: str('TWILIO_AUTH_TOKEN'),
    from: str('TWILIO_FROM'),
    apiBase: str('TWILIO_API_BASE', 'https://api.twilio.com'),
  },
  stripe: {
    secretKey: str('STRIPE_SECRET_KEY'),
    webhookSecret: str('STRIPE_WEBHOOK_SECRET'),
    apiBase: str('STRIPE_API_BASE', 'https://api.stripe.com'),
  },
  razorpay: {
    keyId: str('RAZORPAY_KEY_ID'),
    keySecret: str('RAZORPAY_KEY_SECRET'),
    webhookSecret: str('RAZORPAY_WEBHOOK_SECRET'),
    apiBase: str('RAZORPAY_API_BASE', 'https://api.razorpay.com'),
  },
  redis: {
    url: str('UPSTASH_REDIS_REST_URL') || str('KV_REST_API_URL'),
    token: str('UPSTASH_REDIS_REST_TOKEN') || str('KV_REST_API_TOKEN'),
  },
};

const stripeReady = Boolean(config.stripe.secretKey);
const razorpayReady = Boolean(config.razorpay.keyId && config.razorpay.keySecret);
const preferred = str('PAYMENT_PROVIDER').toLowerCase();
config.payments =
  preferred === 'razorpay' && razorpayReady
    ? 'razorpay'
    : preferred === 'stripe' && stripeReady
      ? 'stripe'
      : stripeReady
        ? 'stripe'
        : razorpayReady
          ? 'razorpay'
          : 'razorpay_demo';
config.mailReady = Boolean(config.mail.resendKey && config.mail.from);
config.smsReady = Boolean(config.sms.sid && config.sms.token && config.sms.from);
config.redisReady = Boolean(config.redis.url && config.redis.token);

/** Stops a production server that is missing essential settings. Returns warnings for optional ones. */
export function checkConfig() {
  const errors = [];
  const warnings = [];
  if (isProd) {
    if (config.secret.length < 32) errors.push('SESSION_SECRET must be set to a random string of at least 32 characters.');
    if (!/^https?:\/\//.test(publicUrl)) errors.push('PUBLIC_URL must be set, e.g. https://www.yoursite.com');
  }
  if (!config.payments) warnings.push('No payment provider: set STRIPE_SECRET_KEY or RAZORPAY_KEY_ID/RAZORPAY_KEY_SECRET to take payments online.');
  if (!config.mailReady) warnings.push('Email is off: set RESEND_API_KEY and MAIL_FROM for password resets and order emails.');
  if (!config.smsReady) warnings.push('SMS is off: set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN and TWILIO_FROM for mobile login codes.');
  if (!config.redisReady) warnings.push('Upstash Redis is off: set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN for distributed caching and rate limits.');
  if (!config.adminEmails.length) warnings.push('No admin: set ADMIN_EMAILS to the email(s) that may use /admin.');
  return { errors, warnings };
}

/** Absolute URL for links in emails and payment pages. */
export const absoluteUrl = (pathname, req) => {
  if (config.publicUrl) return config.publicUrl + pathname;
  const rawHost = String(req?.headers?.host || '').trim();
  const host = /^[a-z0-9.-]+(:\d+)?$/i.test(rawHost) ? rawHost : `localhost:${config.port}`;
  return `http://${host}${pathname}`;
};
