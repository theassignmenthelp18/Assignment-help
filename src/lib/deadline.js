import { URGENCY_HOURS } from './pricing.js';

export const toDateInput = (d) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const addDaysDate = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toDateInput(d);
};

export const maxDeadlineDate = () => {
  const d = new Date();
  d.setMonth(d.getMonth() + 4);
  return toDateInput(d);
};

export const DEADLINE_TIMES = Array.from({ length: 24 }, (_, h) => {
  const val = `${String(h).padStart(2, '0')}:00`;
  const h12 = h % 12 || 12;
  const ampm = h < 12 ? 'AM' : 'PM';
  return { value: val, label: `${h12}:00 ${ampm}` };
});

export function dateFromUrgency(urgency) {
  const hours = URGENCY_HOURS[urgency] || 240;
  return toDateInput(new Date(Date.now() + hours * 3600 * 1000));
}

export function urgencyFromDeadline(dateStr, timeStr) {
  const target = new Date(`${dateStr}T${timeStr || '22:00'}:00`);
  if (Number.isNaN(target.getTime())) return '10 Days';
  const hours = (target.getTime() - Date.now()) / 3600000;
  if (hours <= 12) return '12 Hours';
  if (hours <= 24) return '24 Hours';
  if (hours <= 48) return '2 Days';
  if (hours <= 72) return '3 Days';
  if (hours <= 120) return '5 Days';
  if (hours <= 168) return '7 Days';
  return '10 Days';
}
