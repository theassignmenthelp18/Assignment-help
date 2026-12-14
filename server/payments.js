// Online payments: Stripe Checkout or Razorpay Payment Links (hosted payment pages).
// The visitor pays on the provider's page and comes back; the server checks the payment
// with the provider (or a signed webhook) before marking the order paid.
import crypto from 'node:crypto';
import { config } from './config.js';
import { safeEqual } from './security.js';

const hmacHex = (secret, value) => crypto.createHmac('sha256', secret).update(value).digest('hex');

/* ------------------------------------------------------------------ Stripe */

function stripeForm(obj, prefix = '', out = new URLSearchParams()) {
  Object.entries(obj).forEach(([key, value]) => {
    const name = prefix ? `${prefix}[${key}]` : key;
    if (value === undefined || value === null) return;
    if (typeof value === 'object') stripeForm(value, name, out);
    else out.append(name, String(value));
  });
  return out;
}

async function stripe(method, path, body) {
  const res = await fetch(`${config.stripe.apiBase}${path}`, {
    method,
    headers: { Authorization: `Bearer ${config.stripe.secretKey}`, ...(body ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}) },
    body: body ? stripeForm(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Stripe error ${res.status}: ${data?.error?.message || 'request failed'}`);
  return data;
}

/* ---------------------------------------------------------------- Razorpay */

async function razorpay(method, path, body) {
  const auth = Buffer.from(`${config.razorpay.keyId}:${config.razorpay.keySecret}`).toString('base64');
  const res = await fetch(`${config.razorpay.apiBase}${path}`, {
    method,
    headers: { Authorization: `Basic ${auth}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Razorpay error ${res.status}: ${data?.error?.description || 'request failed'}`);
  return data;
}

/* ------------------------------------------------------------------ shared */

/**
 * Creates a Razorpay Order for Standard Checkout (checkout.js popup).
 * @returns {Promise<{ id: string, amount: number, currency: string }>}
 */
export async function createRazorpayOrder({ order, amountPaise, paymentId }) {
  return razorpay('POST', '/v1/orders', {
    amount: amountPaise,
    currency: 'INR',
    receipt: `${order.code}-${paymentId}`,
    notes: { order: order.code, payment: String(paymentId) },
  });
}

/** Verifies Razorpay Standard Checkout callback signature. */
export function verifyRazorpaySignature({ razorpay_order_id, razorpay_payment_id, razorpay_signature }) {
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) return false;
  const payload = `${razorpay_order_id}|${razorpay_payment_id}`;
  return safeEqual(hmacHex(config.razorpay.keySecret, payload), razorpay_signature);
}

/**
 * Creates a hosted payment page.
 * @returns {Promise<{ reference: string, redirectUrl: string }>}
 */
export async function createCheckout({ order, user, amountPaise, paymentId, urls }) {
  const description = `Order ${order.code}: ${order.service}`;
  if (config.payments === 'stripe') {
    const session = await stripe('POST', '/v1/checkout/sessions', {
      mode: 'payment',
      success_url: `${urls.stripeReturn}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: urls.cancel,
      client_reference_id: order.code,
      customer_email: user.email || undefined,
      metadata: { order: order.code, payment: paymentId },
      line_items: [{ quantity: 1, price_data: { currency: 'inr', unit_amount: amountPaise, product_data: { name: description } } }],
    });
    return { reference: session.id, redirectUrl: session.url };
  }
  if (config.payments === 'razorpay') {
    const link = await razorpay('POST', '/v1/payment_links', {
      amount: amountPaise,
      currency: 'INR',
      accept_partial: false,
      reference_id: `${order.code}-${paymentId}`,
      description,
      customer: { name: user.name, email: user.email || undefined, contact: user.phone ? `${user.country_code}${user.phone}` : undefined },
      notify: { sms: false, email: false },
      reminder_enable: false,
      callback_url: urls.razorpayReturn,
      callback_method: 'get',
    });
    return { reference: link.id, redirectUrl: link.short_url };
  }
  throw new Error('No payment provider is configured.');
}

/** Asks Stripe whether a Checkout Session was paid. */
export async function stripeSessionStatus(sessionId) {
  const s = await stripe('GET', `/v1/checkout/sessions/${encodeURIComponent(sessionId)}`);
  return { paid: s.payment_status === 'paid', reference: s.id, amountPaise: s.amount_total, currency: s.currency, orderCode: s.metadata?.order || s.client_reference_id };
}

/** Checks the signed query string Razorpay adds when it sends the visitor back. */
export function razorpayCallbackValid(q) {
  const payload = `${q.razorpay_payment_link_id}|${q.razorpay_payment_link_reference_id}|${q.razorpay_payment_link_status}|${q.razorpay_payment_id}`;
  return Boolean(q.razorpay_signature) && safeEqual(hmacHex(config.razorpay.keySecret, payload), q.razorpay_signature);
}

/** Asks Razorpay whether a payment link was paid. */
export async function razorpayLinkStatus(linkId) {
  const link = await razorpay('GET', `/v1/payment_links/${encodeURIComponent(linkId)}`);
  return { paid: link.status === 'paid', reference: link.id, amountPaise: link.amount_paid, referenceId: link.reference_id };
}

/** Verifies a Stripe webhook and returns the event (throws if the signature is wrong). */
export function stripeWebhookEvent(rawBody, header = '') {
  if (!config.stripe.webhookSecret) throw new Error('STRIPE_WEBHOOK_SECRET is not set.');
  const parts = Object.fromEntries(header.split(',').map((p) => p.split('=')));
  const signatures = header
    .split(',')
    .filter((p) => p.startsWith('v1='))
    .map((p) => p.slice(3));
  const timestamp = Number(parts.t);
  if (!timestamp || Math.abs(Date.now() / 1000 - timestamp) > 300) throw new Error('Stale or missing webhook timestamp.');
  const expected = hmacHex(config.stripe.webhookSecret, `${timestamp}.${rawBody.toString('utf8')}`);
  if (!signatures.some((sig) => safeEqual(sig, expected))) throw new Error('Bad webhook signature.');
  return JSON.parse(rawBody.toString('utf8'));
}

/** Verifies a Razorpay webhook and returns the event (throws if the signature is wrong). */
export function razorpayWebhookEvent(rawBody, header = '') {
  if (!config.razorpay.webhookSecret) throw new Error('RAZORPAY_WEBHOOK_SECRET is not set.');
  if (!safeEqual(hmacHex(config.razorpay.webhookSecret, rawBody), header)) throw new Error('Bad webhook signature.');
  return JSON.parse(rawBody.toString('utf8'));
}
