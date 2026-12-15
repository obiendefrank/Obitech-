const crypto = require('crypto');

const SALT = 'obitech_salt_2026_v1';
const DEFAULT_EMAIL_HASH = 'd8c45ebcb5bc784b35fdf64c617f74eb92970795b1adb7d53722aad28d378a4b';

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

function parseCookies(req) {
  const header = (req.headers && req.headers.cookie) || '';
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return out;
}

module.exports = (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const secret = getSessionSecret();

  const authHeader = (req.headers && req.headers.authorization) || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const token = bearer || parseCookies(req).obitech_admin_session || '';

  const envConfigRequired = !(
    process.env.TEAM_PASSCODE ||
    process.env.ADMIN_PASSCODE ||
    process.env.PASSCODE
  );

  if (!token || !token.includes('.')) {
    res.status(200).json({ authenticated: false, setupRequired: false, envConfigRequired });
    return;
  }

  const parts = token.split('.');
  if (parts.length !== 2) {
    res.status(200).json({ authenticated: false, setupRequired: false, envConfigRequired });
    return;
  }

  const [payload, sig] = parts;
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    res.status(200).json({ authenticated: false, setupRequired: false, envConfigRequired });
    return;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!parsed || parsed.role !== 'admin' || parsed.exp < Date.now()) {
      res.status(200).json({ authenticated: false, setupRequired: false, envConfigRequired });
      return;
    }
    res.status(200).json({ authenticated: true, email: parsed.email, setupRequired: false, envConfigRequired });
  } catch {
    res.status(200).json({ authenticated: false, setupRequired: false, envConfigRequired });
  }
};
