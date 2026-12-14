// The backend: MongoDB (Mongoose) + API. Used by the production Express server (server/index.js)
// and by the dev server (vite.config.js), so both run exactly the same code.
import { config } from './config.js';
import { connectMongo, Meta, User, Order, OrderFile, nextId } from './models.js';
import { verifyRedisConnection, flushRedisWrites } from './redis.js';
import { syncLocalUploadsToGridFS } from './files.js';
import { createApi } from './api.js';
import { hashPassword, invalidateUserCache } from './auth.js';
import { seedCoupons } from './coupons.js';
import { seedWriters } from './writers.js';

async function bootstrapAdmin() {
  const email = String(process.env.ADMIN_BOOTSTRAP_EMAIL || config.adminEmails[0] || '').trim().toLowerCase();
  const password = String(process.env.ADMIN_BOOTSTRAP_PASSWORD || '').trim();
  if (!email || password.length < 8) return;
  const existing = await User.findOne({ email }).lean();
  const at = new Date().toISOString();
  if (!existing) {
    await User.create({
      id: await nextId('users'),
      name: 'Admin',
      email,
      password_hash: await hashPassword(password),
      role: 'admin',
      email_verified_at: at,
      created_at: at,
    });
    console.log(`[auth] Bootstrapped admin user ${email}`);
  } else if (existing.role !== 'admin' || !existing.password_hash) {
    await User.updateOne(
      { id: existing.id },
      { $set: { role: 'admin', password_hash: existing.password_hash || (await hashPassword(password)), email_verified_at: existing.email_verified_at || at, disabled_at: null } }
    );
    invalidateUserCache(existing.id);
  }
}

// First start only: fill the coupon and writer lists with the ones the site launched with.
async function seedOnce() {
  await bootstrapAdmin();
  const existing = await Meta.findOne({ key: 'seeded' }).lean();
  if (existing) return;
  await seedCoupons();
  await seedWriters();
  await Meta.updateOne(
    { key: 'seeded' },
    { $set: { key: 'seeded', value: new Date().toISOString() } },
    { upsert: true }
  );
}

export async function createApp() {
  if (!globalThis.__iahMongoReady) {
    globalThis.__iahMongoReady = (async () => {
      await Promise.all([connectMongo(config.mongoUri), verifyRedisConnection()]);
      await seedOnce();
      void syncLocalUploadsToGridFS(config.dataDir, { Order, OrderFile }).catch(() => {});
      return true;
    })();
  }
  await globalThis.__iahMongoReady;
  return { api: createApi(), flushRedisWrites };
}
