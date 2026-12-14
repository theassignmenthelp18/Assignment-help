// Staff panel API calls (server/admin.js). Uses the same secure client as the website:
// the login cookie is sent automatically and every change carries the site's CSRF header.
import { request } from '../api/client.js';

const enc = encodeURIComponent;
const get = (path, query, opts) => request('GET', path, { query, ...opts });
const post = (path, body, opts) => request('POST', path, { body: body ?? {}, ...opts });
const patch = (path, body, opts) => request('PATCH', path, { body, ...opts });
const del = (path, opts) => request('DELETE', path, opts);
const upload = (path, files) => {
  const form = new FormData();
  files.forEach((file) => form.append('files', file));
  return request('POST', path, { body: form });
};

export const adminApi = {
  // session
  me: (opts) => get('/auth/me', null, opts),
  login: (data) => post('/auth/login', data),
  logout: () => post('/auth/logout'),

  // overview
  badges: (opts) => get('/admin/badges', null, opts),
  summary: (days, opts) => get('/admin/summary', { days }, opts),

  // orders
  orders: (query, opts) => get('/admin/orders', query, opts),
  order: (id, opts) => get(`/admin/orders/${enc(id)}`, null, opts),
  updateOrder: (id, data) => patch(`/admin/orders/${enc(id)}`, data),
  markPaid: (id, data) => post(`/admin/orders/${enc(id)}/mark-paid`, data),
  addNote: (id, text) => post(`/admin/orders/${enc(id)}/notes`, { text }),
  uploadDeliverables: (id, files) => upload(`/admin/orders/${enc(id)}/files`, files),
  deleteFile: (id, fileId) => del(`/admin/orders/${enc(id)}/files/${enc(fileId)}`),
  sendMessage: (id, data) => post(`/admin/orders/${enc(id)}/messages`, data),
  fileUrl: (id, fileId) => `/api/orders/${enc(id)}/files/${enc(fileId)}/download`,

  // customers and staff
  customers: (query, opts) => get('/admin/customers', query, opts),
  customer: (id, opts) => get(`/admin/customers/${enc(id)}`, null, opts),
  updateCustomer: (id, data) => patch(`/admin/customers/${enc(id)}`, data),
  adjustWallet: (id, data) => post(`/admin/customers/${enc(id)}/wallet`, data),
  sendPasswordReset: (id) => post(`/admin/customers/${enc(id)}/password-reset`),
  staff: (opts) => get('/admin/staff', null, opts),
  addStaff: (email) => post('/admin/staff', { email }),
  removeStaff: (id) => del(`/admin/staff/${enc(id)}`),

  // money and messages
  payments: (query, opts) => get('/admin/payments', query, opts),
  inbox: (query, opts) => get('/admin/inbox', query, opts),
  updateLead: (id, data) => patch(`/admin/inbox/${enc(id)}`, data),
  deleteLead: (id) => del(`/admin/inbox/${enc(id)}`),
  reviews: (query, opts) => get('/admin/reviews', query, opts),
  updateReview: (id, status) => patch(`/admin/reviews/${enc(id)}`, { status }),
  deleteReview: (id) => del(`/admin/reviews/${enc(id)}`),

  // site content
  coupons: (opts) => get('/admin/coupons', null, opts),
  createCoupon: (data) => post('/admin/coupons', data),
  updateCoupon: (id, data) => patch(`/admin/coupons/${enc(id)}`, data),
  deleteCoupon: (id) => del(`/admin/coupons/${enc(id)}`),
  writers: (opts) => get('/admin/writers', null, opts),
  createWriter: (data) => post('/admin/writers', data),
  updateWriter: (id, data) => patch(`/admin/writers/${enc(id)}`, data),
  deleteWriter: (id) => del(`/admin/writers/${enc(id)}`),
  subjects: (opts) => get('/subjects', null, opts),

  // system
  activity: (query, opts) => get('/admin/activity', query, opts),
  settings: (opts) => get('/admin/settings', null, opts),
  testEmail: () => post('/admin/settings/test-email'),
  exportUrl: (kind) => `/api/admin/export/${kind}.csv`,
};
