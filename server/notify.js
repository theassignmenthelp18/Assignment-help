// Outgoing messages: email (Resend) and SMS (Twilio). Each is off until its keys are set.
import { config } from './config.js';

const log = (...args) => console.log(new Date().toISOString(), '[notify]', ...args);

const escapeHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Sends an email. Returns true when it was handed to the email service. */
export async function sendEmail({ to, subject, text }) {
  if (!config.mailReady || !to) {
    log(`email not sent (email is not configured): "${subject}" to ${to || '(nobody)'}`);
    return false;
  }
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#13201b">${escapeHtml(text).replace(/\n/g, '<br>')}</div>`;
  const res = await fetch(`${config.mail.apiBase}/emails`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${config.mail.resendKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: config.mail.from, to: [to], subject, text, html }),
  });
  if (!res.ok) throw new Error(`Email service error ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return true;
}

/** Sends a text message to an international number (+44…). */
export async function sendSms({ to, body }) {
  if (!config.smsReady) throw new Error('SMS is not configured.');
  const form = new URLSearchParams({ To: to, From: config.sms.from, Body: body });
  const auth = Buffer.from(`${config.sms.sid}:${config.sms.token}`).toString('base64');
  const res = await fetch(`${config.sms.apiBase}/2010-04-01/Accounts/${encodeURIComponent(config.sms.sid)}/Messages.json`, {
    method: 'POST',
    headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form,
  });
  if (!res.ok) throw new Error(`SMS service error ${res.status}: ${(await res.text()).slice(0, 200)}`);
}

/** Tells the team about something new (always logged; emailed when STAFF_EMAIL and email are set). */
export function notifyStaff(subject, lines = []) {
  log(`staff: ${subject}`);
  if (!config.staffEmail) return;
  sendEmail({ to: config.staffEmail, subject: `[${config.siteName}] ${subject}`, text: lines.filter(Boolean).join('\n') }).catch((error) =>
    log('staff email failed:', error.message)
  );
}

/** Emails a customer without making the request wait or fail. */
export function emailCustomer(to, subject, text) {
  sendEmail({ to, subject, text }).catch((error) => log('customer email failed:', error.message));
}
