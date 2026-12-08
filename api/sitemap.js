const fs = require('fs');
const path = require('path');

const SITE_URL = 'https://obitech-hub.vercel.app';
const EXCLUDED_HTML = new Set(['admin.html']);

module.exports = (req, res) => {
  const publicDir = path.join(process.cwd(), 'public');
  const rootDir = fs.existsSync(publicDir) ? publicDir : process.cwd();
  const today = new Date().toISOString().split('T')[0];

  const htmlFiles = fs
    .readdirSync(rootDir)
    .filter((f) => f.endsWith('.html') && !EXCLUDED_HTML.has(f))
    .sort((a, b) => (a === 'index.html' ? -1 : b === 'index.html' ? 1 : a.localeCompare(b)));

  const urls = htmlFiles.map((file) => {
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

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    ''
  ].join('\n');

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  if (req.query && (req.query.download === '1' || req.query.download === 'true')) {
    res.setHeader('Content-Disposition', 'attachment; filename="sitemap.xml"');
  }
  res.status(200).send(xml);
};
