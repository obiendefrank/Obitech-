const crypto = require('crypto');

const SALT = 'obitech_salt_2026_v1';
const DEFAULT_EMAIL_HASH = '462e716074e6b844808c1c82ae1c2ad72229b4d63754bb542745499a3bea4825';
const DEFAULT_PASS_HASH = 'eb15fa48fb970a6e89fd4ab9a65378bbf6c2a96582ec22825c79a312d3cd46e5';
const DEFAULT_PHONE_HASH = '8e2ee99e132e682a2d3aa139470c692d4078f9ec891a8645f761ca6618b88648';

function normalizePhone(raw) {
  const digits = String(raw || '').replace(/[^\d+]/g, '');
  if (digits.startsWith('+')) return digits;
  if (digits.startsWith('254')) return `+${digits}`;
  if (digits.startsWith('0') && digits.length === 10) return `+254${digits.slice(1)}`;
  if (digits.length === 9 && (digits.startsWith('7') || digits.startsWith('1'))) return `+254${digits}`;
  return digits ? `+${digits}` : '';
}

function safeHashMatch(input, targetHashHex) {
  const derived = crypto.scryptSync(String(input || ''), SALT, 32);
  const expected = Buffer.from(targetHashHex, 'hex');
  return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
}

function verifyAdminCredentials(email, password, phone) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const normalizedPhone = normalizePhone(phone);
  const rawPassword = String(password || '');

  const envEmail = process.env.ADMIN_EMAIL ? process.env.ADMIN_EMAIL.trim().toLowerCase() : '';
  const envPass = process.env.ADMIN_PASSWORD || '';
  const envPhone = process.env.ADMIN_PHONE ? normalizePhone(process.env.ADMIN_PHONE) : '';

  const emailOk = envEmail
    ? normalizedEmail === envEmail
    : safeHashMatch(normalizedEmail, DEFAULT_EMAIL_HASH);
  const passOk = envPass
    ? rawPassword.length === envPass.length &&
      crypto.timingSafeEqual(Buffer.from(rawPassword), Buffer.from(envPass))
    : safeHashMatch(rawPassword, DEFAULT_PASS_HASH);
  const phoneOk = envPhone
    ? normalizedPhone === envPhone
    : safeHashMatch(normalizedPhone, DEFAULT_PHONE_HASH);

  return emailOk && passOk && phoneOk;
}

function getSessionSecret() {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  if (!global.__OBITECH_SESSION_SECRET__) {
    global.__OBITECH_SESSION_SECRET__ = crypto
      .createHmac('sha256', SALT)
      .update(`${DEFAULT_EMAIL_HASH}:${DEFAULT_PASS_HASH}:${DEFAULT_PHONE_HASH}:session`)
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

  const { email, password, phone, website_hp } = req.body || {};
  if (website_hp && String(website_hp).trim().length > 0) {
    res.status(400).json({ ok: false, isAdmin: false, error: 'Verification failed.' });
    return;
  }
  if (!verifyAdminCredentials(email, password, phone)) {
    res.status(401).json({ ok: false, isAdmin: false, error: 'Invalid team credentials.' });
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
