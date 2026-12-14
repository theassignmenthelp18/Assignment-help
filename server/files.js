// Persistent order file storage: MongoDB GridFS (`order_uploads` bucket) as the source of truth
// so files survive container restarts/redeploys, paired with best-effort local disk caching.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import { ApiError } from './http.js';

export const MAX_FILE_MB = 25;
export const MAX_FILES = 10;
export const MAX_UPLOAD_BYTES = 110 * 1024 * 1024; // whole request
const GRIDFS_BUCKET = 'order_uploads';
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

function getBucket() {
  const db = mongoose.connection?.db;
  if (!db) return null;
  return new mongoose.mongo.GridFSBucket(db, { bucketName: GRIDFS_BUCKET });
}

function toObjectId(value) {
  const raw = String(value || '');
  return mongoose.Types.ObjectId.isValid(raw) ? new mongoose.Types.ObjectId(raw) : null;
}

const gridFilename = (orderCode, storedName) => `${String(orderCode || '')}/${String(storedName || '')}`;

function uploadBufferToGridFS(bucket, filename, buffer, metadata) {
  return new Promise((resolve, reject) => {
    const stream = bucket.openUploadStream(filename, { metadata });
    stream.on('error', reject);
    stream.on('finish', () => resolve(String(stream.id)));
    stream.end(buffer);
  });
}

async function findGridFile(orderCode, file) {
  const db = mongoose.connection?.db;
  if (!db) return null;
  const col = db.collection(`${GRIDFS_BUCKET}.files`);
  const oid = toObjectId(file.gridfs_id);
  if (oid) {
    const byId = await col.findOne({ _id: oid });
    if (byId) return byId;
  }
  return col.findOne({ filename: gridFilename(orderCode, file.stored_name) });
}

function localFilePath(dataDir, orderCode, storedName) {
  return assertSafePath(path.join(dataDir, 'uploads'), String(orderCode || ''), String(storedName || ''));
}

/** Validates and stores uploaded files in MongoDB GridFS (persistent) + local disk cache. */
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

  const bucket = getBucket();
  const dir = assertSafePath(path.join(dataDir, 'uploads'), String(orderCode || ''));
  try {
    fs.mkdirSync(dir, { recursive: true });
  } catch {
    /* ignore read-only local fs when MongoDB GridFS is available */
  }

  const saved = [];
  for (const file of files) {
    const publicId = `f_${crypto.randomBytes(12).toString('base64url')}`;
    const name = safeName(file.name);
    const buffer = Buffer.from(await file.arrayBuffer());
    const contentType = String(file.type || '').slice(0, 120);
    let gridfsId = null;
    if (bucket) {
      gridfsId = await uploadBufferToGridFS(bucket, gridFilename(orderCode, publicId), buffer, {
        orderCode: String(orderCode || ''),
        publicId,
        name,
        contentType,
      });
    }
    try {
      await fs.promises.writeFile(assertSafePath(dir, publicId), buffer);
    } catch (error) {
      if (!gridfsId) throw error;
    }
    saved.push({ publicId, name, size: file.size, storedName: publicId, gridfsId, contentType });
  }
  return saved;
}

/** Returns a Set of `public_id`s whose file bytes currently exist (local disk or GridFS). */
export async function fileAvailabilityMap(dataDir, orderCode, fileRows) {
  const available = new Set();
  if (!fileRows?.length) return available;

  const missingFromDisk = [];
  for (const f of fileRows) {
    try {
      if (f.stored_name && fs.existsSync(localFilePath(dataDir, orderCode, f.stored_name))) {
        available.add(f.public_id);
        continue;
      }
    } catch {
      /* invalid local path falls through to GridFS check */
    }
    missingFromDisk.push(f);
  }

  if (!missingFromDisk.length) return available;
  const db = mongoose.connection?.db;
  if (!db) return available;

  try {
    const col = db.collection(`${GRIDFS_BUCKET}.files`);
    const ids = missingFromDisk.map((f) => toObjectId(f.gridfs_id)).filter(Boolean);
    const names = missingFromDisk.map((f) => gridFilename(orderCode, f.stored_name));
    const or = [];
    if (ids.length) or.push({ _id: { $in: ids } });
    if (names.length) or.push({ filename: { $in: names } });
    if (!or.length) return available;

    const gridDocs = await col.find({ $or: or }).project({ _id: 1, filename: 1 }).toArray();
    const gridIdSet = new Set(gridDocs.map((d) => String(d._id)));
    const gridNameSet = new Set(gridDocs.map((d) => d.filename));
    for (const f of missingFromDisk) {
      if ((f.gridfs_id && gridIdSet.has(String(f.gridfs_id))) || gridNameSet.has(gridFilename(orderCode, f.stored_name))) {
        available.add(f.public_id);
      }
    }
  } catch {
    /* ignore GridFS availability probe errors */
  }
  return available;
}

export async function hasStoredFile(dataDir, orderCode, file) {
  const set = await fileAvailabilityMap(dataDir, orderCode, [file]);
  return set.has(file.public_id);
}

/** Streams a stored file from local cache or MongoDB GridFS as a download. */
export async function sendStoredFile(res, dataDir, orderCode, file) {
  const fullPath = localFilePath(dataDir, orderCode, file.stored_name);
  if (fs.existsSync(fullPath)) {
    sendDownload(res, fs.createReadStream(fullPath), file.name, fs.statSync(fullPath).size);
    return;
  }

  const bucket = getBucket();
  const gridDoc = bucket ? await findGridFile(orderCode, file) : null;
  if (!gridDoc) throw new ApiError('This file is no longer available.', 404);

  const stream = bucket.openDownloadStream(gridDoc._id);
  stream.on('error', () => {
    if (!res.headersSent) res.statusCode = 404;
    res.destroy();
  });
  sendDownload(res, stream, file.name, gridDoc.length ?? file.size);
}

/** Deletes a stored file from both local disk cache and MongoDB GridFS. */
export async function deleteStoredFile(dataDir, orderCode, file) {
  try {
    await fs.promises.rm(localFilePath(dataDir, orderCode, file.stored_name), { force: true });
  } catch {
    /* ignore local cleanup errors */
  }
  const bucket = getBucket();
  if (!bucket) return;
  try {
    const gridDoc = await findGridFile(orderCode, file);
    if (gridDoc) await bucket.delete(gridDoc._id);
  } catch {
    /* ignore missing GridFS doc */
  }
}

/** Total persistent upload bytes stored in MongoDB GridFS. */
export async function gridfsUploadsBytes() {
  const db = mongoose.connection?.db;
  if (!db) return 0;
  try {
    const [row] = await db.collection(`${GRIDFS_BUCKET}.files`).aggregate([{ $group: { _id: null, total: { $sum: '$length' } } }]).toArray();
    return Number(row?.total || 0);
  } catch {
    return 0;
  }
}

/** Migrates any existing local-disk order files without a gridfs_id into MongoDB GridFS. */
export async function syncLocalUploadsToGridFS(dataDir, { Order, OrderFile }) {
  const bucket = getBucket();
  if (!bucket) return 0;
  const rows = await OrderFile.find({ $or: [{ gridfs_id: null }, { gridfs_id: '' }, { gridfs_id: { $exists: false } }] }).lean();
  if (!rows.length) return 0;

  const orderIds = [...new Set(rows.map((r) => r.order_id))];
  const orders = await Order.find({ id: { $in: orderIds } }).select('id code').lean();
  const codeByOrderId = new Map(orders.map((o) => [o.id, o.code]));

  let synced = 0;
  for (const row of rows) {
    const orderCode = codeByOrderId.get(row.order_id);
    if (!orderCode) continue;
    let fullPath;
    try {
      fullPath = localFilePath(dataDir, orderCode, row.stored_name);
    } catch {
      continue;
    }
    if (!fs.existsSync(fullPath)) continue;
    try {
      const existing = await findGridFile(orderCode, row);
      const gridfsId = existing
        ? String(existing._id)
        : await uploadBufferToGridFS(bucket, gridFilename(orderCode, row.stored_name), await fs.promises.readFile(fullPath), {
            orderCode,
            publicId: row.public_id,
            name: row.name,
          });
      await OrderFile.updateOne({ id: row.id }, { $set: { gridfs_id: gridfsId } });
      synced += 1;
    } catch {
      /* continue syncing remaining files */
    }
  }
  return synced;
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
