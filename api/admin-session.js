const crypto = require('crypto');

const SALT = 'obitech_salt_2026_v1';
const DEFAULT_EMAIL_HASH = '462e716074e6b844808c1c82ae1c2ad72229b4d63754bb542745499a3bea4825';
const DEFAULT_PASS_HASH = 'eb15fa48fb970a6e89fd4ab9a65378bbf6c2a96582ec22825c79a312d3cd46e5';
const DEFAULT_PHONE_HASH = '8e2ee99e132e682a2d3aa139470c692d4078f9ec891a8645f761ca6618b88648';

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

  if (!token || !token.includes('.')) {
    res.status(200).json({ authenticated: false });
    return;
  }

  const parts = token.split('.');
  if (parts.length !== 2) {
    res.status(200).json({ authenticated: false });
    return;
  }

  const [payload, sig] = parts;
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    res.status(200).json({ authenticated: false });
    return;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!parsed || parsed.role !== 'admin' || parsed.exp < Date.now()) {
      res.status(200).json({ authenticated: false });
      return;
    }
    res.status(200).json({ authenticated: true, email: parsed.email });
  } catch {
    res.status(200).json({ authenticated: false });
  }
};
