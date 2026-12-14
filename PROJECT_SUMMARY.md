# Instant Assignment Help website: project summary

**Date:** 25 November 2026
**Status:** working and tested. It is **not ready to launch yet**: the branding and the client's manual-quotation process still have to be built (see [section 9](#9-client-requirements-status-audit-25-november-2026)).

---

## 1. Overview

A complete website for an academic writing service, modelled on instantassignmenthelp.com. It has four parts:

- **Public website:** over 550 pages covering services, samples, answers, blog, writers, free tools, pricing, reviews, offers and contact.
- **Customer accounts:** registration and login, an order form with file upload, online payment and a personal dashboard.
- **Staff panel:** a separate application at `/admin` for running the business.
- **Backend:** a Node.js server with its own database, email, text messages, card and UPI payments, and security protections.

Everything runs as one program on one server. The database is a single file, so no separate database server is needed.

## 2. At a glance

| Area | What exists |
|---|---|
| Public website | 412 service pages (including 202 subject pages and city pages), 22 US pages, samples, answers, blog, writers, 9 free tools, pricing, reviews, offers, contact and policy pages, search, sitemap |
| Customer accounts | Register and log in by email or mobile code, password reset, dashboard with orders, wallet and profile |
| Ordering | Order form with files, price shown automatically, payment by Stripe or Razorpay, messages with the team, finished work to download |
| Staff panel | Dashboard with charts, orders, customers, payments, inbox, reviews, coupons, writers, staff, activity log, settings, CSV downloads |
| Backend | Node.js 22 with a built-in SQLite database, Resend email, Twilio SMS, Stripe and Razorpay with verified webhooks |
| Testing | 142 automated browser checks and 50 API checks; results in [section 12](#12-testing) |

## 3. Work done, in order

1. **Website front end:** every page type of the reference site, including the homepage sections, the menu with a Services mega menu, and the phone and tablet layouts.
2. **Pages connected to the API:** every page loads its data from the backend.
3. **Mega-menu fix:** the Services mega menu now closes after a link is clicked.
4. **Multi-page website:** every page is rendered on the server and opens as a real page load, which is better for search engines.
5. **Order page buttons:** fixed the oversized "Log in / Create account" buttons.
6. **Production readiness:** removed all demo and mock code and built a real backend with database, accounts, payments, email, SMS and security.
7. **Separate staff panel** at `/admin`, with its own login, layout and features.
8. **Security fix and staff logins:** owner emails must now be confirmed, and staff logins can be created with `npm run create-admin`.
9. **Requirements audit:** the site was checked against the client's checklist (results in section 9).
10. **Services menu pages:**
    - Each of the six menu sections now has its own page design: Assignment Services, Essay Writing Help, Dissertation Help, Coursework Help, Do My Homework and Case Study.
    - All 46 pages in the menu have hand-written content, about 17,700 words in total, with no sentence repeated across them.

## 4. Public website

**Pages:**
- **Home:** hero, price calculator, services, subjects, testimonials, samples, FAQ.
- **Services:** 412 service and subject pages, plus 22 US pages, all on the same addresses as the reference site. Each Services menu section has its own design:
  - **Assignment Services:** price calculator, numbered deliverables and a process timeline.
  - **Essay Writing Help:** editorial layout, essay structure and a model paragraph.
  - **Dissertation Help:** chapter roadmap, key facts and support by stage.
  - **Coursework Help:** marking-criteria card and a criterion-by-criterion table.
  - **Do My Homework:** worked example, topics and tutor tips.
  - **Case Study:** company snapshot, case questions and frameworks.

  Subject, city, country and US pages keep the standard layout.
- **Resources:** free samples (login needed to download), answers and blog.
- **Writers:** a list of all writers, one profile page each, and a "Hire this writer" request form.
- **Free tools:** paraphraser, grammar checker, essay typer, dissertation outline, dissertation topics, thesis statement, AI essay writer, AI humaniser and referencing tool. The plagiarism checker is clearly marked as not yet available.
- **Company and other pages:** pricing, reviews, offers, contact, policy pages, search and a sitemap page.

**Features:**
- **Enquiry forms:** call-back, click-to-call, WhatsApp, offer claim and contact forms, all with a simple security check. Every request reaches the staff inbox.
- **Reviews:** customers can write one, and it appears only after staff approve it.
- **Offers:** coupon codes come from the staff panel. The order form applies the first-order offer automatically when it is valid.
- **Search engines:** pages are rendered on the server and carry canonical links. There is a `sitemap.xml` listing every public page, and a `robots.txt` that blocks private areas. Missing items return a real "404 Not Found".
- **Speed:** compressed files, long-term caching of assets, and a short shared cache for pages.
- **Layout:** works on phones and tablets; the header has a known issue on some laptop widths (section 10).

## 5. Customer accounts and ordering

- **Accounts:**
  - Register with email and password, or log in with a code sent by SMS (when SMS is set up).
  - "Forgot password" sends a reset link valid for 1 hour.
  - Customers can change their password; other devices are then signed out.
- **Order form** (two steps):
  1. Service, subject, academic level, turnaround, number of pages, topic and instructions.
  2. Price, coupon, wallet, files, then payment.

  The price is calculated automatically. If no payment provider is set up, the order is still saved and the team arranges payment.
- **Payment:**
  - Stripe Checkout (card, Apple Pay, Google Pay) or Razorpay (UPI, card, net banking).
  - The site confirms every payment with the provider, and webhooks are signature-checked.
  - Customers can also pay from their wallet balance.
- **Dashboard:**
  - **Overview:** active and completed counts, recent orders, payment reminders.
  - **My orders:** active and completed filters.
  - **Order page:** a progress timeline, files, messages with the team, a download for the finished work, and "Pay now".
  - **Wallet:** balance and history, plus INR 500 for confirming the mobile number.
  - **Profile.**
- **Emails to the customer:** order confirmed, status updates, new messages, work ready, password reset.

## 6. Staff panel (`/admin`)

A separate application from the website, with its own login page and layout. It works on phones (the menu slides in and tables become cards).

| Section | What staff can do |
|---|---|
| Dashboard | See what needs attention (overdue, due within 48 hours, awaiting payment, new requests, reviews to check). View revenue and order charts for 7, 30 or 90 days, with a table view. See lists of due orders and new requests. |
| Orders | Filter (overdue, due soon, not paid, by status), search, sort, download CSV. |
| Order detail | Mark as paid (bank transfer, UPI, cash and so on, with a reference). Change status, writer and deadline. Upload or remove finished files. Message the customer as support or as the writer. Write internal notes. See payment attempts and history. |
| Customers | Search and filter. On each profile: rename, add or remove wallet credit, send a password reset link, disable or re-enable the account, see orders and history. |
| Payments | Every payment attempt with method and reference, plus totals. |
| Inbox | Call-back, WhatsApp, contact, offer and hire requests: add notes, mark handled, delete. |
| Reviews | Publish, reject or delete reviews. |
| Coupons | Create, edit, switch off and delete codes (discount, who can use it, usage limit, expiry, shown on the Offers page). |
| Writers | Add, edit, hide and delete the profiles shown on the Writers page. A writer assigned to orders can be hidden but not deleted. |
| Staff | Give or remove staff access. Owners listed in `ADMIN_EMAILS` cannot be removed. |
| Activity log | Every change, with who made it and when. |
| Settings | What is switched on (payments, email, SMS), storage use, and a "send test email" button. |

**Access:**
- Create a staff login on the server with `npm run create-admin -- you@yoursite.com`. It shows a password once; run it again to reset the password.
- An email in `ADMIN_EMAILS` gets owner rights only after it is confirmed, either by that command or by using a "Forgot password" link sent to it.

## 7. Backend, database and security

- **API:**
  - **Public:** about 60 endpoints for pages, accounts, orders, files, payments, forms, reviews and tools.
  - **Staff:** about 36 endpoints under `/api/admin`, all requiring staff access.
- **Database:** SQLite in `<DATA_DIR>/site.db`, with automatic upgrades (schema version 3).
  - Tables: users, sessions, orders, order timeline, order files, order messages, order notes, payments, wallet transactions, leads, reviews, coupons, writers, audit log, password resets, mobile codes.
- **Files:** uploads are stored in `<DATA_DIR>/uploads/<order>/` under random names.
  - Allowed types: PDF, Word, Excel, PowerPoint, text, images and zip, up to 25 MB each.
  - Files are always served as downloads, never opened in the browser.
- **Security:**
  - Passwords are hashed with scrypt.
  - Login sessions use a secure, browser-only cookie, and only a hash of the session is stored.
  - Every change request needs the site's anti-forgery header.
  - Logins, sign-ups, forms and codes are rate-limited.
  - A strict Content Security Policy is set, along with HSTS on HTTPS and the usual security headers.
  - Customers can only reach their own orders and files.
  - Webhook signatures are checked, and payments are confirmed with the provider.
  - CSV downloads are protected against spreadsheet-formula tricks.

## 8. How to run it

**Requirement:** Node.js 22.13 or newer.

| Task | Command |
|---|---|
| Install | `npm install` |
| Development (website, API and staff panel together) | `npm run dev`, then open http://localhost:5173 (staff panel: http://localhost:5173/admin) |
| Production build | `npm run build` |
| Production server | `npm start` (port 3000 unless `PORT` is set) |
| Create or reset a staff login | `npm run create-admin -- you@yoursite.com` |

**Settings:** copy `.env.example` to `.env` and fill it in. Each setting is explained in that file.

| Setting | Purpose |
|---|---|
| `PUBLIC_URL`, `SESSION_SECRET` | Required in production: the site address, and a random secret of 32+ characters |
| `PORT`, `TRUST_PROXY`, `DATA_DIR` | Server port, running behind a proxy, and the data folder (database and uploads) |
| `ADMIN_EMAILS`, `STAFF_EMAIL` | Owner emails, and the address that receives staff alerts |
| `RESEND_API_KEY`, `MAIL_FROM` | Sending email |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM` | Text messages (mobile codes) |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Stripe payments |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Razorpay payments |
| `PAYMENT_PROVIDER` | Chooses between Stripe and Razorpay when both are set |

**Optional services:** email, SMS and payments switch on only when their keys are set, and the pages adapt automatically.

**Backups:** back up the data folder regularly. It holds the database and every uploaded file.

**Local development login:** a staff login `admin@example.com` exists in the local development database only. Its password was given separately; run `npm run create-admin -- admin@example.com` for a new one.

## 9. Client requirements status (audit, 25 November 2026)

| Client requirement | Status | Summary |
|---|---|---|
| Website design | Partial | Services kept, and phone and tablet layouts work. The branding is not unique (name, contact details, figures and writer profiles copied from the reference), and the header overflows at 1280–1440 px. |
| Assignment submission | Partial | Service, instructions and file upload work. Missing: 2nd, 3rd and 4th title options, typing a word count, and a calendar for the deadline. |
| Manual quotation | **Missing** | Prices are calculated automatically and the customer pays straight away. Staff cannot set a price. |
| User dashboard | Partial | Orders, history, documents and progress work. Missing: verification status, an "In Review" status, and quotations from staff. |
| Samples management | **Missing** | Sample downloads need login, but samples, subjects and modules are fixed in code and cannot be managed by staff. |
| Admin panel | Partial | Users, orders, documents, statuses and history work. Missing: quotations, management of services, subjects, modules and samples, and user verification. |
| Order workflow | Partial | Every step works except manual quotation; payment currently comes before any staff review. |

**Missing, by priority:**
- **Critical:**
  - unique branding and contact details;
  - the manual quotation process (enquiry, then "In Review", then a staff price, then the customer sees the quote and pays);
  - removing automatic price calculation.
- **High:**
  - title options 2–4, a typed word count and a deadline calendar;
  - staff management of subjects and modules, samples (previews and files) and user verification;
  - an "In Review" status;
  - replacing the copied figures, testimonials and writer profiles;
  - the header overflow on laptops.
- **Medium:**
  - staff management of services;
  - showing verification status on the profile;
  - guards on status changes (staff can currently mark an unpaid order "Completed");
  - email verification at registration.

## 10. Before launch

- [ ] **Branding:** replace the brand name, logo, tagline, phone, email and WhatsApp number. These live in `src/data/siteData.js` (`contact`), the logo in `src/components/Navbar.jsx`, and `SITE_NAME`.
- [ ] **Copied marketing:** remove or replace the reference company's figures (182,532+ orders, 4,500+ experts, 4.8/5 from 5768 reviews), the homepage testimonials and the writer profiles. Writers can be edited in the staff panel.
- [ ] **Placeholder content:** replace samples, answers and blog posts (`server/content.js`). Sample download counts are invented.
- [ ] **Remaining template text:** the 46 Services menu pages have their own text (`server/service-copy/`). The other service, subject, city and country pages still share template text and need writing too.
- [ ] **"AI" tools:** the AI essay writer and AI humaniser are simple built-in versions with no AI service. Rename them or connect a real service.
- [ ] **Header:** fix the overflow at 1280–1440 px (`src/components/Navbar.jsx`, `src/index.css`).
- [ ] **Legal:** have the policy pages reviewed.
- [ ] **Live server:** real keys in `.env`, HTTPS, a first staff login with `npm run create-admin`, and regular backups of the data folder.
- [ ] **Client requirements:** build the missing ones listed in section 9.

## 11. Project structure

```
index.html            Website page shell
admin.html            Staff panel page shell
.env.example          All settings, explained
server/               Backend
  index.js            Production server
  app.js              Database and API (shared by dev and production)
  api.js              Public API: pages, accounts, orders, payments, forms
  admin.js            Staff API (/api/admin)
  db.js               Database tables and upgrades
  auth.js             Passwords, sessions, staff and owner rules
  orders.js           Order data, messages, marking paid
  payments.js         Stripe and Razorpay
  notify.js           Email (Resend) and SMS (Twilio)
  files.js            Uploads and downloads
  coupons.js, writers.js, audit.js
  content.js          Samples, answers, blog and writer starter content
  service-copy/       Hand-written text for the 46 Services menu pages, one file per section
  tools.js            Free writing tools
  site.js             Serves pages, files, sitemap and robots.txt
  security.js         Security headers, rate limits
  create-admin.js     Command for staff logins
src/                  Front end (React)
  App.jsx             Website routes
  entry-server.jsx    Server rendering
  pages/              Website pages, plus auth/, dashboard/, order/ and services/ (one design per menu section)
  components/         Shared website parts (navbar, footer, sections)
  admin/              Staff panel app (pages/, Shell, charts, styles)
  api/                API client used by the pages
  data/               Site text, menus, services, subjects, routes
  lib/, hooks/        Helpers (formatting, pricing, navigation)
public/               Images (Pexels, see images/CREDITS.md), videos, icon
```

## 12. Testing

All checks were run against the production build with test versions of Stripe, Razorpay, email and SMS:

| Test | Result |
|---|---|
| Customer and staff journeys: register, order, pay, staff work, delivery, password reset, mobile login, wallet bonus, forms, reviews | 38/38 with Stripe, 38/38 with Razorpay |
| Staff panel: every section and action | 33/33 |
| Staff panel on a phone | 7/7 |
| Every public page type: loads without errors | 58/58 |
| Services menu pages: correct design, no errors, no sideways scrolling | 46/46 at desktop, tablet and phone |
| Site with no payment provider and no SMS | 6/6 |
| Development build | No React warnings |
| API checks: permissions, uploads, workflow, data kept after restart | 50 checks (gaps listed in section 9) |
| Screen sizes | Phone and tablet fit; header overflows at 1280–1440 px |
