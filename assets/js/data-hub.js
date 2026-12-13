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

    async function loadAllData() {
      const serverCerts = [];
      const serverNews = [];
      const serverMedia = [];

      try {
        const resp = await fetch('/api/hub-data');
        if (resp.ok) {
          const d = await resp.json();
          if (Array.isArray(d.certificates)) serverCerts.push(...d.certificates);
          if (Array.isArray(d.newsItems)) serverNews.push(...d.newsItems);
          if (Array.isArray(d.mediaResources)) serverMedia.push(...d.mediaResources);
        }
      } catch {
        // Express backend optional on static Vercel deploy
      }

      const fsCerts = [];
      const fsNews = [];
      const fsMedia = [];

      try {
        const fb = await import('/assets/js/firebase-client.js');
        const { db } = await fb.initFirebase();
        const [certSnap, newsSnap, mediaSnap] = await Promise.all([
          fb.getDocs(fb.query(fb.collection(db, 'certificates'), fb.orderBy('createdAt', 'desc'), fb.limit(50))),
          fb.getDocs(fb.query(fb.collection(db, 'newsItems'), fb.orderBy('createdAt', 'desc'), fb.limit(50))),
          fb.getDocs(fb.query(fb.collection(db, 'mediaResources'), fb.orderBy('createdAt', 'desc'), fb.limit(50)))
        ]);
        certSnap.forEach((docSnap) => fsCerts.push({ id: docSnap.id, ...docSnap.data(), fromFirestore: true }));
        newsSnap.forEach((docSnap) => fsNews.push({ id: docSnap.id, ...docSnap.data(), fromFirestore: true }));
        mediaSnap.forEach((docSnap) => fsMedia.push({ id: docSnap.id, ...docSnap.data(), fromFirestore: true }));
      } catch {
        // Graceful fallback when Firestore collections are empty or offline
      }

      const mergedCerts = dedupeByIdOrTitle([...fsCerts, ...serverCerts]);
      certificates = mergedCerts;

      adminNews = dedupeByIdOrTitle([...fsNews, ...serverNews]);

      const mergedMedia = dedupeByIdOrTitle([...fsMedia, ...serverMedia]);
      mediaResources = mergedMedia.length ? mergedMedia : DEFAULT_MEDIA;

      renderCertificates();
      renderNews();
      renderMedia();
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

      certificates.forEach((cert) => {
        const col = document.createElement('div');
        col.className = 'col-lg-4 col-md-6';

        const card = document.createElement('div');
        card.className = 'certificate-card';

        const frame = document.createElement('div');
        frame.className = 'certificate-frame';

        if (cert.imageUrl && isSafeAssetUrl(cert.imageUrl)) {
          const img = document.createElement('img');
          img.className = 'certificate-custom-img';
          img.src = cert.imageUrl.trim();
          img.alt = cert.title || 'Certificate';
          frame.appendChild(img);
        }

        const issuer = document.createElement('div');
        issuer.className = 'certificate-issuer';
        issuer.textContent = 'OBITECH-HUB · ' + (cert.category || 'Certified Achievement');
        frame.appendChild(issuer);

        const titleEl = document.createElement('h4');
        titleEl.className = 'certificate-title';
        titleEl.textContent = cert.title || 'Certificate of Completion';
        frame.appendChild(titleEl);

        const recipientBar = document.createElement('div');
        recipientBar.className = 'certificate-recipient-bar';

        const recLabel = document.createElement('span');
        recLabel.className = 'certificate-recipient-label';
        recLabel.textContent = 'Awarded To';

        const recName = document.createElement('span');
        recName.className = 'certificate-recipient-name';
        recName.textContent = cert.recipientName || 'OBITECH Scholar';

        recipientBar.appendChild(recLabel);
        recipientBar.appendChild(recName);
        frame.appendChild(recipientBar);

        const body = document.createElement('div');
        body.className = 'certificate-body';

        const descP = document.createElement('p');
        descP.textContent = cert.description || '';
        body.appendChild(descP);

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
        certsGrid.appendChild(col);
      });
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
        newsGrid.appendChild(col);
      });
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

      filtered.forEach((item) => {
        const col = document.createElement('div');
        col.className = 'col-lg-4 col-md-6';

        const card = document.createElement('div');
        card.className = 'media-card';

        const preview = document.createElement('div');
        preview.className = 'media-preview';

        const safeUrl = isSafeAssetUrl(item.mediaUrl) ? item.mediaUrl.trim() : '';
        const isPdf = /\.pdf(\?|$)/i.test(safeUrl);

        if (item.mediaType === 'video' && safeUrl) {
          const video = document.createElement('video');
          video.controls = true;
          video.preload = 'metadata';
          const source = document.createElement('source');
          source.src = safeUrl;
          video.appendChild(source);
          preview.appendChild(video);
        } else if (safeUrl && !isPdf) {
          const img = document.createElement('img');
          img.src = safeUrl;
          img.alt = item.title || 'Pictorial presentation';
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
        h4.textContent = item.title || 'Learning Resource';
        body.appendChild(h4);

        const p = document.createElement('p');
        p.textContent = item.description || '';
        body.appendChild(p);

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
        mediaGrid.appendChild(col);
      });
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
        if (inlineCertStatus) {
          inlineCertStatus.style.color = '#475569';
          inlineCertStatus.textContent = 'Saving certificate...';
        }
        const fd = new FormData();
        fd.append('recipientName', recipientVal);
        fd.append('title', titleVal);
        fd.append('category', categoryVal);
        fd.append('description', descVal);
        if (imgUrl) fd.append('imageUrl', imgUrl);
        if (file) fd.append('certificateImage', file);

        try {
          const resp = await fetch('/api/certificates', {
            method: 'POST',
            headers: buildAdminHeaders(),
            credentials: 'same-origin',
            body: fd
          });
          const resData = await resp.json().catch(() => ({}));
          if (!resp.ok) {
            if (inlineCertStatus) {
              inlineCertStatus.style.color = '#dc2626';
              inlineCertStatus.textContent = resData.error || 'Failed to save certificate.';
            }
            return;
          }
          inlineCertForm.reset();
          if (inlineCertStatus) {
            inlineCertStatus.style.color = '#059669';
            inlineCertStatus.textContent = 'Certificate added with recipient name at the bottom!';
          }
          await loadAllData();
        } catch {
          if (inlineCertStatus) {
            inlineCertStatus.style.color = '#dc2626';
            inlineCertStatus.textContent = 'Network error saving certificate.';
          }
        }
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

    await checkAdminSession();
    await loadAllData();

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
