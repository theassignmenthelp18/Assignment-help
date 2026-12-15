// MongoDB connection & Mongoose schemas (replacing SQLite tables with Mongoose collections).
import mongoose from 'mongoose';

const { Schema } = mongoose;

const counterSchema = new Schema({
  _id: { type: String, required: true },
  seq: { type: Number, default: 0 },
});

const Counter = mongoose.models.Counter || mongoose.model('Counter', counterSchema);

export async function nextId(name) {
  const doc = await Counter.findByIdAndUpdate(
    name,
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after' }
  ).lean();
  return doc.seq;
}

const userSchema = new Schema({
  id: { type: Number, required: true, unique: true, index: true },
  name: { type: String, required: true },
  email: { type: String, default: null, lowercase: true, trim: true },
  country_code: { type: String, default: '+91' },
  phone: { type: String, default: '' },
  phone_verified: { type: Number, default: 0 },
  password_hash: { type: String, default: null },
  role: { type: String, default: 'customer' },
  wallet_paise: { type: Number, default: 0 },
  phone_bonus_claimed: { type: Number, default: 0 },
  email_verified_at: { type: String, default: null },
  disabled_at: { type: String, default: null },
  last_login_at: { type: String, default: null },
  created_at: { type: String, required: true },
});
userSchema.index({ email: 1 }, { unique: true, sparse: true });
userSchema.index({ country_code: 1, phone: 1 }, { unique: true, partialFilterExpression: { phone_verified: 1 } });
userSchema.index({ created_at: -1 });

const sessionSchema = new Schema({
  token_hash: { type: String, required: true, unique: true, index: true },
  user_id: { type: Number, required: true, index: true },
  created_at: { type: String, required: true },
  expires_at: { type: String, required: true },
});

const walletTxSchema = new Schema({
  id: { type: Number, required: true, unique: true, index: true },
  user_id: { type: Number, required: true, index: true },
  type: { type: String, required: true },
  amount_paise: { type: Number, required: true },
  note: { type: String, required: true },
  created_at: { type: String, required: true },
});

const orderSchema = new Schema({
  id: { type: Number, required: true, unique: true, index: true },
  code: { type: String, unique: true, sparse: true, index: true },
  user_id: { type: Number, required: true, index: true },
  status: { type: String, required: true, index: true },
  service: { type: String, required: true },
  subject: { type: String, default: '' },
  level: { type: String, required: true },
  pages: { type: Number, required: true },
  words: { type: Number, required: true },
  urgency: { type: String, required: true },
  deadline: { type: String, required: true, index: true },
  topic: { type: String, default: '' },
  instructions: { type: String, default: '' },
  writer_slug: { type: String, default: null },
  writer_name: { type: String, default: null },
  coupon_code: { type: String, default: null },
  coupon_percent: { type: Number, default: 0 },
  price_json: { type: String, required: true },
  created_at: { type: String, required: true },
  paid_at: { type: String, default: null },
  updated_at: { type: String, required: true },
});
orderSchema.index({ status: 1, deadline: 1 });
orderSchema.index({ paid_at: 1, created_at: -1 });

const orderTimelineSchema = new Schema({
  id: { type: Number, required: true, unique: true, index: true },
  order_id: { type: Number, required: true, index: true },
  status: { type: String, required: true },
  at: { type: String, required: true },
});

const orderFileSchema = new Schema({
  id: { type: Number, required: true, unique: true, index: true },
  public_id: { type: String, required: true, unique: true },
  order_id: { type: Number, required: true, index: true },
  kind: { type: String, required: true },
  name: { type: String, required: true },
  size: { type: Number, required: true },
  stored_name: { type: String, required: true },
  gridfs_id: { type: String, default: null },
  content_type: { type: String, default: '' },
  uploaded_by: { type: Number, default: null },
  created_at: { type: String, required: true },
});

const orderMessageSchema = new Schema({
  id: { type: Number, required: true, unique: true, index: true },
  order_id: { type: Number, required: true, index: true },
  sender: { type: String, required: true },
  author_id: { type: Number, default: null },
  text: { type: String, required: true },
  created_at: { type: String, required: true },
});

const orderNoteSchema = new Schema({
  id: { type: Number, required: true, unique: true, index: true },
  order_id: { type: Number, required: true, index: true },
  author_id: { type: Number, default: null },
  text: { type: String, required: true },
  created_at: { type: String, required: true },
});

const paymentSchema = new Schema({
  id: { type: Number, required: true, unique: true, index: true },
  order_id: { type: Number, required: true, index: true },
  provider: { type: String, required: true },
  reference: { type: String, default: null },
  method: { type: String, default: '' },
  note: { type: String, default: '' },
  recorded_by: { type: Number, default: null },
  amount_paise: { type: Number, required: true },
  wallet_paise: { type: Number, default: 0 },
  status: { type: String, required: true },
  created_at: { type: String, required: true },
  paid_at: { type: String, default: null },
});
paymentSchema.index({ provider: 1, reference: 1 });
paymentSchema.index({ status: 1, paid_at: -1 });

const leadSchema = new Schema({
  id: { type: Number, required: true, unique: true, index: true },
  type: { type: String, required: true },
  name: { type: String, default: '' },
  email: { type: String, default: '' },
  country_code: { type: String, default: '' },
  phone: { type: String, default: '' },
  subject: { type: String, default: '' },
  message: { type: String, default: '' },
  details_json: { type: String, default: '{}' },
  user_id: { type: Number, default: null },
  status: { type: String, default: 'new', index: true },
  notes: { type: String, default: '' },
  ip: { type: String, default: '' },
  created_at: { type: String, required: true },
});

const reviewSchema = new Schema({
  id: { type: Number, required: true, unique: true, index: true },
  name: { type: String, required: true },
  rating: { type: Number, required: true },
  text: { type: String, required: true },
  location: { type: String, default: '' },
  status: { type: String, default: 'pending', index: true },
  user_id: { type: Number, default: null },
  created_at: { type: String, required: true },
});

const passwordResetSchema = new Schema({
  token_hash: { type: String, required: true, unique: true, index: true },
  user_id: { type: Number, required: true, index: true },
  expires_at: { type: String, required: true },
  used_at: { type: String, default: null },
});

const otpCodeSchema = new Schema({
  id: { type: Number, required: true, unique: true, index: true },
  purpose: { type: String, required: true },
  country_code: { type: String, required: true },
  phone: { type: String, required: true },
  user_id: { type: Number, default: null },
  code_hash: { type: String, required: true },
  attempts: { type: Number, default: 0 },
  expires_at: { type: String, required: true },
  created_at: { type: String, required: true },
});
otpCodeSchema.index({ country_code: 1, phone: 1, purpose: 1 });

const couponSchema = new Schema({
  id: { type: Number, required: true, unique: true, index: true },
  code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  title: { type: String, required: true },
  percent: { type: Number, required: true },
  description: { type: String, default: '' },
  terms: { type: String, default: '' },
  audience: { type: String, default: 'any' },
  active: { type: Number, default: 1 },
  show_on_site: { type: Number, default: 1 },
  max_uses: { type: Number, default: null },
  used_count: { type: Number, default: 0 },
  expires_at: { type: String, default: null },
  sort: { type: Number, default: 0 },
  created_at: { type: String, required: true },
  updated_at: { type: String, required: true },
});

const writerSchema = new Schema({
  id: { type: Number, required: true, unique: true, index: true },
  slug: { type: String, required: true, unique: true, index: true },
  name: { type: String, required: true },
  subject: { type: String, required: true },
  subjects_json: { type: String, default: '[]' },
  degree: { type: String, default: '' },
  university: { type: String, default: '' },
  bio: { type: String, default: '' },
  rating: { type: Number, default: 5 },
  orders_count: { type: Number, default: 0 },
  experience: { type: Number, default: 0 },
  success_rate: { type: Number, default: 0 },
  response_time: { type: String, default: '' },
  joined: { type: Number, default: null },
  active: { type: Number, default: 1 },
  featured: { type: Number, default: 0 },
  sort: { type: Number, default: 0 },
  created_at: { type: String, required: true },
  updated_at: { type: String, required: true },
});

const auditLogSchema = new Schema({
  id: { type: Number, required: true, unique: true, index: true },
  actor_id: { type: Number, default: null },
  action: { type: String, required: true },
  target_type: { type: String, default: '' },
  target_id: { type: String, default: '' },
  summary: { type: String, default: '' },
  created_at: { type: String, required: true },
});
auditLogSchema.index({ target_type: 1, target_id: 1 });

const metaSchema = new Schema({
  key: { type: String, required: true, unique: true },
  value: { type: String, default: '' },
});

export const User = mongoose.models.User || mongoose.model('User', userSchema);
export const Session = mongoose.models.Session || mongoose.model('Session', sessionSchema);
export const WalletTransaction = mongoose.models.WalletTransaction || mongoose.model('WalletTransaction', walletTxSchema);
export const Order = mongoose.models.Order || mongoose.model('Order', orderSchema);
export const OrderTimeline = mongoose.models.OrderTimeline || mongoose.model('OrderTimeline', orderTimelineSchema);
export const OrderFile = mongoose.models.OrderFile || mongoose.model('OrderFile', orderFileSchema);
export const OrderMessage = mongoose.models.OrderMessage || mongoose.model('OrderMessage', orderMessageSchema);
export const OrderNote = mongoose.models.OrderNote || mongoose.model('OrderNote', orderNoteSchema);
export const Payment = mongoose.models.Payment || mongoose.model('Payment', paymentSchema);
export const Lead = mongoose.models.Lead || mongoose.model('Lead', leadSchema);
export const Review = mongoose.models.Review || mongoose.model('Review', reviewSchema);
export const PasswordReset = mongoose.models.PasswordReset || mongoose.model('PasswordReset', passwordResetSchema);
export const OtpCode = mongoose.models.OtpCode || mongoose.model('OtpCode', otpCodeSchema);
export const Coupon = mongoose.models.Coupon || mongoose.model('Coupon', couponSchema);
export const Writer = mongoose.models.Writer || mongoose.model('Writer', writerSchema);
export const AuditLog = mongoose.models.AuditLog || mongoose.model('AuditLog', auditLogSchema);
export const Meta = mongoose.models.Meta || mongoose.model('Meta', metaSchema);

export async function connectMongo(uri) {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  mongoose.set('strictQuery', true);
  try {
    await mongoose.connect(uri, {
      maxPoolSize: 10,
      minPoolSize: 2,
      serverSelectionTimeoutMS: 5000,
    });
  } catch (err) {
    if (err?.code === 8000 || /bad auth/i.test(err?.message || '')) {
      const m = String(uri).match(/^mongodb(?:\+srv)?:\/\/([^:]+):([^@]+)@([^/?]+)/i);
      const user = m ? m[1] : '(unknown)';
      const pass = m ? m[2] : '';
      const host = m ? m[3] : '(unknown)';
      const hints = [];
      if (/[<>]/.test(pass)) hints.push('remove < > around password');
      if (/\s/.test(pass)) hints.push('remove spaces in password');
      console.error(`[mongodb] Auth failed for user="${user}" host="${host}". Check Atlas -> Database Access.${hints.length ? ' Hint: ' + hints.join(', ') : ''}`);
    }
    throw err;
  }
  const safeUri = String(uri).replace(/\/\/[^/@]+@/, '//***:***@');
  console.log(`[mongodb] Connected to ${safeUri}`);
  return mongoose.connection;
}

export async function closeMongo() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
