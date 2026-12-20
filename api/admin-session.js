const { verifyAdminToken } = require('./_team-auth');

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
  if (req.method === 'OPTIONS') {
    res.setHeader('Allow', 'GET, OPTIONS');
    res.status(204).end();
    return;
  }
  res.setHeader('Cache-Control', 'no-store');
  const authHeader = (req.headers && req.headers.authorization) || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const token = bearer || parseCookies(req).obitech_admin_session || '';
  const session = verifyAdminToken(token);

  if (!session) {
    res.status(200).json({ authenticated: false, setupRequired: false, envConfigRequired: false });
    return;
  }

  res.status(200).json({
    authenticated: true,
    email: session.email,
    setupRequired: false,
    envConfigRequired: false
  });
};
