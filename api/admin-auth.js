const crypto = require('crypto');

function getAuthorizedEmail() {
  return String(process.env.ADMIN_EMAIL || process.env.TEAM_EMAIL || '').trim().toLowerCase();
}

function getConfiguredPasscode() {
  return String(
    process.env.TEAM_PASSCODE || process.env.ADMIN_PASSCODE || process.env.PASSCODE || ''
  );
}

function timingSafeStringEqual(a, b) {
  const bufA = crypto.createHash('sha256').update(String(a || '')).digest();
  const bufB = crypto.createHash('sha256').update(String(b || '')).digest();
  return crypto.timingSafeEqual(bufA, bufB);
}

function getSessionSecret() {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  if (!global.__OBITECH_SESSION_SECRET__) {
    global.__OBITECH_SESSION_SECRET__ = crypto.randomBytes(32).toString('hex');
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

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  let body = req.body || {};
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      body = {};
    }
  }

  const { email, password, passcode, website_hp } = body;
  if (website_hp && String(website_hp).trim().length > 0) {
    res.status(400).json({ ok: false, isAdmin: false, error: 'Verification failed.' });
    return;
  }

  const envEmail = getAuthorizedEmail();
  const envPasscode = getConfiguredPasscode();
  if (!envEmail || !envPasscode) {
    res.status(503).json({
      ok: false,
      isAdmin: false,
      envConfigRequired: true,
      error: 'ADMIN_EMAIL and TEAM_PASSCODE are not configured in Vercel Environment Variables. Add both in Vercel Project Settings -> Environment Variables and redeploy.'
    });
    return;
  }

  const candidateEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const candidatePassword =
    typeof password === 'string' ? password : typeof passcode === 'string' ? passcode : '';

  const emailMatches = candidateEmail.length > 0 && timingSafeStringEqual(candidateEmail, envEmail);
  const passwordMatches = candidatePassword.length > 0 && timingSafeStringEqual(candidatePassword, envPasscode);

  if (!emailMatches || !passwordMatches) {
    res.status(401).json({ ok: false, isAdmin: false, error: 'Invalid email or password.' });
    return;
  }

  const token = signAdminToken(envEmail);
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
    email: envEmail,
    token,
    redirect: '/team-workspace'
  });
};
