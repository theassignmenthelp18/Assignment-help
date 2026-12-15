// Orders: the shape the API returns, messages, and marking an order as paid.
import { config, absoluteUrl } from './config.js';
import { ApiError } from './http.js';
import { paiseToInr } from './auth.js';
import { notifyStaff, emailCustomer } from './notify.js';
import { now, round2, HOUR } from './util.js';
import { fileAvailabilityMap } from './files.js';
import { invalidateCouponCache } from './coupons.js';
import { invalidateUserCache } from './auth.js';
import { invalidateAdminData } from './redis.js';
import { URGENCY_HOURS } from '../src/lib/pricing.js';
import {
  Order,
  OrderFile,
  OrderMessage,
  OrderTimeline,
  User,
  WalletTransaction,
  Payment,
  Coupon,
  nextId,
} from './models.js';

export const ORDER_STATUSES = ['pending_payment', 'in_progress', 'quality_check', 'delivered', 'completed', 'cancelled'];
export const STATUS_MESSAGES = {
  in_progress: 'Your writer is working on your order.',
  quality_check: 'Your work is with our quality team for a final check.',
  delivered: 'Your order has been delivered. Download it from the Files section.',
  completed: 'Your order is complete. Thank you for choosing us!',
  cancelled: 'Your order has been cancelled. Contact us if you have any questions.',
};

export async function orderJson(row, viewer = 'customer') {
  const [fileRows, msgRows, timelineRows] = await Promise.all([
    OrderFile.find({ order_id: row.id }).sort({ id: 1 }).lean(),
    OrderMessage.find({ order_id: row.id }).sort({ id: 1 }).lean(),
    OrderTimeline.find({ order_id: row.id }).sort({ id: 1 }).lean(),
  ]);
  const avail = await fileAvailabilityMap(config.dataDir, row.code, fileRows);
  const files = fileRows.map((f) => ({
    id: f.public_id,
    name: f.name,
    size: f.size,
    kind: f.kind,
    available: avail.has(f.public_id),
    uploadedAt: f.created_at,
  }));
  const messages = msgRows.map((m) => ({
    id: m.id,
    from: viewer === 'customer' && m.sender === 'customer' ? 'you' : m.sender,
    text: m.text,
    at: m.created_at,
  }));
  const timeline = timelineRows.map((t) => ({ status: t.status, at: t.at }));

  return {
    id: row.code,
    status: row.status,
    service: row.service,
    subject: row.subject,
    level: row.level,
    pages: row.pages,
    words: row.words,
    urgency: row.urgency,
    deadline: row.deadline,
    topic: row.topic,
    instructions: row.instructions,
    writer: row.writer_name ? { slug: row.writer_slug || null, name: row.writer_name } : null,
    coupon: row.coupon_code ? { code: row.coupon_code, percent: row.coupon_percent } : null,
    price: JSON.parse(row.price_json),
    files,
    messages,
    timeline,
    paidAt: row.paid_at,
    createdAt: row.created_at,
  };
}

export async function orderByCode(code) {
  const order = await Order.findOne({ code: String(code || '') }).lean();
  if (!order) throw new ApiError('Order not found.', 404);
  return order;
}

export async function addMessage(orderId, sender, message, authorId = null) {
  const ts = now();
  await OrderMessage.create({
    id: await nextId('order_messages'),
    order_id: orderId,
    sender,
    author_id: authorId,
    text: message,
    created_at: ts,
  });
  await Order.updateOne({ id: orderId }, { $set: { updated_at: ts } });
  invalidateAdminData();
}

/** Marks an order as paid (idempotent). Returns true if this call did it. */
export async function markPaid(orderId, { paymentId = null, walletPaise = 0 } = {}) {
  const order = await Order.findOne({ id: orderId }).lean();
  if (!order || order.paid_at) return false;

  const user = await User.findOne({ id: order.user_id }).lean();
  const walletUsed = Math.max(0, Math.min(walletPaise, user ? user.wallet_paise : 0));
  const shortfall = walletPaise - walletUsed;

  const paidAt = now();
  const price = JSON.parse(order.price_json);
  price.walletUsed = paiseToInr(walletUsed);
  price.total = round2(price.total - price.walletUsed);
  const deadline = new Date(Date.now() + (URGENCY_HOURS[order.urgency] || 240) * HOUR).toISOString();

  // Atomically claim paid_at=null to ensure idempotency
  const claimed = await Order.findOneAndUpdate(
    { id: orderId, paid_at: null },
    {
      $set: {
        status: 'in_progress',
        paid_at: paidAt,
        deadline,
        price_json: JSON.stringify(price),
        updated_at: paidAt,
      },
    },
    { returnDocument: 'after' }
  ).lean();
  if (!claimed) return false;

  if (walletUsed > 0 && user) {
    await User.updateOne({ id: user.id }, { $inc: { wallet_paise: -walletUsed } });
    invalidateUserCache(user.id);
    await WalletTransaction.create({
      id: await nextId('wallet_transactions'),
      user_id: user.id,
      type: 'debit',
      amount_paise: walletUsed,
      note: `Used for order ${order.code}`,
      created_at: paidAt,
    });
  }

  await OrderTimeline.create({
    id: await nextId('order_timeline'),
    order_id: orderId,
    status: 'in_progress',
    at: paidAt,
  });

  await addMessage(orderId, 'support', `Payment received. ${order.writer_name || 'A subject expert'} is now working on your order.`);
  if (paymentId) {
    await Payment.updateOne({ id: paymentId }, { $set: { status: 'paid', paid_at: paidAt } });
  }
  if (order.coupon_code) {
    await Coupon.updateOne({ code: order.coupon_code }, { $inc: { used_count: 1 } });
    invalidateCouponCache(order.coupon_code, { bumpPublic: true });
  }
  invalidateAdminData();

  notifyStaff(`Order paid: ${order.code}`, [
    `${order.service}, ${order.pages} page(s), due ${deadline}`,
    `Customer: ${user?.name || 'Customer'} <${user?.email || 'no email'}>`,
    shortfall ? `Wallet shortfall: INR ${paiseToInr(shortfall)}` : '',
  ]);

  if (user?.email) {
    emailCustomer(
      user.email,
      `Order ${order.code} confirmed`,
      `Hi ${user.name},\n\nWe have received your payment for order ${order.code} (${order.service}). Your writer has started.\n\nFollow progress and message your writer here: ${absoluteUrl(`/dashboard/orders/${order.code}`)}\n\n${config.siteName}`
    );
  }
  return true;
}
