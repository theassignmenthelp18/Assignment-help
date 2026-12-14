// Writer profiles, managed in the staff panel (Writers). Shown on /writers, the homepage
// and writer pages; also used when assigning orders.
import { ApiError } from './http.js';
import { now, text } from './util.js';
import { WRITERS } from './content.js';
import { writers as homeWriters } from '../src/data/siteData.js';
import { slugify } from '../src/lib/format.js';
import { Writer, nextId } from './models.js';
import { cachedData } from './redis.js';

export const writerJson = (row) => ({
  id: row.id,
  slug: row.slug,
  name: row.name,
  subject: row.subject,
  subjects: JSON.parse(row.subjects_json || '[]'),
  degree: row.degree,
  university: row.university,
  bio: row.bio,
  rating: row.rating,
  orders: row.orders_count,
  experience: row.experience,
  successRate: row.success_rate,
  responseTime: row.response_time,
  joined: row.joined,
  active: Boolean(row.active),
  featured: Boolean(row.featured),
  sort: row.sort,
});

/** Public writer list (active writers only). */
export async function activeWriters() {
  return cachedData(
    'writers:active',
    async () => {
      const rows = await Writer.find({ active: 1 }).sort({ sort: 1, id: 1 }).lean();
      return rows.map(writerJson);
    },
    { l1TtlMs: 30_000, staleTtlMs: 120_000, redisTtlSec: 600, versioned: true }
  );
}

export async function writerBySlug(slug, { includeInactive = false } = {}) {
  const clean = String(slug || '');
  if (!clean) return null;
  if (!includeInactive) {
    const all = await activeWriters();
    return all.find((w) => w.slug === clean) || null;
  }
  const row = await Writer.findOne({ slug: clean }).lean();
  return row ? writerJson(row) : null;
}

/** Validates staff input for a writer profile (create or update). */
export function writerInput(body, existing = null) {
  const pick = (key, fallback) => (body[key] === undefined ? fallback : body[key]);
  const name = text(pick('name', existing?.name), 80);
  if (!name) throw new ApiError("Please enter the writer's name.", 400);
  const subject = text(pick('subject', existing?.subject), 80);
  if (!subject) throw new ApiError('Please enter the main subject.', 400);
  const slug = slugify(text(pick('slug', existing?.slug || name), 80));
  if (!slug) throw new ApiError('Please enter a web address (slug) for the profile.', 400);
  const rawSubjects = pick('subjects', existing ? JSON.parse(existing.subjects_json) : []);
  const subjects = [...new Set([subject, ...(Array.isArray(rawSubjects) ? rawSubjects : String(rawSubjects).split(','))].map((s) => text(s, 80)).filter(Boolean))].slice(0, 12);
  const rating = Math.round(Number(pick('rating', existing?.rating ?? 5)) * 10) / 10;
  if (!(rating >= 1 && rating <= 5)) throw new ApiError('The rating must be between 1 and 5.', 400);
  const whole = (key, current, max) => {
    const n = Math.round(Number(pick(key, current)));
    return Number.isFinite(n) && n >= 0 && n <= max ? n : 0;
  };
  return {
    slug,
    name,
    subject,
    subjects: JSON.stringify(subjects),
    degree: text(pick('degree', existing?.degree || ''), 120),
    university: text(pick('university', existing?.university || ''), 120),
    bio: text(pick('bio', existing?.bio || ''), 1500),
    rating,
    orders: whole('orders', existing?.orders_count ?? 0, 1_000_000),
    experience: whole('experience', existing?.experience ?? 0, 80),
    successRate: whole('successRate', existing?.success_rate ?? 0, 100),
    responseTime: text(pick('responseTime', existing?.response_time || ''), 60),
    joined: whole('joined', existing?.joined ?? new Date().getFullYear(), 2100) || null,
    active: pick('active', existing ? Boolean(existing.active) : true) ? 1 : 0,
    featured: pick('featured', existing ? Boolean(existing.featured) : false) ? 1 : 0,
    sort: Math.round(Number(pick('sort', existing?.sort ?? 0))) || 0,
  };
}

/** First run: the writer profiles the site launched with. */
export async function seedWriters() {
  const featured = new Set(homeWriters.map((w) => slugify(w.name)));
  for (let i = 0; i < WRITERS.length; i++) {
    const w = WRITERS[i];
    const exists = await Writer.findOne({ slug: w.slug }).lean();
    if (!exists) {
      await Writer.create({
        id: await nextId('writers'),
        slug: w.slug,
        name: w.name,
        subject: w.subject,
        subjects_json: JSON.stringify(w.subjects),
        degree: w.degree,
        university: w.university,
        bio: w.bio,
        rating: w.rating,
        orders_count: w.orders,
        experience: w.experience,
        success_rate: w.successRate,
        response_time: w.responseTime,
        joined: w.joined,
        active: 1,
        featured: featured.has(w.slug) ? 1 : 0,
        sort: i,
        created_at: now(),
        updated_at: now(),
      });
    }
  }
}
