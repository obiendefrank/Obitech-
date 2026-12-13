const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const SITE_URL = 'https://obitech-hub.vercel.app';

const EXCLUDED_DIRS = new Set(['node_modules', 'public', '.git', '.aistudio', 'src', 'scripts', 'api', 'uploads']);
const PUBLIC_EXCLUDED_HTML = new Set(['admin.html', 'certificates.html', 'videos.html']);

function buildDataHubVariantHtml(dataHtml, variant) {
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
  if (!cfg) return dataHtml;
  return dataHtml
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

function copyRecursive(src, dest) {
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      if (EXCLUDED_DIRS.has(entry) || entry.startsWith('.')) continue;
      copyRecursive(path.join(src, entry), path.join(dest, entry));
    }
  } else {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
}

function buildSitemap(htmlFiles) {
  const today = new Date().toISOString().split('T')[0];
  const entries = htmlFiles
    .filter((f) => !PUBLIC_EXCLUDED_HTML.has(f))
    .sort((a, b) => (a === 'index.html' ? -1 : b === 'index.html' ? 1 : a.localeCompare(b)))
    .map((file) => {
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
    ...entries,
    '</urlset>',
    ''
  ].join('\n');
}

function run() {
  if (fs.existsSync(PUBLIC_DIR)) {
    fs.rmSync(PUBLIC_DIR, { recursive: true, force: true });
  }
  fs.mkdirSync(PUBLIC_DIR, { recursive: true });

  const rootEntries = fs.readdirSync(ROOT_DIR);
  const htmlFiles = [];

  for (const entry of rootEntries) {
    if (EXCLUDED_DIRS.has(entry) || entry.startsWith('.')) continue;
    if (
      entry === 'server.js' ||
      entry === 'package.json' ||
      entry === 'package-lock.json' ||
      entry === 'bun.lock' ||
      entry === 'vercel.json' ||
      entry === 'eslint.config.mjs' ||
      entry === 'firestore.rules' ||
      entry === 'firebase-blueprint.json' ||
      entry === 'security_spec.md' ||
      entry === 'metadata.json' ||
      entry === 'README.md'
    ) {
      continue;
    }

    const fullPath = path.join(ROOT_DIR, entry);
    const stat = fs.statSync(fullPath);

    if (stat.isFile() && entry.endsWith('.html')) {
      htmlFiles.push(entry);
    }

    copyRecursive(fullPath, path.join(PUBLIC_DIR, entry));
  }

  // Ensure favicon.png exists in public if logo.png is present
  const logoPath = path.join(ROOT_DIR, 'logo.png');
  const faviconPath = path.join(PUBLIC_DIR, 'favicon.png');
  if (fs.existsSync(logoPath) && !fs.existsSync(faviconPath)) {
    fs.copyFileSync(logoPath, faviconPath);
  }

  // Copy .well-known (RFC 9116 security.txt & PGP public key) into public/
  const wellKnownSrc = path.join(ROOT_DIR, '.well-known');
  if (fs.existsSync(wellKnownSrc)) {
    copyRecursive(wellKnownSrc, path.join(PUBLIC_DIR, '.well-known'));
  }

  // Generate route-specific static HTML variants for /certificates and /videos social previews
  const dataHtmlPath = path.join(ROOT_DIR, 'data.html');
  if (fs.existsSync(dataHtmlPath)) {
    const rawDataHtml = fs.readFileSync(dataHtmlPath, 'utf8');
    fs.writeFileSync(path.join(PUBLIC_DIR, 'certificates.html'), buildDataHubVariantHtml(rawDataHtml, 'certificates'), 'utf8');
    fs.writeFileSync(path.join(PUBLIC_DIR, 'videos.html'), buildDataHubVariantHtml(rawDataHtml, 'videos'), 'utf8');
  }

  // Generate dynamic sitemap.xml in both root and public/
  const sitemapXml = buildSitemap(htmlFiles);
  fs.writeFileSync(path.join(ROOT_DIR, 'sitemap.xml'), sitemapXml, 'utf8');
  fs.writeFileSync(path.join(PUBLIC_DIR, 'sitemap.xml'), sitemapXml, 'utf8');

  console.log(`Built public/ with ${htmlFiles.length} HTML pages and updated sitemap.xml`);
}

run();
