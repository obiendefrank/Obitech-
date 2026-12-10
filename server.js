const express = require('express');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');

const app = express();
const PORT = process.env.PORT || 3000;
const HOST = '0.0.0.0';
const ROOT_DIR = __dirname;
const UPLOADS_DIR = path.join(ROOT_DIR, 'uploads');
const DATA_STORE_PATH = path.join(UPLOADS_DIR, 'hub-data.json');
const SITE_URL = 'https://obitech-hub.vercel.app';

// Load local .env file when present without overwriting platform environment variables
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
        if (!(key in process.env)) {
          process.env[key] = val;
        }
      }
    }
  }
} catch {
  // Ignore .env read errors in serverless/read-only environments
}

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// Salted scrypt verification (no plaintext credentials in source)
const SALT = 'obitech_salt_2026_v1';
const DEFAULT_EMAIL_HASH = '462e716074e6b844808c1c82ae1c2ad72229b4d63754bb542745499a3bea4825';
const DEFAULT_PASS_HASH = 'eb15fa48fb970a6e89fd4ab9a65378bbf6c2a96582ec22825c79a312d3cd46e5';
const DEFAULT_PHONE_HASH = '8e2ee99e132e682a2d3aa139470c692d4078f9ec891a8645f761ca6618b88648';
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

function hasHackingScript(value) {
  const str = String(value || '');
  return /<\s*\/?\s*(script|iframe|object|embed|svg|style|link|meta)\b|javascript\s*:|vbscript\s*:|data\s*:\s*text\/html|\bon(?:error|load|click|mouseover|focus|submit)\s*=|document\.cookie|window\.location|\beval\s*\(/i.test(str);
}

app.set('trust proxy', true);
app.use(express.json({ limit: '1mb' }));

function normalizePhone(raw) {
  const digits = String(raw || '').replace(/[^\d+]/g, '');
  if (digits.startsWith('+')) return digits;
  if (digits.startsWith('254')) return `+${digits}`;
  if (digits.startsWith('0') && digits.length === 10) return `+254${digits.slice(1)}`;
  if (digits.length === 9 && digits.startsWith('7')) return `+254${digits}`;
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
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  if (!origin) return req.headers['x-requested-with'] === 'XMLHttpRequest';
  try {
    const originHost = new URL(origin).host;
    return originHost === host;
  } catch {
    return false;
  }
}

function requireAdmin(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const cookies = parseCookies(req);
  const cookieToken = cookies.obitech_admin_session || '';

  const session = verifyAdminToken(bearerToken) || verifyAdminToken(cookieToken);
  if (!session) {
    return res.status(401).json({ error: 'Admin authentication required' });
  }
  if (!bearerToken && !isSameOriginMutation(req)) {
    return res.status(403).json({ error: 'Cross-origin request blocked' });
  }
  req.adminSession = session;
  return next();
}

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
    certificates: Array.isArray(raw.certificates) ? raw.certificates : [],
    newsItems: Array.isArray(raw.newsItems) ? raw.newsItems : [],
    mediaResources: Array.isArray(raw.mediaResources) ? raw.mediaResources : [],
    userAccounts: Array.isArray(raw.userAccounts) ? raw.userAccounts : [],
    services,
    deletedServiceIds
  };
}

function writeHubData(data) {
  fs.writeFileSync(DATA_STORE_PATH, JSON.stringify(data, null, 2), 'utf8');
}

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

app.get('/home', (req, res) => {
  res.sendFile(path.join(ROOT_DIR, 'index.html'));
});

// Team auth verification
app.post('/api/admin-auth', (req, res) => {
  const { email, password, phone, website_hp } = req.body || {};
  if (website_hp && String(website_hp).trim().length > 0) {
    return res.status(400).json({ ok: false, isAdmin: false, error: 'Verification failed.' });
  }
  if (!verifyAdminCredentials(email, password, phone)) {
    return res.status(401).json({ ok: false, isAdmin: false, error: 'Invalid team credentials.' });
  }
  const token = signAdminToken(String(email || '').trim().toLowerCase());
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const cookieFlags = isHttps
    ? 'HttpOnly; Secure; SameSite=None; Partitioned; Path=/; Max-Age=43200'
    : 'HttpOnly; SameSite=Lax; Path=/; Max-Age=43200';
  res.setHeader('Set-Cookie', `obitech_admin_session=${token}; ${cookieFlags}`);
  return res.json({ ok: true, isAdmin: true, token, redirect: 'admin.html' });
});

app.get('/api/admin-session', (req, res) => {
  const authHeader = req.headers.authorization || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const cookies = parseCookies(req);
  const session = verifyAdminToken(bearerToken) || verifyAdminToken(cookies.obitech_admin_session || '');
  if (!session) {
    return res.json({ authenticated: false });
  }
  return res.json({ authenticated: true, email: session.email });
});

app.post('/api/admin-logout', (req, res) => {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const cookieFlags = isHttps
    ? 'HttpOnly; Secure; SameSite=None; Partitioned; Path=/; Max-Age=0'
    : 'HttpOnly; SameSite=Lax; Path=/; Max-Age=0';
  res.setHeader('Set-Cookie', `obitech_admin_session=; ${cookieFlags}`);
  return res.json({ ok: true });
});

// Standard non-team user registration fallback
app.post('/api/register', (req, res) => {
  const { email, phone, password, category, website_hp } = req.body || {};
  if (website_hp && String(website_hp).trim().length > 0) {
    return res.status(400).json({ error: 'Blocked automated submission.' });
  }
  if (!email || !phone || !password || String(password).length < 8) {
    return res.status(400).json({ error: 'Valid email, phone, and 8+ character password are required.' });
  }
  const normalizedEmail = String(email).trim().toLowerCase();
  if (hasHackingScript(normalizedEmail) || hasHackingScript(phone) || hasHackingScript(category)) {
    return res.status(400).json({ error: 'Unsafe characters detected in form input.' });
  }
  if (safeHashMatch(normalizedEmail, DEFAULT_EMAIL_HASH)) {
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

app.use('/uploads', express.static(UPLOADS_DIR));

app.use(express.static(ROOT_DIR, {
  extensions: ['html'],
  index: 'index.html'
}));

app.use((req, res) => {
  res.status(404).sendFile(path.join(ROOT_DIR, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Server running at http://${HOST}:${PORT}`);
});
