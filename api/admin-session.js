const crypto = require('crypto');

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
  const secret = process.env.SESSION_SECRET || global.__OBITECH_SESSION_SECRET__;
  if (!secret) {
    res.status(200).json({ authenticated: false });
    return;
  }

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
