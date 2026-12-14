import { request } from './client.js';
import { isPeeking } from '../lib/ssr.js';

/*
 * API contract: every backend endpoint the frontend uses.
 * Paths are relative to VITE_API_BASE_URL. "Original:" names the endpoint on
 * instantassignmenthelp.com that each one replaces.
 *
 * All requests/responses are JSON, except file uploads (multipart/form-data).
 * Auth: "Authorization: Bearer <token>" (token from login/register/verify-otp).
 * Errors: non-2xx status with { "message": "..." }.
 */

const get = (path, query, opts) => request('GET', path, { query, ...opts });
const post = (path, body, opts) => request('POST', path, { body, ...opts });
const patch = (path, body, opts) => request('PATCH', path, { body, ...opts });

// Static lists are fetched once per page. (Not while peeking or server rendering:
// the server records every request it makes into the page's data snapshot.)
const cache = new Map();
const cached = (key, load) => {
  if (isPeeking() || import.meta.env.SSR) return load();
  if (!cache.has(key)) cache.set(key, load().catch((error) => (cache.delete(key), Promise.reject(error))));
  return cache.get(key);
};

export const api = {
  meta: {
    // GET /config -> which optional services are switched on (payments, SMS codes, email resets)
    config: () => cached('config', () => get('/config')),
    // GET /countries -> [{ iso, name, dial }]                      Original: countryArray.php
    countries: () => cached('countries', () => get('/countries')),
    // GET /captcha -> { token, question }                          Original: Contact.generateCaptcha
    captcha: (opts) => get('/captcha', null, { ...opts, ssr: false }), // single-use: never baked into a page
  },

  pricing: {
    // GET /services -> [{ label }]                                 Original: service-json.json
    services: () => cached('services', () => get('/services')),
    // GET /subjects -> [string]                                    Original: api/get_subjects
    subjects: () => cached('subjects', () => get('/subjects')),
    // GET /urgencies -> [{ label, hours }]                         Original: api/get_urgency
    urgencies: () => cached('urgencies', () => get('/urgencies')),
    // GET /levels -> [{ label }]
    levels: () => cached('levels', () => get('/levels')),
    // POST /price/calculate { service, subject, level, pages, urgency, coupon? } -> quote
    //                                                              Original: api/price_calculateNew
    calculate: (data, opts) => post('/price/calculate', data, opts),
    // GET /price/table -> { levels, urgencies, rows }
    table: (opts) => get('/price/table', null, opts),
  },

  coupons: {
    // POST /coupons/validate { code } -> { code, percent, description }     Original: order?code=
    validate: (code, opts) => post('/coupons/validate', { code }, opts),
  },

  auth: {
    // POST /auth/check-email { email } -> { exists }               Original: login popup "emailcheck"
    checkEmail: (email, opts) => post('/auth/check-email', { email }, opts),
    // POST /auth/login { email, password } -> { user }  (sets the httpOnly session cookie)
    login: (data, opts) => post('/auth/login', data, opts),
    // POST /auth/register { name, email, countryCode, phone, password } -> { user }
    register: (data, opts) => post('/auth/register', data, opts),
    // POST /auth/otp/send { countryCode, phone } -> { sent: true }
    sendOtp: (data, opts) => post('/auth/otp/send', data, opts),
    // POST /auth/otp/verify { countryCode, phone, code } -> { user }
    verifyOtp: (data, opts) => post('/auth/otp/verify', data, opts),
    // POST /auth/forgot-password { email } -> { message }
    forgotPassword: (email, opts) => post('/auth/forgot-password', { email }, opts),
    // POST /auth/reset-password { token, password } -> { message }
    resetPassword: (data, opts) => post('/auth/reset-password', data, opts),
    // POST /auth/change-password { currentPassword, newPassword } -> { message }
    changePassword: (data, opts) => post('/auth/change-password', data, opts),
    // GET /auth/me -> user
    me: (opts) => get('/auth/me', null, opts),
    // POST /auth/logout
    logout: (opts) => post('/auth/logout', {}, opts),
  },

  users: {
    // PATCH /users/me { name, countryCode, phone } -> user         Original: users/update
    update: (data, opts) => patch('/users/me', data, opts),
    // POST /users/me/phone { countryCode, phone } -> { sent, to }  (texts a code)   Original: Users/updatePhone
    sendPhoneCode: (data, opts) => post('/users/me/phone', data, opts),
    // POST /users/me/phone/verify { countryCode, phone, code } -> { user, bonus }   Original: number_update
    verifyPhone: (data, opts) => post('/users/me/phone/verify', data, opts),
  },

  orders: {
    // POST /orders { service, subject, level, pages, urgency, topic, instructions, writer?, coupon? } -> order
    //                                                              Original: customerpanel /order form
    create: (data, opts) => post('/orders', data, opts),
    // GET /orders?status= -> [order]
    list: (query, opts) => get('/orders', query, opts),
    // GET /orders/:id -> order
    get: (id, opts) => get(`/orders/${encodeURIComponent(id)}`, null, opts),
    // POST /orders/:id/files (multipart "files") -> order
    uploadFiles: (id, files, opts) => {
      const form = new FormData();
      files.forEach((file) => form.append('files', file));
      return post(`/orders/${encodeURIComponent(id)}/files`, form, opts);
    },
    // GET /orders/:id/files/:fileId -> { url }
    fileUrl: (id, fileId, opts) => get(`/orders/${encodeURIComponent(id)}/files/${encodeURIComponent(fileId)}`, null, opts),
    // POST /orders/:id/messages { text } -> order
    sendMessage: (id, text, opts) => post(`/orders/${encodeURIComponent(id)}/messages`, { text }, opts),
  },

  payments: {
    // POST /orders/:id/pay { useWallet } -> { status: "paid" } or { redirectUrl } or { razorpayCheckout } or { demoRazorpay }
    checkout: (id, data, opts) => post(`/orders/${encodeURIComponent(id)}/pay`, data, opts),
    verifyRazorpay: (id, data, opts) => post(`/orders/${encodeURIComponent(id)}/pay/razorpay-verify`, data, opts),
    confirmDemo: (id, data, opts) => post(`/orders/${encodeURIComponent(id)}/pay/demo-confirm`, data, opts),
  },

  wallet: {
    // GET /wallet -> { balance, currency, transactions }
    get: (opts) => get('/wallet', null, opts),
  },

  leads: {
    // POST /leads/callback { name, countryCode, phone, captchaToken, captchaAnswer }   Original: Lead/saveRcb
    callback: (data, opts) => post('/leads/callback', data, opts),
    // POST /leads/click-to-call { countryCode, phone }             Original: twilio/clickToCall
    clickToCall: (data, opts) => post('/leads/click-to-call', data, opts),
    // POST /leads/whatsapp { countryCode, phone, message }         Original: lead/saveWpLead
    whatsapp: (data, opts) => post('/leads/whatsapp', data, opts),
    // POST /leads/offer { name, countryCode, phone, whatsappOptIn }  Original: offer popup register
    offer: (data, opts) => post('/leads/offer', data, opts),
  },

  contact: {
    // POST /contact { name, email, phone, subject, message, captchaToken, captchaAnswer }
    send: (data, opts) => post('/contact', data, opts),
  },

  writers: {
    // GET /writers?q=&subject=&minRating=&sort=&page= -> { items, total, page, pages }   Original: writer_data_filter
    list: (query, opts) => get('/writers', query, opts),
    // GET /writers/:slug -> writer
    get: (slug, opts) => get(`/writers/${encodeURIComponent(slug)}`, null, opts),
    // POST /writers/:slug/hire { service, details } -> { message }
    hire: (slug, data, opts) => post(`/writers/${encodeURIComponent(slug)}/hire`, data, opts),
  },

  samples: {
    // GET /samples?q=&type=&subject=&page= -> { items, total, page, pages }
    list: (query, opts) => get('/samples', query, opts),
    // GET /samples/:slug -> sample
    get: (slug, opts) => get(`/samples/${encodeURIComponent(slug)}`, null, opts),
    // GET /samples/:slug/download -> { url }   (requires login)
    download: (slug, opts) => get(`/samples/${encodeURIComponent(slug)}/download`, null, opts),
  },

  answers: {
    // GET /answers?q=&subject=&page= -> { items, total, page, pages }
    list: (query, opts) => get('/answers', query, opts),
    // GET /answers/:slug -> answer
    get: (slug, opts) => get(`/answers/${encodeURIComponent(slug)}`, null, opts),
  },

  blogs: {
    // GET /blogs?q=&category=&page= -> { items, total, page, pages, categories }
    list: (query, opts) => get('/blogs', query, opts),
    // GET /blogs/:path  (path may contain a category, e.g. essay-writing/my-post) -> post
    get: (path, opts) => get(`/blogs/${path.split('/').map(encodeURIComponent).join('/')}`, null, opts),
  },

  reviews: {
    // GET /reviews?rating=&page= -> { items, total, page, pages }
    list: (query, opts) => get('/reviews', query, opts),
    // GET /reviews/summary -> { average, total, distribution }
    summary: (opts) => get('/reviews/summary', null, opts),
    // POST /reviews { name, rating, text } -> { message }
    create: (data, opts) => post('/reviews', data, opts),
  },

  offers: {
    // GET /offers -> [{ code, title, percent, description, terms }]
    list: (opts) => get('/offers', null, opts),
  },

  pages: {
    // GET /pages/:slug?region= -> page content for service/subject/city pages (CMS)
    get: (slug, region, opts) => get(`/pages/${encodeURIComponent(slug)}`, { region }, opts),
  },

  search: {
    // GET /search?q= -> { query, results: [{ type, title, url, snippet }] }   Original: article.searchIndex
    query: (q, opts) => get('/search', { q }, opts),
  },

  tools: {
    // POST /tools/:tool { ...input } -> result
    // tools: paraphrase, grammar, essay-typer, dissertation-outline,
    //        dissertation-topics, thesis-statement, ai-essay, ai-humanizer
    run: (tool, data, opts) => post(`/tools/${tool}`, data, opts),
  },
  // The staff panel has its own API client: src/admin/api.js.
};

export default api;
