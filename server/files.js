// Order files on disk: <DATA_DIR>/uploads/<order code>/<random id>. Never served directly;
// downloads go through the API, which checks who is asking.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { ApiError } from './http.js';

export const MAX_FILE_MB = 25;
export const MAX_FILES = 10;
export const MAX_UPLOAD_BYTES = 110 * 1024 * 1024; // whole request
const ALLOWED = new Set(['pdf', 'doc', 'docx', 'odt', 'rtf', 'txt', 'md', 'ppt', 'pptx', 'xls', 'xlsx', 'csv', 'jpg', 'jpeg', 'png', 'gif', 'webp', 'zip']);

const safeName = (name) =>
  String(name || 'file')
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 150) || 'file';

function assertSafePath(baseDir, ...segments) {
  const base = path.resolve(baseDir);
  const resolved = path.resolve(base, ...segments);
  if (resolved !== base && !resolved.startsWith(base + path.sep)) {
    throw new ApiError('Invalid file path.', 403);
  }
  return resolved;
}

/** Validates and stores the files of a FormData upload. Returns rows for order_files. */
export async function saveUploads(dataDir, orderCode, formData, field = 'files') {
  const files = formData.getAll(field).filter((f) => f && typeof f === 'object' && typeof f.arrayBuffer === 'function');
  if (!files.length) throw new ApiError('Please choose at least one file.', 400);
  if (files.length > MAX_FILES) throw new ApiError(`You can upload up to ${MAX_FILES} files at a time.`, 400);
  files.forEach((file) => {
    const ext = path.extname(file.name || '').slice(1).toLowerCase();
    if (!ALLOWED.has(ext)) throw new ApiError(`"${file.name}" is not a supported file type.`, 400);
    if (file.size > MAX_FILE_MB * 1024 * 1024) throw new ApiError(`"${file.name}" is larger than ${MAX_FILE_MB} MB.`, 400);
    if (!file.size) throw new ApiError(`"${file.name}" is empty.`, 400);
  });
  const uploadsRoot = path.join(dataDir, 'uploads');
  const dir = assertSafePath(uploadsRoot, String(orderCode || ''));
  fs.mkdirSync(dir, { recursive: true });
  const saved = [];
  for (const file of files) {
    const publicId = `f_${crypto.randomBytes(12).toString('base64url')}`;
    await fs.promises.writeFile(assertSafePath(dir, publicId), Buffer.from(await file.arrayBuffer()));
    saved.push({ publicId, name: safeName(file.name), size: file.size, storedName: publicId });
  }
  return saved;
}

/** Streams a stored file as a download. */
export function sendStoredFile(res, dataDir, orderCode, file) {
  const fullPath = assertSafePath(path.join(dataDir, 'uploads'), String(orderCode || ''), String(file.stored_name || ''));
  if (!fs.existsSync(fullPath)) throw new ApiError('This file is no longer available.', 404);
  sendDownload(res, fs.createReadStream(fullPath), file.name, fs.statSync(fullPath).size);
}

export function sendDownload(res, bodyOrStream, name, size, type = 'application/octet-stream') {
  res.responded = true; // tells the API dispatcher not to add a JSON body
  res.statusCode = 200;
  res.setHeader('Content-Type', type);
  res.setHeader('Content-Disposition', `attachment; filename="${name.replace(/[^\x20-\x7e]/g, '_').replace(/"/g, '')}"; filename*=UTF-8''${encodeURIComponent(name)}`);
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', 'sandbox');
  if (size !== undefined) res.setHeader('Content-Length', size);
  if (Buffer.isBuffer(bodyOrStream)) res.end(bodyOrStream);
  else bodyOrStream.pipe(res);
}
