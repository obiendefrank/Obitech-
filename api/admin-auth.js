const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const SALT = 'obitech_salt_2026_v1';
const DEFAULT_EMAIL_HASH = 'd8c45ebcb5bc784b35fdf64c617f74eb92970795b1adb7d53722aad28d378a4b';
const FIREBASE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

const FIREBASE_PROJECT_ID = (() => {
  if (process.env.FIREBASE_PROJECT_ID) return process.env.FIREBASE_PROJECT_ID.trim();
  try {
    const cfgPath = path.join(__dirname, '..', 'firebase-applet-config.json');
    const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    if (cfg && cfg.projectId) return String(cfg.projectId).trim();
  } catch {
    // Fallback to configured project ID
  }
  return 'extreme-abacus-df38q';
})();

let cachedFirebaseCerts = { certs: null, expiresAt: 0 };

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

function getAuthorizedTeamEmail() {
  return (process.env.ADMIN_EMAIL && process.env.ADMIN_EMAIL.trim().toLowerCase()) || 'team@obitech-hub';
}

function timingSafeStringEqual(a, b) {
  const bufA = crypto.createHash('sha256').update(String(a || '')).digest();
  const bufB = crypto.createHash('sha256').update(String(b || '')).digest();
  return crypto.timingSafeEqual(bufA, bufB);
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

async function getFirebasePublicCerts(forceRefresh) {
  const now = Date.now();
  if (!forceRefresh && cachedFirebaseCerts.certs && now < cachedFirebaseCerts.expiresAt) {
    return cachedFirebaseCerts.certs;
  }
  const resp = await fetch(FIREBASE_CERTS_URL);
  if (!resp.ok) {
    throw new Error(`Unable to fetch Firebase public certificates (${resp.status})`);
  }
  const certs = await resp.json();
  const cacheControl = String(resp.headers.get('cache-control') || '');
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const ttlMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 3600 * 1000;
  cachedFirebaseCerts = { certs, expiresAt: now + Math.max(ttlMs, 60 * 1000) };
  return certs;
}

async function verifyFirebaseIdToken(idToken) {
  if (!idToken || typeof idToken !== 'string') return null;
  const parts = idToken.split('.');
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, sigB64] = parts;

  let header;
  let payload;
  try {
    header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8'));
    payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
  } catch {
    return null;
  }

  if (!header || header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
    return null;
  }
  const nowSec = Math.floor(Date.now() / 1000);
  if (
    !payload ||
    payload.aud !== FIREBASE_PROJECT_ID ||
    payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}` ||
    typeof payload.sub !== 'string' ||
    !payload.sub ||
    payload.sub.length > 128 ||
    typeof payload.exp !== 'number' ||
    payload.exp <= nowSec ||
    typeof payload.iat !== 'number' ||
    payload.iat > nowSec + 300 ||
    payload.email_verified !== true ||
    typeof payload.email !== 'string'
  ) {
    return null;
  }

  let certs = await getFirebasePublicCerts(false);
  let certPem = certs && certs[header.kid];
  if (!certPem) {
    certs = await getFirebasePublicCerts(true);
    certPem = certs && certs[header.kid];
  }
  if (!certPem) return null;

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();
  const isSigValid = verifier.verify(certPem, Buffer.from(sigB64, 'base64url'));
  if (!isSigValid) return null;

  return {
    uid: payload.sub,
    email: payload.email.trim().toLowerCase()
  };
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

  const { passcode, idToken, website_hp } = body;
  if (website_hp && String(website_hp).trim().length > 0) {
    res.status(400).json({ ok: false, isAdmin: false, error: 'Verification failed.' });
    return;
  }

  let authenticatedEmail = '';

  if (typeof passcode === 'string' && passcode.length > 0) {
    const envPasscode = String(
      process.env.TEAM_PASSCODE || process.env.ADMIN_PASSCODE || process.env.PASSCODE || ''
    );
    if (!envPasscode) {
      res.status(503).json({
        ok: false,
        isAdmin: false,
        envConfigRequired: true,
        error: 'TEAM_PASSCODE is not configured in Vercel Environment Variables. Add TEAM_PASSCODE in Vercel Project Settings -> Environment Variables and redeploy.'
      });
      return;
    }
    if (timingSafeStringEqual(passcode, envPasscode)) {
      authenticatedEmail = getAuthorizedTeamEmail();
    }
  } else if (typeof idToken === 'string' && idToken.length > 0) {
    try {
      const verifiedUser = await verifyFirebaseIdToken(idToken);
      if (verifiedUser && verifyAdminCredentials(verifiedUser.email)) {
        authenticatedEmail = verifiedUser.email;
      }
    } catch {
      res.status(503).json({
        ok: false,
        isAdmin: false,
        error: 'Unable to verify Google Sign-In right now. Please sign in with your Team Passcode.'
      });
      return;
    }
  }

  if (!authenticatedEmail) {
    res.status(401).json({ ok: false, isAdmin: false, error: 'Incorrect team passcode.' });
    return;
  }

  const token = signAdminToken(authenticatedEmail);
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
    email: authenticatedEmail,
    token,
    redirect: '/team-workspace'
  });
};
