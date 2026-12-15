// Staff panel API: /api/admin/* (the panel itself is the separate app at /admin).
// Every route requires a staff account, and every change is written to the activity log.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import { config, absoluteUrl } from './config.js';
import { ApiError } from './http.js';
import { sha256 } from './security.js';
import { paiseToInr, inrToPaise, isVerifiedOwner, effectiveRole, invalidateUserCache } from './auth.js';
import { sendEmail, emailCustomer } from './notify.js';
import { saveUploads, sendDownload, deleteStoredFile, gridfsUploadsBytes } from './files.js';
import { ORDER_STATUSES, STATUS_MESSAGES, orderJson, orderByCode, addMessage, markPaid } from './orders.js';
import { couponJson, couponInput, AUDIENCES, invalidateCouponCache } from './coupons.js';
import { writerJson, writerInput } from './writers.js';
import { audit, auditRows } from './audit.js';
import { cachedData, getAdminVersion, invalidateAdminData, invalidateCacheKeys } from './redis.js';
import { now, isoIn, text, requireText, paginate, toCsv, HOUR, DAY, isEmail, normEmail } from './util.js';
import {
  User,
  Session,
  WalletTransaction,
  Order,
  OrderTimeline,
  OrderFile,
  OrderNote,
  Payment,
  Lead,
  Review,
  PasswordReset,
  Coupon,
  Writer,
  AuditLog,
  nextId,
} from './models.js';

const STATUS_LABELS = {
  pending_payment: 'Awaiting payment',
  in_progress: 'In progress',
  quality_check: 'Quality check',
  delivered: 'Delivered',
  completed: 'Completed',
  cancelled: 'Cancelled',
};
const WORKING_STATUSES = ['in_progress', 'quality_check'];
const PAYMENT_METHODS = ['Bank transfer', 'UPI', 'Cash', 'Card (outside the site)', 'PayPal', 'Other'];
const day = (iso) => iso.slice(0, 10);
const escapeRe = (s) => String(s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const ciRegex = (q) => new RegExp(escapeRe(q), 'i');
const numId = (v, what = 'Record') => {
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) throw new ApiError(`${what} not found.`, 404);
  return n;
};
const queryHash = (obj) => sha256(JSON.stringify(obj)).slice(0, 16);
const adminCache = (key, loader, { ttlSec = 180, l1Ms = 15_000, staleMs = 45_000 } = {}) =>
  cachedData(key, loader, { scope: 'adm', l1TtlMs: l1Ms, staleTtlMs: staleMs, redisTtlSec: ttlSec });
const isOverdue = (o, ts = now()) => WORKING_STATUSES.includes(o.status) && o.deadline < ts;

export function registerAdminRoutes({ add, publicChanged }) {
  const staff = (c) => c.requireAdmin();

  /* ------------------------------------------------------------- shapes */

  const orderRow = (o) => {
    const price = JSON.parse(o.price_json);
    return {
      id: o.code,
      status: o.status,
      service: o.service,
      subject: o.subject,
      pages: o.pages,
      urgency: o.urgency,
      deadline: o.deadline,
      overdue: WORKING_STATUSES.includes(o.status) && o.deadline < now(),
      total: price.total,
      customer: o.customer || '',
      customerEmail: o.customer_email || '',
      customerId: o.user_id,
      writer: o.writer_name || '',
      paidAt: o.paid_at,
      createdAt: o.created_at,
      updatedAt: o.updated_at,
    };
  };

  async function enrichOrdersWithUsers(orders) {
    if (!orders.length) return [];
    const ids = [...new Set(orders.map((o) => o.user_id))];
    const users = await User.find({ id: { $in: ids } }).lean();
    const userMap = new Map(users.map((u) => [u.id, u]));
    return orders.map((o) => {
      const u = userMap.get(o.user_id);
      return { ...o, customer: u?.name || '', customer_email: u?.email || '' };
    });
  }

  async function notesFor(orderId) {
    const rows = await OrderNote.find({ order_id: orderId }).sort({ id: -1 }).lean();
    const authorIds = [...new Set(rows.map((r) => r.author_id).filter(Boolean))];
    const authors = authorIds.length ? await User.find({ id: { $in: authorIds } }).lean() : [];
    const authorMap = new Map(authors.map((a) => [a.id, a.name]));
    return rows.map((n) => ({
      id: n.id,
      text: n.text,
      author: (n.author_id && authorMap.get(n.author_id)) || 'Staff',
      at: n.created_at,
    }));
  }

  async function paymentsFor(orderId) {
    const rows = await Payment.find({ order_id: orderId }).sort({ id: 1 }).lean();
    const recorderIds = [...new Set(rows.map((r) => r.recorded_by).filter(Boolean))];
    const recorders = recorderIds.length ? await User.find({ id: { $in: recorderIds } }).lean() : [];
    const recorderMap = new Map(recorders.map((r) => [r.id, r.name]));
    return rows.map((p) => ({
      id: p.id,
      provider: p.provider,
      method: p.method,
      reference: p.reference || '',
      note: p.note,
      amount: paiseToInr(p.amount_paise),
      wallet: paiseToInr(p.wallet_paise),
      status: p.status,
      recordedBy: (p.recorded_by && recorderMap.get(p.recorded_by)) || '',
      createdAt: p.created_at,
      paidAt: p.paid_at,
    }));
  }

  async function adminOrder(order) {
    const [base, customer, customerOrders, paymentsList, notesList, activityList] = await Promise.all([
      orderJson(order, 'admin'),
      User.findOne({ id: order.user_id }).lean(),
      Order.countDocuments({ user_id: order.user_id }),
      paymentsFor(order.id),
      notesFor(order.id),
      auditRows({ targetType: 'order', targetId: order.code, limit: 30 }),
    ]);
    return {
      ...base,
      overdue: WORKING_STATUSES.includes(order.status) && order.deadline < now(),
      customer: {
        id: customer.id,
        name: customer.name,
        email: customer.email || '',
        countryCode: customer.country_code,
        phone: customer.phone,
        orders: customerOrders,
        disabled: Boolean(customer.disabled_at),
      },
      payments: paymentsList,
      notes: notesList,
      activity: activityList,
      paymentMethods: PAYMENT_METHODS,
    };
  }

  function customerRow(u) {
    return {
      id: u.id,
      name: u.name,
      email: u.email || '',
      phone: u.phone ? `${u.country_code} ${u.phone}` : '',
      phoneVerified: Boolean(u.phone_verified),
      role: effectiveRole(u),
      owner: isVerifiedOwner(u),
      disabled: Boolean(u.disabled_at),
      orders: u.orders_count || 0,
      spent: paiseToInr(u.spent_paise || 0),
      wallet: paiseToInr(u.wallet_paise),
      createdAt: u.created_at,
      lastLoginAt: u.last_login_at,
    };
  }

  async function enrichCustomers(users) {
    if (!users.length) return [];
    const userIds = users.map((u) => u.id);
    const [orderDocs, paidPayments] = await Promise.all([
      Order.find({ user_id: { $in: userIds } }).select('id user_id').lean(),
      Payment.find({ status: 'paid' }).select('order_id amount_paise').lean(),
    ]);
    const orderCountMap = new Map();
    const orderOwnerMap = new Map();
    for (const o of orderDocs) {
      orderCountMap.set(o.user_id, (orderCountMap.get(o.user_id) || 0) + 1);
      orderOwnerMap.set(o.id, o.user_id);
    }
    const spentMap = new Map();
    for (const p of paidPayments) {
      const uid = orderOwnerMap.get(p.order_id);
      if (uid !== undefined) spentMap.set(uid, (spentMap.get(uid) || 0) + p.amount_paise);
    }
    return users.map((u) => ({
      ...u,
      orders_count: orderCountMap.get(u.id) || 0,
      spent_paise: spentMap.get(u.id) || 0,
    }));
  }

  async function userById(id) {
    const user = await User.findOne({ id: numId(id, 'Customer') }).lean();
    if (!user) throw new ApiError('Customer not found.', 404);
    const [enriched] = await enrichCustomers([user]);
    return enriched;
  }

  /* ---------------------------------------------------------- dashboard */

  add('GET', '/admin/badges', async (c) => {
    staff(c);
    return adminCache(
      'badges',
      async () => {
        const [newLeads, pendingReviews, overdue, awaitingPayment] = await Promise.all([
          Lead.countDocuments({ status: 'new' }),
          Review.countDocuments({ status: 'pending' }),
          Order.countDocuments({ status: { $in: WORKING_STATUSES }, deadline: { $lt: now() } }),
          Order.countDocuments({ status: 'pending_payment' }),
        ]);
        return { newLeads, pendingReviews, overdue, awaitingPayment };
      },
      { l1Ms: 10_000, staleMs: 25_000, ttlSec: 60 }
    );
  });

  add('GET', '/admin/summary', async (c) => {
    staff(c);
    const days = [7, 30, 90].includes(Number(c.query.days)) ? Number(c.query.days) : 30;
    return adminCache(
      `summary:${days}`,
      async () => {
        const t = now();
        const since = new Date(Date.now() - (days - 1) * DAY).toISOString().slice(0, 10);

        const [
          statusAgg,
          ordersPeriodDocs,
          paidPaymentsAll,
          overdue,
          paidOrdersPeriod,
          newLeads,
          pendingReviews,
          customers,
          newCustomersPeriod,
          dueSoonRaw,
          recentOrdersRaw,
          recentLeadsRaw,
        ] = await Promise.all([
          Order.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
          Order.find({ created_at: { $gte: since } }).select('created_at').lean(),
          Payment.find({ status: 'paid' }).select('amount_paise paid_at').lean(),
          Order.countDocuments({ status: { $in: WORKING_STATUSES }, deadline: { $lt: t } }),
          Order.countDocuments({ paid_at: { $gte: since } }),
          Lead.countDocuments({ status: 'new' }),
          Review.countDocuments({ status: 'pending' }),
          User.countDocuments({}),
          User.countDocuments({ created_at: { $gte: since } }),
          Order.find({
            status: { $in: WORKING_STATUSES },
            deadline: { $gte: t, $lte: new Date(Date.now() + 48 * HOUR).toISOString() },
          })
            .select('-instructions')
            .sort({ deadline: 1 })
            .limit(8)
            .lean(),
          Order.find({}).select('-instructions').sort({ id: -1 }).limit(8).lean(),
          Lead.find({ status: 'new' }).sort({ id: -1 }).limit(6).lean(),
        ]);

        const byStatus = Object.fromEntries(statusAgg.map((r) => [r._id, r.n]));
        const ordersByDay = {};
        for (const o of ordersPeriodDocs) {
          const d = day(o.created_at);
          ordersByDay[d] = (ordersByDay[d] || 0) + 1;
        }
        let revenueTotalPaise = 0;
        let revenuePeriodPaise = 0;
        const revenueByDay = {};
        for (const p of paidPaymentsAll) {
          revenueTotalPaise += p.amount_paise;
          if (p.paid_at && p.paid_at >= since) {
            revenuePeriodPaise += p.amount_paise;
            const d = day(p.paid_at);
            revenueByDay[d] = (revenueByDay[d] || 0) + p.amount_paise;
          }
        }

        const series = Array.from({ length: days }, (_, i) => {
          const d = day(new Date(Date.now() - (days - 1 - i) * DAY).toISOString());
          return { date: d, orders: ordersByDay[d] || 0, revenue: paiseToInr(revenueByDay[d] || 0) };
        });

        const [dueSoon, recentOrders] = await Promise.all([
          enrichOrdersWithUsers(dueSoonRaw),
          enrichOrdersWithUsers(recentOrdersRaw),
        ]);

        return {
          orders: byStatus,
          awaitingPayment: byStatus.pending_payment || 0,
          working: (byStatus.in_progress || 0) + (byStatus.quality_check || 0),
          overdue,
          revenueTotal: paiseToInr(revenueTotalPaise),
          days,
          revenuePeriod: paiseToInr(revenuePeriodPaise),
          paidOrdersPeriod,
          newLeads,
          pendingReviews,
          customers,
          newCustomersPeriod,
          dueSoon: dueSoon.map(orderRow),
          recentOrders: recentOrders.map(orderRow),
          recentLeads: recentLeadsRaw.map((l) => ({
            id: l.id,
            type: l.type,
            name: l.name,
            contact: l.email || (l.phone ? `${l.country_code} ${l.phone}` : ''),
            at: l.created_at,
          })),
          series,
        };
      },
      { l1Ms: 15_000, staleMs: 45_000, ttlSec: 180 }
    );
  });

  /* ------------------------------------------------------------- orders */

  async function orderList(query) {
    const filter = {};
    if (ORDER_STATUSES.includes(query.status)) filter.status = query.status;
    if (query.view === 'overdue') {
      filter.status = { $in: WORKING_STATUSES };
      filter.deadline = { $lt: now() };
    } else if (query.view === 'due-soon') {
      filter.status = { $in: WORKING_STATUSES };
      filter.deadline = { $gte: now(), $lte: new Date(Date.now() + 48 * HOUR).toISOString() };
    } else if (query.view === 'unpaid') {
      filter.paid_at = null;
    }
    if (query.customer) filter.user_id = Number(query.customer);

    const sortObj = { deadline: { deadline: 1 }, oldest: { id: 1 } }[query.sort] || { id: -1 };
    const orders = await Order.find(filter).select('-instructions').sort(sortObj).lean();
    let enriched = await enrichOrdersWithUsers(orders);

    const q = text(query.q, 100);
    if (q) {
      const re = ciRegex(q);
      enriched = enriched.filter(
        (o) => re.test(o.code || '') || re.test(o.customer || '') || re.test(o.customer_email || '') || re.test(o.topic || '') || re.test(o.writer_name || '')
      );
    }
    return enriched;
  }

  add('GET', '/admin/orders', async (c) => {
    staff(c);
    const q = text(c.query.q, 100);
    const norm = {
      status: ORDER_STATUSES.includes(c.query.status) ? c.query.status : '',
      view: ['overdue', 'due-soon', 'unpaid'].includes(c.query.view) ? c.query.view : '',
      customer: c.query.customer ? String(Number(c.query.customer) || '') : '',
      sort: ['deadline', 'oldest'].includes(c.query.sort) ? c.query.sort : '',
      q,
      page: Math.max(1, Number(c.query.page) || 1),
    };
    const res = await adminCache(
      `orders:${queryHash(norm)}`,
      async () => {
        const list = (await orderList(norm)).map(orderRow);
        return { ...paginate(list, norm.page, 25), statuses: STATUS_LABELS };
      },
      { ttlSec: q ? 45 : 180 }
    );
    const ts = now();
    return {
      ...res,
      items: res.items.map((o) => ({ ...o, overdue: isOverdue(o, ts) })),
    };
  });

  add('GET', '/admin/orders/:id', async (c) => {
    staff(c);
    const code = text(c.params.id, 60);
    const res = await adminCache(`order:${code}`, async () => adminOrder(await orderByCode(code)), { ttlSec: 180 });
    return { ...res, overdue: isOverdue(res) };
  });

  add('PATCH', '/admin/orders/:id', async (c) => {
    const admin = staff(c);
    const order = await orderByCode(c.params.id);
    const changes = [];
    let { status, writer_slug: writerSlug, writer_name: writerName, deadline } = order;
    if (c.body.status !== undefined && c.body.status !== order.status) {
      if (!ORDER_STATUSES.includes(c.body.status)) throw new ApiError('Unknown status.', 400);
      status = c.body.status;
      changes.push(`status ${STATUS_LABELS[order.status]} -> ${STATUS_LABELS[status]}`);
    }
    if (c.body.writer !== undefined) {
      const w = c.body.writer ? await Writer.findOne({ slug: text(c.body.writer, 80) }).lean() : null;
      if (c.body.writer && !w) throw new ApiError('That writer was not found.', 400);
      if ((w?.slug || null) !== order.writer_slug) {
        writerSlug = w?.slug || null;
        writerName = w?.name || null;
        changes.push(`writer ${writerName || 'unassigned'}`);
      }
    }
    if (c.body.deadline !== undefined) {
      const d = new Date(c.body.deadline);
      if (Number.isNaN(d.getTime())) throw new ApiError('The deadline is not a valid date.', 400);
      if (d.toISOString() !== order.deadline) {
        deadline = d.toISOString();
        changes.push(`deadline ${deadline.slice(0, 16).replace('T', ' ')} UTC`);
      }
    }
    if (!changes.length) return adminOrder(order);

    const ts = now();
    await Order.updateOne(
      { id: order.id },
      { $set: { status, writer_slug: writerSlug, writer_name: writerName, deadline, updated_at: ts } }
    );
    if (status !== order.status) {
      await OrderTimeline.create({ id: await nextId('order_timeline'), order_id: order.id, status, at: ts });
      if (STATUS_MESSAGES[status]) await addMessage(order.id, 'support', STATUS_MESSAGES[status], admin.id);
    }
    await audit(admin, 'order.update', 'order', order.code, `Order ${order.code}: ${changes.join(', ')}`);
    invalidateAdminData();

    const customer = await User.findOne({ id: order.user_id }).lean();
    if (status !== order.status && customer?.email && STATUS_MESSAGES[status]) {
      emailCustomer(
        customer.email,
        `Update on order ${order.code}`,
        `Hi ${customer.name},\n\n${STATUS_MESSAGES[status]}\n\nView your order: ${absoluteUrl(`/dashboard/orders/${order.code}`, c.req)}\n\n${config.siteName}`
      );
    }
    return adminOrder(await orderByCode(order.code));
  });

  add('POST', '/admin/orders/:id/mark-paid', async (c) => {
    const admin = staff(c);
    const order = await orderByCode(c.params.id);
    if (order.paid_at) throw new ApiError('This order is already paid.', 400);
    const method = PAYMENT_METHODS.includes(c.body.method) ? c.body.method : 'Other';
    const reference = text(c.body.reference, 120);
    const note = text(c.body.note, 500);
    const amountPaise = inrToPaise(JSON.parse(order.price_json).total);
    const paymentId = await nextId('payments');
    await Payment.create({
      id: paymentId,
      order_id: order.id,
      provider: 'manual',
      reference,
      amount_paise: amountPaise,
      wallet_paise: 0,
      status: 'created',
      method,
      note,
      recorded_by: admin.id,
      created_at: now(),
    });
    await markPaid(order.id, { paymentId });
    await audit(admin, 'order.mark_paid', 'order', order.code, `Order ${order.code} marked paid: INR ${paiseToInr(amountPaise)} by ${method}${reference ? ` (ref ${reference})` : ''}`);
    invalidateAdminData();
    return adminOrder(await orderByCode(order.code));
  });

  add('POST', '/admin/orders/:id/notes', async (c) => {
    const admin = staff(c);
    const order = await orderByCode(c.params.id);
    const note = requireText(c.body.text, 'Please write a note.', 2000);
    await OrderNote.create({
      id: await nextId('order_notes'),
      order_id: order.id,
      author_id: admin.id,
      text: note,
      created_at: now(),
    });
    invalidateAdminData();
    return adminOrder(order);
  });

  add(
    'POST',
    '/admin/orders/:id/files',
    async (c) => {
      const admin = staff(c);
      const order = await orderByCode(c.params.id);
      if (!c.form) throw new ApiError('Please choose at least one file.', 400);
      const saved = await saveUploads(config.dataDir, order.code, c.form);
      for (const f of saved) {
        await OrderFile.create({
          id: await nextId('order_files'),
          public_id: f.publicId,
          order_id: order.id,
          kind: 'deliverable',
          name: f.name,
          size: f.size,
          stored_name: f.storedName,
          gridfs_id: f.gridfsId,
          content_type: f.contentType,
          uploaded_by: admin.id,
          created_at: now(),
        });
      }
      await addMessage(order.id, 'support', `Your finished work has been uploaded (${saved.map((f) => f.name).join(', ')}). Download it from the Files section.`, admin.id);
      await audit(admin, 'order.deliver', 'order', order.code, `Uploaded finished work to ${order.code}: ${saved.map((f) => f.name).join(', ')}`);
      invalidateAdminData();

      const customer = await User.findOne({ id: order.user_id }).lean();
      if (customer?.email) {
        emailCustomer(
          customer.email,
          `Your work for order ${order.code} is ready`,
          `Hi ${customer.name},\n\nYour finished work for order ${order.code} is ready to download:\n${absoluteUrl(`/dashboard/orders/${order.code}`, c.req)}\n\n${config.siteName}`
        );
      }
      return adminOrder(order);
    },
    { upload: true }
  );

  add('DELETE', '/admin/orders/:id/files/:fileId', async (c) => {
    const admin = staff(c);
    const order = await orderByCode(c.params.id);
    const file = await OrderFile.findOne({ order_id: order.id, public_id: c.params.fileId }).lean();
    if (!file) throw new ApiError('File not found.', 404);
    await OrderFile.deleteOne({ id: file.id });
    await deleteStoredFile(config.dataDir, order.code, file);
    await audit(admin, 'order.file_delete', 'order', order.code, `Removed file "${file.name}" from ${order.code}`);
    invalidateAdminData();
    return adminOrder(order);
  });

  add('POST', '/admin/orders/:id/messages', async (c) => {
    const admin = staff(c);
    const order = await orderByCode(c.params.id);
    const message = requireText(c.body.text, 'Please type a message.', 2000);
    await addMessage(order.id, c.body.as === 'writer' ? 'writer' : 'support', message, admin.id);
    invalidateAdminData();
    const customer = await User.findOne({ id: order.user_id }).lean();
    if (customer?.email) {
      emailCustomer(
        customer.email,
        `New message about order ${order.code}`,
        `Hi ${customer.name},\n\nYou have a new message about order ${order.code}:\n\n"${message}"\n\nReply here: ${absoluteUrl(`/dashboard/orders/${order.code}`, c.req)}\n\n${config.siteName}`
      );
    }
    return adminOrder(order);
  });

  /* ---------------------------------------------------------- customers */

  add('GET', '/admin/customers', async (c) => {
    staff(c);
    const q = text(c.query.q, 100);
    const norm = {
      q,
      filter: ['disabled', 'staff'].includes(c.query.filter) ? c.query.filter : '',
      sort: ['name', 'spent', 'orders'].includes(c.query.sort) ? c.query.sort : '',
      page: Math.max(1, Number(c.query.page) || 1),
    };
    return adminCache(
      `customers:${queryHash(norm)}`,
      async () => {
        const filter = {};
        if (q) {
          const re = ciRegex(q);
          const numRe = ciRegex(q.replace(/\D/g, '') || q);
          filter.$or = [{ name: re }, { email: re }, { phone: numRe }];
        }
        if (norm.filter === 'disabled') filter.disabled_at = { $ne: null };

        const rawUsers = await User.find(filter).sort({ id: -1 }).lean();
        let rows = (await enrichCustomers(rawUsers)).map(customerRow);
        if (norm.filter === 'staff') rows = rows.filter((u) => u.role === 'admin');
        if (norm.sort === 'name') rows.sort((a, b) => a.name.localeCompare(b.name));
        else if (norm.sort === 'spent') rows.sort((a, b) => b.spent - a.spent);
        else if (norm.sort === 'orders') rows.sort((a, b) => b.orders - a.orders);

        return paginate(rows, norm.page, 25);
      },
      { ttlSec: q ? 45 : 180 }
    );
  });

  add('GET', '/admin/customers/:id', async (c) => {
    staff(c);
    const id = numId(c.params.id, 'Customer');
    return adminCache(`customer:${id}`, async () => {
      const user = await userById(id);
      const [orderDocs, txDocs, activity] = await Promise.all([
        Order.find({ user_id: user.id }).select('-instructions').sort({ id: -1 }).lean(),
        WalletTransaction.find({ user_id: user.id }).sort({ id: -1 }).limit(100).lean(),
        auditRows({ targetType: 'customer', targetId: user.id, limit: 30 }),
      ]);
      return {
        ...customerRow(user),
        countryCode: user.country_code,
        phoneNumber: user.phone,
        orderList: orderDocs.map((o) => orderRow({ ...o, customer: user.name })),
        transactions: txDocs.map((t) => ({ id: t.id, type: t.type, amount: paiseToInr(t.amount_paise), note: t.note, at: t.created_at })),
        activity,
        canReset: config.mailReady && Boolean(user.email),
      };
    });
  });

  add('PATCH', '/admin/customers/:id', async (c) => {
    const admin = staff(c);
    const user = await userById(c.params.id);
    if (c.body.name !== undefined) {
      const name = requireText(c.body.name, 'Please enter a name.', 100);
      if (name !== user.name) {
        await User.updateOne({ id: user.id }, { $set: { name } });
        invalidateUserCache(user.id);
        await audit(admin, 'customer.update', 'customer', user.id, `Renamed ${user.name} to ${name}`);
      }
    }
    if (c.body.disabled !== undefined) {
      const disable = Boolean(c.body.disabled);
      if (disable && user.id === admin.id) throw new ApiError('You cannot disable your own account.', 400);
      if (disable && isVerifiedOwner(user)) throw new ApiError('Owners (ADMIN_EMAILS) cannot be disabled here.', 400);
      if (disable !== Boolean(user.disabled_at)) {
        await User.updateOne({ id: user.id }, { $set: { disabled_at: disable ? now() : null } });
        if (disable) await Session.deleteMany({ user_id: user.id });
        invalidateUserCache(user.id, { revokeAll: disable });
        await audit(admin, disable ? 'customer.disable' : 'customer.enable', 'customer', user.id, `${disable ? 'Disabled' : 'Re-enabled'} account ${user.email || user.name}`);
      }
    }
    invalidateAdminData();
    return customerRow(await userById(user.id));
  });

  add('POST', '/admin/customers/:id/wallet', async (c) => {
    const admin = staff(c);
    const user = await userById(c.params.id);
    const type = c.body.type === 'debit' ? 'debit' : 'credit';
    const amount = Math.round(Number(c.body.amount) * 100);
    if (!(amount > 0 && amount <= 10_000_000)) throw new ApiError('Enter an amount between INR 0.01 and INR 100,000.', 400);
    if (type === 'debit' && amount > user.wallet_paise) throw new ApiError('That is more than the wallet balance.', 400);
    const note = requireText(c.body.note, 'Please add a note (the customer sees it).', 200);
    await User.updateOne({ id: user.id }, { $inc: { wallet_paise: type === 'credit' ? amount : -amount } });
    invalidateUserCache(user.id);
    await WalletTransaction.create({
      id: await nextId('wallet_transactions'),
      user_id: user.id,
      type,
      amount_paise: amount,
      note,
      created_at: now(),
    });
    await audit(admin, 'customer.wallet', 'customer', user.id, `Wallet ${type} INR ${paiseToInr(amount)} for ${user.email || user.name}: ${note}`);
    invalidateAdminData();
    return customerRow(await userById(user.id));
  });

  add('POST', '/admin/customers/:id/password-reset', async (c) => {
    const admin = staff(c);
    const user = await userById(c.params.id);
    if (!config.mailReady) throw new ApiError('Email is not set up, so a reset link cannot be sent.', 503);
    if (!user.email) throw new ApiError('This account has no email address.', 400);
    const token = crypto.randomBytes(32).toString('base64url');
    await PasswordReset.create({ token_hash: sha256(token), user_id: user.id, expires_at: isoIn(HOUR) });
    await sendEmail({
      to: user.email,
      subject: `Reset your ${config.siteName} password`,
      text: `Hi ${user.name},\n\nOur support team sent you this link to choose a new password (it works for 1 hour):\n${absoluteUrl(`/reset-password?token=${token}`, c.req)}\n\n${config.siteName}`,
    });
    await audit(admin, 'customer.password_reset', 'customer', user.id, `Sent a password reset link to ${user.email}`);
    invalidateAdminData();
    return { message: `A reset link was emailed to ${user.email}.` };
  });

  /* -------------------------------------------------------------- staff */

  add('GET', '/admin/staff', async (c) => {
    staff(c);
    return adminCache(
      'staff',
      async () => {
        const allUsers = await enrichCustomers(await User.find({}).lean());
        const members = allUsers
          .filter((u) => effectiveRole(u) === 'admin')
          .sort((a, b) => a.name.localeCompare(b.name))
          .map(customerRow);
        const confirmed = new Set(members.filter((m) => m.owner).map((m) => m.email.toLowerCase()));
        const registeredEmails = new Set(allUsers.map((u) => (u.email || '').toLowerCase()).filter(Boolean));
        const pendingOwners = config.adminEmails
          .filter((e) => !confirmed.has(e))
          .map((email) => ({ email, owner: true, pending: true, registered: registeredEmails.has(email) }));
        return { members, pendingOwners };
      },
      { l1Ms: 20_000, staleMs: 60_000, ttlSec: 300 }
    );
  });

  add('POST', '/admin/staff', async (c) => {
    const admin = staff(c);
    const email = normEmail(c.body.email);
    if (!isEmail(email)) throw new ApiError('Please enter a valid email address.', 400);
    const user = await User.findOne({ email }).lean();
    if (!user) throw new ApiError('There is no account with this email yet. Ask them to register on the website first.', 404);
    if (effectiveRole(user) === 'admin') throw new ApiError('This account already has staff access.', 400);
    await User.updateOne({ id: user.id }, { $set: { role: 'admin' } });
    invalidateUserCache(user.id);
    await audit(admin, 'staff.add', 'customer', user.id, `Gave staff access to ${email}`);
    invalidateAdminData();
    return { ok: true };
  });

  add('DELETE', '/admin/staff/:id', async (c) => {
    const admin = staff(c);
    const user = await userById(c.params.id);
    if (user.id === admin.id) throw new ApiError('You cannot remove your own staff access.', 400);
    if (isVerifiedOwner(user)) throw new ApiError('Owners are set in ADMIN_EMAILS on the server and cannot be removed here.', 400);
    await User.updateOne({ id: user.id }, { $set: { role: 'customer' } });
    await Session.deleteMany({ user_id: user.id });
    invalidateUserCache(user.id, { revokeAll: true });
    await audit(admin, 'staff.remove', 'customer', user.id, `Removed staff access from ${user.email || user.name}`);
    invalidateAdminData();
    return { ok: true };
  });

  /* ----------------------------------------------------------- payments */

  async function enrichedPayments(filter = {}) {
    const payments = await Payment.find(filter).sort({ id: -1 }).lean();
    if (!payments.length) return [];
    const orderIds = [...new Set(payments.map((p) => p.order_id))];
    const orders = await Order.find({ id: { $in: orderIds } }).lean();
    const orderMap = new Map(orders.map((o) => [o.id, o]));
    const userIds = [
      ...new Set([
        ...orders.map((o) => o.user_id),
        ...payments.map((p) => p.recorded_by).filter(Boolean),
      ]),
    ];
    const users = userIds.length ? await User.find({ id: { $in: userIds } }).lean() : [];
    const userMap = new Map(users.map((u) => [u.id, u.name]));
    return payments.map((p) => {
      const order = orderMap.get(p.order_id);
      return {
        ...p,
        code: order?.code || '',
        customer: order ? userMap.get(order.user_id) || '' : '',
        recorded_by_name: (p.recorded_by && userMap.get(p.recorded_by)) || '',
      };
    });
  }

  add('GET', '/admin/payments', async (c) => {
    staff(c);
    const norm = {
      status: ['created', 'paid', 'failed'].includes(c.query.status) ? c.query.status : '',
      provider: ['stripe', 'razorpay', 'manual'].includes(c.query.provider) ? c.query.provider : '',
      page: Math.max(1, Number(c.query.page) || 1),
    };
    return adminCache(`payments:${queryHash(norm)}`, async () => {
      const filter = {};
      if (norm.status) filter.status = norm.status;
      if (norm.provider) filter.provider = norm.provider;

      const rows = (await enrichedPayments(filter)).map((p) => ({
        id: p.id,
        order: p.code,
        customer: p.customer,
        provider: p.provider,
        method: p.method,
        reference: p.reference || '',
        amount: paiseToInr(p.amount_paise),
        wallet: paiseToInr(p.wallet_paise),
        status: p.status,
        recordedBy: p.recorded_by_name,
        createdAt: p.created_at,
        paidAt: p.paid_at,
      }));
      const paidTotal = rows.filter((p) => p.status === 'paid').reduce((s, p) => s + p.amount, 0);
      return { ...paginate(rows, norm.page, 30), paidTotal: Math.round(paidTotal * 100) / 100 };
    });
  });

  /* -------------------------------------------------------------- inbox */

  add('GET', '/admin/inbox', async (c) => {
    staff(c);
    const q = text(c.query.q, 100);
    const norm = {
      status: ['new', 'handled'].includes(c.query.status) ? c.query.status : '',
      type: text(c.query.type, 20),
      q,
      page: Math.max(1, Number(c.query.page) || 1),
    };
    return adminCache(
      `inbox:${queryHash(norm)}`,
      async () => {
        const filter = {};
        if (norm.status) filter.status = norm.status;
        if (norm.type) filter.type = norm.type;
        if (q) {
          const re = ciRegex(q);
          filter.$or = [{ name: re }, { email: re }, { phone: re }, { message: re }];
        }
        const rows = await Lead.find(filter).sort({ id: -1 }).lean();
        return paginate(
          rows.map((l) => ({
            id: l.id,
            type: l.type,
            name: l.name,
            email: l.email,
            phone: l.phone ? `${l.country_code} ${l.phone}` : '',
            subject: l.subject,
            message: l.message,
            details: JSON.parse(l.details_json),
            notes: l.notes,
            status: l.status,
            at: l.created_at,
          })),
          norm.page,
          30
        );
      },
      { ttlSec: q ? 45 : 180 }
    );
  });

  add('PATCH', '/admin/inbox/:id', async (c) => {
    const admin = staff(c);
    const lead = await Lead.findOne({ id: numId(c.params.id, 'Request') }).lean();
    if (!lead) throw new ApiError('Request not found.', 404);
    const status = c.body.status === undefined ? lead.status : c.body.status === 'handled' ? 'handled' : 'new';
    const notes = c.body.notes === undefined ? lead.notes : text(c.body.notes, 2000);
    await Lead.updateOne({ id: lead.id }, { $set: { status, notes } });
    if (status !== lead.status) await audit(admin, 'lead.status', 'lead', lead.id, `Marked ${lead.type} request from ${lead.name || lead.email || lead.phone} as ${status}`);
    invalidateAdminData();
    return { id: lead.id, status, notes };
  });

  add('DELETE', '/admin/inbox/:id', async (c) => {
    const admin = staff(c);
    const lead = await Lead.findOne({ id: numId(c.params.id, 'Request') }).lean();
    if (!lead) throw new ApiError('Request not found.', 404);
    await Lead.deleteOne({ id: lead.id });
    await audit(admin, 'lead.delete', 'lead', lead.id, `Deleted ${lead.type} request from ${lead.name || lead.email || lead.phone}`);
    invalidateAdminData();
    return { ok: true };
  });

  /* ------------------------------------------------------------ reviews */

  add('GET', '/admin/reviews', async (c) => {
    staff(c);
    const norm = {
      status: ['pending', 'approved', 'rejected'].includes(c.query.status) ? c.query.status : 'pending',
      page: Math.max(1, Number(c.query.page) || 1),
    };
    return adminCache(`reviews:${queryHash(norm)}`, async () => {
      const [agg, list] = await Promise.all([
        Review.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
        Review.find({ status: norm.status }).sort({ id: -1 }).lean(),
      ]);
      const counts = Object.fromEntries(agg.map((r) => [r._id, r.n]));
      const rows = list.map((r) => ({
        id: r.id,
        name: r.name,
        rating: r.rating,
        text: r.text,
        location: r.location,
        status: r.status,
        date: r.created_at.slice(0, 10),
      }));
      return { ...paginate(rows, norm.page, 30), counts };
    });
  });

  add('PATCH', '/admin/reviews/:id', async (c) => {
    const admin = staff(c);
    const review = await Review.findOne({ id: numId(c.params.id, 'Review') }).lean();
    if (!review) throw new ApiError('Review not found.', 404);
    const status = ['approved', 'rejected', 'pending'].includes(c.body.status) ? c.body.status : 'pending';
    await Review.updateOne({ id: review.id }, { $set: { status } });
    await audit(admin, 'review.status', 'review', review.id, `${status === 'approved' ? 'Published' : status === 'rejected' ? 'Rejected' : 'Moved back'} review by ${review.name}`);
    invalidateAdminData();
    publicChanged();
    return { id: review.id, status };
  });

  add('DELETE', '/admin/reviews/:id', async (c) => {
    const admin = staff(c);
    const review = await Review.findOne({ id: numId(c.params.id, 'Review') }).lean();
    if (!review) throw new ApiError('Review not found.', 404);
    await Review.deleteOne({ id: review.id });
    await audit(admin, 'review.delete', 'review', review.id, `Deleted review by ${review.name}`);
    invalidateAdminData();
    publicChanged();
    return { ok: true };
  });

  /* ------------------------------------------------------------ coupons */

  add('GET', '/admin/coupons', async (c) => {
    staff(c);
    return adminCache(
      'coupons',
      async () => {
        const rows = await Coupon.find({}).sort({ sort: 1, id: 1 }).lean();
        return { items: rows.map(couponJson), audiences: AUDIENCES };
      },
      { l1Ms: 20_000, staleMs: 60_000, ttlSec: 300 }
    );
  });

  add('POST', '/admin/coupons', async (c) => {
    const admin = staff(c);
    const v = couponInput(c.body);
    if (await Coupon.findOne({ code: v.code }).select('id').lean()) throw new ApiError(`The code ${v.code} already exists.`, 409);
    const id = await nextId('coupons');
    const created = await Coupon.create({
      id,
      code: v.code,
      title: v.title,
      percent: v.percent,
      description: v.description,
      terms: v.terms,
      audience: v.audience,
      active: v.active,
      show_on_site: v.showOnSite,
      max_uses: v.maxUses,
      expires_at: v.expiresAt,
      sort: v.sort,
      created_at: now(),
      updated_at: now(),
    });
    await audit(admin, 'coupon.create', 'coupon', id, `Created coupon ${v.code} (${v.percent}% off)`);
    invalidateCouponCache(v.code);
    invalidateAdminData();
    publicChanged();
    return couponJson(created.toObject());
  });

  add('PATCH', '/admin/coupons/:id', async (c) => {
    const admin = staff(c);
    const existing = await Coupon.findOne({ id: numId(c.params.id, 'Coupon') }).lean();
    if (!existing) throw new ApiError('Coupon not found.', 404);
    const v = couponInput(c.body, existing);
    const clash = await Coupon.findOne({ code: v.code, id: { $ne: existing.id } }).select('id').lean();
    if (clash) throw new ApiError(`The code ${v.code} already exists.`, 409);
    const updated = await Coupon.findOneAndUpdate(
      { id: existing.id },
      {
        $set: {
          code: v.code,
          title: v.title,
          percent: v.percent,
          description: v.description,
          terms: v.terms,
          audience: v.audience,
          active: v.active,
          show_on_site: v.showOnSite,
          max_uses: v.maxUses,
          expires_at: v.expiresAt,
          sort: v.sort,
          updated_at: now(),
        },
      },
      { returnDocument: 'after' }
    ).lean();
    await audit(admin, 'coupon.update', 'coupon', existing.id, `Updated coupon ${v.code}${v.active ? '' : ' (switched off)'}`);
    invalidateCouponCache(existing.code);
    if (v.code !== existing.code) invalidateCouponCache(v.code);
    invalidateAdminData();
    publicChanged();
    return couponJson(updated);
  });

  add('DELETE', '/admin/coupons/:id', async (c) => {
    const admin = staff(c);
    const existing = await Coupon.findOne({ id: numId(c.params.id, 'Coupon') }).lean();
    if (!existing) throw new ApiError('Coupon not found.', 404);
    await Coupon.deleteOne({ id: existing.id });
    await audit(admin, 'coupon.delete', 'coupon', existing.id, `Deleted coupon ${existing.code}`);
    invalidateCouponCache(existing.code);
    invalidateAdminData();
    publicChanged();
    return { ok: true };
  });

  /* ------------------------------------------------------------ writers */

  add('GET', '/admin/writers', async (c) => {
    staff(c);
    return adminCache(
      'writers',
      async () => {
        const [agg, writers] = await Promise.all([
          Order.aggregate([{ $match: { writer_slug: { $ne: null } } }, { $group: { _id: '$writer_slug', n: { $sum: 1 } } }]),
          Writer.find({}).sort({ sort: 1, id: 1 }).lean(),
        ]);
        const assigned = Object.fromEntries(agg.map((r) => [r._id, r.n]));
        return { items: writers.map((w) => ({ ...writerJson(w), assignedOrders: assigned[w.slug] || 0 })) };
      },
      { l1Ms: 20_000, staleMs: 60_000, ttlSec: 300 }
    );
  });

  add('POST', '/admin/writers', async (c) => {
    const admin = staff(c);
    const v = writerInput(c.body);
    if (await Writer.findOne({ slug: v.slug }).select('id').lean()) throw new ApiError(`A writer profile at /writers/${v.slug} already exists.`, 409);
    const id = await nextId('writers');
    const created = await Writer.create({
      id,
      slug: v.slug,
      name: v.name,
      subject: v.subject,
      subjects_json: v.subjects,
      degree: v.degree,
      university: v.university,
      bio: v.bio,
      rating: v.rating,
      orders_count: v.orders,
      experience: v.experience,
      success_rate: v.successRate,
      response_time: v.responseTime,
      joined: v.joined,
      active: v.active,
      featured: v.featured,
      sort: v.sort,
      created_at: now(),
      updated_at: now(),
    });
    await audit(admin, 'writer.create', 'writer', id, `Added writer ${v.name}`);
    invalidateAdminData();
    publicChanged();
    return writerJson(created.toObject());
  });

  add('PATCH', '/admin/writers/:id', async (c) => {
    const admin = staff(c);
    const existing = await Writer.findOne({ id: numId(c.params.id, 'Writer') }).lean();
    if (!existing) throw new ApiError('Writer not found.', 404);
    const v = writerInput(c.body, existing);
    if (await Writer.findOne({ slug: v.slug, id: { $ne: existing.id } }).select('id').lean()) {
      throw new ApiError(`A writer profile at /writers/${v.slug} already exists.`, 409);
    }
    const updated = await Writer.findOneAndUpdate(
      { id: existing.id },
      {
        $set: {
          slug: v.slug,
          name: v.name,
          subject: v.subject,
          subjects_json: v.subjects,
          degree: v.degree,
          university: v.university,
          bio: v.bio,
          rating: v.rating,
          orders_count: v.orders,
          experience: v.experience,
          success_rate: v.successRate,
          response_time: v.responseTime,
          joined: v.joined,
          active: v.active,
          featured: v.featured,
          sort: v.sort,
          updated_at: now(),
        },
      },
      { returnDocument: 'after' }
    ).lean();
    if (v.slug !== existing.slug || v.name !== existing.name) {
      await Order.updateMany({ writer_slug: existing.slug }, { $set: { writer_slug: v.slug, writer_name: v.name } });
    }
    await audit(admin, 'writer.update', 'writer', existing.id, `Updated writer ${v.name}${v.active ? '' : ' (hidden from the site)'}`);
    invalidateAdminData();
    publicChanged();
    return writerJson(updated);
  });

  add('DELETE', '/admin/writers/:id', async (c) => {
    const admin = staff(c);
    const existing = await Writer.findOne({ id: numId(c.params.id, 'Writer') }).lean();
    if (!existing) throw new ApiError('Writer not found.', 404);
    const n = await Order.countDocuments({ writer_slug: existing.slug });
    if (n) throw new ApiError(`${existing.name} is assigned to ${n} order(s). Hide the profile instead of deleting it.`, 409);
    await Writer.deleteOne({ id: existing.id });
    await audit(admin, 'writer.delete', 'writer', existing.id, `Deleted writer ${existing.name}`);
    invalidateAdminData();
    publicChanged();
    return { ok: true };
  });

  /* ------------------------------------------------- activity, settings */

  add('GET', '/admin/activity', async (c) => {
    staff(c);
    const page = Math.max(1, Number(c.query.page) || 1);
    return adminCache(
      `activity:${page}`,
      async () => {
        const total = await AuditLog.countDocuments({});
        const pages = Math.max(1, Math.ceil(total / 50));
        const items = await auditRows({ limit: 50, offset: (Math.min(page, pages) - 1) * 50 });
        return { items, total, page: Math.min(page, pages), pages };
      },
      { l1Ms: 10_000, staleMs: 25_000, ttlSec: 90 }
    );
  });

  function dirSize(dir) {
    let size = 0;
    if (!fs.existsSync(dir)) return 0;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, entry.name);
      size += entry.isDirectory() ? dirSize(p) : fs.statSync(p).size;
    }
    return size;
  }

  add('GET', '/admin/settings', async (c) => {
    staff(c);
    const statsData = await adminCache(
      'settings:stats',
      async () => {
        let dbSize = 0;
        try {
          const stats = await mongoose.connection.db.stats();
          dbSize = stats?.dataSize || stats?.storageSize || 0;
        } catch {
          dbSize = 0;
        }
        const [accounts, orders, files, writers, coupons, gridfsBytes] = await Promise.all([
          User.countDocuments({}),
          Order.countDocuments({}),
          OrderFile.countDocuments({}),
          Writer.countDocuments({}),
          Coupon.countDocuments({}),
          gridfsUploadsBytes(),
        ]);
        return {
          database: dbSize,
          uploads: Math.max(gridfsBytes, dirSize(path.join(config.dataDir, 'uploads'))),
          counts: { accounts, orders, files, writers, coupons },
        };
      },
      { l1Ms: 20_000, staleMs: 60_000, ttlSec: 300 }
    );
    return {
      siteName: config.siteName,
      publicUrl: config.publicUrl || '(not set)',
      payments: config.payments,
      mail: { ready: config.mailReady, from: config.mail.from },
      sms: { ready: config.smsReady, from: config.sms.from },
      staffEmail: config.staffEmail,
      owners: config.adminEmails,
      storage: {
        dataDir: config.dataDir,
        database: statsData.database,
        uploads: statsData.uploads,
      },
      counts: statsData.counts,
      runtime: { node: process.version, uptimeSeconds: Math.round(process.uptime()), mode: config.isProd ? 'production' : 'development' },
    };
  });

  add('POST', '/admin/settings/test-email', async (c) => {
    const admin = staff(c);
    if (!config.mailReady) throw new ApiError('Email is not set up: add RESEND_API_KEY and MAIL_FROM on the server.', 503);
    if (!admin.email) throw new ApiError('Your account has no email address.', 400);
    await sendEmail({
      to: admin.email,
      subject: `${config.siteName}: test email`,
      text: `This is a test email from the staff panel.\n\nIf you can read this, email is working.\n\n${config.siteName}`,
    });
    await audit(admin, 'settings.test_email', 'settings', 'mail', `Sent a test email to ${admin.email}`);
    invalidateAdminData();
    return { message: `Test email sent to ${admin.email}.` };
  });

  /* ------------------------------------------------------------ exports */

  add('GET', '/admin/export/:kind', async (c) => {
    const admin = staff(c);
    const stamp = now().slice(0, 10);
    let csv;
    if (c.params.kind === 'orders.csv') {
      const rows = (await orderList({})).map(orderRow);
      csv = toCsv(rows, [
        ['id', 'Order'],
        ['createdAt', 'Created'],
        ['status', 'Status'],
        ['service', 'Service'],
        ['subject', 'Subject'],
        ['pages', 'Pages'],
        ['deadline', 'Deadline'],
        ['total', 'Total (INR)'],
        ['paidAt', 'Paid at'],
        ['customer', 'Customer'],
        ['customerEmail', 'Email'],
        ['writer', 'Writer'],
      ]);
    } else if (c.params.kind === 'customers.csv') {
      const users = await enrichCustomers(await User.find({}).sort({ id: 1 }).lean());
      const rows = users.map(customerRow);
      csv = toCsv(rows, [
        ['id', 'ID'],
        ['name', 'Name'],
        ['email', 'Email'],
        ['phone', 'Phone'],
        ['orders', 'Orders'],
        ['spent', 'Paid (INR)'],
        ['wallet', 'Wallet (INR)'],
        ['role', 'Role'],
        [(u) => (u.disabled ? 'yes' : 'no'), 'Disabled'],
        ['createdAt', 'Joined'],
        ['lastLoginAt', 'Last login'],
      ]);
    } else if (c.params.kind === 'leads.csv') {
      const rows = await Lead.find({}).sort({ id: -1 }).lean();
      csv = toCsv(rows, [
        ['created_at', 'Received'],
        ['type', 'Type'],
        ['status', 'Status'],
        ['name', 'Name'],
        ['email', 'Email'],
        [(l) => (l.phone ? `${l.country_code} ${l.phone}` : ''), 'Phone'],
        ['subject', 'Subject'],
        ['message', 'Message'],
        ['notes', 'Staff notes'],
      ]);
    } else if (c.params.kind === 'payments.csv') {
      const rows = await enrichedPayments({});
      csv = toCsv(rows, [
        ['created_at', 'Created'],
        ['code', 'Order'],
        ['provider', 'Provider'],
        ['method', 'Method'],
        ['reference', 'Reference'],
        [(p) => paiseToInr(p.amount_paise), 'Amount (INR)'],
        [(p) => paiseToInr(p.wallet_paise), 'Wallet (INR)'],
        ['status', 'Status'],
        ['paid_at', 'Paid at'],
      ]);
    } else throw new ApiError('Unknown export.', 404);
    await audit(admin, 'export', 'export', c.params.kind, `Downloaded ${c.params.kind}`);
    invalidateCacheKeys([`adm:activity:1:v${getAdminVersion()}`]);
    const body = Buffer.from(csv, 'utf8');
    return sendDownload(c.res, body, `${c.params.kind.replace('.csv', '')}-${stamp}.csv`, body.length, 'text/csv; charset=utf-8');
  });
}
