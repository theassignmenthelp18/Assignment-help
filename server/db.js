// SQLite database (Node's built-in node:sqlite, no native packages to install).
// One file: <DATA_DIR>/site.db. Back it up together with <DATA_DIR>/uploads.
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const MIGRATIONS = [
  // 1: initial schema
  `
  CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE COLLATE NOCASE,
    country_code TEXT NOT NULL DEFAULT '+44',
    phone TEXT NOT NULL DEFAULT '',
    phone_verified INTEGER NOT NULL DEFAULT 0,
    password_hash TEXT,
    role TEXT NOT NULL DEFAULT 'customer',
    wallet_paise INTEGER NOT NULL DEFAULT 0,
    phone_bonus_claimed INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );
  CREATE UNIQUE INDEX users_verified_phone ON users(country_code, phone) WHERE phone_verified = 1;

  CREATE TABLE sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL
  );
  CREATE INDEX sessions_user ON sessions(user_id);

  CREATE TABLE wallet_transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    amount_paise INTEGER NOT NULL,
    note TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX wallet_user ON wallet_transactions(user_id);

  CREATE TABLE orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT UNIQUE,
    user_id INTEGER NOT NULL REFERENCES users(id),
    status TEXT NOT NULL,
    service TEXT NOT NULL,
    subject TEXT NOT NULL DEFAULT '',
    level TEXT NOT NULL,
    pages INTEGER NOT NULL,
    words INTEGER NOT NULL,
    urgency TEXT NOT NULL,
    deadline TEXT NOT NULL,
    topic TEXT NOT NULL DEFAULT '',
    instructions TEXT NOT NULL DEFAULT '',
    writer_slug TEXT,
    writer_name TEXT,
    coupon_code TEXT,
    coupon_percent INTEGER NOT NULL DEFAULT 0,
    price_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    paid_at TEXT,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX orders_user ON orders(user_id);
  CREATE INDEX orders_status ON orders(status);

  CREATE TABLE order_timeline (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    status TEXT NOT NULL,
    at TEXT NOT NULL
  );

  CREATE TABLE order_files (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    public_id TEXT NOT NULL UNIQUE,
    order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    kind TEXT NOT NULL,
    name TEXT NOT NULL,
    size INTEGER NOT NULL,
    stored_name TEXT NOT NULL,
    uploaded_by INTEGER,
    created_at TEXT NOT NULL
  );

  CREATE TABLE order_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    sender TEXT NOT NULL,
    author_id INTEGER,
    text TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    provider TEXT NOT NULL,
    reference TEXT,
    amount_paise INTEGER NOT NULL,
    wallet_paise INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL,
    created_at TEXT NOT NULL,
    paid_at TEXT
  );
  CREATE INDEX payments_reference ON payments(provider, reference);

  CREATE TABLE leads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL,
    name TEXT NOT NULL DEFAULT '',
    email TEXT NOT NULL DEFAULT '',
    country_code TEXT NOT NULL DEFAULT '',
    phone TEXT NOT NULL DEFAULT '',
    subject TEXT NOT NULL DEFAULT '',
    message TEXT NOT NULL DEFAULT '',
    details_json TEXT NOT NULL DEFAULT '{}',
    user_id INTEGER,
    status TEXT NOT NULL DEFAULT 'new',
    ip TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
  );
  CREATE INDEX leads_status ON leads(status);

  CREATE TABLE reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    rating INTEGER NOT NULL,
    text TEXT NOT NULL,
    location TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'pending',
    user_id INTEGER,
    created_at TEXT NOT NULL
  );
  CREATE INDEX reviews_status ON reviews(status);

  CREATE TABLE password_resets (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL,
    used_at TEXT
  );

  CREATE TABLE otp_codes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    purpose TEXT NOT NULL,
    country_code TEXT NOT NULL,
    phone TEXT NOT NULL,
    user_id INTEGER,
    code_hash TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX otp_phone ON otp_codes(country_code, phone, purpose);
  `,
  // 2: staff panel (coupons and writers managed in the panel, notes, activity log, account control)
  `
  CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT);

  ALTER TABLE users ADD COLUMN disabled_at TEXT;
  ALTER TABLE users ADD COLUMN last_login_at TEXT;
  ALTER TABLE leads ADD COLUMN notes TEXT NOT NULL DEFAULT '';
  ALTER TABLE payments ADD COLUMN method TEXT NOT NULL DEFAULT '';
  ALTER TABLE payments ADD COLUMN note TEXT NOT NULL DEFAULT '';
  ALTER TABLE payments ADD COLUMN recorded_by INTEGER;

  CREATE TABLE order_notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    author_id INTEGER,
    text TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE coupons (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE COLLATE NOCASE,
    title TEXT NOT NULL,
    percent INTEGER NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    terms TEXT NOT NULL DEFAULT '',
    audience TEXT NOT NULL DEFAULT 'any',
    active INTEGER NOT NULL DEFAULT 1,
    show_on_site INTEGER NOT NULL DEFAULT 1,
    max_uses INTEGER,
    used_count INTEGER NOT NULL DEFAULT 0,
    expires_at TEXT,
    sort INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE writers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    subject TEXT NOT NULL,
    subjects_json TEXT NOT NULL DEFAULT '[]',
    degree TEXT NOT NULL DEFAULT '',
    university TEXT NOT NULL DEFAULT '',
    bio TEXT NOT NULL DEFAULT '',
    rating REAL NOT NULL DEFAULT 5,
    orders_count INTEGER NOT NULL DEFAULT 0,
    experience INTEGER NOT NULL DEFAULT 0,
    success_rate INTEGER NOT NULL DEFAULT 0,
    response_time TEXT NOT NULL DEFAULT '',
    joined INTEGER,
    active INTEGER NOT NULL DEFAULT 1,
    featured INTEGER NOT NULL DEFAULT 0,
    sort INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE audit_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    actor_id INTEGER,
    action TEXT NOT NULL,
    target_type TEXT NOT NULL DEFAULT '',
    target_id TEXT NOT NULL DEFAULT '',
    summary TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
  );
  CREATE INDEX audit_target ON audit_log(target_type, target_id);
  CREATE INDEX orders_deadline ON orders(deadline);
  `,
  // 3: owner access (ADMIN_EMAILS) needs a confirmed email, so nobody can claim it by registering first.
  // Set when a password reset link sent to the address is used, or by `npm run create-admin`.
  `
  ALTER TABLE users ADD COLUMN email_verified_at TEXT;
  `,
];

export function openDatabase(dataDir) {
  fs.mkdirSync(dataDir, { recursive: true });
  const db = new DatabaseSync(path.join(dataDir, 'site.db'));
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');

  const version = db.prepare('PRAGMA user_version').get().user_version;
  MIGRATIONS.slice(version).forEach((sql, i) => {
    db.exec('BEGIN');
    try {
      db.exec(sql);
      db.exec(`PRAGMA user_version = ${version + i + 1}`);
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  });

  return {
    raw: db,
    get: (sql, ...params) => db.prepare(sql).get(...params),
    all: (sql, ...params) => db.prepare(sql).all(...params),
    run: (sql, ...params) => db.prepare(sql).run(...params),
    /** Runs fn inside one transaction (all-or-nothing). */
    transaction(fn) {
      db.exec('BEGIN IMMEDIATE');
      try {
        const result = fn();
        db.exec('COMMIT');
        return result;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
    close: () => db.close(),
  };
}
