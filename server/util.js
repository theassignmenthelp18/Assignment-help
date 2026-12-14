// Small helpers shared by the public API and the staff API.
import { ApiError } from './http.js';

export const now = () => new Date().toISOString();
export const isoIn = (ms) => new Date(Date.now() + ms).toISOString();
export const text = (v, max = 5000) => String(v ?? '').trim().slice(0, max);
export const normEmail = (v) => text(v, 254).toLowerCase();
export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
export const round2 = (n) => Math.round(n * 100) / 100;
export const HOUR = 3600e3;
export const DAY = 24 * HOUR;

export function requireText(value, message, max = 5000) {
  const v = text(value, max);
  if (!v) throw new ApiError(message, 400);
  return v;
}

export function requirePhone(countryCode, phone) {
  const digits = String(phone ?? '').replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) throw new ApiError('Please enter a valid mobile number.', 400);
  const cc = /^\+\d{1,4}$/.test(String(countryCode || '')) ? String(countryCode) : '+44';
  return { countryCode: cc, phone: digits };
}

export function paginate(items, page = 1, pageSize = 12) {
  const total = items.length;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const p = Math.min(Math.max(1, Number(page) || 1), pages);
  return { items: items.slice((p - 1) * pageSize, p * pageSize), total, page: p, pages };
}

export const matches = (value, q) => String(value ?? '').toLowerCase().includes(String(q ?? '').trim().toLowerCase());

/** Whole number within [min, max], or the fallback. */
export function intIn(value, min, max, fallback) {
  const n = Math.round(Number(value));
  return Number.isFinite(n) && n >= min && n <= max ? n : fallback;
}

/**
 * CSV text for spreadsheets. Cells that start with = + - @ are prefixed with ' so a
 * spreadsheet never runs them as formulas (CSV injection).
 */
export function toCsv(rows, columns) {
  const cell = (value) => {
    let s = value === null || value === undefined ? '' : String(value);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [columns.map(([, label]) => cell(label)).join(',')];
  rows.forEach((row) => lines.push(columns.map(([key]) => cell(typeof key === 'function' ? key(row) : row[key])).join(',')));
  return `﻿${lines.join('\r\n')}\r\n`;
}
