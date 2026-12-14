import { calculator } from '../data/siteData.js';

// Shared price rules: used by the calculator (instant estimate) and the demo backend.
// A real backend should apply the same rules in POST /api/price/calculate.

export const LEVELS = [
  { label: 'High School', factor: 0.9 },
  { label: 'Undergraduate', factor: 1 },
  { label: "Master's", factor: 1.2 },
  { label: 'PhD', factor: 1.45 },
];

export const URGENCY_HOURS = {
  '10 Days': 240,
  '7 Days': 168,
  '5 Days': 120,
  '3 Days': 72,
  '2 Days': 48,
  '24 Hours': 24,
  '12 Hours': 12,
};

export const WORDS_PER_PAGE = 250;
export const MAX_PAGES = 200;
export const DEFAULT_COUPON = { code: 'INSTANT25', percent: 25 };

const round2 = (n) => Math.round(n * 100) / 100;

export function quotePrice({
  service = '',
  level = 'Undergraduate',
  pages = 1,
  urgency = '10 Days',
  couponPercent = 0,
  walletUsed = 0,
} = {}) {
  const serviceFactor = calculator.services.find((s) => s.label === service)?.factor ?? 1;
  const urgencyFactor = calculator.urgency.find((u) => u.label === urgency)?.factor ?? 1;
  const levelFactor = LEVELS.find((l) => l.label === level)?.factor ?? 1;
  const count = Math.min(MAX_PAGES, Math.max(1, Math.round(Number(pages) || 1)));

  const perPage = round2(calculator.basePrice * serviceFactor * urgencyFactor * levelFactor);
  const subtotal = round2(perPage * count);
  const discount = round2((subtotal * (Number(couponPercent) || 0)) / 100);
  const afterDiscount = round2(subtotal - discount);
  const wallet = round2(Math.min(Math.max(0, Number(walletUsed) || 0), afterDiscount));
  const hours = URGENCY_HOURS[urgency] ?? URGENCY_HOURS['10 Days'];

  return {
    currency: 'INR',
    perPage,
    pages: count,
    words: count * WORDS_PER_PAGE,
    subtotal,
    couponPercent: Number(couponPercent) || 0,
    discount,
    walletUsed: wallet,
    total: round2(afterDiscount - wallet),
    deadline: new Date(Date.now() + hours * 3600 * 1000).toISOString(),
  };
}
