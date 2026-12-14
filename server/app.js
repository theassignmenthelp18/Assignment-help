// The backend: MongoDB (Mongoose) + API. Used by the production Express server (server/index.js)
// and by the dev server (vite.config.js), so both run exactly the same code.
import { config } from './config.js';
import { connectMongo, Meta } from './models.js';
import { createApi } from './api.js';
import { seedCoupons } from './coupons.js';
import { seedWriters } from './writers.js';

// First start only: fill the coupon and writer lists with the ones the site launched with.
async function seedOnce() {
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
      await connectMongo(config.mongoUri);
      await seedOnce();
      return true;
    })();
  }
  await globalThis.__iahMongoReady;
  return { api: createApi() };
}
