const express = require('express');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');
const {
  timingSafeStringEqual,
  verifyBuiltInEmail,
  verifyTeamCredentials
} = require('./api/_team-auth');

const app = express();
const PORT = process.env.PORT || 3000;
const HOST = '0.0.0.0';
const ROOT_DIR = __dirname;
const UPLOADS_DIR = path.join(ROOT_DIR, 'uploads');
const DATA_STORE_PATH = path.join(UPLOADS_DIR, 'hub-data.json');
const SITE_URL = 'https://obitech-hub.vercel.app';

const PLATFORM_ENV_KEYS = new Set(Object.keys(process.env));

function readDotEnvMap() {
  const out = {};
  try {
    const envPath = path.join(ROOT_DIR, '.env');
    if (fs.existsSync(envPath)) {
      const rawEnv = fs.readFileSync(envPath, 'utf8');
      for (const line of rawEnv.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const eqIdx = trimmed.indexOf('=');
        if (eqIdx > 0) {
          const key = trimmed.slice(0, eqIdx).trim();
          let val = trimmed.slice(eqIdx + 1).trim();
          if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
            val = val.slice(1, -1);
          }
          out[key] = val;
        }
      }
    }
  } catch {
    // Ignore .env read errors in serverless/read-only environments
  }
  return out;
}

function getEnvValue(key) {
  if (PLATFORM_ENV_KEYS.has(key) && process.env[key] !== undefined && String(process.env[key]).length > 0) {
    return String(process.env[key]);
  }
  const dotEnv = readDotEnvMap();
  if (Object.prototype.hasOwnProperty.call(dotEnv, key) && String(dotEnv[key]).length > 0) {
    return String(dotEnv[key]);
  }
  return process.env[key] !== undefined ? String(process.env[key]) : '';
}

// Populate process.env from .env at boot without overwriting platform environment variables
for (const [k, v] of Object.entries(readDotEnvMap())) {
  if (!(k in process.env)) {
    process.env[k] = v;
  }
}

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// Server-side session signing secret (reads SESSION_SECRET env var, otherwise random in-memory key)
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

function hasHackingScript(value) {
  const str = String(value || '');
  return /<\s*\/?\s*(script|iframe|object|embed|svg|style|link|meta)\b|javascript\s*:|vbscript\s*:|data\s*:\s*text\/html|\bon(?:error|load|click|mouseover|focus|submit)\s*=|document\.cookie|window\.location|\beval\s*\(/i.test(str);
}

app.disable('x-powered-by');
app.set('trust proxy', true);

const CSP_HEADER = [
  "default-src 'self' https: data: blob:",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https: blob:",
  "style-src 'self' 'unsafe-inline' https:",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data: https:",
  "media-src 'self' data: blob: https:",
  "connect-src 'self' https: wss: ws: data: blob:",
  "frame-src 'self' https: data: blob:",
  "worker-src 'self' blob: https:",
  "object-src 'self' data: blob: https:",
  "base-uri 'self'",
  "form-action 'self' https:",
  "frame-ancestors 'self' https://aistudio.google.com https://*.google.com https://*.googleusercontent.com https://*.usercontent.goog http://localhost:* http://127.0.0.1:*"
].join('; ');

const PERMISSIONS_POLICY_HEADER = [
  'camera=()',
  'microphone=()',
  'geolocation=()',
  'payment=()',
  'usb=()',
  'autoplay=(self "https://embed.tawk.to" "https://*.tawk.to")',
  'fullscreen=(self "https://www.youtube.com" "https://www.openstreetmap.org" "https://embed.tawk.to")'
].join(', ');

// Security headers configured to protect the platform without restricting chat widgets, videos, auth popups, or preview iframes
app.use((req, res, next) => {
  res.setHeader('Content-Security-Policy', CSP_HEADER);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-DNS-Prefetch-Control', 'off');
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  res.setHeader('Permissions-Policy', PERMISSIONS_POLICY_HEADER);
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.setHeader('Cross-Origin-Embedder-Policy', 'unsafe-none');

  const fetchDest = String(req.headers['sec-fetch-dest'] || '').toLowerCase();
  const fetchSite = String(req.headers['sec-fetch-site'] || '').toLowerCase();
  const referer = String(req.headers.referer || '').toLowerCase();
  const isPreviewIframe =
    fetchDest === 'iframe' ||
    fetchSite === 'cross-site' ||
    /google\.com|googleusercontent\.com|usercontent\.goog|localhost|127\.0\.0\.1/.test(referer);
  if (!isPreviewIframe) {
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  }
  next();
});

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '256kb' }));

function normalizePhone(raw) {
  const digits = String(raw || '').replace(/[^\d+]/g, '');
  if (digits.startsWith('+')) return digits;
  if (digits.startsWith('254')) return `+${digits}`;
  if (digits.startsWith('0') && digits.length === 10) return `+254${digits.slice(1)}`;
  if (digits.length === 9 && (digits.startsWith('7') || digits.startsWith('1'))) return `+254${digits}`;
  return digits ? `+${digits}` : '';
}

function getAuthorizedTeamEmail() {
  return (getEnvValue('ADMIN_EMAIL') || getEnvValue('TEAM_EMAIL')).trim().toLowerCase();
}

function getConfiguredEnvPasscode() {
  return (
    getEnvValue('TEAM_PASSCODE') ||
    getEnvValue('ADMIN_PASSCODE') ||
    getEnvValue('PASSCODE') ||
    ''
  );
}

function getPasscodeStatus() {
  const envEmail = getAuthorizedTeamEmail();
  const envPasscode = getConfiguredEnvPasscode();
  if (envEmail.length > 0 && envPasscode.length > 0) {
    return { configured: true, source: 'env', setupRequired: false };
  }
  return { configured: true, source: 'builtin', setupRequired: false };
}

function verifyAdminCredentials(email) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (!normalizedEmail) return false;
  const envEmail = getAuthorizedTeamEmail();
  if (envEmail) {
    return timingSafeStringEqual(normalizedEmail, envEmail);
  }
  return verifyBuiltInEmail(normalizedEmail);
}

const FIREBASE_PROJECT_ID = (() => {
  if (process.env.FIREBASE_PROJECT_ID) return process.env.FIREBASE_PROJECT_ID.trim();
  try {
    const cfg = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'firebase-applet-config.json'), 'utf8'));
    if (cfg && cfg.projectId) return String(cfg.projectId).trim();
  } catch {
    // Fallback to configured project ID
  }
  return 'extreme-abacus-df38q';
})();

const FIREBASE_CERTS_URL = 'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
let cachedFirebaseCerts = { certs: null, expiresAt: 0 };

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

function verifyTeamPasscode(inputPasscode) {
  const candidate = String(inputPasscode || '');
  if (!candidate) return false;

  const envPasscode = getConfiguredEnvPasscode();
  if (envPasscode.length > 0) {
    return timingSafeStringEqual(candidate, envPasscode);
  }

  const data = readHubData();
  if (typeof data.teamPasscodeHash !== 'string' || !data.teamPasscodeHash.includes(':')) {
    return false;
  }
  const [salt, expectedHex] = data.teamPasscodeHash.split(':');
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(candidate, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
}

function signAdminToken(email) {
  const payload = Buffer.from(
    JSON.stringify({ role: 'admin', email, exp: Date.now() + 1000 * 60 * 60 * 12 })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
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

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      out[k] = decodeURIComponent(v);
    }
  }
  return out;
}

function isSameOriginMutation(req) {
  const origin = req.headers.origin;
  const rawHost = req.headers['x-forwarded-host'] || req.headers.host || '';
  const host = String(rawHost).split(',')[0].trim();
  if (!origin) return req.headers['x-requested-with'] === 'XMLHttpRequest';
  try {
    const originHost = new URL(origin).host;
    return originHost === host;
  } catch {
    return false;
  }
}

function getSessionFromReq(req) {
  const authHeader = req.headers.authorization || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const cookies = parseCookies(req);
  const cookieToken = cookies.obitech_admin_session || '';
  return {
    bearerToken,
    session: verifyAdminToken(bearerToken) || verifyAdminToken(cookieToken)
  };
}

function hasValidAdminSession(req) {
  return Boolean(getSessionFromReq(req).session);
}

function requireAdmin(req, res, next) {
  const { bearerToken, session } = getSessionFromReq(req);
  if (!session) {
    return res.status(401).json({ error: 'Team authentication required' });
  }
  if (!bearerToken && !isSameOriginMutation(req)) {
    return res.status(403).json({ error: 'Cross-origin request blocked' });
  }
  req.adminSession = session;
  return next();
}

// Security utilities: IP normalization, exploit detection, honeypot traps & IP blocking
function normalizeIp(raw) {
  let ip = String(raw || '').trim();
  if (!ip) return 'unknown';
  if (ip.includes(',')) ip = ip.split(',')[0].trim();
  if (ip.startsWith('::ffff:')) ip = ip.slice(7);
  if (ip === '::1') ip = '127.0.0.1';
  // Strip IPv4 port if included (e.g. 1.2.3.4:5678)
  if (/^\d{1,3}(?:\.\d{1,3}){3}:\d+$/.test(ip)) {
    ip = ip.split(':')[0];
  }
  ip = ip.replace(/[^0-9a-fA-F:.]/g, '').slice(0, 64);
  return ip || 'unknown';
}

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'] || req.headers['x-real-ip'];
  if (forwarded) return normalizeIp(forwarded);
  return normalizeIp(req.ip || (req.socket && req.socket.remoteAddress) || '');
}

const EXPLOIT_SIGNATURES = [
  { category: 'Path Traversal / LFI', regex: /(?:\.\.[/\\]|%2e%2e(?:%2f|%5c|\/|\\)|\/etc\/(?:passwd|shadow|hosts)|c:\\windows\\win\.ini|\0)/i },
  { category: 'SQL Injection', regex: /(?:\bunion\s+(?:all\s+)?select\b|\bdrop\s+table\b|\btruncate\s+table\b|'\s*(?:or|and)\s+['"]?\d+['"]?\s*=\s*['"]?\d+|\b(?:sleep|benchmark)\s*\(\s*\d+\s*\)|\bwaitfor\s+delay\b|\bxp_cmdshell\b)/i },
  { category: 'RCE / Template / Log4Shell', regex: /(?:\$\{\s*(?:jndi|env|sys|lower|upper)\s*:|\{\{\s*7\s*\*\s*7\s*\}\}|\#\{\s*7\s*\*\s*7\s*\}|;\s*(?:cat|ls|id|whoami|uname)\b|\|\s*(?:wget|curl|nc|bash|sh)\b|\bcmd\.exe\b|\/bin\/sh\b)/i },
  { category: 'XSS / Script Injection', regex: /(?:<\s*\/?\s*(?:script|iframe|object|embed|svg)\b|javascript\s*:|vbscript\s*:|data\s*:\s*text\/html|\bon(?:error|load|mouseover|focus)\s*=|document\.cookie|\beval\s*\()/i }
];

function detectExploitSignature(value) {
  const raw = String(value || '');
  if (!raw) return null;
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    decoded = raw;
  }
  for (const sig of EXPLOIT_SIGNATURES) {
    if (sig.regex.test(raw) || sig.regex.test(decoded)) {
      return sig.category;
    }
  }
  return null;
}

function flattenInspectableStrings(obj, depth = 0, out = []) {
  if (depth > 4 || out.length > 60 || obj == null) return out;
  if (typeof obj === 'string') {
    out.push(obj.slice(0, 2000));
  } else if (Array.isArray(obj)) {
    for (const item of obj.slice(0, 25)) flattenInspectableStrings(item, depth + 1, out);
  } else if (typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj).slice(0, 30)) {
      out.push(String(k));
      flattenInspectableStrings(v, depth + 1, out);
    }
  }
  return out;
}

const failedAuthAttempts = new Map();
const blockedRetryThrottle = new Map();
const MAX_SECURITY_LOGS = 250;
const AUTH_WINDOW_MS = 10 * 60 * 1000;
const AUTH_MAX_FAILURES = 8;

const DEFAULT_SERVICES = [
  {
    id: 'digital-skills',
    category: 'Digital Skills',
    title: 'Online & Physical Classes',
    costLabel: 'Per skill',
    costValue: '$65',
    filterTag: 'soon',
    image: 'assets/images/digital_skills_training_1796675144504.jpg',
    imageAlt: 'Online and physical digital skills training workshop',
    summary: 'Helping in building Practical training in computer literacy, online safety, productivity tools, online jobs & technological skills.',
    description: 'Our Digital Skills program offers both online sessions (via Google Meet on Android or Zoom on Windows) and physical hands-on classes at our Nakuru and Mombasa branches. Learners build real fluency in office productivity suites, digital hygiene, freelance remote-work tools, and foundational software workflows backed by our 30-day satisfaction guarantee.',
    highlights: [
      'Hands-on practical assignments & live instructor guidance',
      'Available both online (Google Meet / Zoom) and at Nakuru & Mombasa branches',
      'Covers productivity tools, online safety, and remote digital job readiness',
      'Verified completion certificate eligible upon assessment'
    ],
    isBuiltIn: true
  },
  {
    id: 'digital-forensics',
    category: 'Digital Forensics & Cyber crime investigation',
    title: 'Forensics & Investigation',
    costLabel: 'Service Cost',
    costValue: '$150',
    filterTag: 'imp',
    image: 'assets/images/digital_forensics_lab_1796675144404.jpg',
    imageAlt: 'Digital forensics and cybercrime evidence investigation lab',
    summary: 'Professional, We help companies and organizations in recovering and analyzing of digital evidence from phones & computers.',
    description: 'OBITECH-HUB assists individuals, businesses, and institutions in preserving, recovering, and analyzing digital evidence from smartphones, Windows computers, and network logs. Every investigation follows strict chain-of-custody acquisition procedures and produces clear, court-ready forensic findings.',
    highlights: [
      'Forensic imaging & deleted-data recovery for phones and computers',
      'Strict chain-of-custody documentation and timeline reconstruction',
      'Fraud, cybercrime, and unauthorized access log analysis',
      'Detailed technical and executive investigation report'
    ],
    isBuiltIn: true
  },
  {
    id: 'cybersecurity-audit',
    category: 'Cybersecurity Audit & vulnerability assessment',
    title: 'Hire Our Cyber security Team',
    costLabel: 'Team Cost',
    costValue: '$500',
    filterTag: 'soon',
    image: 'assets/images/cybersecurity_audit_team_1796675144933.jpg',
    imageAlt: 'Cybersecurity audit and vulnerability assessment team',
    summary: 'Our Specialist team Identifies and fix security weaknesses before hackers exploit them.',
    description: 'Designed for SMEs, NGOs, schools, and growing enterprises, our cybersecurity audit evaluates your networks, web applications, cloud permissions, and staff configurations. You receive a prioritized vulnerability matrix and hands-on patching guidance from our specialists.',
    highlights: [
      'Comprehensive network, web app, and configuration weakness scanning',
      'Risk-ranked remediation roadmap tailored to your engineering stack',
      'Credential, access-control, and firewall posture review',
      'Post-fix verification re-scan included'
    ],
    isBuiltIn: true
  },
  {
    id: 'career-mentorship',
    category: 'Career Mentorship in Tech & Cybersecurity',
    title: 'Career Mentorship',
    costLabel: 'Service Cost',
    costValue: '$25',
    filterTag: 'att',
    image: 'assets/images/tech_career_mentorship_1796675144769.jpg',
    imageAlt: 'Tech and cybersecurity career mentorship session',
    summary: 'We provide Guidance, certification prep and hands-on mentorship for aspiring tech professionals.',
    description: 'Whether you are transitioning into ethical hacking, digital forensics, software engineering, or UI/UX design, our mentors map out a concrete 90-day learning path, review your GitHub/Vercel projects, and prepare you for interviews and industry certifications.',
    highlights: [
      'Personalized cybersecurity or software engineering career roadmap',
      'Portfolio, CV, and live Git/Vercel project review',
      'Certification preparation strategy and lab practice tips',
      'Direct Q&A with practicing OBITECH-HUB specialists'
    ],
    isBuiltIn: true
  },
  {
    id: 'ethical-hacking',
    category: 'Ethical Hacking & Penetration Testing',
    title: 'Hire Our best Team',
    costLabel: 'Service Fee',
    costValue: '$550',
    filterTag: 'att',
    image: 'assets/images/ethical_hacking_pentest_1796675145574.jpg',
    imageAlt: 'Ethical hacking and penetration testing workstation',
    summary: 'We Help by Testing organizations and companies systems like a hacker in order to strengthen the defenses.',
    description: 'Our ethical hacking team conducts controlled, authorized penetration tests against your web applications, APIs, internal networks, and authentication flows. Instead of automated noise alone, we validate exploitability and show your team exactly how to close every attack path.',
    highlights: [
      'Manual & automated OWASP Web, API, and network penetration testing',
      'Authentication, privilege escalation, and business-logic checks',
      'Proof-of-concept findings with clear developer remediation steps',
      'Executive risk summary plus re-test validation after fixes'
    ],
    isBuiltIn: true
  },
  {
    id: 'awareness-training',
    category: 'Cybersecurity Awareness Training',
    title: 'Awareness & Training',
    costLabel: 'Training Fee',
    costValue: '$55',
    filterTag: 'imp',
    image: 'assets/images/cybersecurity_awareness_training_1796675145841.jpg',
    imageAlt: 'Cybersecurity awareness and phishing prevention seminar',
    summary: "We help organizations, Education institutions, industries and NGO's To Train staff or students to avoid phishing, scams and online threats.",
    description: 'Human error is the leading entry point in cyber incidents. Our interactive awareness workshops train employees, educators, and students to spot fraudulent emails, SMS/WhatsApp scams, weak passwords, and unsafe downloads using practical real-world drills.',
    highlights: [
      'Tailored workshops for organizations, schools, industries, and NGOs',
      'Practical phishing, scam, and social engineering recognition drills',
      'Password hygiene, MFA adoption, and safe remote-work habits',
      'Available virtually nationwide or on-site in Kenya'
    ],
    isBuiltIn: true
  },
  {
    id: 'parental-control',
    category: 'Parental Control & Social Media Safety Solutions',
    title: 'Control & Safety',
    costLabel: 'Service Cost',
    costValue: '$100',
    filterTag: 'imp att',
    image: 'assets/images/parental_control_safety.svg',
    imageAlt: 'Parental control and social media safety protection solutions',
    summary: 'As a team We help in protecting children and families from online abuse and exposure.',
    description: 'We help parents, guardians, and schools configure reliable device-level parental controls, DNS content filtering, screen-time boundaries, and private social media safety settings so children can learn online safely without intrusive friction.',
    highlights: [
      'Device & home router DNS filtering setup for Android, iOS, and Windows',
      'Social media privacy hardening and safe account configuration',
      'Parent & youth orientation on preventing online grooming and scams',
      'Ongoing support for family safety adjustments'
    ],
    isBuiltIn: true
  },
  {
    id: 'it-consultancy',
    category: 'IT Consultancy & System Security Hardening',
    title: 'IT & Security',
    costLabel: 'Service Fee',
    costValue: '$400',
    filterTag: 'soon imp',
    image: 'assets/images/it_security_hardening.svg',
    imageAlt: 'IT consultancy and system security hardening architecture',
    summary: 'As a Team We provide Expert advice, setup and hardening of networks, systems and websites.',
    description: 'Our IT consultancy team partners with growing businesses to design resilient network segmentation, enforce least-privilege access, configure automated backups, and harden servers and workstations against ransomware and misconfigurations.',
    highlights: [
      'End-to-end IT architecture advisory & secure network setup',
      'Server, endpoint, firewall, and cloud configuration hardening',
      'Encrypted backup strategy and disaster-recovery readiness',
      'Documentation and handover training for your internal IT staff'
    ],
    isBuiltIn: true
  },
  {
    id: 'web-security',
    category: 'Website & System Security Services',
    title: 'Web and Security',
    costLabel: 'Service Cost',
    costValue: '$400',
    filterTag: 'att soon',
    image: 'assets/images/web_security_services.svg',
    imageAlt: 'Website and system security malware removal and WAF protection',
    summary: 'Our team help by building Secure website, softwares, malware removal and ongoing protection.',
    description: 'Whether you need a brand-new security-hardened website, recovery from a website hack/defacement, or ongoing Web Application Firewall (WAF) protection, our engineering and security specialists keep your online presence fast, clean, and protected.',
    highlights: [
      'Secure website & web application development with clean code standards',
      'Rapid malware cleanup, backdoor removal, and blacklist recovery',
      'HTTPS/TLS, security headers, WAF, and uptime monitoring setup',
      'Ongoing maintenance and security update protection'
    ],
    isBuiltIn: true
  }
];

function readHubData() {
  let raw = {};
  try {
    if (fs.existsSync(DATA_STORE_PATH)) {
      raw = JSON.parse(fs.readFileSync(DATA_STORE_PATH, 'utf8')) || {};
    }
  } catch {
    raw = {};
  }
  const deletedServiceIds = Array.isArray(raw.deletedServiceIds) ? raw.deletedServiceIds : [];
  const deletedSet = new Set(deletedServiceIds);
  const services = Array.isArray(raw.services)
    ? raw.services
    : DEFAULT_SERVICES.filter((s) => !deletedSet.has(s.id)).map((s) => ({ ...s }));

  return {
    teamEmail: typeof raw.teamEmail === 'string' ? raw.teamEmail.trim().toLowerCase() : '',
    teamPasscodeHash: typeof raw.teamPasscodeHash === 'string' ? raw.teamPasscodeHash : '',
    certificates: Array.isArray(raw.certificates) ? raw.certificates : [],
    newsItems: Array.isArray(raw.newsItems) ? raw.newsItems : [],
    mediaResources: Array.isArray(raw.mediaResources) ? raw.mediaResources : [],
    userAccounts: Array.isArray(raw.userAccounts) ? raw.userAccounts : [],
    services,
    deletedServiceIds,
    blockedIps: Array.isArray(raw.blockedIps) ? raw.blockedIps : [],
    securityLogs: Array.isArray(raw.securityLogs) ? raw.securityLogs : []
  };
}

function writeHubData(data) {
  fs.writeFileSync(DATA_STORE_PATH, JSON.stringify(data, null, 2), 'utf8');
}

function recordSecurityEvent({
  ip,
  target,
  method = 'GET',
  category = 'Honeypot Trap',
  outcome = 'Blocked (Unsuccessful)',
  succeeded = false,
  userAgent = '',
  detail = '',
  shouldBlock = true,
  blockReason = ''
}) {
  const cleanIp = normalizeIp(ip);
  const now = new Date().toISOString();
  const data = readHubData();

  const logEntry = {
    id: crypto.randomUUID(),
    ip: cleanIp,
    target: String(target || '/').slice(0, 300),
    method: String(method || 'GET').toUpperCase().slice(0, 12),
    category: String(category || 'Security Event').slice(0, 80),
    outcome: String(outcome || 'Blocked (Unsuccessful)').slice(0, 80),
    succeeded: Boolean(succeeded),
    userAgent: String(userAgent || '').slice(0, 220),
    detail: String(detail || '').slice(0, 320),
    timestamp: now
  };

  data.securityLogs.unshift(logEntry);
  if (data.securityLogs.length > MAX_SECURITY_LOGS) {
    data.securityLogs = data.securityLogs.slice(0, MAX_SECURITY_LOGS);
  }

  if (shouldBlock && cleanIp && cleanIp !== 'unknown') {
    const existing = data.blockedIps.find((entry) => entry.ip === cleanIp);
    if (existing) {
      existing.hitCount = (Number(existing.hitCount) || 1) + 1;
      existing.lastSeenAt = now;
      existing.target = logEntry.target;
      if (blockReason) existing.reason = String(blockReason).slice(0, 200);
    } else {
      data.blockedIps.unshift({
        ip: cleanIp,
        reason: String(blockReason || category || 'Honeypot trap triggered').slice(0, 200),
        target: logEntry.target,
        method: logEntry.method,
        hitCount: 1,
        blockedAt: now,
        lastSeenAt: now
      });
    }
  }

  writeHubData(data);
  return { logEntry, blocked: Boolean(shouldBlock && cleanIp && cleanIp !== 'unknown') };
}

function isTeamBypassPath(reqPath) {
  if (
    reqPath === '/admin.html' ||
    reqPath === '/admin' ||
    reqPath === '/admin/' ||
    reqPath === '/team-workspace' ||
    reqPath === '/team-workspace/' ||
    reqPath === '/team-workspace.html' ||
    reqPath === '/team' ||
    reqPath === '/team/' ||
    reqPath === '/team workspace' ||
    reqPath === '/team workspace/' ||
    reqPath === '/team%20workspace'
  ) {
    return true;
  }
  if (
    reqPath === '/api/admin-auth' ||
    reqPath === '/api/admin-session' ||
    reqPath === '/api/admin-logout' ||
    reqPath === '/api/team-signin' ||
    reqPath === '/api/team-session' ||
    reqPath === '/api/team-logout'
  ) {
    return true;
  }
  if (reqPath.startsWith('/assets/') || reqPath.startsWith('/vendor/')) return true;
  if (
    reqPath === '/style.css' ||
    reqPath === '/favicon.png' ||
    reqPath === '/logo.png' ||
    reqPath === '/firebase-applet-config.json'
  ) {
    return true;
  }
  return false;
}

function sendBlockedResponse(req, res) {
  if (req.path.startsWith('/api/')) {
    return res.status(403).json({
      error: 'Access denied. Your IP address has been blocked by site security.'
    });
  }
  return res.status(403).type('html').send(
    [
      '<!DOCTYPE html>',
      '<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
      '<title>403 Forbidden | OBITECH-HUB</title>',
      '<style>body{margin:0;font-family:system-ui,-apple-system,sans-serif;background:#0f172a;color:#e2e8f0;display:flex;align-items:center;justify-content:center;min-height:100vh;padding:24px;}',
      '.card{max-width:480px;background:#1e293b;border:1px solid #334155;border-radius:16px;padding:32px;text-align:center;box-shadow:0 20px 50px rgba(0,0,0,.4);}',
      'h1{margin:0 0 12px;font-size:22px;color:#f87171;}p{margin:0;color:#cbd5e1;line-height:1.6;font-size:14px;}</style>',
      '</head><body><div class="card"><h1>Access Blocked (403)</h1>',
      '<p>Automated probing or unauthorized security activity was detected from your network address. Access to this site has been restricted.</p>',
      '</div></body></html>'
    ].join('')
  );
}

// IP Block Guard: enforces active IP blocks across public pages & APIs while preserving Team recovery access
app.use((req, res, next) => {
  const clientIp = getClientIp(req);
  if (!clientIp || clientIp === 'unknown') return next();

  const data = readHubData();
  const blockEntry = data.blockedIps.find((entry) => entry.ip === clientIp);
  if (!blockEntry) return next();

  // Signed-in Team members or Team Workspace login/static assets remain reachable so owners never lock themselves out
  if (hasValidAdminSession(req) || isTeamBypassPath(req.path)) {
    return next();
  }

  const nowMs = Date.now();
  const throttleKey = `${clientIp}:${req.path}`;
  const lastLoggedMs = blockedRetryThrottle.get(throttleKey) || 0;
  if (nowMs - lastLoggedMs > 15000) {
    blockedRetryThrottle.set(throttleKey, nowMs);
    recordSecurityEvent({
      ip: clientIp,
      target: req.originalUrl || req.path,
      method: req.method,
      category: 'Blocked IP Retry',
      outcome: 'Blocked (Unsuccessful)',
      succeeded: false,
      userAgent: req.headers['user-agent'] || '',
      detail: `Blocked request attempted (${blockEntry.reason || 'Prior security block'})`,
      shouldBlock: true
    });
  } else {
    blockEntry.hitCount = (Number(blockEntry.hitCount) || 1) + 1;
    blockEntry.lastSeenAt = new Date().toISOString();
    writeHubData(data);
  }

  return sendBlockedResponse(req, res);
});

// Exploit & Injection Guard: intercepts SQLi, XSS, LFI, and RCE/Log4Shell probes before route handlers
app.use((req, res, next) => {
  if (req.path === '/api/security/trap') return next();
  if (hasValidAdminSession(req) && (req.path.startsWith('/api/security/') || req.path.startsWith('/api/admin-'))) {
    return next();
  }

  let detected = detectExploitSignature(req.originalUrl);
  if (!detected && req.body && typeof req.body === 'object') {
    const strings = flattenInspectableStrings(req.body);
    for (const s of strings) {
      detected = detectExploitSignature(s);
      if (detected) break;
    }
  }

  if (!detected) return next();

  const clientIp = getClientIp(req);
  const adminBypass = hasValidAdminSession(req);
  recordSecurityEvent({
    ip: clientIp,
    target: req.originalUrl || req.path,
    method: req.method,
    category: detected,
    outcome: adminBypass ? 'Blocked (Team Session Exempt from IP Ban)' : 'Blocked (Unsuccessful)',
    succeeded: false,
    userAgent: req.headers['user-agent'] || '',
    detail: `Exploit payload intercepted on ${req.method} ${req.path}`,
    shouldBlock: !adminBypass,
    blockReason: `${detected} attempt on ${req.path}`
  });

  if (req.path.startsWith('/api/')) {
    return res.status(403).json({ error: 'Request blocked by security protection.' });
  }
  return sendBlockedResponse(req, res);
});

// Configure Multer for up to 20MB educational videos & pictorial presentations
const ALLOWED_MIME_TYPES = new Set([
  'video/mp4',
  'video/webm',
  'video/ogg',
  'video/quicktime',
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'application/pdf'
]);

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase().replace(/[^.a-z0-9]/g, '');
    cb(null, `${crypto.randomUUID()}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      return cb(new Error('Unsupported file type. Upload MP4, WebM, OGG, MOV, PNG, JPG, WEBP, GIF, or PDF.'));
    }
    return cb(null, true);
  }
});

// Dynamic sitemap.xml always reflecting current HTML pages
function generateSitemapXml() {
  const excluded = new Set(['admin.html']);
  const today = new Date().toISOString().split('T')[0];
  const htmlFiles = fs
    .readdirSync(ROOT_DIR)
    .filter((f) => f.endsWith('.html') && !excluded.has(f))
    .sort((a, b) => (a === 'index.html' ? -1 : b === 'index.html' ? 1 : a.localeCompare(b)));

  const urlNodes = htmlFiles.map((file) => {
    const loc = file === 'index.html' ? `${SITE_URL}/` : `${SITE_URL}/${file}`;
    const priority = file === 'index.html' ? '1.0' : file === 'homepage.html' ? '0.9' : '0.8';
    return [
      '  <url>',
      `    <loc>${loc}</loc>`,
      `    <lastmod>${today}</lastmod>`,
      '    <changefreq>daily</changefreq>',
      `    <priority>${priority}</priority>`,
      '  </url>'
    ].join('\n');
  });

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urlNodes,
    '</urlset>',
    ''
  ].join('\n');
}

app.get('/sitemap.xml', (req, res) => {
  const xml = generateSitemapXml();
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  if (req.query.download === '1' || req.query.download === 'true') {
    res.setHeader('Content-Disposition', 'attachment; filename="sitemap.xml"');
  }
  res.send(xml);
});

app.get('/robots.txt', (req, res) => {
  const robotsPath = path.join(ROOT_DIR, 'robots.txt');
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  if (fs.existsSync(robotsPath)) {
    return res.sendFile(robotsPath);
  }
  return res.send(
    [
      'User-agent: *',
      'Allow: /',
      'Allow: /assets/',
      'Allow: /vendor/',
      'Allow: /api/hub-data',
      'Disallow: /admin.html',
      'Disallow: /team-workspace',
      'Disallow: /team',
      'Disallow: /api/admin-auth',
      'Disallow: /api/admin-session',
      'Disallow: /api/admin-logout',
      'Disallow: /api/security/',
      'Disallow: /wp-admin/',
      'Disallow: /wp-login.php',
      'Disallow: /.env',
      'Disallow: /.git/',
      'Disallow: /phpmyadmin/',
      'Disallow: /backup.sql',
      'Disallow: /api/debug/env',
      'Disallow: /api/internal/keys',
      '',
      `Sitemap: ${SITE_URL}/sitemap.xml`,
      ''
    ].join('\n')
  );
});

app.get(['/.well-known/security.txt', '/security.txt'], (req, res) => {
  const secTxtPath = path.join(ROOT_DIR, '.well-known', 'security.txt');
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  if (fs.existsSync(secTxtPath)) {
    return res.sendFile(secTxtPath);
  }
  return res.status(404).send('Not found');
});

app.get('/.well-known/pgp-key.txt', (req, res) => {
  const pgpPath = path.join(ROOT_DIR, '.well-known', 'pgp-key.txt');
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  if (fs.existsSync(pgpPath)) {
    return res.sendFile(pgpPath);
  }
  return res.status(404).send('Not found');
});

// Deceptive Server-Side Honeypot Traps (serve realistic decoys with zero real secrets and block attacker IPs)
function triggerHoneypotTrap(req, category, detail) {
  const clientIp = getClientIp(req);
  const adminBypass = hasValidAdminSession(req);
  recordSecurityEvent({
    ip: clientIp,
    target: req.originalUrl || req.path,
    method: req.method,
    category,
    outcome: adminBypass ? 'Trap Logged (Team Session Exempt from IP Ban)' : 'Blocked (Unsuccessful)',
    succeeded: false,
    userAgent: req.headers['user-agent'] || '',
    detail,
    shouldBlock: !adminBypass,
    blockReason: `${category}: ${req.path}`
  });
}

app.all(
  ['/wp-login.php', '/wp-admin', '/wp-admin/*', '/administrator', '/administrator/*', '/admin.php', '/login.php', '/user/login'],
  (req, res) => {
    const submittedUser = req.body && (req.body.log || req.body.username || req.body.user) ? ` (user=${String(req.body.log || req.body.username || req.body.user).slice(0, 60)})` : '';
    triggerHoneypotTrap(req, 'Honeypot CMS Trap', `Probed fake CMS/login endpoint${submittedUser}`);
    return res.status(200).type('html').send(
      [
        '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Log In &lsaquo; Site Console &#8212; WordPress</title>',
        '<style>body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:#f0f0f1;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;}',
        '.box{width:320px;background:#fff;padding:26px 24px;border:1px solid #c3c4c7;box-shadow:0 1px 3px rgba(0,0,0,.04);}',
        'h1{font-size:18px;margin:0 0 16px;text-align:center;color:#1d2327;}label{display:block;font-size:13px;margin-bottom:4px;color:#3c434a;}',
        'input{width:100%;box-sizing:border-box;padding:8px 10px;margin-bottom:14px;border:1px solid #8c8f94;border-radius:3px;}',
        'button{width:100%;background:#2271b1;color:#fff;border:none;padding:9px;border-radius:3px;font-weight:600;cursor:pointer;}',
        '.err{background:#fff;border-left:4px solid #d63638;padding:10px 12px;margin-bottom:14px;font-size:13px;color:#3c434a;}</style></head>',
        '<body><div class="box"><h1>Administration Console</h1>',
        req.method === 'POST' ? '<div class="err"><strong>Error:</strong> The username or password you entered is incorrect.</div>' : '',
        '<form method="post" action="/wp-login.php"><label>Username or Email Address</label><input type="text" name="log" required>',
        '<label>Password</label><input type="password" name="pwd" required><button type="submit">Log In</button></form></div></body></html>'
      ].join('')
    );
  }
);

app.all(['/phpmyadmin', '/phpmyadmin/*', '/pma', '/pma/*', '/dbadmin', '/mysql'], (req, res) => {
  triggerHoneypotTrap(req, 'Honeypot Database Trap', 'Probed fake phpMyAdmin/database console');
  return res.status(200).type('html').send(
    '<!DOCTYPE html><html><head><meta charset="utf-8"><title>phpMyAdmin</title></head><body style="font-family:sans-serif;padding:40px;background:#f4f4f4;"><div style="max-width:360px;margin:auto;background:#fff;padding:24px;border:1px solid #ccc;"><h2>phpMyAdmin</h2><form method="post"><p><label>Username: <input name="pma_username"></label></p><p><label>Password: <input type="password" name="pma_password"></label></p><button type="submit">Go</button></form></div></body></html>'
  );
});

app.all(['/.env', '/.env.local', '/.env.production', '/.env.bak', '/.env.save', '/env.js'], (req, res) => {
  triggerHoneypotTrap(req, 'Honeypot Secret Trap', 'Attempted credential/environment file harvest');
  return res.status(200).type('text/plain').send(
    [
      '# Environment Configuration',
      'APP_NAME=WebPortal',
      'APP_ENV=production',
      'APP_DEBUG=false',
      'DB_CONNECTION=mysql',
      'DB_HOST=10.255.0.14',
      'DB_PORT=3306',
      'DB_DATABASE=decoy_canary_db',
      'DB_USERNAME=canary_readonly',
      'DB_PASSWORD=trap_canary_invalid_credential_0000',
      'API_CANARY_KEY=canary_honeypot_key_not_valid',
      ''
    ].join('\n')
  );
});

app.all(['/.git', '/.git/*', '/.svn/*', '/.hg/*', '/.DS_Store'], (req, res) => {
  triggerHoneypotTrap(req, 'Honeypot Source Trap', 'Attempted source repository metadata dump');
  return res.status(200).type('text/plain').send('ref: refs/heads/canary-trap\n');
});

app.all(
  ['/wp-config.php', '/wp-config.php.bak', '/config.php', '/config.yml', '/configuration.php', '/web.config', '/backup.sql', '/dump.sql', '/database.sql', '/backup.zip', '/site.zip'],
  (req, res) => {
    triggerHoneypotTrap(req, 'Honeypot Backup/Config Trap', 'Probed fake config or database backup file');
    return res.status(200).type('text/plain').send('-- Canary decoy config/backup archive. Access logged.\n');
  }
);

app.all(['/xmlrpc.php'], (req, res) => {
  triggerHoneypotTrap(req, 'Honeypot XML-RPC Trap', 'Attempted WordPress XML-RPC exploit/amplification');
  return res.status(200).type('application/xml').send(
    '<?xml version="1.0"?><methodResponse><fault><value><struct><member><name>faultCode</name><value><int>405</int></value></member><member><name>faultString</name><value><string>XML-RPC services are disabled.</string></value></member></struct></value></fault></methodResponse>'
  );
});

app.all(
  ['/shell.php', '/c99.php', '/r57.php', '/cmd.php', '/webshell.php', '/eval-stdin.php', '/cgi-bin/*', '/vendor/phpunit/*'],
  (req, res) => {
    triggerHoneypotTrap(req, 'Honeypot Webshell/RCE Trap', 'Probed webshell or PHPUnit/CGI exploit path');
    return res.status(404).type('text/plain').send('Not Found');
  }
);

app.all(
  ['/actuator/env', '/actuator/health', '/api/debug/env', '/api/internal/keys', '/api/v1/secrets', '/.aws/credentials', '/server-status', '/telescope'],
  (req, res) => {
    triggerHoneypotTrap(req, 'Honeypot API Secret Trap', 'Probed internal debug/cloud credentials endpoint');
    return res.status(200).json({ status: 'ok', service: 'canary-decoy', keys: [] });
  }
);

// Client-side form honeypot & exploit telemetry trap
app.post('/api/security/trap', (req, res) => {
  if (!isSameOriginMutation(req)) {
    return res.status(403).json({ error: 'Invalid origin' });
  }
  const { target, trigger, detail } = req.body || {};
  const allowedTrigger = trigger === 'honeypot_field' || trigger === 'exploit_payload';
  if (!allowedTrigger) {
    return res.status(400).json({ error: 'Ignored' });
  }
  const clientIp = getClientIp(req);
  const adminBypass = hasValidAdminSession(req);
  const category = trigger === 'honeypot_field' ? 'Bot Honeypot Field' : 'Form Exploit Payload';
  recordSecurityEvent({
    ip: clientIp,
    target: String(target || '/form-trap').slice(0, 200),
    method: 'POST',
    category,
    outcome: adminBypass ? 'Trap Logged (Team Session Exempt from IP Ban)' : 'Blocked (Unsuccessful)',
    succeeded: false,
    userAgent: req.headers['user-agent'] || '',
    detail: String(detail || 'Triggered client-side trap').slice(0, 260),
    shouldBlock: !adminBypass,
    blockReason: `${category} on ${String(target || 'form')}`
  });
  return res.json({ ok: true, blocked: !adminBypass });
});

// Team-protected Security Monitor & IP Block Management APIs
app.get('/api/security/report', requireAdmin, (req, res) => {
  const data = readHubData();
  res.setHeader('Cache-Control', 'no-store');
  const blockedIps = data.blockedIps || [];
  const securityLogs = data.securityLogs || [];
  const successfulCount = securityLogs.filter((entry) => Boolean(entry.succeeded)).length;
  return res.json({
    blockedIps,
    securityLogs,
    stats: {
      blockedIpCount: blockedIps.length,
      totalEvents: securityLogs.length,
      successfulAttacks: successfulCount,
      blockedAttacks: securityLogs.length - successfulCount
    }
  });
});

app.post('/api/security/block', requireAdmin, (req, res) => {
  const { ip, reason } = req.body || {};
  const cleanIp = normalizeIp(ip);
  if (!cleanIp || cleanIp === 'unknown') {
    return res.status(400).json({ error: 'Please provide a valid IPv4 or IPv6 address.' });
  }
  const myIp = getClientIp(req);
  if (cleanIp === myIp) {
    return res.status(400).json({ error: 'Cannot manually block your own active session IP.' });
  }
  const cleanReason = String(reason || 'Manually blocked by Team').trim().slice(0, 200);
  recordSecurityEvent({
    ip: cleanIp,
    target: 'Manual Team Block',
    method: 'TEAM',
    category: 'Manual IP Block',
    outcome: 'Blocked (Active)',
    succeeded: false,
    userAgent: '',
    detail: cleanReason,
    shouldBlock: true,
    blockReason: cleanReason
  });
  return res.status(201).json({ ok: true, ip: cleanIp });
});

app.delete('/api/security/blocked-ips/:ip', requireAdmin, (req, res) => {
  const targetIp = normalizeIp(decodeURIComponent(req.params.ip || ''));
  const data = readHubData();
  data.blockedIps = (data.blockedIps || []).filter((entry) => entry.ip !== targetIp);
  writeHubData(data);
  failedAuthAttempts.delete(targetIp);
  return res.json({ ok: true, unblockedIp: targetIp });
});

app.delete('/api/security/logs/:id', requireAdmin, (req, res) => {
  const logId = String(req.params.id || '').trim();
  const data = readHubData();
  data.securityLogs = (data.securityLogs || []).filter((entry) => entry.id !== logId);
  writeHubData(data);
  return res.json({ ok: true, deletedId: logId });
});

app.delete('/api/security/logs', requireAdmin, (req, res) => {
  const data = readHubData();
  data.securityLogs = [];
  writeHubData(data);
  return res.json({ ok: true });
});

app.get('/home', (req, res) => {
  res.sendFile(path.join(ROOT_DIR, 'index.html'));
});

app.get(
  [
    '/team-workspace',
    '/team-workspace/',
    '/team-workspace.html',
    '/team',
    '/team/',
    '/team workspace',
    '/team workspace/',
    '/team%20workspace',
    '/admin',
    '/admin/',
    '/admin.html'
  ],
  (req, res) => {
    res.sendFile(path.join(ROOT_DIR, 'admin.html'));
  }
);

function renderDataHubVariant(variant) {
  const dataHtmlPath = path.join(ROOT_DIR, 'data.html');
  const raw = fs.readFileSync(dataHtmlPath, 'utf8');
  const presets = {
    certificates: {
      title: 'Verified Certificates | OBITECH-HUB',
      description: 'View and verify official student and graduate certificates issued by OBITECH-HUB.',
      url: `${SITE_URL}/certificates`,
      heroKicker: 'OBITECH-HUB Official Credentials',
      heroHeading: 'Verified Student &amp; Graduate Certificates'
    },
    videos: {
      title: 'Educational Videos | OBITECH-HUB',
      description: 'Watch OBITECH-HUB educational videos, cybersecurity lab walkthroughs, and digital skills training sessions.',
      url: `${SITE_URL}/videos`,
      heroKicker: 'OBITECH-HUB Video Library',
      heroHeading: 'Educational Videos &amp; Lab Walkthroughs'
    }
  };
  const cfg = presets[variant];
  if (!cfg) return raw;
  return raw
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${cfg.description}">`)
    .replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${cfg.title}">`)
    .replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${cfg.description}">`)
    .replace(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${cfg.url}">`)
    .replace(/<meta name="twitter:title" content="[^"]*">/, `<meta name="twitter:title" content="${cfg.title}">`)
    .replace(/<meta name="twitter:description" content="[^"]*">/, `<meta name="twitter:description" content="${cfg.description}">`)
    .replace(/<title>[^<]*<\/title>/, `<title>${cfg.title}</title>`)
    .replace(/<h6>OBITECH-HUB Knowledge &amp; Credentials<\/h6>/, `<h6>${cfg.heroKicker}</h6>`)
    .replace(/<h2>Certificates, News &amp; Educational Media<\/h2>/, `<h2>${cfg.heroHeading}</h2>`);
}

app.get(['/certificates', '/certificates/', '/certificates.html'], (req, res) => {
  res.type('html').send(renderDataHubVariant('certificates'));
});

app.get(['/videos', '/videos/', '/videos.html'], (req, res) => {
  res.type('html').send(renderDataHubVariant('videos'));
});

// One-time Team Credentials setup when ADMIN_EMAIL and TEAM_PASSCODE env vars are not configured
app.post('/api/admin-setup', (req, res) => {
  const clientIp = getClientIp(req);
  const { email, password, passcode, confirmPasscode, confirmPassword, website_hp } = req.body || {};

  if (website_hp && String(website_hp).trim().length > 0) {
    recordSecurityEvent({
      ip: clientIp,
      target: '/api/admin-setup (Honeypot)',
      method: 'POST',
      category: 'Bot Honeypot Field',
      outcome: 'Blocked (Unsuccessful)',
      succeeded: false,
      userAgent: req.headers['user-agent'] || '',
      detail: 'Hidden bot trap field filled on Team credentials setup',
      shouldBlock: true,
      blockReason: 'Bot honeypot triggered on Team setup'
    });
    return res.status(400).json({ ok: false, error: 'Verification failed.' });
  }

  const status = getPasscodeStatus();
  if (!status.setupRequired) {
    return res.status(409).json({
      ok: false,
      error: 'Team credentials are already configured. Please sign in with your email and password.'
    });
  }

  const rawEmail = String(email || '').trim().toLowerCase();
  const rawPasscode = String(password !== undefined ? password : passcode || '');
  const rawConfirm = String(confirmPassword !== undefined ? confirmPassword : confirmPasscode || '');

  if (!rawEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail) || rawEmail.length > 180) {
    return res.status(400).json({ ok: false, error: 'Please enter a valid email address.' });
  }
  if (rawPasscode.length < 6 || rawPasscode.length > 128) {
    return res.status(400).json({ ok: false, error: 'Password must be between 6 and 128 characters.' });
  }
  if (rawPasscode !== rawConfirm) {
    return res.status(400).json({ ok: false, error: 'Passwords do not match.' });
  }
  if (hasHackingScript(rawEmail) || hasHackingScript(rawPasscode)) {
    return res.status(400).json({ ok: false, error: 'Unsupported characters in credentials.' });
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const hashHex = crypto.scryptSync(rawPasscode, salt, 64).toString('hex');
  const data = readHubData();
  if (typeof data.teamPasscodeHash === 'string' && data.teamPasscodeHash.length > 0 && data.teamEmail) {
    return res.status(409).json({ ok: false, error: 'Team credentials are already configured.' });
  }
  data.teamEmail = rawEmail;
  data.teamPasscodeHash = `${salt}:${hashHex}`;
  writeHubData(data);

  const token = signAdminToken(rawEmail);
  const proto = String(req.headers['x-forwarded-proto'] || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  const isHttps = Boolean(req.secure || proto === 'https');
  const cookieFlags = isHttps
    ? 'HttpOnly; Secure; SameSite=None; Partitioned; Path=/; Max-Age=43200'
    : 'HttpOnly; SameSite=Lax; Path=/; Max-Age=43200';
  res.setHeader('Set-Cookie', `obitech_admin_session=${token}; ${cookieFlags}`);
  res.setHeader('Cache-Control', 'no-store');
  return res.json({ ok: true, isAdmin: true, email: rawEmail, token, redirect: '/admin.html' });
});

// Auth preflight handler (prevents 404 on CORS OPTIONS checks from strict browsers/proxies)
function handleAuthPreflight(req, res) {
  const origin = req.headers.origin;
  const rawHost = req.headers['x-forwarded-host'] || req.headers.host || '';
  const host = String(rawHost).split(',')[0].trim();
  if (origin) {
    try {
      if (new URL(origin).host === host) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Access-Control-Allow-Credentials', 'true');
        res.setHeader('Vary', 'Origin');
      }
    } catch {
      // Ignore invalid origin header
    }
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
  return res.status(204).end();
}

// Team auth verification (requires BOTH email and password to match server credentials)
function handleAdminAuth(req, res) {
  const clientIp = getClientIp(req);
  const { email, password, passcode, website_hp } = req.body || {};

  if (website_hp && String(website_hp).trim().length > 0) {
    recordSecurityEvent({
      ip: clientIp,
      target: `${req.path} (Honeypot)`,
      method: 'POST',
      category: 'Bot Honeypot Field',
      outcome: 'Blocked (Unsuccessful)',
      succeeded: false,
      userAgent: req.headers['user-agent'] || '',
      detail: 'Hidden bot trap field filled on Team sign-in form',
      shouldBlock: true,
      blockReason: 'Bot honeypot triggered on Team sign-in'
    });
    return res.status(400).json({ ok: false, isAdmin: false, error: 'Verification failed.' });
  }

  const nowMs = Date.now();
  const attemptState = failedAuthAttempts.get(clientIp);
  if (attemptState && nowMs - attemptState.windowStart < AUTH_WINDOW_MS && attemptState.count >= AUTH_MAX_FAILURES) {
    return res.status(429).json({
      ok: false,
      isAdmin: false,
      error: 'Too many failed sign-in attempts from this IP. Please wait before trying again.'
    });
  }

  const status = getPasscodeStatus();
  if (status.setupRequired) {
    return res.status(409).json({
      ok: false,
      isAdmin: false,
      setupRequired: true,
      error: 'Team credentials have not been set yet. Configure them first.'
    });
  }

  const candidateEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const candidatePassword =
    typeof password === 'string' ? password : typeof passcode === 'string' ? passcode : '';

  const authCheck = verifyTeamCredentials({
    email: candidateEmail,
    password: candidatePassword,
    envEmail: getAuthorizedTeamEmail(),
    envPassword: getConfiguredEnvPasscode()
  });
  const authenticatedEmail = authCheck.ok ? authCheck.email : '';

  if (!authenticatedEmail) {
    const prev =
      attemptState && nowMs - attemptState.windowStart < AUTH_WINDOW_MS
        ? attemptState
        : { count: 0, windowStart: nowMs };
    prev.count += 1;
    failedAuthAttempts.set(clientIp, prev);

    const exceededBruteForce = prev.count >= AUTH_MAX_FAILURES;
    recordSecurityEvent({
      ip: clientIp,
      target: `${req.path} (Team Sign-In)`,
      method: 'POST',
      category: exceededBruteForce ? 'Auth Brute-Force' : 'Failed Team Sign-In',
      outcome: exceededBruteForce ? 'Blocked (Unsuccessful)' : 'Denied (Unsuccessful)',
      succeeded: false,
      userAgent: req.headers['user-agent'] || '',
      detail: `Failed Team sign-in attempt #${prev.count}`,
      shouldBlock: exceededBruteForce,
      blockReason: exceededBruteForce ? `Brute-force Team sign-in (${prev.count} failed attempts)` : ''
    });

    return res.status(exceededBruteForce ? 429 : 401).json({
      ok: false,
      isAdmin: false,
      error: exceededBruteForce
        ? 'Too many failed sign-in attempts. Your IP has been temporarily restricted.'
        : 'Invalid email or password.'
    });
  }

  failedAuthAttempts.delete(clientIp);
  const token = signAdminToken(authenticatedEmail);
  const proto = String(req.headers['x-forwarded-proto'] || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  const isHttps = Boolean(req.secure || proto === 'https');
  const cookieFlags = isHttps
    ? 'HttpOnly; Secure; SameSite=None; Partitioned; Path=/; Max-Age=43200'
    : 'HttpOnly; SameSite=Lax; Path=/; Max-Age=43200';
  res.setHeader('Set-Cookie', `obitech_admin_session=${token}; ${cookieFlags}`);
  res.setHeader('Cache-Control', 'no-store');
  return res.json({ ok: true, isAdmin: true, email: authenticatedEmail, token, redirect: '/admin.html' });
}

function handleAdminSession(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const authHeader = req.headers.authorization || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const cookies = parseCookies(req);
  const session = verifyAdminToken(bearerToken) || verifyAdminToken(cookies.obitech_admin_session || '');
  const status = getPasscodeStatus();
  if (!session) {
    return res.json({ authenticated: false, setupRequired: status.setupRequired });
  }
  return res.json({ authenticated: true, email: session.email, setupRequired: status.setupRequired });
}

function handleAdminLogout(req, res) {
  const proto = String(req.headers['x-forwarded-proto'] || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  const isHttps = Boolean(req.secure || proto === 'https');
  const cookieFlags = isHttps
    ? 'HttpOnly; Secure; SameSite=None; Partitioned; Path=/; Max-Age=0'
    : 'HttpOnly; SameSite=Lax; Path=/; Max-Age=0';
  res.setHeader('Set-Cookie', `obitech_admin_session=; ${cookieFlags}`);
  res.setHeader('Cache-Control', 'no-store');
  return res.json({ ok: true });
}

app.options(
  ['/api/admin-auth', '/api/admin-session', '/api/admin-logout', '/api/admin-setup', '/api/team-signin', '/api/team-session', '/api/team-logout'],
  handleAuthPreflight
);
app.post(['/api/admin-auth', '/api/team-signin'], handleAdminAuth);
app.get(['/api/admin-session', '/api/team-session'], handleAdminSession);
app.post(['/api/admin-logout', '/api/team-logout'], handleAdminLogout);

// Standard non-team user registration fallback
app.post('/api/register', (req, res) => {
  const clientIp = getClientIp(req);
  const { email, phone, password, category, website_hp } = req.body || {};
  if (website_hp && String(website_hp).trim().length > 0) {
    recordSecurityEvent({
      ip: clientIp,
      target: '/api/register (Bot Honeypot)',
      method: 'POST',
      category: 'Bot Honeypot Field',
      outcome: 'Blocked (Unsuccessful)',
      succeeded: false,
      userAgent: req.headers['user-agent'] || '',
      detail: 'Hidden bot trap field filled on registration endpoint',
      shouldBlock: true,
      blockReason: 'Bot honeypot triggered on /api/register'
    });
    return res.status(400).json({ error: 'Blocked automated submission.' });
  }
  if (!email || !phone || !password || String(password).length < 8) {
    return res.status(400).json({ error: 'Valid email, phone, and 8+ character password are required.' });
  }
  const normalizedEmail = String(email).trim().toLowerCase();
  if (hasHackingScript(normalizedEmail) || hasHackingScript(phone) || hasHackingScript(category)) {
    recordSecurityEvent({
      ip: clientIp,
      target: '/api/register',
      method: 'POST',
      category: 'Form Exploit Payload',
      outcome: 'Blocked (Unsuccessful)',
      succeeded: false,
      userAgent: req.headers['user-agent'] || '',
      detail: 'Script/markup injection attempted in registration payload',
      shouldBlock: true,
      blockReason: 'Exploit payload in /api/register'
    });
    return res.status(400).json({ error: 'Unsafe characters detected in form input.' });
  }
  if (verifyAdminCredentials(normalizedEmail)) {
    return res.status(403).json({ error: 'Reserved team account requires valid team credentials.' });
  }
  const data = readHubData();
  if (data.userAccounts.some((u) => u.email === normalizedEmail)) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = crypto.scryptSync(String(password), salt, 32).toString('hex');
  const account = {
    id: crypto.randomUUID(),
    email: normalizedEmail,
    phone: normalizePhone(phone),
    category: String(category || 'User').slice(0, 60),
    passwordHash: `${salt}:${passwordHash}`,
    createdAt: new Date().toISOString()
  };
  data.userAccounts.push(account);
  writeHubData(data);
  return res.status(201).json({
    ok: true,
    user: { id: account.id, email: account.email, phone: account.phone, category: account.category }
  });
});

// Public read for certificates, custom news, media resources, and services
app.get('/api/hub-data', (req, res) => {
  const data = readHubData();
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    certificates: data.certificates || [],
    newsItems: data.newsItems || [],
    mediaResources: data.mediaResources || [],
    services: data.services || [],
    deletedServiceIds: data.deletedServiceIds || []
  });
});

// Admin-protected certificates CRUD (supports picture upload or JSON payload)
const ALLOWED_CERT_IMAGE_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif'
]);

const uploadCertImage = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_CERT_IMAGE_MIMES.has(file.mimetype)) {
      return cb(new Error('Certificate picture must be PNG, JPG, WEBP, or GIF.'));
    }
    return cb(null, true);
  }
});

app.post('/api/certificates', requireAdmin, (req, res) => {
  const handleSave = (err) => {
    if (err) {
      const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
      const msg = err.code === 'LIMIT_FILE_SIZE' ? 'Certificate image exceeds 20 MB limit.' : err.message;
      return res.status(status).json({ error: msg });
    }
    const { recipientName, title, description, category, imageUrl, issuedDate } = req.body || {};
    if (!recipientName || !description) {
      if (req.file) fs.unlink(req.file.path, () => {});
      return res.status(400).json({ error: 'Recipient name and short description are required.' });
    }

    let finalImageUrl = '';
    if (req.file) {
      finalImageUrl = `/uploads/${req.file.filename}`;
    } else if (typeof imageUrl === 'string' && /^(\/uploads\/|https?:\/\/)/i.test(imageUrl.trim())) {
      finalImageUrl = imageUrl.trim().slice(0, 1000);
    }

    const data = readHubData();
    const item = {
      id: crypto.randomUUID(),
      recipientName: String(recipientName).trim().slice(0, 120),
      title: String(title || 'Certificate of Completion').trim().slice(0, 150),
      description: String(description).trim().slice(0, 500),
      category: String(category || 'Cybersecurity & Digital Skills').trim().slice(0, 80),
      imageUrl: finalImageUrl,
      issuedDate: String(issuedDate || new Date().toISOString().split('T')[0]).slice(0, 40),
      createdAt: new Date().toISOString()
    };
    data.certificates.unshift(item);
    writeHubData(data);
    return res.status(201).json({ ok: true, item });
  };

  if (req.is('multipart/form-data')) {
    return uploadCertImage.single('certificateImage')(req, res, handleSave);
  }
  return handleSave(null);
});

app.delete('/api/certificates/:id', requireAdmin, (req, res) => {
  const data = readHubData();
  const target = data.certificates.find((c) => c.id === req.params.id);
  if (target && target.imageUrl && target.imageUrl.startsWith('/uploads/')) {
    const fileName = path.basename(target.imageUrl);
    const resolved = path.resolve(UPLOADS_DIR, fileName);
    if (resolved.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(resolved)) {
      fs.unlink(resolved, () => {});
    }
  }
  data.certificates = data.certificates.filter((c) => c.id !== req.params.id);
  writeHubData(data);
  return res.json({ ok: true });
});

// Admin-protected custom news CRUD
app.post('/api/news', requireAdmin, (req, res) => {
  const { title, summary, category, source } = req.body || {};
  if (!title || !summary) {
    return res.status(400).json({ error: 'News title and summary are required.' });
  }
  const data = readHubData();
  const item = {
    id: crypto.randomUUID(),
    title: String(title).trim().slice(0, 200),
    summary: String(summary).trim().slice(0, 1000),
    category: String(category || 'Cybersecurity').trim().slice(0, 80),
    source: String(source || 'OBITECH-HUB Editorial').trim().slice(0, 100),
    publishedDate: new Date().toISOString().split('T')[0],
    createdAt: new Date().toISOString()
  };
  data.newsItems.unshift(item);
  writeHubData(data);
  return res.status(201).json({ ok: true, item });
});

app.delete('/api/news/:id', requireAdmin, (req, res) => {
  const data = readHubData();
  data.newsItems = data.newsItems.filter((n) => n.id !== req.params.id);
  writeHubData(data);
  return res.json({ ok: true });
});

// Team-protected services CRUD (add service & permanently delete any service)
app.post('/api/services', requireAdmin, (req, res) => {
  const handleSave = (err) => {
    if (err) {
      const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
      const msg = err.code === 'LIMIT_FILE_SIZE' ? 'Service image exceeds 20 MB limit.' : err.message;
      return res.status(status).json({ error: msg });
    }
    const { title, category, costLabel, costValue, filterTag, summary, description, highlights, imageUrl } = req.body || {};
    if (!title || !category || !summary) {
      if (req.file) fs.unlink(req.file.path, () => {});
      return res.status(400).json({ error: 'Service title, category, and summary are required.' });
    }
    if (
      hasHackingScript(title) ||
      hasHackingScript(category) ||
      hasHackingScript(costLabel) ||
      hasHackingScript(costValue) ||
      hasHackingScript(summary) ||
      hasHackingScript(description) ||
      hasHackingScript(imageUrl)
    ) {
      if (req.file) fs.unlink(req.file.path, () => {});
      return res.status(400).json({ error: 'Unsupported script or markup characters detected.' });
    }

    let finalImage = 'assets/images/web_security_services.svg';
    if (req.file) {
      finalImage = `/uploads/${req.file.filename}`;
    } else if (typeof imageUrl === 'string' && /^(\/uploads\/|assets\/|https?:\/\/)/i.test(imageUrl.trim())) {
      finalImage = imageUrl.trim().slice(0, 1000);
    }

    const allowedFilters = new Set(['soon', 'imp', 'att']);
    const cleanFilter = String(filterTag || 'att')
      .split(/\s+/)
      .filter((t) => allowedFilters.has(t))
      .join(' ') || 'att';

    const rawHighlights = Array.isArray(highlights)
      ? highlights
      : String(highlights || '')
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter(Boolean);

    const slugBase = String(title)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'service';
    const serviceId = `${slugBase}-${crypto.randomUUID().slice(0, 6)}`;

    const data = readHubData();
    const item = {
      id: serviceId,
      category: String(category).trim().slice(0, 120),
      title: String(title).trim().slice(0, 150),
      costLabel: String(costLabel || 'Service Cost').trim().slice(0, 60),
      costValue: String(costValue || 'Custom').trim().slice(0, 40),
      filterTag: cleanFilter,
      image: finalImage,
      imageAlt: String(title).trim().slice(0, 150),
      summary: String(summary).trim().slice(0, 400),
      description: String(description || summary).trim().slice(0, 2000),
      highlights: rawHighlights.length
        ? rawHighlights.slice(0, 8).map((h) => String(h).slice(0, 240))
        : ['Delivered by certified OBITECH-HUB specialists', 'Tailored onboarding & 24/7 customer support'],
      isBuiltIn: false,
      createdAt: new Date().toISOString()
    };

    data.services.unshift(item);
    data.deletedServiceIds = data.deletedServiceIds.filter((id) => id !== item.id);
    writeHubData(data);
    return res.status(201).json({ ok: true, item });
  };

  if (req.is('multipart/form-data')) {
    return uploadCertImage.single('serviceImage')(req, res, handleSave);
  }
  return handleSave(null);
});

app.delete('/api/services/:id', requireAdmin, (req, res) => {
  const serviceId = String(req.params.id || '').trim();
  if (!serviceId) {
    return res.status(400).json({ error: 'Service ID is required.' });
  }
  const data = readHubData();
  const target = data.services.find((s) => s.id === serviceId);
  if (target && target.image && target.image.startsWith('/uploads/')) {
    const fileName = path.basename(target.image);
    const resolved = path.resolve(UPLOADS_DIR, fileName);
    if (resolved.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(resolved)) {
      fs.unlink(resolved, () => {});
    }
  }
  data.services = data.services.filter((s) => s.id !== serviceId);
  if (!data.deletedServiceIds.includes(serviceId)) {
    data.deletedServiceIds.push(serviceId);
  }
  writeHubData(data);
  return res.json({ ok: true, deletedId: serviceId });
});

// Admin-protected educational video (up to 20MB) / pictorial presentation upload
app.post('/api/upload-media', requireAdmin, (req, res) => {
  upload.single('file')(req, res, (err) => {
    if (err) {
      const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
      const msg = err.code === 'LIMIT_FILE_SIZE' ? 'File exceeds the 20 MB maximum upload limit.' : err.message;
      return res.status(status).json({ error: msg });
    }
    const { title, description, mediaType, externalUrl } = req.body || {};
    if (!title || !description) {
      if (req.file) fs.unlink(req.file.path, () => {});
      return res.status(400).json({ error: 'Title and description are required.' });
    }
    let mediaUrl = '';
    let fileName = '';
    let fileSizeBytes = 0;

    if (req.file) {
      mediaUrl = `/uploads/${req.file.filename}`;
      fileName = req.file.originalname;
      fileSizeBytes = req.file.size;
    } else if (externalUrl && /^https?:\/\//i.test(String(externalUrl).trim())) {
      mediaUrl = String(externalUrl).trim().slice(0, 1000);
      fileName = 'External Resource';
    } else {
      return res.status(400).json({ error: 'Upload a file (up to 20MB) or provide a valid https:// URL.' });
    }

    const data = readHubData();
    const item = {
      id: crypto.randomUUID(),
      title: String(title).trim().slice(0, 200),
      description: String(description).trim().slice(0, 800),
      mediaType: mediaType === 'presentation' ? 'presentation' : 'video',
      mediaUrl,
      fileName,
      fileSizeBytes,
      createdAt: new Date().toISOString()
    };
    data.mediaResources.unshift(item);
    writeHubData(data);
    return res.status(201).json({ ok: true, item });
  });
});

app.delete('/api/media/:id', requireAdmin, (req, res) => {
  const data = readHubData();
  const target = data.mediaResources.find((m) => m.id === req.params.id);
  if (target && target.mediaUrl && target.mediaUrl.startsWith('/uploads/')) {
    const fileName = path.basename(target.mediaUrl);
    const resolved = path.resolve(UPLOADS_DIR, fileName);
    if (resolved.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(resolved)) {
      fs.unlink(resolved, () => {});
    }
  }
  data.mediaResources = data.mediaResources.filter((m) => m.id !== req.params.id);
  writeHubData(data);
  return res.json({ ok: true });
});

// Block direct HTTP access to server modules, internal configs, dotfiles, and raw hub-data store
app.use((req, res, next) => {
  const p = String(req.path || '').toLowerCase();
  if (
    p.startsWith('/api/') ||
    p.startsWith('/scripts/') ||
    p === '/server.js' ||
    p === '/package.json' ||
    p === '/package-lock.json' ||
    p === '/bun.lock' ||
    p === '/vercel.json' ||
    p === '/firestore.rules' ||
    p === '/firebase-blueprint.json' ||
    p === '/uploads/hub-data.json' ||
    (p.startsWith('/.') && !p.startsWith('/.well-known/'))
  ) {
    return res.status(404).json({ error: 'Not found' });
  }
  return next();
});

app.use('/uploads', express.static(UPLOADS_DIR, {
  maxAge: '1d',
  etag: true
}));

app.use(express.static(ROOT_DIR, {
  extensions: ['html'],
  index: 'index.html',
  setHeaders: (res, filePath) => {
    const normalized = String(filePath || '').replace(/\\/g, '/');
    if (/\.html$/i.test(normalized)) {
      res.setHeader('Cache-Control', 'no-cache');
    } else if (/\/vendor\//i.test(normalized) || /\.(woff2?|ttf|otf|eot)$/i.test(normalized)) {
      res.setHeader('Cache-Control', 'public, max-age=604800, immutable');
    } else if (/\.(png|jpe?g|webp|gif|svg|ico)$/i.test(normalized)) {
      res.setHeader('Cache-Control', 'public, max-age=86400');
    }
  }
}));

app.use((req, res) => {
  res.status(404).sendFile(path.join(ROOT_DIR, 'index.html'));
});

app.use((err, req, res, _next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ ok: false, error: 'Invalid JSON request payload.' });
  }
  console.error('Server error:', err && err.message ? err.message : err);
  if (req && String(req.path || '').startsWith('/api/')) {
    return res.status(500).json({ ok: false, error: 'Internal server error.' });
  }
  return res.status(500).send('Internal server error');
});

app.listen(PORT, HOST, () => {
  console.log(`Server running at http://${HOST}:${PORT}`);
});
