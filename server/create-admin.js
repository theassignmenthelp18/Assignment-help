// Creates a staff login, or resets its password, from the server's command line:
//
//   npm run create-admin -- you@yoursite.com
//   npm run create-admin -- you@yoursite.com --name "Your Name" --password "a long password"
//
// Without --password a strong password is generated and shown once. The account gets staff access
// and its email counts as confirmed, so if it is also listed in ADMIN_EMAILS it has full owner rights.
// Uses the same settings (.env, DATA_DIR) as the website, so run it where the site runs.
import crypto from 'node:crypto';
import { config } from './config.js';
import { connectMongo, closeMongo, User, Session, nextId } from './models.js';
import { hashPassword, checkPasswordStrength, isOwner, invalidateUserCache } from './auth.js';
import { flushRedisWrites } from './redis.js';
import { audit } from './audit.js';
import { normEmail, isEmail, text, now } from './util.js';

const USAGE = 'Usage: npm run create-admin -- you@yoursite.com [--name "Your Name"] [--password "a long password"]';

function parseArgs(argv) {
  const opts = {};
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith('--')) {
      const [key, inline] = arg.slice(2).split('=');
      opts[key] = inline ?? argv[++i];
    } else positional.push(arg);
  }
  return { ...opts, email: opts.email || positional[0] };
}

/** 4 groups of 4 letters/digits without look-alikes (0/O, 1/l/I), always with a digit. */
function generatePassword() {
  const alphabet = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (;;) {
    const chars = [...crypto.randomBytes(16)].map((b) => alphabet[b % alphabet.length]);
    const password = [0, 4, 8, 12].map((i) => chars.slice(i, i + 4).join('')).join('-');
    if (/\d/.test(password) && /[a-z]/i.test(password)) return password;
  }
}

const opts = parseArgs(process.argv.slice(2));
const email = normEmail(opts.email);
if (!isEmail(email)) {
  console.error(USAGE);
  process.exit(1);
}
const password = opts.password || generatePassword();
try {
  checkPasswordStrength(password);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

await connectMongo(config.mongoUri);
const hash = await hashPassword(password);
const existing = await User.findOne({ email }).lean();
const name = text(opts.name, 100);
const at = now();
let id;
if (existing) {
  await User.updateOne(
    { id: existing.id },
    {
      $set: {
        password_hash: hash,
        role: 'admin',
        name: name || existing.name,
        email_verified_at: existing.email_verified_at || at,
        disabled_at: null,
      },
    }
  );
  await Session.deleteMany({ user_id: existing.id });
  invalidateUserCache(existing.id, { revokeAll: true });
  await flushRedisWrites();
  id = existing.id;
} else {
  id = await nextId('users');
  await User.create({
    id,
    name: name || email.split('@')[0],
    email,
    password_hash: hash,
    role: 'admin',
    email_verified_at: at,
    created_at: at,
  });
}
await audit(null, existing ? 'staff.cli_update' : 'staff.cli_create', 'customer', id, `${existing ? 'Set a new password for' : 'Created'} the staff login ${email} on the server`);
await closeMongo();

const where = config.publicUrl
  ? `${config.publicUrl}/admin`
  : `http://localhost:5173/admin (npm run dev) or http://localhost:${config.port}/admin (npm start)`;
console.log(`
Staff login ${existing ? 'updated (new password)' : 'created'}${isOwner(email) ? ' (owner: listed in ADMIN_EMAILS)' : ''}
  Email:     ${email}
  Password:  ${opts.password ? '(the one you gave)' : password}
  Log in at: ${where}
${opts.password ? '' : '\nThis password is shown only once. Change it after logging in (website: Dashboard > Profile),\nor run this command again for a new one.\n'}`);
