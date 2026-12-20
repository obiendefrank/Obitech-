const { verifyTeamCredentials, signAdminToken } = require('./_team-auth');

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.setHeader('Allow', 'POST, OPTIONS');
    res.status(204).end();
    return;
  }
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

  const envEmail = process.env.ADMIN_EMAIL || process.env.TEAM_EMAIL || '';
  const envPassword =
    process.env.TEAM_PASSCODE || process.env.ADMIN_PASSCODE || process.env.PASSCODE || '';

  const candidatePassword =
    typeof password === 'string' ? password : typeof passcode === 'string' ? passcode : '';

  const result = verifyTeamCredentials({
    email,
    password: candidatePassword,
    envEmail,
    envPassword
  });

  if (!result.ok) {
    res.status(401).json({ ok: false, isAdmin: false, error: 'Invalid email or password.' });
    return;
  }

  const token = signAdminToken(result.email);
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
    email: result.email,
    token,
    redirect: '/team-workspace'
  });
};
