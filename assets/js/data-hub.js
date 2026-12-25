(function () {
  const MAX_MEDIA_BYTES = 20 * 1024 * 1024;

  // 24-item rotating catalog so 4 distinct briefings appear automatically every calendar day
  const DAILY_NEWS_CATALOG = [
    {
      title: 'Zero-Trust Access Controls Adopted Across East African FinTechs',
      category: 'Cybersecurity',
      source: 'OBITECH-HUB Editorial',
      summary: 'Financial teams are replacing legacy VPNs with continuous identity verification and hardware MFA to block credential stuffing attacks.'
    },
    {
      title: 'Practical Windows Forensics: Detecting Living-off-the-Land Binaries',
      category: 'Cybersecurity',
      source: 'ObiTech Forensics Lab',
      summary: 'Analysts examine PowerShell script-block logs and Sysmon telemetry to catch fileless intrusions before lateral movement occurs.'
    },
    {
      title: 'AI-Assisted Phishing Defense Training for Youth & Enterprises',
      category: 'AI & Digital Skills',
      source: 'ObiTech Academy Wire',
      summary: 'Organizations using interactive phishing simulations saw a 62% drop in malicious link clicks within 90 days of staff workshops.'
    },
    {
      title: 'Full-Stack Security Checklist: Validating API Inputs & Session Cookies',
      category: 'AI & Digital Skills',
      source: 'ObiTech Engineering',
      summary: 'Modern web developers pair strict schema validation with HttpOnly SameSite cookies to eliminate injection and session hijacking risks.'
    },
    {
      title: 'Ransomware Incident Response: Offline Immutable Backups Explained',
      category: 'Cybersecurity',
      source: 'Triple-C Incident Team',
      summary: 'Maintaining air-gapped recovery snapshots reduces downtime from weeks to hours during active extortion containment.'
    },
    {
      title: 'Kenya Data Protection Compliance Guide for Small Tech Businesses',
      category: 'Cybersecurity',
      source: 'ObiTech Governance Desk',
      summary: 'Startups collecting customer phone numbers and emails must implement transparent retention schedules and encrypted storage.'
    },
    {
      title: 'Prompt Engineering & Defensive AI Audits for Security Analysts',
      category: 'AI & Digital Skills',
      source: 'ObiTech AI Lab',
      summary: 'AI copilots accelerate log triage and vulnerability classification when deployed inside isolated enterprise review pipelines.'
    },
    {
      title: 'Smartphone Forensics: Preserving Chain of Custody During Investigations',
      category: 'Cybersecurity',
      source: 'ObiTech Forensics Lab',
      summary: 'Investigators review Faraday isolation and cryptographic hashing steps required to keep mobile evidence admissible in court.'
    },
    {
      title: 'Cloud Storage Misconfigurations Remain Top Cause of Data Leaks',
      category: 'Cybersecurity',
      source: 'OBITECH-HUB Editorial',
      summary: 'Automated security rules and least-privilege bucket policies protect sensitive documents from accidental public exposure.'
    },
    {
      title: 'Building Career Portfolios: Git Projects That Impress Tech Recruiters',
      category: 'AI & Digital Skills',
      source: 'ObiTech Mentorship',
      summary: 'Collaborators with live Vercel deployments, clean documentation, and automated tests stand out in remote engineering hiring.'
    },
    {
      title: 'Web Application Firewalls & Rate Limiting Against Credential Stuffing',
      category: 'Cybersecurity',
      source: 'ObiTech Engineering',
      summary: 'Combining adaptive rate throttling with breached-password checks stops automated login sprays without blocking real users.'
    },
    {
      title: 'Parental Controls & Youth Digital Literacy in Secondary Schools',
      category: 'AI & Digital Skills',
      source: 'ObiTech Community',
      summary: 'DNS filtering, privacy education, and safe social media habits empower families to counter online scams and cyberbullying.'
    },
    {
      title: 'OSINT Techniques for Ethical Hackers During Authorized Recon',
      category: 'Cybersecurity',
      source: 'ObiTech Red Team',
      summary: 'Inspecting exposed DNS records and certificate transparency logs reveals forgotten subdomains before attackers find them.'
    },
    {
      title: 'Container Security Hardening: Minimal Base Images & Non-Root Users',
      category: 'Cybersecurity',
      source: 'ObiTech Engineering',
      summary: 'Stripping debug shells and running containers with dropped capabilities limits blast radius if an app dependency is compromised.'
    },
    {
      title: 'Remote Freelancing & Digital Skills Opportunities in 2026',
      category: 'AI & Digital Skills',
      source: 'ObiTech Academy Wire',
      summary: 'Demand continues rising for UI/UX designers, security auditors, and full-stack developers trained in practical cloud workflows.'
    },
    {
      title: 'DNSSEC & HTTPS Everywhere: Securing Domain Infrastructure',
      category: 'Cybersecurity',
      source: 'OBITECH-HUB Editorial',
      summary: 'Enforcing HSTS, CAA records, and TLS 1.3 prevents man-in-the-middle downgrades on public Wi-Fi networks.'
    },
    {
      title: 'Penetration Testing Reporting: Writing Actionable Remediation Steps',
      category: 'Cybersecurity',
      source: 'ObiTech Red Team',
      summary: 'Clear executive risk summaries paired with reproducible developer patches help engineering teams close critical findings fast.'
    },
    {
      title: 'Securing Home & Office Routers Against Default Credential Attacks',
      category: 'Cybersecurity',
      source: 'ObiTech Community',
      summary: 'Updating router firmware, disabling remote WAN admin ports, and rotating WPA3 passphrases block common perimeter intrusions.'
    },
    {
      title: 'Modern UI Accessibility: High Contrast, Keyboard Flows & Responsive Grids',
      category: 'AI & Digital Skills',
      source: 'ObiTech Engineering',
      summary: 'Accessible web interfaces widen audience reach while improving mobile usability and search engine quality scores.'
    },
    {
      title: 'Supply Chain Dependency Audits: Verifying Open-Source Packages',
      category: 'Cybersecurity',
      source: 'ObiTech Engineering',
      summary: 'Lockfile verification and routine dependency audits catch vulnerable transitive modules prior to production deployment.'
    }
  ];

  const DEFAULT_MEDIA = [
    {
      id: 'sample-video-1',
      title: 'ObiTech-Hub Academy Overview & Security Labs',
      description: 'Introduction to our online & physical cybersecurity training, ethical hacking tracks, and digital skills mentorship.',
      mediaType: 'video',
      mediaUrl: 'assets/images/course-video.mp4',
      fileSizeBytes: 0,
      isSample: true
    },
    {
      id: 'sample-pres-1',
      title: 'IT Security Hardening Architecture Presentation',
      description: 'Pictorial presentation illustrating network segmentation, firewall defenses, and system hardening workflows.',
      mediaType: 'presentation',
      mediaUrl: 'assets/images/it_security_hardening.svg',
      fileSizeBytes: 0,
      isSample: true
    },
    {
      id: 'sample-pres-2',
      title: 'Parental Control & Social Media Safety Visual Guide',
      description: 'Pictorial walkthrough for families and schools to safeguard youth online privacy and prevent social engineering.',
      mediaType: 'presentation',
      mediaUrl: 'assets/images/parental_control_safety.svg',
      fileSizeBytes: 0,
      isSample: true
    }
  ];

  function isSafeAssetUrl(url) {
    if (!url || typeof url !== 'string') return false;
    const trimmed = url.trim();
    return /^(\/uploads\/|assets\/|https?:\/\/)/i.test(trimmed);
  }

  function getTodayKey() {
    return new Date().toISOString().split('T')[0];
  }

  function getDailyFourNews(dateStr) {
    let seed = 0;
    for (let i = 0; i < dateStr.length; i++) {
      seed = (seed * 31 + dateStr.charCodeAt(i)) >>> 0;
    }
    const total = DAILY_NEWS_CATALOG.length;
    const startIdx = (seed * 4) % total;
    const selected = [];
    for (let offset = 0; offset < 4; offset++) {
      const item = DAILY_NEWS_CATALOG[(startIdx + offset * 3) % total];
      selected.push({
        id: `daily-${dateStr}-${offset}`,
        title: item.title,
        category: item.category,
        source: item.source,
        summary: item.summary,
        publishedDate: dateStr,
        isDailyAutomated: true
      });
    }
    return selected;
  }

  function formatBytesMb(bytes) {
    const n = Number(bytes || 0);
    if (!n || n <= 0) return '';
    return (n / (1024 * 1024)).toFixed(2) + ' MB';
  }

  async function copyTextToClipboard(text) {
    const value = String(text || '');
    if (!value) return false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(value);
        return true;
      }
    } catch {
      // Fallback below
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = value;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return Boolean(ok);
    } catch {
      return false;
    }
  }

  function makeSvgIcon(pathMarkup) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '14');
    svg.setAttribute('height', '14');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = pathMarkup;
    return svg;
  }

  const COPY_ICON_PATH = '<rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>';
  const CHECK_ICON_PATH = '<polyline points="20 6 9 17 4 12"></polyline>';
  const SHARE_ICON_PATH = '<circle cx="18" cy="5" r="3"></circle><circle cx="6" cy="12" r="3"></circle><circle cx="18" cy="19" r="3"></circle><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>';

  function createCopyButton(label, getText, iconPath, doneLabel) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'hub-icon-btn';
    const textSpan = document.createElement('span');
    textSpan.textContent = label;
    btn.appendChild(makeSvgIcon(iconPath));
    btn.appendChild(textSpan);
    btn.addEventListener('click', async function () {
      const ok = await copyTextToClipboard(getText());
      if (ok) {
        btn.classList.add('is-copied');
        btn.replaceChild(makeSvgIcon(CHECK_ICON_PATH), btn.firstChild);
        textSpan.textContent = doneLabel || 'Copied!';
        setTimeout(function () {
          btn.classList.remove('is-copied');
          btn.replaceChild(makeSvgIcon(iconPath), btn.firstChild);
          textSpan.textContent = label;
        }, 1800);
      }
    });
    return btn;
  }

  document.addEventListener('DOMContentLoaded', async function () {
    const todayStr = getTodayKey();
    const dailyFour = getDailyFourNews(todayStr);

    const adminBanner = document.getElementById('hub-admin-banner');
    const toggleCertBtn = document.getElementById('toggle-inline-cert-form');
    const inlineCertForm = document.getElementById('inline-cert-form');
    const inlineCertStatus = document.getElementById('inline-cert-status');

    const toggleMediaBtn = document.getElementById('toggle-inline-media-form');
    const inlineMediaForm = document.getElementById('inline-media-form');
    const inlineMediaStatus = document.getElementById('inline-media-status');

    const certsGrid = document.getElementById('certificates-grid');
    const certsBadge = document.getElementById('certificates-count-badge');
    const newsGrid = document.getElementById('news-grid');
    const mediaGrid = document.getElementById('media-grid');
    const mediaBadge = document.getElementById('media-count-badge');

    const initialPath = String(window.location.pathname || '').toLowerCase();
    const isVideosRoute =
      initialPath === '/videos' || initialPath === '/videos/' || initialPath === '/videos.html';

    let isAdmin = false;
    let certificates = [];
    let adminNews = [];
    let mediaResources = [];
    let currentNewsTab = 'daily';
    let currentMediaFilter = isVideosRoute ? 'video' : 'all';

    if (isVideosRoute) {
      document.title = 'Educational Videos | OBITECH-HUB';
      document.querySelectorAll('[data-media-filter]').forEach((b) => {
        b.classList.toggle('is-active', b.getAttribute('data-media-filter') === 'video');
      });
    }

    function buildAdminHeaders(extra) {
      const headers = Object.assign({ 'X-Requested-With': 'XMLHttpRequest' }, extra || {});
      try {
        const token = sessionStorage.getItem('obitech_admin_token') || '';
        if (token) headers.Authorization = 'Bearer ' + token;
      } catch {
        // Ignore restricted storage
      }
      return headers;
    }

    async function checkAdminSession() {
      try {
        const resp = await fetch('/api/admin-session', {
          headers: buildAdminHeaders(),
          credentials: 'same-origin',
          cache: 'no-store'
        });
        if (resp.ok) {
          const data = await resp.json();
          isAdmin = Boolean(data && data.authenticated);
        }
      } catch {
        isAdmin = false;
      }

      if (isAdmin) {
        if (adminBanner) adminBanner.style.display = 'block';
        if (toggleCertBtn) toggleCertBtn.style.display = 'inline-block';
        if (toggleMediaBtn) toggleMediaBtn.style.display = 'inline-block';
      }
    }

    function dedupeByIdOrTitle(list) {
      const seen = new Set();
      const out = [];
      for (const item of list) {
        const key = String(item.id || item.title || '').toLowerCase();
        if (!key || seen.has(key)) continue;
        seen.add(key);
        out.push(item);
      }
      return out;
    }

    async function fetchWithTimeout(url, options, timeoutMs) {
      const controller = typeof AbortController === 'function' ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), timeoutMs || 6000) : null;
      try {
        return await fetch(url, Object.assign({}, options || {}, controller ? { signal: controller.signal } : {}));
      } finally {
        if (timer) clearTimeout(timer);
      }
    }

    function applyMergedHubData(fsCerts, serverCerts, fsNews, serverNews, fsMedia, serverMedia) {
      certificates = dedupeByIdOrTitle([...fsCerts, ...serverCerts]);
      adminNews = dedupeByIdOrTitle([...fsNews, ...serverNews]);
      const mergedMedia = dedupeByIdOrTitle([...fsMedia, ...serverMedia]);
      mediaResources = mergedMedia.length ? mergedMedia : DEFAULT_MEDIA;

      renderCertificates();
      renderNews();
      renderMedia();
    }

    async function loadAllData() {
      const serverCerts = [];
      const serverNews = [];
      const serverMedia = [];
      let serverDone = false;

      const serverPromise = (async () => {
        try {
          const resp = await fetchWithTimeout('/api/hub-data', { cache: 'no-store' }, 5000);
          if (resp.ok) {
            const d = await resp.json();
            if (Array.isArray(d.certificates)) serverCerts.push(...d.certificates);
            if (Array.isArray(d.newsItems)) serverNews.push(...d.newsItems);
            if (Array.isArray(d.mediaResources)) serverMedia.push(...d.mediaResources);
            serverDone = true;
            // Paint server data immediately so Chrome displays content without waiting on cloud CDN
            applyMergedHubData([], serverCerts, [], serverNews, [], serverMedia);
          }
        } catch {
          // Express backend optional on static Vercel deploy
        }
      })();

      const fsCerts = [];
      const fsNews = [];
      const fsMedia = [];

      const firestorePromise = (async () => {
        try {
          const fb = await import('/assets/js/firebase-client.js');
          const { db } = await fb.initFirebase();
          const runQuery = (q) => (fb.withTimeout ? fb.withTimeout(fb.getDocs(q), 8000, 'Firestore query') : fb.getDocs(q));
          const [certSnap, newsSnap, mediaSnap] = await Promise.all([
            runQuery(fb.query(fb.collection(db, 'certificates'), fb.orderBy('createdAt', 'desc'), fb.limit(50))),
            runQuery(fb.query(fb.collection(db, 'newsItems'), fb.orderBy('createdAt', 'desc'), fb.limit(50))),
            runQuery(fb.query(fb.collection(db, 'mediaResources'), fb.orderBy('createdAt', 'desc'), fb.limit(50)))
          ]);
          certSnap.forEach((docSnap) => fsCerts.push({ id: docSnap.id, ...docSnap.data(), fromFirestore: true }));
          newsSnap.forEach((docSnap) => fsNews.push({ id: docSnap.id, ...docSnap.data(), fromFirestore: true }));
          mediaSnap.forEach((docSnap) => fsMedia.push({ id: docSnap.id, ...docSnap.data(), fromFirestore: true }));
        } catch {
          // Graceful fallback when Firestore collections are empty or offline
        }
      })();

      await Promise.all([serverPromise, firestorePromise]);

      if (!serverDone || fsCerts.length || fsNews.length || fsMedia.length) {
        applyMergedHubData(fsCerts, serverCerts, fsNews, serverNews, fsMedia, serverMedia);
      }
    }

    function renderCertificates() {
      if (!certsGrid) return;
      certsGrid.textContent = '';
      if (certsBadge) {
        certsBadge.textContent = certificates.length + (certificates.length === 1 ? ' Certificate' : ' Certificates');
      }

      if (!certificates.length) {
        const emptyCol = document.createElement('div');
        emptyCol.className = 'col-12 text-center py-4';
        const p = document.createElement('p');
        p.style.color = '#64748b';
        p.textContent = 'No verified certificates have been published yet.';
        emptyCol.appendChild(p);
        certsGrid.appendChild(emptyCol);
        return;
      }

      const certsFrag = document.createDocumentFragment();
      certificates.forEach((cert) => {
        const col = document.createElement('div');
        col.className = 'col-lg-4 col-md-6';

        const card = document.createElement('div');
        card.className = 'certificate-card allow-copy';
        const certDomId = 'cert-' + String(cert.id || '').replace(/[^a-zA-Z0-9_-]/g, '');
        if (cert.id) card.id = certDomId;

        const frame = document.createElement('div');
        frame.className = 'certificate-frame';

        if (cert.imageUrl && isSafeAssetUrl(cert.imageUrl)) {
          const img = document.createElement('img');
          img.className = 'certificate-custom-img';
          img.src = cert.imageUrl.trim();
          img.alt = cert.title || 'Certificate';
          img.loading = 'lazy';
          img.decoding = 'async';
          frame.appendChild(img);
        }

        const issuer = document.createElement('div');
        issuer.className = 'certificate-issuer';
        issuer.textContent = 'OBITECH-HUB · ' + (cert.category || 'Certified Achievement');
        frame.appendChild(issuer);

        const titleEl = document.createElement('h4');
        titleEl.className = 'certificate-title allow-copy';
        titleEl.textContent = cert.title || 'Certificate of Completion';
        frame.appendChild(titleEl);

        const recipientBar = document.createElement('div');
        recipientBar.className = 'certificate-recipient-bar';

        const recLabel = document.createElement('span');
        recLabel.className = 'certificate-recipient-label';
        recLabel.textContent = 'Awarded To';

        const recName = document.createElement('span');
        recName.className = 'certificate-recipient-name allow-copy';
        recName.textContent = cert.recipientName || 'OBITECH Scholar';

        recipientBar.appendChild(recLabel);
        recipientBar.appendChild(recName);
        frame.appendChild(recipientBar);

        const body = document.createElement('div');
        body.className = 'certificate-body';

        const descP = document.createElement('p');
        descP.className = 'allow-copy';
        descP.textContent = cert.description || '';
        body.appendChild(descP);

        const copyActions = document.createElement('div');
        copyActions.className = 'hub-copy-actions';
        copyActions.appendChild(
          createCopyButton(
            'Copy Name',
            function () { return cert.recipientName || 'OBITECH Scholar'; },
            COPY_ICON_PATH,
            'Name Copied!'
          )
        );
        copyActions.appendChild(
          createCopyButton(
            'Share Link',
            function () {
              const base = window.location.origin + '/certificates';
              return cert.id ? base + '?cert=' + encodeURIComponent(cert.id) + '#' + certDomId : base;
            },
            SHARE_ICON_PATH,
            'Link Copied!'
          )
        );
        body.appendChild(copyActions);

        const meta = document.createElement('div');
        meta.className = 'certificate-meta';
        const dateSpan = document.createElement('span');
        dateSpan.textContent = 'Issued: ' + (cert.issuedDate || todayStr);
        meta.appendChild(dateSpan);

        if (isAdmin && !cert.isSample && !cert.fromFirestore) {
          const delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.className = 'admin-btn-danger';
          delBtn.textContent = 'Delete Permanently';
          delBtn.addEventListener('click', async function () {
            await fetch('/api/certificates/' + encodeURIComponent(cert.id), {
              method: 'DELETE',
              headers: buildAdminHeaders(),
              credentials: 'same-origin'
            });
            await loadAllData();
          });
          meta.appendChild(delBtn);
        }

        body.appendChild(meta);
        card.appendChild(frame);
        card.appendChild(body);
        col.appendChild(card);
        certsFrag.appendChild(col);
      });
      certsGrid.appendChild(certsFrag);
    }

    function renderNews() {
      if (!newsGrid) return;
      newsGrid.textContent = '';

      let list = [];
      if (currentNewsTab === 'daily') {
        list = dailyFour;
      } else if (currentNewsTab === 'admin') {
        list = adminNews;
      } else {
        const combined = [...adminNews, ...dailyFour, ...DAILY_NEWS_CATALOG.slice(0, 8)];
        list = dedupeByIdOrTitle(combined).filter((n) => n.category === currentNewsTab);
      }

      if (!list.length) {
        const emptyCol = document.createElement('div');
        emptyCol.className = 'col-12 text-center py-4';
        const p = document.createElement('p');
        p.style.color = '#64748b';
        p.textContent = currentNewsTab === 'admin'
          ? 'No additional hub updates at the moment. Explore Latest News for current stories.'
          : 'No articles found for this category.';
        emptyCol.appendChild(p);
        newsGrid.appendChild(emptyCol);
        return;
      }

      const newsFrag = document.createDocumentFragment();
      list.forEach((item) => {
        const col = document.createElement('div');
        col.className = 'col-lg-6';

        const card = document.createElement('article');
        card.className = 'news-card';

        const top = document.createElement('div');
        const tag = document.createElement('span');
        tag.className = 'news-card-tag';
        tag.textContent = item.category || 'Tech Update';
        top.appendChild(tag);

        const h4 = document.createElement('h4');
        h4.textContent = item.title || '';
        top.appendChild(h4);

        const p = document.createElement('p');
        p.textContent = item.summary || '';
        top.appendChild(p);

        const footer = document.createElement('div');
        footer.className = 'news-card-footer';
        const src = document.createElement('span');
        src.textContent = item.source || 'OBITECH-HUB';
        const dt = document.createElement('span');
        dt.textContent = item.publishedDate || todayStr;
        footer.appendChild(src);
        footer.appendChild(dt);

        card.appendChild(top);
        card.appendChild(footer);
        col.appendChild(card);
        newsFrag.appendChild(col);
      });
      newsGrid.appendChild(newsFrag);
    }

    function renderMedia() {
      if (!mediaGrid) return;
      mediaGrid.textContent = '';

      const filtered = currentMediaFilter === 'all'
        ? mediaResources
        : mediaResources.filter((m) => m.mediaType === currentMediaFilter);

      if (mediaBadge) {
        mediaBadge.textContent = filtered.length + (filtered.length === 1 ? ' Resource' : ' Resources');
      }

      if (!filtered.length) {
        const emptyCol = document.createElement('div');
        emptyCol.className = 'col-12 text-center py-4';
        const p = document.createElement('p');
        p.style.color = '#64748b';
        p.textContent = 'No matching educational videos or pictorial presentations available yet.';
        emptyCol.appendChild(p);
        mediaGrid.appendChild(emptyCol);
        return;
      }

      const lazyVideoObserver = typeof IntersectionObserver === 'function'
        ? new IntersectionObserver(
            function (entries, observer) {
              entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                const videoEl = entry.target;
                const pendingSrc = videoEl.getAttribute('data-src');
                if (pendingSrc && !videoEl.querySelector('source')) {
                  const source = document.createElement('source');
                  source.src = pendingSrc;
                  videoEl.appendChild(source);
                  videoEl.preload = 'metadata';
                  videoEl.load();
                }
                observer.unobserve(videoEl);
              });
            },
            { rootMargin: '250px 0px' }
          )
        : null;

      const mediaFrag = document.createDocumentFragment();
      filtered.forEach((item) => {
        const col = document.createElement('div');
        col.className = 'col-lg-4 col-md-6';

        const card = document.createElement('div');
        card.className = 'media-card';
        const mediaDomId = 'media-' + String(item.id || '').replace(/[^a-zA-Z0-9_-]/g, '');
        if (item.id) card.id = mediaDomId;

        const preview = document.createElement('div');
        preview.className = 'media-preview';

        const safeUrl = isSafeAssetUrl(item.mediaUrl) ? item.mediaUrl.trim() : '';
        const isPdf = /\.pdf(\?|$)/i.test(safeUrl);

        if (item.mediaType === 'video' && safeUrl) {
          const video = document.createElement('video');
          video.controls = true;
          video.playsInline = true;
          video.preload = 'none';
          if (lazyVideoObserver) {
            video.setAttribute('data-src', safeUrl);
            lazyVideoObserver.observe(video);
          } else {
            const source = document.createElement('source');
            source.src = safeUrl;
            video.appendChild(source);
          }
          preview.appendChild(video);
        } else if (safeUrl && !isPdf) {
          const img = document.createElement('img');
          img.src = safeUrl;
          img.alt = item.title || 'Pictorial presentation';
          img.loading = 'lazy';
          img.decoding = 'async';
          preview.appendChild(img);
        } else {
          const linkBox = document.createElement('a');
          linkBox.href = safeUrl || '#';
          linkBox.target = '_blank';
          linkBox.rel = 'noopener noreferrer';
          linkBox.style.color = '#f5a425';
          linkBox.style.fontWeight = '700';
          linkBox.textContent = 'Open Presentation Document';
          preview.appendChild(linkBox);
        }

        const body = document.createElement('div');
        body.className = 'media-body';

        const typeTag = document.createElement('span');
        typeTag.className = 'news-card-tag';
        typeTag.textContent = item.mediaType === 'video' ? 'Educational Video' : 'Pictorial Presentation';
        body.appendChild(typeTag);

        const h4 = document.createElement('h4');
        h4.className = 'allow-copy';
        h4.textContent = item.title || 'Learning Resource';
        body.appendChild(h4);

        const p = document.createElement('p');
        p.textContent = item.description || '';
        body.appendChild(p);

        const mediaCopyActions = document.createElement('div');
        mediaCopyActions.className = 'hub-copy-actions';
        mediaCopyActions.appendChild(
          createCopyButton(
            'Share Link',
            function () {
              const base = window.location.origin + '/videos';
              return item.id ? base + '?media=' + encodeURIComponent(item.id) + '#' + mediaDomId : base;
            },
            SHARE_ICON_PATH,
            'Link Copied!'
          )
        );
        body.appendChild(mediaCopyActions);

        const meta = document.createElement('div');
        meta.className = 'certificate-meta';
        const sizeLabel = formatBytesMb(item.fileSizeBytes);
        const infoSpan = document.createElement('span');
        infoSpan.textContent = sizeLabel ? 'Size: ' + sizeLabel : 'OBITECH Academy';
        meta.appendChild(infoSpan);

        if (safeUrl) {
          const openLink = document.createElement('a');
          openLink.href = safeUrl;
          openLink.target = '_blank';
          openLink.rel = 'noopener noreferrer';
          openLink.style.fontSize = '12px';
          openLink.style.fontWeight = '600';
          openLink.style.color = '#a12c2f';
          openLink.textContent = 'Open';
          meta.appendChild(openLink);
        }

        if (isAdmin && !item.isSample && !item.fromFirestore) {
          const delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.className = 'admin-btn-danger';
          delBtn.textContent = 'Delete Permanently';
          delBtn.addEventListener('click', async function () {
            await fetch('/api/media/' + encodeURIComponent(item.id), {
              method: 'DELETE',
              headers: buildAdminHeaders(),
              credentials: 'same-origin'
            });
            await loadAllData();
          });
          meta.appendChild(delBtn);
        }

        body.appendChild(meta);
        card.appendChild(preview);
        card.appendChild(body);
        col.appendChild(card);
        mediaFrag.appendChild(col);
      });
      mediaGrid.appendChild(mediaFrag);
    }

    // News tab clicks
    document.querySelectorAll('[data-news-tab]').forEach((btn) => {
      btn.addEventListener('click', function () {
        document.querySelectorAll('[data-news-tab]').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        currentNewsTab = btn.getAttribute('data-news-tab') || 'daily';
        renderNews();
      });
    });

    // Media filter clicks
    document.querySelectorAll('[data-media-filter]').forEach((btn) => {
      btn.addEventListener('click', function () {
        document.querySelectorAll('[data-media-filter]').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        currentMediaFilter = btn.getAttribute('data-media-filter') || 'all';
        renderMedia();
      });
    });

    // Inline Admin toggles & submissions
    if (toggleCertBtn && inlineCertForm) {
      toggleCertBtn.addEventListener('click', function () {
        inlineCertForm.style.display = inlineCertForm.style.display === 'none' ? 'block' : 'none';
      });
    }

    if (inlineCertForm) {
      inlineCertForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const hpEl = inlineCertForm.querySelector('input[name="website_hp"]');
        if (hpEl && hpEl.value.trim()) {
          if (window.ObiFormGuard && typeof window.ObiFormGuard.reportTrap === 'function') {
            window.ObiFormGuard.reportTrap('/data.html#inline-cert-form', 'honeypot_field', 'Hidden website_hp filled on Data Hub form');
          }
          return;
        }

        const recipientVal = document.getElementById('inline-cert-recipient').value.trim();
        const titleVal = document.getElementById('inline-cert-title').value.trim();
        const categoryVal = document.getElementById('inline-cert-category').value.trim();
        const descVal = document.getElementById('inline-cert-desc').value.trim();
        const imgUrl = document.getElementById('inline-cert-image').value.trim();

        if (
          window.ObiFormGuard &&
          (typeof window.ObiFormGuard.detectAndReportPayload === 'function'
            ? window.ObiFormGuard.detectAndReportPayload('/data.html#inline-cert-form', [recipientVal, titleVal, categoryVal, descVal, imgUrl])
            : window.ObiFormGuard.hasHackingPayload(recipientVal) ||
              window.ObiFormGuard.hasHackingPayload(titleVal) ||
              window.ObiFormGuard.hasHackingPayload(categoryVal) ||
              window.ObiFormGuard.hasHackingPayload(descVal) ||
              window.ObiFormGuard.hasHackingPayload(imgUrl))
        ) {
          if (inlineCertStatus) {
            inlineCertStatus.style.color = '#dc2626';
            inlineCertStatus.textContent = 'Unsupported script or markup characters detected.';
          }
          return;
        }

        const fileEl = document.getElementById('inline-cert-file');
        const file = fileEl && fileEl.files ? fileEl.files[0] : null;
        if (file && file.size > MAX_MEDIA_BYTES) {
          if (inlineCertStatus) {
            inlineCertStatus.style.color = '#dc2626';
            inlineCertStatus.textContent = 'Certificate picture exceeds the 20 MB maximum size.';
          }
          return;
        }
        const safeUrl = /^(\/uploads\/|https?:\/\/)/i.test(imgUrl) ? imgUrl.slice(0, 1000) : '';
        if (imgUrl && !safeUrl) {
          if (inlineCertStatus) {
            inlineCertStatus.style.color = '#dc2626';
            inlineCertStatus.textContent = 'Certificate picture URL must start with https:// or http://.';
          }
          return;
        }

        const submitBtn = inlineCertForm.querySelector('button[type="submit"]');
        if (submitBtn) submitBtn.disabled = true;
        if (inlineCertStatus) {
          inlineCertStatus.style.color = '#475569';
          inlineCertStatus.textContent = 'Publishing certificate...';
        }
        const fd = new FormData();
        fd.append('recipientName', recipientVal);
        fd.append('title', titleVal);
        fd.append('category', categoryVal);
        fd.append('description', descVal);
        if (safeUrl) fd.append('imageUrl', safeUrl);
        if (file) fd.append('certificateImage', file);

        let serverOk = false;
        let serverStatus = 0;
        let serverError = '';
        let resData = {};
        try {
          const resp = await fetchWithTimeout(
            '/api/certificates',
            {
              method: 'POST',
              headers: buildAdminHeaders(),
              credentials: 'same-origin',
              body: fd
            },
            15000
          );
          serverStatus = resp.status;
          resData = await resp.json().catch(() => ({}));
          if (resp.ok) {
            serverOk = true;
          } else {
            serverError = resData.error || '';
          }
        } catch {
          serverError = 'Unable to reach server upload endpoint.';
        }

        if (!serverOk && (serverStatus === 400 || serverStatus === 413)) {
          if (submitBtn) submitBtn.disabled = false;
          if (inlineCertStatus) {
            inlineCertStatus.style.color = '#dc2626';
            inlineCertStatus.textContent = serverError || 'Invalid certificate details.';
          }
          return;
        }

        let syncedToCloud = false;
        let cloudErrMsg = '';
        let hasCloudAuth = false;
        try {
          const fb = await import('/assets/js/firebase-client.js');
          const { auth, db } = await fb.initFirebase();
          if (auth && auth.currentUser) {
            hasCloudAuth = true;
            const certId =
              serverOk && resData.item && resData.item.id
                ? String(resData.item.id).replace(/[^a-zA-Z0-9_-]/g, '')
                : fb.makeValidDocId('cert');
            const cloudImageUrl =
              serverOk && resData.item && resData.item.imageUrl
                ? String(resData.item.imageUrl).slice(0, 1000)
                : safeUrl;
            await fb.setDoc(fb.doc(db, 'certificates', certId), {
              recipientName: String(recipientVal).slice(0, 120),
              title: String(titleVal || 'Certificate of Completion').slice(0, 150),
              description: String(descVal).slice(0, 500),
              category: String(categoryVal || 'Cybersecurity & Digital Skills').slice(0, 80),
              imageUrl: cloudImageUrl,
              issuedDate: new Date().toISOString().split('T')[0],
              ownerId: auth.currentUser.uid,
              createdAt: fb.serverTimestamp()
            });
            syncedToCloud = true;
          }
        } catch (fsErr) {
          cloudErrMsg = 'Firestore sync failed (check your authorized Google team account).';
          console.warn('Certificate cloud sync notice:', fsErr && fsErr.code ? fsErr.code : fsErr);
        }

        if (submitBtn) submitBtn.disabled = false;

        if (!serverOk && !syncedToCloud) {
          if (inlineCertStatus) {
            inlineCertStatus.style.color = '#dc2626';
            if (hasCloudAuth) {
              inlineCertStatus.textContent = cloudErrMsg || serverError || 'Failed to save certificate.';
            } else if (serverStatus === 404 || serverStatus === 405 || !serverStatus) {
              inlineCertStatus.textContent =
                'Open Team Workspace and click Connect Cloud Sync to publish certificates on Vercel/cloud.';
            } else {
              inlineCertStatus.textContent = serverError || 'Failed to save certificate.';
            }
          }
          return;
        }

        const localFileSkipped = Boolean(!serverOk && file && !safeUrl);
        inlineCertForm.reset();
        if (inlineCertStatus) {
          if (syncedToCloud && localFileSkipped) {
            inlineCertStatus.style.color = '#d97706';
            inlineCertStatus.textContent =
              'Certificate published live to Firestore! Paste an HTTPS image link to display a picture on Vercel.';
          } else if (syncedToCloud) {
            inlineCertStatus.style.color = '#059669';
            inlineCertStatus.textContent = 'Certificate published and synced live to Firestore!';
          } else {
            inlineCertStatus.style.color = '#059669';
            inlineCertStatus.textContent = 'Certificate added with recipient name at the bottom!';
          }
        }
        await loadAllData();
      });
    }

    if (toggleMediaBtn && inlineMediaForm) {
      toggleMediaBtn.addEventListener('click', function () {
        inlineMediaForm.style.display = inlineMediaForm.style.display === 'none' ? 'block' : 'none';
      });
    }

    if (inlineMediaForm) {
      inlineMediaForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const fileEl = document.getElementById('inline-media-file');
        const file = fileEl && fileEl.files ? fileEl.files[0] : null;
        if (file && file.size > MAX_MEDIA_BYTES) {
          if (inlineMediaStatus) {
            inlineMediaStatus.style.color = '#dc2626';
            inlineMediaStatus.textContent = 'Selected file exceeds the 20 MB maximum upload limit.';
          }
          return;
        }
        const fd = new FormData();
        fd.append('title', document.getElementById('inline-media-title').value.trim());
        fd.append('mediaType', document.getElementById('inline-media-type').value);
        fd.append('description', document.getElementById('inline-media-desc').value.trim());
        const extUrl = document.getElementById('inline-media-url').value.trim();
        if (extUrl) fd.append('externalUrl', extUrl);
        if (file) fd.append('file', file);

        if (inlineMediaStatus) {
          inlineMediaStatus.style.color = '#475569';
          inlineMediaStatus.textContent = 'Uploading media resource...';
        }

        try {
          const resp = await fetch('/api/upload-media', {
            method: 'POST',
            headers: buildAdminHeaders(),
            credentials: 'same-origin',
            body: fd
          });
          const resData = await resp.json().catch(() => ({}));
          if (!resp.ok) {
            if (inlineMediaStatus) {
              inlineMediaStatus.style.color = '#dc2626';
              inlineMediaStatus.textContent = resData.error || 'Upload failed.';
            }
            return;
          }
          inlineMediaForm.reset();
          if (inlineMediaStatus) {
            inlineMediaStatus.style.color = '#059669';
            inlineMediaStatus.textContent = 'Media resource uploaded successfully!';
          }
          await loadAllData();
        } catch {
          if (inlineMediaStatus) {
            inlineMediaStatus.style.color = '#dc2626';
            inlineMediaStatus.textContent = 'Upload failed due to a network error.';
          }
        }
      });
    }

    await Promise.allSettled([checkAdminSession(), loadAllData()]);

    const params = new URLSearchParams(window.location.search);
    const sharedCertId = String(params.get('cert') || '').replace(/[^a-zA-Z0-9_-]/g, '');
    const sharedMediaId = String(params.get('media') || '').replace(/[^a-zA-Z0-9_-]/g, '');
    const sharedTarget = sharedCertId
      ? document.getElementById('cert-' + sharedCertId)
      : sharedMediaId
        ? document.getElementById('media-' + sharedMediaId)
        : null;

    if (sharedTarget) {
      sharedTarget.classList.add('is-highlighted');
      const yOffset = sharedTarget.getBoundingClientRect().top + window.scrollY - 120;
      window.scrollTo({ top: Math.max(0, yOffset), behavior: 'smooth' });
      setTimeout(function () {
        sharedTarget.classList.remove('is-highlighted');
      }, 3600);
      return;
    }

    const path = String(window.location.pathname || '').toLowerCase();
    if (path === '/certificates' || path === '/certificates/' || path === '/certificates.html' || window.location.hash === '#certificates-section') {
      if (path.indexOf('/certificates') === 0) {
        document.title = 'Verified Certificates | OBITECH-HUB';
      }
      const certSection = document.getElementById('certificates-section');
      if (certSection) {
        const yOffset = certSection.getBoundingClientRect().top + window.scrollY - 105;
        window.scrollTo({ top: Math.max(0, yOffset), behavior: 'smooth' });
      }
    } else if (isVideosRoute || window.location.hash === '#media-section') {
      const mediaSection = document.getElementById('media-section');
      if (mediaSection) {
        const yOffset = mediaSection.getBoundingClientRect().top + window.scrollY - 105;
        window.scrollTo({ top: Math.max(0, yOffset), behavior: 'smooth' });
      }
    }
  });
})();
