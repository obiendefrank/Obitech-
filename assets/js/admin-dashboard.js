(function () {
  const MAX_MEDIA_BYTES = 20 * 1024 * 1024;
  const ADMIN_TOKEN_KEY = 'obitech_admin_token';

  function readStoredAdminToken() {
    try {
      const hash = String(window.location.hash || '');
      const match = hash.match(/(?:^#|&)team_auth=([^&]+)/);
      if (match && match[1]) {
        const token = decodeURIComponent(match[1]);
        try {
          sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
        } catch {
          // Ignore restricted storage environments
        }
        try {
          if (window.history && typeof window.history.replaceState === 'function') {
            window.history.replaceState(null, '', window.location.pathname + window.location.search);
          }
        } catch {
          // Ignore history errors
        }
        return token;
      }
      return sessionStorage.getItem(ADMIN_TOKEN_KEY) || '';
    } catch {
      return '';
    }
  }

  function persistAdminToken(token) {
    inMemoryAdminToken = token || '';
    try {
      if (token) {
        sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
      } else {
        sessionStorage.removeItem(ADMIN_TOKEN_KEY);
      }
    } catch {
      // Ignore restricted storage environments
    }
  }

  let inMemoryAdminToken = readStoredAdminToken();
  let fbContext = null;
  let prewarmedFb = null;

  function buildAuthHeaders(extra) {
    const headers = Object.assign({ 'X-Requested-With': 'XMLHttpRequest' }, extra || {});
    if (inMemoryAdminToken) {
      headers.Authorization = 'Bearer ' + inMemoryAdminToken;
    }
    return headers;
  }

  function isSafeAssetUrl(url) {
    if (!url || typeof url !== 'string') return false;
    return /^(\/uploads\/|assets\/|https?:\/\/)/i.test(url.trim());
  }

  document.addEventListener('DOMContentLoaded', async function () {
    const loginGate = document.getElementById('admin-login-gate');
    const workspace = document.getElementById('admin-workspace');
    const gateTitle = document.getElementById('admin-gate-title');
    const gateSubtitle = document.getElementById('admin-gate-subtitle');
    const gateForm = document.getElementById('admin-gate-form');
    const gateEmailInput = document.getElementById('admin-gate-email');
    const gatePasscodeLabel = document.getElementById('admin-gate-passcode-label');
    const gatePasscodeInput = document.getElementById('admin-gate-passcode');
    const gatePwdToggle = document.getElementById('admin-gate-pwd-toggle');
    const gateConfirmWrap = document.getElementById('admin-gate-confirm-wrap');
    const gateConfirmInput = document.getElementById('admin-gate-confirm');
    const gateSubmitBtn = document.getElementById('admin-gate-submit');
    const gateAlert = document.getElementById('admin-gate-alert');
    const logoutBtn = document.getElementById('admin-logout-btn');
    let isGateSetupMode = false;

    const statServices = document.getElementById('stat-services');
    const statCerts = document.getElementById('stat-certs');
    const statNews = document.getElementById('stat-news');
    const statMedia = document.getElementById('stat-media');
    const statMessages = document.getElementById('stat-messages');

    const serviceForm = document.getElementById('admin-service-form');
    const serviceStatus = document.getElementById('admin-service-status');
    const serviceList = document.getElementById('admin-service-list');

    const certForm = document.getElementById('admin-cert-form');
    const certStatus = document.getElementById('admin-cert-status');
    const certList = document.getElementById('admin-cert-list');

    const mediaForm = document.getElementById('admin-media-form');
    const mediaStatus = document.getElementById('admin-media-status');
    const mediaList = document.getElementById('admin-media-list');

    const newsForm = document.getElementById('admin-news-form');
    const newsStatus = document.getElementById('admin-news-status');
    const newsList = document.getElementById('admin-news-list');

    const fbConnectBtn = document.getElementById('admin-fb-connect-btn');
    const fbStatus = document.getElementById('admin-fb-status');
    const messagesList = document.getElementById('admin-messages-list');

    const cloudSyncBanner = document.getElementById('admin-cloud-sync-banner');
    const cloudSyncTitle = document.getElementById('admin-cloud-sync-title');
    const cloudSyncDesc = document.getElementById('admin-cloud-sync-desc');
    const cloudSyncBtn = document.getElementById('admin-cloud-sync-btn');
    const exportInquiriesBtn = document.getElementById('admin-export-inquiries-btn');
    const exportBlockedCsvBtn = document.getElementById('admin-export-blocked-csv-btn');
    const exportLogsCsvBtn = document.getElementById('admin-export-logs-csv-btn');
    const tabButtons = Array.from(document.querySelectorAll('.admin-tab-btn[data-tab]'));
    const tabPanels = Array.from(document.querySelectorAll('.admin-tab-panel[data-tab-panel]'));
    const quickJumpButtons = Array.from(document.querySelectorAll('.admin-quick-btn[data-jump-tab]'));

    const statBlockedIps = document.getElementById('stat-blocked-ips');
    const secSummaryBlocked = document.getElementById('sec-summary-blocked');
    const secSummaryEvents = document.getElementById('sec-summary-events');
    const secSummarySucceeded = document.getElementById('sec-summary-succeeded');
    const secRefreshBtn = document.getElementById('admin-security-refresh-btn');
    const secClearBtn = document.getElementById('admin-security-clear-btn');
    const secBlockForm = document.getElementById('admin-block-ip-form');
    const secStatus = document.getElementById('admin-security-status');
    const blockedIpsList = document.getElementById('admin-blocked-ips-list');
    const securityLogsList = document.getElementById('admin-security-logs-list');
    const secFilterInput = document.getElementById('admin-security-filter-input');
    const secOutcomeFilter = document.getElementById('admin-security-outcome-filter');
    let latestBlockedIps = [];
    let latestSecurityLogs = [];
    let latestMessages = [];

    const VALID_TABS = new Set(['overview', 'services', 'certificates', 'media', 'news', 'inquiries', 'security']);

    function activateTab(tabName, updateHash) {
      const target = VALID_TABS.has(tabName) ? tabName : 'overview';
      tabButtons.forEach((btn) => {
        const isActive = btn.getAttribute('data-tab') === target;
        btn.classList.toggle('is-active', isActive);
        btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
        btn.setAttribute('tabindex', isActive ? '0' : '-1');
      });
      tabPanels.forEach((panel) => {
        const isActive = panel.getAttribute('data-tab-panel') === target;
        panel.classList.toggle('is-active', isActive);
      });
      if (updateHash !== false) {
        try {
          if (window.history && typeof window.history.replaceState === 'function') {
            window.history.replaceState(null, '', window.location.pathname + window.location.search + '#tab=' + encodeURIComponent(target));
          }
        } catch {
          // Ignore history errors
        }
      }
    }

    function readInitialTab() {
      try {
        const hash = String(window.location.hash || '');
        const match = hash.match(/(?:^#|&)tab=([a-z0-9_-]+)/i);
        if (match && match[1] && VALID_TABS.has(match[1].toLowerCase())) {
          return match[1].toLowerCase();
        }
      } catch {
        // Ignore hash errors
      }
      return 'overview';
    }

    tabButtons.forEach((btn, idx) => {
      btn.addEventListener('click', function () {
        activateTab(btn.getAttribute('data-tab'), true);
      });
      btn.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End') return;
        e.preventDefault();
        let nextIdx = idx;
        if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabButtons.length;
        else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabButtons.length) % tabButtons.length;
        else if (e.key === 'Home') nextIdx = 0;
        else if (e.key === 'End') nextIdx = tabButtons.length - 1;
        const nextBtn = tabButtons[nextIdx];
        if (nextBtn) {
          activateTab(nextBtn.getAttribute('data-tab'), true);
          nextBtn.focus();
        }
      });
    });

    quickJumpButtons.forEach((btn) => {
      btn.addEventListener('click', function () {
        const target = btn.getAttribute('data-jump-tab');
        if (target) {
          activateTab(target, true);
          const tabsNav = document.querySelector('.admin-tabs-nav');
          if (tabsNav && typeof tabsNav.scrollIntoView === 'function') {
            tabsNav.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }
      });
    });

    activateTab(readInitialTab(), false);

    function updateCloudSyncBanner(connected, emailText, noteText) {
      if (!cloudSyncBanner || !cloudSyncTitle || !cloudSyncDesc) return;
      cloudSyncBanner.classList.toggle('is-connected', Boolean(connected));
      if (connected) {
        cloudSyncTitle.textContent = 'Cloud Sync Connected' + (emailText ? ' (' + emailText + ')' : '');
        cloudSyncDesc.textContent =
          noteText ||
          'New services, certificates, videos, news updates, and contact inquiries sync live to Firestore across preview and Vercel.';
        if (cloudSyncBtn) cloudSyncBtn.textContent = 'Sync Connected';
        if (fbConnectBtn) fbConnectBtn.textContent = 'Cloud Sync Connected';
      } else {
        cloudSyncTitle.textContent = 'Cloud Sync Not Connected';
        cloudSyncDesc.textContent =
          noteText ||
          'Changes are currently saved to this server only. Connect your authorized Google team account so new services, certificates, videos, news, and visitor inquiries sync live to Firestore across preview and Vercel.';
        if (cloudSyncBtn) cloudSyncBtn.textContent = 'Connect Cloud Sync';
        if (fbConnectBtn) fbConnectBtn.textContent = 'Connect Cloud Sync';
      }
    }

    function csvCell(value) {
      let str = value === null || value === undefined ? '' : String(value);
      if (/^[\s]*[=+\-@\t\r]/.test(str)) {
        str = "'" + str;
      }
      if (/[",\r\n]/.test(str)) {
        str = '"' + str.replace(/"/g, '""') + '"';
      }
      return str;
    }

    function downloadCsv(filename, headers, rows) {
      const lines = [headers.map(csvCell).join(',')];
      rows.forEach((row) => {
        lines.push(row.map(csvCell).join(','));
      });
      const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    function todayDateStamp() {
      return new Date().toISOString().slice(0, 10);
    }

    function reportFirestoreErrorSafely(fb, err, operationType, path, authInstance) {
      try {
        if (fb && typeof fb.handleFirestoreError === 'function') {
          fb.handleFirestoreError(err, operationType, path, authInstance);
        } else {
          console.error('Firestore Error:', operationType, path, err);
        }
      } catch {
        // Already logged structured error details
      }
    }

    function isCloudSyncReady() {
      return Boolean(fbContext && fbContext.auth && fbContext.auth.currentUser && fbContext.fb && fbContext.db);
    }

    function setGateState(authenticated) {
      if (loginGate) loginGate.style.display = authenticated ? 'none' : 'block';
      if (workspace) workspace.style.display = authenticated ? 'block' : 'none';
    }

    function applyGateMode(setupRequired, envConfigRequired) {
      isGateSetupMode = Boolean(setupRequired);
      if (isGateSetupMode) {
        if (gateTitle) gateTitle.textContent = 'Set Up Team Credentials';
        if (gateSubtitle) gateSubtitle.textContent = 'Create your team email and password (at least 6 characters) to protect the Team Workspace.';
        if (gatePasscodeLabel) gatePasscodeLabel.textContent = 'New Password';
        if (gatePasscodeInput) {
          gatePasscodeInput.placeholder = 'Create password (min 6 characters)';
          gatePasscodeInput.setAttribute('autocomplete', 'new-password');
        }
        if (gateConfirmWrap) gateConfirmWrap.style.display = 'block';
        if (gateConfirmInput) gateConfirmInput.required = true;
        if (gateSubmitBtn) gateSubmitBtn.textContent = 'Save Credentials & Open Workspace';
      } else {
        if (gateTitle) gateTitle.textContent = 'Team Member Sign In';
        if (gateSubtitle) gateSubtitle.textContent = 'Enter your team email and password to open the OBITECH-HUB Team Workspace.';
        if (gatePasscodeLabel) gatePasscodeLabel.textContent = 'Password';
        if (gatePasscodeInput) {
          gatePasscodeInput.placeholder = 'Enter your password';
          gatePasscodeInput.setAttribute('autocomplete', 'current-password');
        }
        if (gateConfirmWrap) gateConfirmWrap.style.display = 'none';
        if (gateConfirmInput) {
          gateConfirmInput.required = false;
          gateConfirmInput.value = '';
        }
        if (gateSubmitBtn) gateSubmitBtn.textContent = 'Sign In to Team Workspace';
      }
      if (envConfigRequired && gateAlert) {
        gateAlert.style.color = '#dc2626';
        gateAlert.textContent = 'Add ADMIN_EMAIL and TEAM_PASSCODE in your Vercel Project Settings -> Environment Variables and redeploy to enable sign-in.';
      }
    }

    async function fetchWithAuthFallback(endpoints, options) {
      let lastErr = null;
      for (let i = 0; i < endpoints.length; i += 1) {
        try {
          return await fetch(endpoints[i], options);
        } catch (err) {
          lastErr = err;
          if (i < endpoints.length - 1) {
            await new Promise((resolve) => setTimeout(resolve, 350));
          }
        }
      }
      throw lastErr || new Error('Failed to fetch');
    }

    async function checkSession() {
      try {
        const resp = await fetchWithAuthFallback(['/api/team-session', '/api/admin-session'], {
          headers: buildAuthHeaders(),
          credentials: 'same-origin',
          cache: 'no-store'
        });
        if (resp.ok) {
          const d = await resp.json();
          if (d && d.authenticated) {
            const idLabel = document.getElementById('admin-identity-label');
            if (idLabel && d.email) {
              idLabel.textContent = 'Signed in as ' + d.email;
            }
            setGateState(true);
            try {
              if (window.location.pathname !== '/admin.html' && window.history && typeof window.history.replaceState === 'function') {
                const currentHash = window.location.hash || '#tab=overview';
                window.history.replaceState(null, '', '/admin.html' + currentHash);
              }
            } catch {
              // Ignore history errors
            }
            try {
              await refreshAll();
            } catch (refreshErr) {
              console.warn('Workspace refresh notice:', refreshErr);
            }
            return true;
          }
          if (d) {
            applyGateMode(Boolean(d.setupRequired), Boolean(d.envConfigRequired));
          }
        }
      } catch {
        // Not authenticated yet via server session
      }

      persistAdminToken('');
      setGateState(false);
      return false;
    }

    function mergeUniqueById(primary, secondary) {
      const seen = new Set();
      const out = [];
      for (const item of [...primary, ...secondary]) {
        const key = String((item && item.id) || '').trim();
        if (!key || seen.has(key)) continue;
        seen.add(key);
        out.push(item);
      }
      return out;
    }

    async function fetchJsonWithTimeout(url, options, timeoutMs) {
      const controller = typeof AbortController === 'function' ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), timeoutMs || 6000) : null;
      try {
        return await fetch(url, Object.assign({}, options || {}, controller ? { signal: controller.signal } : {}));
      } finally {
        if (timer) clearTimeout(timer);
      }
    }

    function applyHubLists(services, certs, news, media) {
      if (statServices) statServices.textContent = String(services.length);
      if (statCerts) statCerts.textContent = String(certs.length);
      if (statNews) statNews.textContent = String(news.length);
      if (statMedia) statMedia.textContent = String(media.length);
      renderServiceList(services);
      renderCertList(certs);
      renderNewsList(news);
      renderMediaList(media);
    }

    async function refreshAll() {
      let serverServices = [];
      let deletedServiceIds = new Set();
      let serverCerts = [];
      let serverNews = [];
      let serverMedia = [];
      let serverDone = false;

      // Kick off security report in parallel (non-blocking)
      const securityPromise = loadSecurityReport().catch(() => {});

      const serverPromise = (async () => {
        try {
          const resp = await fetchJsonWithTimeout(
            '/api/hub-data',
            { credentials: 'same-origin', cache: 'no-store' },
            5000
          );
          if (resp.ok) {
            const d = await resp.json();
            serverServices = Array.isArray(d.services) ? d.services : [];
            if (Array.isArray(d.deletedServiceIds)) {
              deletedServiceIds = new Set(d.deletedServiceIds.map((id) => String(id || '').trim()).filter(Boolean));
            }
            serverCerts = Array.isArray(d.certificates) ? d.certificates : [];
            serverNews = Array.isArray(d.newsItems) ? d.newsItems : [];
            serverMedia = Array.isArray(d.mediaResources) ? d.mediaResources : [];
            serverDone = true;
            // Render server data right away so Chrome paints fast
            applyHubLists(serverServices, serverCerts, serverNews, serverMedia);
          }
        } catch {
          // Static/Vercel host or slow network; Firestore will populate below
        }
      })();

      const firestorePromise = (async () => {
        const fsServices = [];
        const fsCerts = [];
        const fsNews = [];
        const fsMedia = [];
        try {
          const fb = fbContext ? fbContext.fb : await import('/assets/js/firebase-client.js');
          if (!prewarmedFb) {
            prewarmedFb = await fb.initFirebase();
          }
          if (!fbContext) {
            const { auth, db } = prewarmedFb;
            if (auth.currentUser) {
              fbContext = { fb, auth, db };
            } else {
              fb.onAuthStateChanged(auth, function (user) {
                if (user && !fbContext) {
                  fbContext = { fb, auth, db };
                  updateCloudSyncBanner(true, user.email || '');
                  loadFirestoreMessages();
                } else if (!user) {
                  updateCloudSyncBanner(false, '');
                }
              });
            }
          }
          const activeDb = fbContext ? fbContext.db : prewarmedFb.db;
          const runQuery = (q) => (fb.withTimeout ? fb.withTimeout(fb.getDocs(q), 8000, 'Firestore query') : fb.getDocs(q));
          const [serviceSnap, certSnap, newsSnap, mediaSnap] = await Promise.all([
            runQuery(fb.query(fb.collection(activeDb, 'services'), fb.orderBy('createdAt', 'desc'), fb.limit(50))),
            runQuery(fb.query(fb.collection(activeDb, 'certificates'), fb.orderBy('createdAt', 'desc'), fb.limit(50))),
            runQuery(fb.query(fb.collection(activeDb, 'newsItems'), fb.orderBy('createdAt', 'desc'), fb.limit(50))),
            runQuery(fb.query(fb.collection(activeDb, 'mediaResources'), fb.orderBy('createdAt', 'desc'), fb.limit(50)))
          ]);
          serviceSnap.forEach((docSnap) => fsServices.push({ id: docSnap.id, ...docSnap.data(), fromFirestore: true }));
          certSnap.forEach((docSnap) => fsCerts.push({ id: docSnap.id, ...docSnap.data(), fromFirestore: true }));
          newsSnap.forEach((docSnap) => fsNews.push({ id: docSnap.id, ...docSnap.data(), fromFirestore: true }));
          mediaSnap.forEach((docSnap) => fsMedia.push({ id: docSnap.id, ...docSnap.data(), fromFirestore: true }));
        } catch {
          // Firestore optional when offline
        }
        return { fsServices, fsCerts, fsNews, fsMedia };
      })();

      const [, fsResult] = await Promise.all([serverPromise, firestorePromise]);

      const filteredFsServices = deletedServiceIds.size
        ? fsResult.fsServices.filter((s) => !deletedServiceIds.has(s.id))
        : fsResult.fsServices;

      const services = mergeUniqueById(serverServices, filteredFsServices);
      const certs = mergeUniqueById(serverCerts, fsResult.fsCerts);
      const news = mergeUniqueById(serverNews, fsResult.fsNews);
      const media = mergeUniqueById(serverMedia, fsResult.fsMedia);

      if (isCloudSyncReady()) {
        updateCloudSyncBanner(true, fbContext.auth.currentUser.email || '');
      } else {
        updateCloudSyncBanner(false, '');
      }

      if (
        !serverDone ||
        fsResult.fsServices.length ||
        fsResult.fsCerts.length ||
        fsResult.fsNews.length ||
        fsResult.fsMedia.length
      ) {
        applyHubLists(services, certs, news, media);
      }

      const msgPromise = isCloudSyncReady() ? loadFirestoreMessages().catch(() => {}) : Promise.resolve();
      await Promise.all([msgPromise, securityPromise]);
    }

    function formatTimestamp(iso) {
      if (!iso) return '—';
      try {
        const dt = new Date(iso);
        if (Number.isNaN(dt.getTime())) return String(iso);
        return dt.toLocaleString(undefined, {
          year: 'numeric',
          month: 'short',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        });
      } catch {
        return String(iso);
      }
    }

    function applySecurityFilters() {
      const q = String(secFilterInput ? secFilterInput.value : '').trim().toLowerCase();
      const outcomeMode = String(secOutcomeFilter ? secOutcomeFilter.value : 'all').toLowerCase();

      const filteredBlocked = latestBlockedIps.filter((entry) => {
        if (!q) return true;
        const hay = [entry.ip, entry.target, entry.reason, entry.method].join(' ').toLowerCase();
        return hay.includes(q);
      });

      const filteredLogs = latestSecurityLogs.filter((log) => {
        if (outcomeMode === 'succeeded' && !log.succeeded) return false;
        if (outcomeMode === 'blocked' && (log.succeeded || !String(log.outcome || '').toLowerCase().includes('block'))) {
          return false;
        }
        if (outcomeMode === 'denied' && (log.succeeded || !String(log.outcome || '').toLowerCase().includes('denied'))) {
          return false;
        }
        if (!q) return true;
        const hay = [log.ip, log.target, log.category, log.method, log.outcome, log.detail, log.userAgent]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      });

      renderBlockedIps(filteredBlocked);
      renderSecurityLogs(filteredLogs);
    }

    async function loadSecurityReport() {
      try {
        const resp = await fetch('/api/security/report', {
          headers: buildAuthHeaders(),
          credentials: 'same-origin',
          cache: 'no-store'
        });
        if (!resp.ok) return;
        const d = await resp.json();
        latestBlockedIps = Array.isArray(d.blockedIps) ? d.blockedIps : [];
        latestSecurityLogs = Array.isArray(d.securityLogs) ? d.securityLogs : [];
        const stats = d.stats || {};

        const blockedCount = typeof stats.blockedIpCount === 'number' ? stats.blockedIpCount : latestBlockedIps.length;
        const eventCount = typeof stats.totalEvents === 'number' ? stats.totalEvents : latestSecurityLogs.length;
        const succeededCount = typeof stats.successfulAttacks === 'number' ? stats.successfulAttacks : 0;

        if (statBlockedIps) statBlockedIps.textContent = String(blockedCount);
        if (secSummaryBlocked) secSummaryBlocked.textContent = String(blockedCount);
        if (secSummaryEvents) secSummaryEvents.textContent = String(eventCount);
        if (secSummarySucceeded) secSummarySucceeded.textContent = String(succeededCount);

        applySecurityFilters();
      } catch {
        // Ignore transient fetch issues
      }
    }

    function renderBlockedIps(blockedIps) {
      if (!blockedIpsList) return;
      blockedIpsList.textContent = '';
      if (!blockedIps.length) {
        const p = document.createElement('p');
        p.style.color = '#64748b';
        p.style.margin = '0';
        p.textContent = latestBlockedIps.length
          ? 'No blocked IP addresses match your current search filter.'
          : 'No IP addresses are currently blocked.';
        blockedIpsList.appendChild(p);
        return;
      }

      const table = document.createElement('table');
      table.className = 'security-log-table';

      const thead = document.createElement('thead');
      const headRow = document.createElement('tr');
      ['IP Address', 'Threat Target', 'Block Reason & Hits', 'Timestamps', 'Action'].forEach((heading) => {
        const th = document.createElement('th');
        th.textContent = heading;
        headRow.appendChild(th);
      });
      thead.appendChild(headRow);
      table.appendChild(thead);

      const tbody = document.createElement('tbody');
      blockedIps.forEach((entry) => {
        const tr = document.createElement('tr');

        const ipTd = document.createElement('td');
        const ipCode = document.createElement('span');
        ipCode.className = 'security-ip-mono';
        ipCode.textContent = entry.ip || 'Unknown IP';
        ipTd.appendChild(ipCode);

        const targetTd = document.createElement('td');
        const methodPill = document.createElement('span');
        methodPill.className = 'security-method-pill';
        methodPill.textContent = entry.method || 'ANY';
        const targetSpan = document.createElement('span');
        targetSpan.className = 'security-target-text';
        targetSpan.textContent = entry.target || '/';
        targetTd.appendChild(methodPill);
        targetTd.appendChild(targetSpan);

        const reasonTd = document.createElement('td');
        const reasonText = document.createElement('div');
        reasonText.textContent = entry.reason || 'Honeypot trap triggered';
        const hitsPill = document.createElement('span');
        hitsPill.className = 'security-status-pill is-blocked';
        hitsPill.style.marginTop = '6px';
        hitsPill.textContent = String(entry.hitCount || 1) + ' blocked hits';
        reasonTd.appendChild(reasonText);
        reasonTd.appendChild(hitsPill);

        const timeTd = document.createElement('td');
        const firstLine = document.createElement('div');
        firstLine.className = 'security-time-line';
        firstLine.title = entry.blockedAt || '';
        firstLine.textContent = 'First: ' + formatTimestamp(entry.blockedAt);
        const lastLine = document.createElement('div');
        lastLine.className = 'security-time-line';
        lastLine.title = entry.lastSeenAt || '';
        lastLine.textContent = 'Last: ' + formatTimestamp(entry.lastSeenAt || entry.blockedAt);
        timeTd.appendChild(firstLine);
        timeTd.appendChild(lastLine);

        const actionTd = document.createElement('td');
        const unblockBtn = document.createElement('button');
        unblockBtn.type = 'button';
        unblockBtn.className = 'admin-btn-secondary';
        unblockBtn.style.padding = '6px 14px';
        unblockBtn.style.fontSize = '12px';
        unblockBtn.textContent = 'Unblock IP';
        unblockBtn.addEventListener('click', async function () {
          unblockBtn.disabled = true;
          unblockBtn.textContent = 'Unblocking...';
          try {
            const resp = await fetch('/api/security/blocked-ips/' + encodeURIComponent(entry.ip), {
              method: 'DELETE',
              headers: buildAuthHeaders(),
              credentials: 'same-origin'
            });
            if (resp.ok) {
              if (secStatus) {
                secStatus.style.color = '#059669';
                secStatus.textContent = 'Unblocked IP ' + entry.ip + '.';
              }
              await loadSecurityReport();
            } else {
              unblockBtn.disabled = false;
              unblockBtn.textContent = 'Unblock IP';
            }
          } catch {
            unblockBtn.disabled = false;
            unblockBtn.textContent = 'Unblock IP';
          }
        });
        actionTd.appendChild(unblockBtn);

        tr.appendChild(ipTd);
        tr.appendChild(targetTd);
        tr.appendChild(reasonTd);
        tr.appendChild(timeTd);
        tr.appendChild(actionTd);
        tbody.appendChild(tr);
      });

      table.appendChild(tbody);
      blockedIpsList.appendChild(table);
    }

    function renderSecurityLogs(logs) {
      if (!securityLogsList) return;
      securityLogsList.textContent = '';
      if (!logs.length) {
        const p = document.createElement('p');
        p.style.color = '#64748b';
        p.style.margin = '0';
        p.textContent = latestSecurityLogs.length
          ? 'No threat log entries match your current filter.'
          : 'No honeypot hits or suspicious attack activity logged yet.';
        securityLogsList.appendChild(p);
        return;
      }

      const table = document.createElement('table');
      table.className = 'security-log-table';

      const thead = document.createElement('thead');
      const headRow = document.createElement('tr');
      ['Timestamp', 'Source IP', 'Threat Target', 'Threat Details', 'Outcome', 'Action'].forEach((heading) => {
        const th = document.createElement('th');
        th.textContent = heading;
        headRow.appendChild(th);
      });
      thead.appendChild(headRow);
      table.appendChild(thead);

      const tbody = document.createElement('tbody');
      logs.forEach((log) => {
        const tr = document.createElement('tr');

        const timeTd = document.createElement('td');
        const timeSpan = document.createElement('span');
        timeSpan.className = 'security-time-line';
        timeSpan.title = log.timestamp || '';
        timeSpan.textContent = formatTimestamp(log.timestamp);
        timeTd.appendChild(timeSpan);

        const ipTd = document.createElement('td');
        const ipSpan = document.createElement('span');
        ipSpan.className = 'security-ip-mono';
        ipSpan.textContent = log.ip || 'unknown';
        ipTd.appendChild(ipSpan);

        const targetTd = document.createElement('td');
        const methodPill = document.createElement('span');
        methodPill.className = 'security-method-pill';
        methodPill.textContent = log.method || 'GET';
        const targetText = document.createElement('span');
        targetText.className = 'security-target-text';
        targetText.textContent = log.target || '/';
        targetTd.appendChild(methodPill);
        targetTd.appendChild(targetText);

        const detailTd = document.createElement('td');
        const catDiv = document.createElement('div');
        catDiv.style.fontWeight = '700';
        catDiv.style.marginBottom = '3px';
        catDiv.textContent = log.category || 'Security Event';
        const descDiv = document.createElement('div');
        descDiv.className = 'security-detail-text';
        const uaSnippet = log.userAgent ? ' · Agent: ' + log.userAgent : '';
        descDiv.textContent = (log.detail || 'Intercepted by security protection') + uaSnippet;
        detailTd.appendChild(catDiv);
        detailTd.appendChild(descDiv);

        const outcomeTd = document.createElement('td');
        const outcomeBadge = document.createElement('span');
        outcomeBadge.className = log.succeeded
          ? 'security-status-pill is-succeeded'
          : 'security-status-pill is-failed';
        outcomeBadge.textContent = log.succeeded
          ? 'Succeeded'
          : log.outcome || 'Unsuccessful (Blocked)';
        outcomeTd.appendChild(outcomeBadge);

        const actionTd = document.createElement('td');
        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'admin-btn-danger';
        delBtn.textContent = 'Delete Permanently';
        delBtn.addEventListener('click', async function () {
          delBtn.disabled = true;
          delBtn.textContent = 'Deleting...';
          try {
            const resp = await fetch('/api/security/logs/' + encodeURIComponent(log.id), {
              method: 'DELETE',
              headers: buildAuthHeaders(),
              credentials: 'same-origin'
            });
            if (resp.ok) {
              await loadSecurityReport();
            } else {
              delBtn.disabled = false;
              delBtn.textContent = 'Delete Permanently';
            }
          } catch {
            delBtn.disabled = false;
            delBtn.textContent = 'Delete Permanently';
          }
        });
        actionTd.appendChild(delBtn);

        tr.appendChild(timeTd);
        tr.appendChild(ipTd);
        tr.appendChild(targetTd);
        tr.appendChild(detailTd);
        tr.appendChild(outcomeTd);
        tr.appendChild(actionTd);
        tbody.appendChild(tr);
      });

      table.appendChild(tbody);
      securityLogsList.appendChild(table);
    }

    function renderServiceList(services) {
      if (!serviceList) return;
      serviceList.textContent = '';
      if (!services.length) {
        const p = document.createElement('p');
        p.style.color = '#64748b';
        p.textContent = 'No active services available.';
        serviceList.appendChild(p);
        return;
      }

      const serviceFrag = document.createDocumentFragment();
      services.forEach((srv) => {
        const col = document.createElement('div');
        col.className = 'col-md-6';
        const box = document.createElement('div');
        box.className = 'news-card';

        const tag = document.createElement('span');
        tag.className = 'news-card-tag';
        tag.textContent = srv.category || 'Service';

        if (srv.image && isSafeAssetUrl(srv.image)) {
          const thumb = document.createElement('img');
          thumb.src = srv.image.trim();
          thumb.alt = srv.title || 'Service image';
          thumb.loading = 'lazy';
          thumb.decoding = 'async';
          thumb.style.width = '100%';
          thumb.style.height = '130px';
          thumb.style.objectFit = 'cover';
          thumb.style.borderRadius = '8px';
          thumb.style.marginBottom = '10px';
          box.appendChild(thumb);
        }

        const h4 = document.createElement('h4');
        h4.textContent = srv.title || '';

        const priceLine = document.createElement('p');
        priceLine.style.fontWeight = '700';
        priceLine.style.color = '#a12c2f';
        priceLine.textContent = (srv.costLabel || 'Service Cost') + ': ' + (srv.costValue || 'Custom');

        const summaryP = document.createElement('p');
        summaryP.textContent = srv.summary || '';

        const actions = document.createElement('div');
        actions.className = 'news-card-footer';

        const viewLink = document.createElement('a');
        viewLink.href = 'Event-details.html?service=' + encodeURIComponent(srv.id || '');
        viewLink.target = '_blank';
        viewLink.rel = 'noopener noreferrer';
        viewLink.style.fontWeight = '600';
        viewLink.textContent = 'View Service';

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'admin-btn-danger';
        delBtn.textContent = 'Delete Permanently';
        delBtn.addEventListener('click', async function () {
          if (srv.fromFirestore && !isCloudSyncReady()) {
            if (serviceStatus) {
              serviceStatus.style.color = '#d97706';
              serviceStatus.textContent = 'Connect Cloud Sync above to permanently delete cloud-stored services.';
            }
            return;
          }
          delBtn.disabled = true;
          delBtn.textContent = 'Deleting...';
          try {
            const resp = await fetch('/api/services/' + encodeURIComponent(srv.id), {
              method: 'DELETE',
              headers: buildAuthHeaders(),
              credentials: 'same-origin'
            });
            if (isCloudSyncReady()) {
              try {
                await fbContext.fb.deleteDoc(fbContext.fb.doc(fbContext.db, 'services', srv.id));
              } catch (fsErr) {
                reportFirestoreErrorSafely(fbContext.fb, fsErr, 'delete', 'services/' + srv.id, fbContext.auth);
              }
            }
            if (!resp.ok && !(srv.fromFirestore && isCloudSyncReady())) {
              const errData = await resp.json().catch(() => ({}));
              if (serviceStatus) {
                serviceStatus.style.color = '#dc2626';
                serviceStatus.textContent = errData.error || 'Failed to delete service.';
              }
              delBtn.disabled = false;
              delBtn.textContent = 'Delete Permanently';
              return;
            }
            if (serviceStatus) {
              serviceStatus.style.color = '#059669';
              serviceStatus.textContent = isCloudSyncReady()
                ? 'Service permanently deleted from server and Firestore.'
                : 'Service permanently deleted from this server.';
            }
            await refreshAll();
          } catch {
            if (serviceStatus) {
              serviceStatus.style.color = '#dc2626';
              serviceStatus.textContent = 'Network error deleting service.';
            }
            delBtn.disabled = false;
            delBtn.textContent = 'Delete Permanently';
          }
        });

        actions.appendChild(viewLink);
        actions.appendChild(delBtn);

        box.appendChild(tag);
        box.appendChild(h4);
        box.appendChild(priceLine);
        box.appendChild(summaryP);
        box.appendChild(actions);
        col.appendChild(box);
        serviceFrag.appendChild(col);
      });
      serviceList.appendChild(serviceFrag);
    }

    function renderCertList(certs) {
      if (!certList) return;
      certList.textContent = '';
      if (!certs.length) {
        const p = document.createElement('p');
        p.style.color = '#64748b';
        p.textContent = 'No team certificates added yet.';
        certList.appendChild(p);
        return;
      }

      const certFrag = document.createDocumentFragment();
      certs.forEach((cert) => {
        const col = document.createElement('div');
        col.className = 'col-md-6';
        const box = document.createElement('div');
        box.className = 'news-card';

        const h4 = document.createElement('h4');
        h4.textContent = cert.title || '';
        const rec = document.createElement('p');
        rec.style.fontWeight = '700';
        rec.style.color = '#a12c2f';
        rec.textContent = 'Bottom Name: ' + (cert.recipientName || '');
        const desc = document.createElement('p');
        desc.textContent = cert.description || '';

        if (cert.imageUrl && isSafeAssetUrl(cert.imageUrl)) {
          const thumb = document.createElement('img');
          thumb.src = cert.imageUrl.trim();
          thumb.alt = cert.title || 'Certificate picture';
          thumb.loading = 'lazy';
          thumb.decoding = 'async';
          thumb.style.width = '100%';
          thumb.style.maxHeight = '140px';
          thumb.style.objectFit = 'contain';
          thumb.style.borderRadius = '8px';
          thumb.style.marginBottom = '10px';
          thumb.style.background = '#0f172a';
          box.appendChild(thumb);
        }

        const actions = document.createElement('div');
        actions.className = 'news-card-footer';
        const dt = document.createElement('span');
        dt.textContent = cert.issuedDate || '';
        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'admin-btn-danger';
        del.textContent = 'Delete Permanently';
        del.addEventListener('click', async function () {
          if (cert.fromFirestore && !isCloudSyncReady()) {
            if (certStatus) {
              certStatus.style.color = '#dc2626';
              certStatus.textContent = 'Click "Connect Cloud Sync" above to permanently delete cloud-stored certificates.';
            }
            return;
          }
          del.disabled = true;
          del.textContent = 'Deleting...';
          let deletedOnServer = false;
          let deletedOnCloud = false;
          let serverErrMsg = '';
          let cloudErrMsg = '';
          try {
            try {
              const resp = await fetchJsonWithTimeout(
                '/api/certificates/' + encodeURIComponent(cert.id),
                {
                  method: 'DELETE',
                  headers: buildAuthHeaders(),
                  credentials: 'same-origin'
                },
                8000
              );
              if (resp.ok) {
                deletedOnServer = true;
              } else {
                const errData = await resp.json().catch(() => ({}));
                serverErrMsg = errData.error || '';
              }
            } catch {
              serverErrMsg = 'Server endpoint unavailable.';
            }

            if (isCloudSyncReady()) {
              try {
                await fbContext.fb.deleteDoc(fbContext.fb.doc(fbContext.db, 'certificates', cert.id));
                deletedOnCloud = true;
              } catch (fsErr) {
                reportFirestoreErrorSafely(fbContext.fb, fsErr, 'delete', 'certificates/' + cert.id, fbContext.auth);
                cloudErrMsg = fbContext.fb.formatFirestoreActionError
                  ? fbContext.fb.formatFirestoreActionError(fsErr, 'Cloud delete failed.')
                  : 'Cloud delete failed.';
              }
            }

            if (!deletedOnServer && !deletedOnCloud) {
              if (certStatus) {
                certStatus.style.color = '#dc2626';
                certStatus.textContent = cloudErrMsg || serverErrMsg || 'Failed to delete certificate.';
              }
              del.disabled = false;
              del.textContent = 'Delete Permanently';
              return;
            }
            if (certStatus) {
              certStatus.style.color = '#059669';
              certStatus.textContent = deletedOnCloud && deletedOnServer
                ? 'Certificate permanently deleted from server and Firestore.'
                : deletedOnCloud
                  ? 'Certificate permanently deleted from Firestore.'
                  : 'Certificate permanently deleted from this server.';
            }
            await refreshAll();
          } catch {
            if (certStatus) {
              certStatus.style.color = '#dc2626';
              certStatus.textContent = 'Network error deleting certificate.';
            }
            del.disabled = false;
            del.textContent = 'Delete Permanently';
          }
        });
        actions.appendChild(dt);
        actions.appendChild(del);

        box.appendChild(h4);
        box.appendChild(rec);
        box.appendChild(desc);
        box.appendChild(actions);
        col.appendChild(box);
        certFrag.appendChild(col);
      });
      certList.appendChild(certFrag);
    }

    function renderNewsList(news) {
      if (!newsList) return;
      newsList.textContent = '';
      if (!news.length) {
        const p = document.createElement('p');
        p.style.color = '#64748b';
        p.textContent = 'No custom news posted yet.';
        newsList.appendChild(p);
        return;
      }

      const newsFrag = document.createDocumentFragment();
      news.forEach((item) => {
        const col = document.createElement('div');
        col.className = 'col-md-6';
        const box = document.createElement('div');
        box.className = 'news-card';

        const tag = document.createElement('span');
        tag.className = 'news-card-tag';
        tag.textContent = item.category || '';
        const h4 = document.createElement('h4');
        h4.textContent = item.title || '';
        const p = document.createElement('p');
        p.textContent = item.summary || '';

        const actions = document.createElement('div');
        actions.className = 'news-card-footer';
        const dt = document.createElement('span');
        dt.textContent = (item.source || '') + ' · ' + (item.publishedDate || '');
        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'admin-btn-danger';
        del.textContent = 'Delete Permanently';
        del.addEventListener('click', async function () {
          if (item.fromFirestore && !(fbContext && fbContext.auth && fbContext.auth.currentUser)) {
            if (newsStatus) {
              newsStatus.style.color = '#dc2626';
              newsStatus.textContent = 'Click "Connect Cloud Sync" below to permanently delete cloud-stored news items.';
            }
            return;
          }
          del.disabled = true;
          del.textContent = 'Deleting...';
          try {
            const resp = await fetch('/api/news/' + encodeURIComponent(item.id), {
              method: 'DELETE',
              headers: buildAuthHeaders(),
              credentials: 'same-origin'
            });
            if (fbContext && fbContext.auth && fbContext.auth.currentUser) {
              try {
                await fbContext.fb.deleteDoc(fbContext.fb.doc(fbContext.db, 'newsItems', item.id));
              } catch {
                // ignore
              }
            }
            if (!resp.ok) {
              const errData = await resp.json().catch(() => ({}));
              if (newsStatus) {
                newsStatus.style.color = '#dc2626';
                newsStatus.textContent = errData.error || 'Failed to delete news item.';
              }
              del.disabled = false;
              del.textContent = 'Delete Permanently';
              return;
            }
            if (newsStatus) {
              newsStatus.style.color = '#059669';
              newsStatus.textContent = 'News item permanently deleted.';
            }
            await refreshAll();
          } catch {
            if (newsStatus) {
              newsStatus.style.color = '#dc2626';
              newsStatus.textContent = 'Network error deleting news item.';
            }
            del.disabled = false;
            del.textContent = 'Delete Permanently';
          }
        });
        actions.appendChild(dt);
        actions.appendChild(del);

        box.appendChild(tag);
        box.appendChild(h4);
        box.appendChild(p);
        box.appendChild(actions);
        col.appendChild(box);
        newsFrag.appendChild(col);
      });
      newsList.appendChild(newsFrag);
    }

    function renderMediaList(media) {
      if (!mediaList) return;
      mediaList.textContent = '';
      if (!media.length) {
        const p = document.createElement('p');
        p.style.color = '#64748b';
        p.textContent = 'No videos or pictorial presentations uploaded yet.';
        mediaList.appendChild(p);
        return;
      }

      const mediaFrag = document.createDocumentFragment();
      media.forEach((item) => {
        const col = document.createElement('div');
        col.className = 'col-md-6';
        const box = document.createElement('div');
        box.className = 'news-card';

        const tag = document.createElement('span');
        tag.className = 'news-card-tag';
        tag.textContent = item.mediaType === 'video' ? 'Video' : 'Pictorial Presentation';
        const h4 = document.createElement('h4');
        h4.textContent = item.title || '';
        const p = document.createElement('p');
        p.textContent = item.description || '';

        const actions = document.createElement('div');
        actions.className = 'news-card-footer';

        const left = document.createElement('span');
        const sizeMb = item.fileSizeBytes ? (Number(item.fileSizeBytes) / (1024 * 1024)).toFixed(2) + ' MB' : 'External';
        left.textContent = sizeMb;

        const rightWrap = document.createElement('div');
        rightWrap.className = 'd-flex gap-2 align-items-center';
        if (isSafeAssetUrl(item.mediaUrl)) {
          const openA = document.createElement('a');
          openA.href = item.mediaUrl.trim();
          openA.target = '_blank';
          openA.rel = 'noopener noreferrer';
          openA.textContent = 'Open';
          openA.style.fontWeight = '600';
          rightWrap.appendChild(openA);
        }

        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'admin-btn-danger';
        del.textContent = 'Delete Permanently';
        del.addEventListener('click', async function () {
          if (item.fromFirestore && !(fbContext && fbContext.auth && fbContext.auth.currentUser)) {
            if (mediaStatus) {
              mediaStatus.style.color = '#dc2626';
              mediaStatus.textContent = 'Click "Connect Cloud Sync" below to permanently delete cloud-stored media.';
            }
            return;
          }
          del.disabled = true;
          del.textContent = 'Deleting...';
          try {
            const resp = await fetch('/api/media/' + encodeURIComponent(item.id), {
              method: 'DELETE',
              headers: buildAuthHeaders(),
              credentials: 'same-origin'
            });
            if (fbContext && fbContext.auth && fbContext.auth.currentUser) {
              try {
                await fbContext.fb.deleteDoc(fbContext.fb.doc(fbContext.db, 'mediaResources', item.id));
              } catch {
                // ignore
              }
            }
            if (!resp.ok) {
              const errData = await resp.json().catch(() => ({}));
              if (mediaStatus) {
                mediaStatus.style.color = '#dc2626';
                mediaStatus.textContent = errData.error || 'Failed to delete media item.';
              }
              del.disabled = false;
              del.textContent = 'Delete Permanently';
              return;
            }
            if (mediaStatus) {
              mediaStatus.style.color = '#059669';
              mediaStatus.textContent = 'Media resource permanently deleted.';
            }
            await refreshAll();
          } catch {
            if (mediaStatus) {
              mediaStatus.style.color = '#dc2626';
              mediaStatus.textContent = 'Network error deleting media item.';
            }
            del.disabled = false;
            del.textContent = 'Delete Permanently';
          }
        });
        rightWrap.appendChild(del);

        actions.appendChild(left);
        actions.appendChild(rightWrap);

        box.appendChild(tag);
        box.appendChild(h4);
        box.appendChild(p);
        box.appendChild(actions);
        col.appendChild(box);
        mediaFrag.appendChild(col);
      });
      mediaList.appendChild(mediaFrag);
    }

    async function loadFirestoreMessages() {
      if (!fbContext || !messagesList) return;
      const { fb, db, auth } = fbContext;
      try {
        const snap = await fb.getDocs(
          fb.query(fb.collection(db, 'contactMessages'), fb.orderBy('createdAt', 'desc'), fb.limit(50))
        );
        const rows = [];
        snap.forEach((docSnap) => rows.push({ id: docSnap.id, ...docSnap.data() }));
        latestMessages = rows;
        if (statMessages) statMessages.textContent = String(rows.length);
        if (fbStatus) {
          fbStatus.style.color = '#059669';
          fbStatus.textContent = 'Connected to Firebase (' + (auth.currentUser ? auth.currentUser.email : '') + '). Showing ' + rows.length + ' contact inquiries.';
        }

        messagesList.textContent = '';
        if (!rows.length) {
          const p = document.createElement('p');
          p.style.color = '#64748b';
          p.textContent = 'No contact messages found in Firebase yet.';
          messagesList.appendChild(p);
          return;
        }

        rows.forEach((msg) => {
          const col = document.createElement('div');
          col.className = 'col-md-6';
          const box = document.createElement('div');
          box.className = 'news-card';

          const tag = document.createElement('span');
          tag.className = 'news-card-tag';
          let sentDate = '';
          if (msg.createdAt && typeof msg.createdAt.toDate === 'function') {
            sentDate = ' • ' + formatTimestamp(msg.createdAt.toDate().toISOString());
          } else if (typeof msg.createdAt === 'string') {
            sentDate = ' • ' + formatTimestamp(msg.createdAt);
          }
          tag.textContent = 'Status: ' + (msg.status || 'new') + sentDate;

          const h4 = document.createElement('h4');
          h4.textContent = (msg.email || '') + ' (' + (msg.phone || '') + ')';

          const body = document.createElement('p');
          body.textContent = msg.message || '';

          const footer = document.createElement('div');
          footer.className = 'news-card-footer';

          const markBtn = document.createElement('button');
          markBtn.type = 'button';
          markBtn.className = 'admin-btn-secondary';
          markBtn.style.padding = '5px 12px';
          markBtn.style.fontSize = '12px';
          markBtn.textContent = msg.status === 'resolved' ? 'Mark Reviewed' : 'Mark Resolved';
          markBtn.addEventListener('click', async function () {
            const nextStatus = msg.status === 'resolved' ? 'reviewed' : 'resolved';
            try {
              await fb.updateDoc(fb.doc(db, 'contactMessages', msg.id), { status: nextStatus });
              await loadFirestoreMessages();
            } catch (err) {
              if (fbStatus) {
                fbStatus.style.color = '#dc2626';
                fbStatus.textContent = 'Unable to update inquiry status: ' + (err && err.message ? err.message : 'permission denied');
              }
            }
          });

          const delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.className = 'admin-btn-danger';
          delBtn.textContent = 'Delete Permanently';
          delBtn.addEventListener('click', async function () {
            delBtn.disabled = true;
            delBtn.textContent = 'Deleting...';
            try {
              await fb.deleteDoc(fb.doc(db, 'contactMessages', msg.id));
              await loadFirestoreMessages();
            } catch (err) {
              delBtn.disabled = false;
              delBtn.textContent = 'Delete Permanently';
              if (fbStatus) {
                fbStatus.style.color = '#dc2626';
                fbStatus.textContent = 'Unable to delete inquiry: ' + (err && err.message ? err.message : 'permission denied');
              }
            }
          });

          footer.appendChild(markBtn);
          footer.appendChild(delBtn);

          box.appendChild(tag);
          box.appendChild(h4);
          box.appendChild(body);
          box.appendChild(footer);
          col.appendChild(box);
          messagesList.appendChild(col);
        });
      } catch (err) {
        if (fbStatus) {
          fbStatus.style.color = '#dc2626';
          fbStatus.textContent = 'Cloud Sync authorization required to read contact inquiries. Sign in with the authorized Google team account.';
        }
        console.warn('Firestore inquiry read notice:', err && err.code ? err.code : err);
      }
    }

    if (gatePwdToggle && gatePasscodeInput) {
      gatePwdToggle.addEventListener('click', function () {
        const isPwd = gatePasscodeInput.type === 'password';
        gatePasscodeInput.type = isPwd ? 'text' : 'password';
        gatePwdToggle.classList.toggle('is-visible', isPwd);
      });
    }

    if (gateForm) {
      gateForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (gateAlert) gateAlert.textContent = '';

        const hpEl = gateForm.querySelector('input[name="website_hp"]');
        const websiteHp = hpEl ? hpEl.value.trim() : '';
        const gateTarget = (window.location.pathname || '/team-workspace') + '#admin-gate-form';
        if (websiteHp) {
          if (window.ObiFormGuard && typeof window.ObiFormGuard.reportTrap === 'function') {
            window.ObiFormGuard.reportTrap(gateTarget, 'honeypot_field', 'Hidden website_hp field filled on Team sign-in page');
          }
          if (gateAlert) {
            gateAlert.style.color = '#dc2626';
            gateAlert.textContent = 'Verification failed.';
          }
          return;
        }

        const email = gateEmailInput ? gateEmailInput.value.trim().toLowerCase() : '';
        const password = gatePasscodeInput ? gatePasscodeInput.value : '';
        const confirmPassword = gateConfirmInput ? gateConfirmInput.value : '';

        if (!email || !password) {
          if (gateAlert) {
            gateAlert.style.color = '#dc2626';
            gateAlert.textContent = 'Please enter both your email and password.';
          }
          return;
        }

        if (isGateSetupMode) {
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            if (gateAlert) {
              gateAlert.style.color = '#dc2626';
              gateAlert.textContent = 'Please enter a valid email address.';
            }
            return;
          }
          if (password.length < 6) {
            if (gateAlert) {
              gateAlert.style.color = '#dc2626';
              gateAlert.textContent = 'Password must be at least 6 characters long.';
            }
            return;
          }
          if (password !== confirmPassword) {
            if (gateAlert) {
              gateAlert.style.color = '#dc2626';
              gateAlert.textContent = 'Passwords do not match.';
            }
            return;
          }
        }

        if (gateSubmitBtn) {
          gateSubmitBtn.disabled = true;
          gateSubmitBtn.textContent = isGateSetupMode ? 'Saving Credentials...' : 'Verifying...';
        }

        let authSucceeded = false;
        try {
          const endpoints = isGateSetupMode
            ? ['/api/admin-setup']
            : ['/api/team-signin', '/api/admin-auth'];
          const payload = isGateSetupMode
            ? { email: email, password: password, confirmPassword: confirmPassword, website_hp: websiteHp }
            : { email: email, password: password, website_hp: websiteHp };

          const resp = await fetchWithAuthFallback(endpoints, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            credentials: 'same-origin',
            cache: 'no-store',
            body: JSON.stringify(payload)
          });

          const rawText = await resp.text();
          let data = {};
          try {
            data = rawText ? JSON.parse(rawText) : {};
          } catch {
            data = {};
          }

          if (data.setupRequired && !isGateSetupMode) {
            applyGateMode(true, false);
            if (gateAlert) {
              gateAlert.style.color = '#dc2626';
              gateAlert.textContent = data.error || 'Configure your team email and password below first.';
            }
            return;
          }

          if (!resp.ok || !data.isAdmin) {
            if (gateAlert) {
              gateAlert.style.color = '#dc2626';
              gateAlert.textContent = data.error || ('Authentication failed (HTTP ' + resp.status + ').');
            }
            return;
          }

          if (data.token) persistAdminToken(data.token);
          const idLabel = document.getElementById('admin-identity-label');
          if (idLabel && data.email) {
            idLabel.textContent = 'Signed in as ' + String(data.email).toLowerCase();
          }
          authSucceeded = true;
        } catch (err) {
          if (gateAlert) {
            gateAlert.style.color = '#dc2626';
            gateAlert.textContent =
              'Unable to reach authentication server' +
              (err && err.message ? ' (' + err.message + ')' : '') +
              '. Please refresh the page, check your connection, or disable any browser blocker for this site and try again.';
          }
        } finally {
          if (gateSubmitBtn) {
            gateSubmitBtn.disabled = false;
            gateSubmitBtn.textContent = isGateSetupMode ? 'Save Credentials & Open Workspace' : 'Sign In to Team Workspace';
          }
        }

        if (authSucceeded) {
          setGateState(true);
          activateTab('overview', false);
          try {
            if (window.history && typeof window.history.replaceState === 'function') {
              window.history.replaceState(null, '', '/admin.html#tab=overview');
            }
          } catch {
            // Ignore history errors
          }
          try {
            await refreshAll();
          } catch (refreshErr) {
            console.warn('Workspace refresh notice:', refreshErr);
          }
        }
      });
    }

    if (logoutBtn) {
      logoutBtn.addEventListener('click', async function () {
        try {
          await fetchWithAuthFallback(['/api/team-logout', '/api/admin-logout'], {
            method: 'POST',
            headers: buildAuthHeaders(),
            credentials: 'same-origin'
          });
        } catch {
          // Proceed clearing local session
        }
        persistAdminToken('');
        if (gatePasscodeInput) gatePasscodeInput.value = '';
        if (gateConfirmInput) gateConfirmInput.value = '';
        await checkSession();
      });
    }

    if (serviceForm) {
      serviceForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const fileEl = document.getElementById('admin-service-file');
        const file = fileEl && fileEl.files ? fileEl.files[0] : null;
        if (file && file.size > MAX_MEDIA_BYTES) {
          if (serviceStatus) {
            serviceStatus.style.color = '#dc2626';
            serviceStatus.textContent = 'Service image exceeds the 20 MB maximum size.';
          }
          return;
        }

        const title = document.getElementById('admin-service-title').value.trim();
        const category = document.getElementById('admin-service-category').value.trim();
        const costLabel = document.getElementById('admin-service-cost-label').value.trim();
        const costValue = document.getElementById('admin-service-cost-value').value.trim();
        const filterTag = document.getElementById('admin-service-filter').value;
        const imageUrl = document.getElementById('admin-service-image').value.trim();
        const summary = document.getElementById('admin-service-summary').value.trim();
        const description = document.getElementById('admin-service-desc').value.trim();
        const highlights = document.getElementById('admin-service-highlights').value.trim();

        if (
          window.ObiFormGuard &&
          (window.ObiFormGuard.hasHackingPayload(title) ||
            window.ObiFormGuard.hasHackingPayload(category) ||
            window.ObiFormGuard.hasHackingPayload(summary) ||
            window.ObiFormGuard.hasHackingPayload(description) ||
            window.ObiFormGuard.hasHackingPayload(imageUrl))
        ) {
          if (serviceStatus) {
            serviceStatus.style.color = '#dc2626';
            serviceStatus.textContent = 'Unsupported script or markup characters detected.';
          }
          return;
        }

        const fd = new FormData();
        fd.append('title', title);
        fd.append('category', category);
        fd.append('costLabel', costLabel || 'Service Cost');
        fd.append('costValue', costValue || 'Custom');
        fd.append('filterTag', filterTag || 'att');
        fd.append('summary', summary);
        if (description) fd.append('description', description);
        if (highlights) fd.append('highlights', highlights);
        if (imageUrl) fd.append('imageUrl', imageUrl);
        if (file) fd.append('serviceImage', file);

        if (serviceStatus) {
          serviceStatus.style.color = '#475569';
          serviceStatus.textContent = 'Adding service...';
        }

        const resp = await fetch('/api/services', {
          method: 'POST',
          headers: buildAuthHeaders(),
          credentials: 'same-origin',
          body: fd
        });
        const data = await resp.json().catch(() => ({}));
        if (!resp.ok) {
          if (serviceStatus) {
            serviceStatus.style.color = '#dc2626';
            serviceStatus.textContent = data.error || 'Failed to add service.';
          }
          return;
        }

        let syncedToCloud = false;
        let cloudSyncWarn = '';
        if (isCloudSyncReady() && data.item && data.item.id) {
          try {
            const { fb, db, auth } = fbContext;
            const highlightLines = highlights
              ? highlights.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).slice(0, 20)
              : [];
            const validFilter = filterTag === 'imp' || filterTag === 'soon' ? filterTag : 'att';
            const serviceDoc = {
              title: String(title).slice(0, 150),
              category: String(category).slice(0, 120),
              costLabel: String(costLabel || 'Service Cost').slice(0, 60),
              costValue: String(costValue || 'Custom').slice(0, 40),
              filterTag: validFilter,
              summary: String(summary).slice(0, 400),
              ownerId: auth.currentUser.uid,
              createdAt: fb.serverTimestamp()
            };
            const finalImg = (data.item.image || imageUrl || '').trim();
            if (finalImg) serviceDoc.image = finalImg.slice(0, 1000);
            if (title) serviceDoc.imageAlt = String(title).slice(0, 200);
            if (description) serviceDoc.description = String(description).slice(0, 2000);
            if (highlightLines.length) serviceDoc.highlights = highlightLines;
            await fb.setDoc(fb.doc(db, 'services', data.item.id), serviceDoc);
            syncedToCloud = true;
          } catch (fsErr) {
            reportFirestoreErrorSafely(fbContext.fb, fsErr, 'create', 'services/' + data.item.id, fbContext.auth);
            cloudSyncWarn = ' Saved on this server, but Firestore sync failed (check Google account permissions).';
          }
        }

        serviceForm.reset();
        if (serviceStatus) {
          if (syncedToCloud) {
            serviceStatus.style.color = '#059669';
            serviceStatus.textContent = 'Service added and synced live to Firestore!';
          } else if (cloudSyncWarn) {
            serviceStatus.style.color = '#d97706';
            serviceStatus.textContent = 'Service added.' + cloudSyncWarn;
          } else {
            serviceStatus.style.color = '#d97706';
            serviceStatus.textContent = 'Service saved on this server. Connect Cloud Sync above to publish it live to Firestore and Vercel.';
          }
        }
        await refreshAll();
      });
    }

    if (certForm) {
      certForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const submitBtn = certForm.querySelector('button[type="submit"]');
        const fileEl = document.getElementById('admin-cert-file');
        const file = fileEl && fileEl.files ? fileEl.files[0] : null;
        if (file && file.size > MAX_MEDIA_BYTES) {
          if (certStatus) {
            certStatus.style.color = '#dc2626';
            certStatus.textContent = 'Certificate picture exceeds the 20 MB maximum size.';
          }
          return;
        }

        const recipientName = document.getElementById('admin-cert-recipient').value.trim();
        const title = document.getElementById('admin-cert-title').value.trim();
        const category = document.getElementById('admin-cert-category').value.trim();
        const imageUrl = document.getElementById('admin-cert-image').value.trim();
        const description = document.getElementById('admin-cert-desc').value.trim();

        if (!recipientName || !description) {
          if (certStatus) {
            certStatus.style.color = '#dc2626';
            certStatus.textContent = 'Recipient name and short description are required.';
          }
          return;
        }

        const safeUrl = /^(\/uploads\/|https?:\/\/)/i.test(imageUrl) ? imageUrl.slice(0, 1000) : '';
        if (imageUrl && !safeUrl) {
          if (certStatus) {
            certStatus.style.color = '#dc2626';
            certStatus.textContent = 'Certificate picture URL must start with https:// or http://.';
          }
          return;
        }

        const fd = new FormData();
        fd.append('recipientName', recipientName);
        fd.append('title', title);
        fd.append('category', category);
        fd.append('description', description);
        if (safeUrl) fd.append('imageUrl', safeUrl);
        if (file) fd.append('certificateImage', file);

        if (submitBtn) submitBtn.disabled = true;
        if (certStatus) {
          certStatus.style.color = '#475569';
          certStatus.textContent = 'Publishing certificate...';
        }

        let serverOk = false;
        let serverError = '';
        let serverStatus = 0;
        let data = {};
        try {
          const resp = await fetchJsonWithTimeout(
            '/api/certificates',
            {
              method: 'POST',
              headers: buildAuthHeaders(),
              credentials: 'same-origin',
              body: fd
            },
            15000
          );
          serverStatus = resp.status;
          data = await resp.json().catch(() => ({}));
          if (resp.ok) {
            serverOk = true;
          } else {
            serverError = data.error || '';
          }
        } catch {
          serverError = 'Unable to reach server upload endpoint.';
        }

        // Only treat missing/unavailable server routes (e.g., Vercel 404/405/5xx or network error) as eligible for direct Firestore publish
        const serverValidationRejected = !serverOk && (serverStatus === 400 || serverStatus === 413);
        if (serverValidationRejected) {
          if (submitBtn) submitBtn.disabled = false;
          if (certStatus) {
            certStatus.style.color = '#dc2626';
            certStatus.textContent = serverError || 'Invalid certificate details.';
          }
          return;
        }

        const canPublishToCloud = isCloudSyncReady();
        const certId =
          serverOk && data.item && data.item.id
            ? String(data.item.id).replace(/[^a-zA-Z0-9_-]/g, '')
            : (fbContext && fbContext.fb && fbContext.fb.makeValidDocId
                ? fbContext.fb.makeValidDocId('cert')
                : 'cert_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8));

        let syncedToCloud = false;
        let cloudSyncErrMsg = '';
        if (canPublishToCloud) {
          try {
            const { fb, db, auth } = fbContext;
            const cloudImageUrl =
              serverOk && data.item && data.item.imageUrl
                ? String(data.item.imageUrl).slice(0, 1000)
                : safeUrl;
            const certDoc = {
              recipientName: String(recipientName).slice(0, 120),
              title: String(title || 'Certificate of Completion').slice(0, 150),
              description: String(description).slice(0, 500),
              category: String(category || 'Cybersecurity & Digital Skills').slice(0, 80),
              imageUrl: cloudImageUrl,
              issuedDate: new Date().toISOString().split('T')[0],
              ownerId: auth.currentUser.uid,
              createdAt: fb.serverTimestamp()
            };
            await fb.setDoc(fb.doc(db, 'certificates', certId), certDoc);
            syncedToCloud = true;
          } catch (fsErr) {
            reportFirestoreErrorSafely(fbContext.fb, fsErr, 'create', 'certificates/' + certId, fbContext.auth);
            cloudSyncErrMsg = fbContext.fb.formatFirestoreActionError
              ? fbContext.fb.formatFirestoreActionError(fsErr, 'Firestore sync failed (check Google account permissions).')
              : 'Firestore sync failed (check Google account permissions).';
          }
        }

        if (submitBtn) submitBtn.disabled = false;

        if (!serverOk && !syncedToCloud) {
          if (certStatus) {
            certStatus.style.color = '#dc2626';
            if (canPublishToCloud) {
              certStatus.textContent = cloudSyncErrMsg || serverError || 'Failed to publish certificate.';
            } else if (serverStatus === 404 || serverStatus === 405 || !serverStatus) {
              certStatus.textContent =
                'Connect Cloud Sync above (with your authorized Google team account) to publish certificates on Vercel/cloud.';
            } else {
              certStatus.textContent = serverError || 'Failed to publish certificate. Please try again.';
            }
          }
          return;
        }

        const localFileSkipped = Boolean(!serverOk && file && !safeUrl);
        certForm.reset();
        if (certStatus) {
          if (syncedToCloud && localFileSkipped) {
            certStatus.style.color = '#d97706';
            certStatus.textContent =
              'Certificate published live to Firestore! Your selected picture file could not be uploaded without a local server — paste an HTTPS image link to display a picture.';
          } else if (syncedToCloud) {
            certStatus.style.color = '#059669';
            certStatus.textContent = serverOk
              ? 'Certificate published and synced live to Firestore!'
              : 'Certificate published live to Firestore!';
          } else if (cloudSyncErrMsg) {
            certStatus.style.color = '#d97706';
            certStatus.textContent = 'Certificate saved on this server, but ' + cloudSyncErrMsg;
          } else {
            certStatus.style.color = '#d97706';
            certStatus.textContent =
              'Certificate saved on this server. Connect Cloud Sync above to publish it live to Firestore and Vercel.';
          }
        }
        await refreshAll();
      });
    }

    if (mediaForm) {
      mediaForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const fileEl = document.getElementById('admin-media-file');
        const file = fileEl && fileEl.files ? fileEl.files[0] : null;
        if (file && file.size > MAX_MEDIA_BYTES) {
          if (mediaStatus) {
            mediaStatus.style.color = '#dc2626';
            mediaStatus.textContent = 'File exceeds the 20 MB maximum upload size.';
          }
          return;
        }
        const mediaTitle = document.getElementById('admin-media-title').value.trim();
        const mediaType = document.getElementById('admin-media-type').value;
        const mediaDesc = document.getElementById('admin-media-desc').value.trim();
        const extUrl = document.getElementById('admin-media-url').value.trim();

        const fd = new FormData();
        fd.append('title', mediaTitle);
        fd.append('mediaType', mediaType);
        fd.append('description', mediaDesc);
        if (extUrl) fd.append('externalUrl', extUrl);
        if (file) fd.append('file', file);

        if (mediaStatus) {
          mediaStatus.style.color = '#475569';
          mediaStatus.textContent = 'Uploading resource...';
        }
        const resp = await fetch('/api/upload-media', {
          method: 'POST',
          headers: buildAuthHeaders(),
          credentials: 'same-origin',
          body: fd
        });
        const data = await resp.json().catch(() => ({}));
        if (!resp.ok) {
          if (mediaStatus) {
            mediaStatus.style.color = '#dc2626';
            mediaStatus.textContent = data.error || 'Upload failed.';
          }
          return;
        }

        let syncedToCloud = false;
        let cloudSyncWarn = '';
        const finalMediaUrl = String((data.item && data.item.mediaUrl) || extUrl || '').trim();
        if (isCloudSyncReady() && data.item && data.item.id && finalMediaUrl) {
          try {
            const { fb, db, auth } = fbContext;
            const mediaDoc = {
              title: String(mediaTitle).slice(0, 200),
              description: String(mediaDesc).slice(0, 800),
              mediaType: mediaType === 'presentation' ? 'presentation' : 'video',
              mediaUrl: finalMediaUrl.slice(0, 1000),
              ownerId: auth.currentUser.uid,
              createdAt: fb.serverTimestamp()
            };
            const fileNameVal = (data.item && data.item.fileName) || (file ? file.name : '');
            if (fileNameVal) mediaDoc.fileName = String(fileNameVal).slice(0, 255);
            const rawSize = Number((data.item && data.item.fileSizeBytes) || (file ? file.size : 0));
            if (Number.isFinite(rawSize) && rawSize >= 0 && rawSize <= MAX_MEDIA_BYTES) {
              mediaDoc.fileSizeBytes = rawSize;
            }
            await fb.setDoc(fb.doc(db, 'mediaResources', data.item.id), mediaDoc);
            syncedToCloud = true;
          } catch (fsErr) {
            reportFirestoreErrorSafely(fbContext.fb, fsErr, 'create', 'mediaResources/' + data.item.id, fbContext.auth);
            cloudSyncWarn = ' Saved on this server, but Firestore sync failed (check Google account permissions).';
          }
        }

        mediaForm.reset();
        if (mediaStatus) {
          if (syncedToCloud) {
            mediaStatus.style.color = '#059669';
            mediaStatus.textContent = 'Media resource uploaded and synced live to Firestore!' +
              (finalMediaUrl.startsWith('/uploads/') ? ' Note: local file uploads live on this server; use an HTTPS URL for playback on Vercel.' : '');
          } else if (cloudSyncWarn) {
            mediaStatus.style.color = '#d97706';
            mediaStatus.textContent = 'Media resource uploaded.' + cloudSyncWarn;
          } else {
            mediaStatus.style.color = '#d97706';
            mediaStatus.textContent = 'Media saved on this server. Connect Cloud Sync above to publish it live to Firestore and Vercel.';
          }
        }
        await refreshAll();
      });
    }

    if (newsForm) {
      newsForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const payload = {
          title: document.getElementById('admin-news-title').value.trim(),
          category: document.getElementById('admin-news-category').value,
          source: document.getElementById('admin-news-source').value.trim(),
          summary: document.getElementById('admin-news-summary').value.trim()
        };
        const resp = await fetch('/api/news', {
          method: 'POST',
          headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
          credentials: 'same-origin',
          body: JSON.stringify(payload)
        });
        const data = await resp.json().catch(() => ({}));
        if (!resp.ok) {
          if (newsStatus) {
            newsStatus.style.color = '#dc2626';
            newsStatus.textContent = data.error || 'Failed to publish news.';
          }
          return;
        }

        let syncedToCloud = false;
        let cloudSyncWarn = '';
        if (isCloudSyncReady() && data.item && data.item.id) {
          try {
            const { fb, db, auth } = fbContext;
            await fb.setDoc(fb.doc(db, 'newsItems', data.item.id), {
              title: String(payload.title).slice(0, 200),
              summary: String(payload.summary).slice(0, 1000),
              category: String(payload.category || 'Cybersecurity').slice(0, 80),
              source: String(payload.source || 'OBITECH-HUB Editorial').slice(0, 100),
              publishedDate: new Date().toISOString().split('T')[0],
              ownerId: auth.currentUser.uid,
              createdAt: fb.serverTimestamp()
            });
            syncedToCloud = true;
          } catch (fsErr) {
            reportFirestoreErrorSafely(fbContext.fb, fsErr, 'create', 'newsItems/' + data.item.id, fbContext.auth);
            cloudSyncWarn = ' Saved on this server, but Firestore sync failed (check Google account permissions).';
          }
        }

        newsForm.reset();
        if (newsStatus) {
          if (syncedToCloud) {
            newsStatus.style.color = '#059669';
            newsStatus.textContent = 'News announcement published and synced live to Firestore!';
          } else if (cloudSyncWarn) {
            newsStatus.style.color = '#d97706';
            newsStatus.textContent = 'News announcement published.' + cloudSyncWarn;
          } else {
            newsStatus.style.color = '#d97706';
            newsStatus.textContent = 'News saved on this server. Connect Cloud Sync above to publish it live to Firestore and Vercel.';
          }
        }
        await refreshAll();
      });
    }

    async function handleConnectCloudSync(triggerBtn) {
      if (triggerBtn) triggerBtn.disabled = true;
      if (fbConnectBtn) fbConnectBtn.disabled = true;
      if (cloudSyncBtn) cloudSyncBtn.disabled = true;
      if (fbStatus) {
        fbStatus.style.color = '#475569';
        fbStatus.textContent = 'Connecting to Firebase Cloud Sync...';
      }
      try {
        const fb = await import('/assets/js/firebase-client.js');
        if (!prewarmedFb) {
          prewarmedFb = await fb.initFirebase();
        }
        const result = await fb.connectGoogleAuth(prewarmedFb);
        if (!result.ok) {
          const msg = result.message || 'Firebase Google sign-in could not be completed.';
          if (fbStatus) {
            fbStatus.style.color = '#dc2626';
            fbStatus.textContent = msg;
          }
          updateCloudSyncBanner(false, '', msg);
          return;
        }
        fbContext = { fb, auth: result.auth, db: result.db };
        updateCloudSyncBanner(true, result.user ? result.user.email || '' : '');
        await loadFirestoreMessages();
        await refreshAll();
      } catch (err) {
        const msg = 'Unable to connect to Firebase right now. Please check your connection and try again.';
        if (fbStatus) {
          fbStatus.style.color = '#dc2626';
          fbStatus.textContent = msg;
        }
        updateCloudSyncBanner(false, '', msg);
        console.warn('Firebase connect notice:', err && err.code ? err.code : err);
      } finally {
        if (triggerBtn) triggerBtn.disabled = false;
        if (fbConnectBtn) fbConnectBtn.disabled = false;
        if (cloudSyncBtn) cloudSyncBtn.disabled = false;
      }
    }

    if (fbConnectBtn) {
      fbConnectBtn.addEventListener('click', function () {
        handleConnectCloudSync(fbConnectBtn);
      });
    }

    if (cloudSyncBtn) {
      cloudSyncBtn.addEventListener('click', function () {
        handleConnectCloudSync(cloudSyncBtn);
      });
    }

    if (exportInquiriesBtn) {
      exportInquiriesBtn.addEventListener('click', function () {
        if (!latestMessages.length) {
          if (fbStatus) {
            fbStatus.style.color = '#d97706';
            fbStatus.textContent = isCloudSyncReady()
              ? 'No contact inquiries to export yet.'
              : 'Connect Cloud Sync first to load contact inquiries before exporting CSV.';
          }
          return;
        }
        const headers = ['ID', 'Status', 'Date', 'Email', 'Country Code', 'Phone', 'Message'];
        const rows = latestMessages.map((msg) => {
          let dt = '';
          if (msg.createdAt && typeof msg.createdAt.toDate === 'function') {
            dt = msg.createdAt.toDate().toISOString();
          } else if (typeof msg.createdAt === 'string') {
            dt = msg.createdAt;
          }
          return [
            msg.id || '',
            msg.status || 'new',
            dt,
            msg.email || '',
            msg.countryCode || '',
            msg.phone || '',
            msg.message || ''
          ];
        });
        downloadCsv('obitech-inquiries-' + todayDateStamp() + '.csv', headers, rows);
        if (fbStatus) {
          fbStatus.style.color = '#059669';
          fbStatus.textContent = 'Exported ' + rows.length + ' contact inquiries to CSV.';
        }
      });
    }

    if (exportBlockedCsvBtn) {
      exportBlockedCsvBtn.addEventListener('click', function () {
        if (!latestBlockedIps.length) {
          if (secStatus) {
            secStatus.style.color = '#d97706';
            secStatus.textContent = 'No blocked IP addresses to export yet.';
          }
          return;
        }
        const headers = ['IP Address', 'Method', 'Target Path', 'Reason', 'Blocked Hits', 'First Blocked', 'Last Seen'];
        const rows = latestBlockedIps.map((entry) => [
          entry.ip || '',
          entry.method || 'ANY',
          entry.target || '/',
          entry.reason || '',
          entry.hitCount || 1,
          entry.blockedAt || '',
          entry.lastSeenAt || entry.blockedAt || ''
        ]);
        downloadCsv('obitech-blocked-ips-' + todayDateStamp() + '.csv', headers, rows);
        if (secStatus) {
          secStatus.style.color = '#059669';
          secStatus.textContent = 'Exported ' + rows.length + ' blocked IP records to CSV.';
        }
      });
    }

    if (exportLogsCsvBtn) {
      exportLogsCsvBtn.addEventListener('click', function () {
        if (!latestSecurityLogs.length) {
          if (secStatus) {
            secStatus.style.color = '#d97706';
            secStatus.textContent = 'No threat log entries to export yet.';
          }
          return;
        }
        const headers = ['Timestamp', 'Source IP', 'Method', 'Target Path', 'Category', 'Details', 'Outcome', 'Succeeded', 'User Agent'];
        const rows = latestSecurityLogs.map((log) => [
          log.timestamp || '',
          log.ip || '',
          log.method || 'GET',
          log.target || '/',
          log.category || '',
          log.detail || '',
          log.outcome || '',
          log.succeeded ? 'Yes' : 'No',
          log.userAgent || ''
        ]);
        downloadCsv('obitech-threat-logs-' + todayDateStamp() + '.csv', headers, rows);
        if (secStatus) {
          secStatus.style.color = '#059669';
          secStatus.textContent = 'Exported ' + rows.length + ' threat log entries to CSV.';
        }
      });
    }

    if (secRefreshBtn) {
      secRefreshBtn.addEventListener('click', async function () {
        await loadSecurityReport();
        if (secStatus) {
          secStatus.style.color = '#059669';
          secStatus.textContent = 'Security log refreshed.';
        }
      });
    }

    if (secClearBtn) {
      secClearBtn.addEventListener('click', async function () {
        secClearBtn.disabled = true;
        try {
          const resp = await fetch('/api/security/logs', {
            method: 'DELETE',
            headers: buildAuthHeaders(),
            credentials: 'same-origin'
          });
          if (resp.ok) {
            if (secStatus) {
              secStatus.style.color = '#059669';
              secStatus.textContent = 'Security logs cleared.';
            }
            await loadSecurityReport();
          }
        } finally {
          secClearBtn.disabled = false;
        }
      });
    }

    if (secBlockForm) {
      secBlockForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const ipVal = document.getElementById('admin-block-ip-input').value.trim();
        const reasonVal = document.getElementById('admin-block-reason-input').value.trim();
        if (!ipVal) return;

        const resp = await fetch('/api/security/block', {
          method: 'POST',
          headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
          credentials: 'same-origin',
          body: JSON.stringify({ ip: ipVal, reason: reasonVal || 'Manually blocked by Team' })
        });
        const data = await resp.json().catch(() => ({}));
        if (!resp.ok) {
          if (secStatus) {
            secStatus.style.color = '#dc2626';
            secStatus.textContent = data.error || 'Failed to block IP address.';
          }
          return;
        }
        secBlockForm.reset();
        if (secStatus) {
          secStatus.style.color = '#059669';
          secStatus.textContent = 'Blocked IP ' + data.ip + '.';
        }
        await loadSecurityReport();
      });
    }

    if (secFilterInput) {
      secFilterInput.addEventListener('input', applySecurityFilters);
    }

    if (secOutcomeFilter) {
      secOutcomeFilter.addEventListener('change', applySecurityFilters);
    }

    await checkSession();
  });
})();
