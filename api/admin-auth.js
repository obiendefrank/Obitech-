const crypto = require('crypto');

const SALT = 'obitech_salt_2026_v1';
const DEFAULT_EMAIL_HASH = 'd8c45ebcb5bc784b35fdf64c617f74eb92970795b1adb7d53722aad28d378a4b';

function safeHashMatch(input, targetHashHex) {
  const derived = crypto.scryptSync(String(input || ''), SALT, 32);
  const expected = Buffer.from(targetHashHex, 'hex');
  return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
}

function verifyAdminCredentials(email) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (!normalizedEmail) return false;

  const envEmail = process.env.ADMIN_EMAIL ? process.env.ADMIN_EMAIL.trim().toLowerCase() : '';
  return envEmail
    ? normalizedEmail.length === envEmail.length &&
        crypto.timingSafeEqual(Buffer.from(normalizedEmail), Buffer.from(envEmail))
    : safeHashMatch(normalizedEmail, DEFAULT_EMAIL_HASH);
}

function getSessionSecret() {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  if (!global.__OBITECH_SESSION_SECRET__) {
    global.__OBITECH_SESSION_SECRET__ = crypto
      .createHmac('sha256', SALT)
      .update(`${DEFAULT_EMAIL_HASH}:session`)
      .digest('hex');
  }
  return global.__OBITECH_SESSION_SECRET__;
}

function signAdminToken(email) {
  const payload = Buffer.from(
    JSON.stringify({ role: 'admin', email, exp: Date.now() + 1000 * 60 * 60 * 12 })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

module.exports = (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const { email, website_hp } = req.body || {};
  if (website_hp && String(website_hp).trim().length > 0) {
    res.status(400).json({ ok: false, isAdmin: false, error: 'Verification failed.' });
    return;
  }
  if (!verifyAdminCredentials(email)) {
    res.status(401).json({ ok: false, isAdmin: false, error: 'Unauthorized team email address.' });
    return;
  }

  const token = signAdminToken(String(email || '').trim().toLowerCase());
  const proto = String((req.headers && req.headers['x-forwarded-proto']) || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  const isHttps = proto === 'https';
  const cookieFlags = isHttps
    ? 'HttpOnly; Secure; SameSite=None; Partitioned; Path=/; Max-Age=43200'
    : 'HttpOnly; SameSite=Lax; Path=/; Max-Age=43200';
  res.setHeader('Set-Cookie', `obitech_admin_session=${token}; ${cookieFlags}`);
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({
    ok: true,
    isAdmin: true,
    token,
    redirect: '/team-workspace'
  });
};
