const crypto = require('crypto');

// One-way salted scrypt verifiers (no plaintext email or password stored in source).
// Environment variables (ADMIN_EMAIL / TEAM_EMAIL and TEAM_PASSCODE / ADMIN_PASSCODE / PASSCODE)
// automatically override these verifiers when configured.
const DEFAULT_EMAIL_HASH =
  '9c1e21043f16948ec77999f7ce316c72:fac32cc41af3a81bd03f8d86ff92349dbe88bf1ddca2ced22b557aa3dbb83de49de6646589d0f78860be440da6458ea9314fb213d94a88ebd72aad15085e8933';
const DEFAULT_PASSWORD_HASH =
  '5d435c7e73f17518828b35b4678f326f:3d71d8f5f6d9eca2a17807f9b09a82641c0ecadbbb82bc9622e90f65ebd2691be943c8839622344c8fe45dccc090a0caae91337c44093f7fc169f143892b6e34';

function timingSafeStringEqual(a, b) {
  const bufA = crypto.createHash('sha256').update(String(a || '')).digest();
  const bufB = crypto.createHash('sha256').update(String(b || '')).digest();
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifyScryptHash(candidate, storedHash) {
  const value = String(candidate || '');
  if (!value || typeof storedHash !== 'string' || !storedHash.includes(':')) {
    return false;
  }
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(value, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function verifyBuiltInEmail(email) {
  const normalized = String(email || '').trim().toLowerCase();
  if (!normalized) return false;
  return verifyScryptHash(normalized, DEFAULT_EMAIL_HASH);
}

function verifyBuiltInPassword(password) {
  const raw = String(password || '');
  if (!raw) return false;
  return verifyScryptHash(raw, DEFAULT_PASSWORD_HASH);
}

function verifyTeamCredentials({ email, password, envEmail, envPassword }) {
  const candidateEmail = String(email || '').trim().toLowerCase();
  const candidatePassword = String(password || '');

  const normalizedEnvEmail = String(envEmail || '').trim().toLowerCase();
  const normalizedEnvPassword = String(envPassword || '');

  const emailMatches = normalizedEnvEmail
    ? candidateEmail.length > 0 && timingSafeStringEqual(candidateEmail, normalizedEnvEmail)
    : verifyBuiltInEmail(candidateEmail);

  const passwordMatches = normalizedEnvPassword
    ? candidatePassword.length > 0 && timingSafeStringEqual(candidatePassword, normalizedEnvPassword)
    : verifyBuiltInPassword(candidatePassword);

  if (emailMatches && passwordMatches) {
    return { ok: true, email: normalizedEnvEmail || candidateEmail };
  }
  return { ok: false, email: '' };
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

function verifyAdminToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!parsed || parsed.role !== 'admin' || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

module.exports = {
  timingSafeStringEqual,
  verifyScryptHash,
  verifyBuiltInEmail,
  verifyBuiltInPassword,
  verifyTeamCredentials,
  getSessionSecret,
  signAdminToken,
  verifyAdminToken
};
