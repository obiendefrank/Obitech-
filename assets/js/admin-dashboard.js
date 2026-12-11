(function () {
  const MAX_MEDIA_BYTES = 20 * 1024 * 1024;
  let inMemoryAdminToken = '';
  let fbContext = null;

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
    const gateForm = document.getElementById('admin-gate-form');
    const gateAlert = document.getElementById('admin-gate-alert');
    const logoutBtn = document.getElementById('admin-logout-btn');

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

    function setGateState(authenticated) {
      if (loginGate) loginGate.style.display = authenticated ? 'none' : 'block';
      if (workspace) workspace.style.display = authenticated ? 'block' : 'none';
    }

    async function checkSession() {
      try {
        const resp = await fetch('/api/admin-session', {
          headers: buildAuthHeaders(),
          credentials: 'same-origin'
        });
        if (resp.ok) {
          const d = await resp.json();
          if (d && d.authenticated) {
            setGateState(true);
            await refreshAll();
            return true;
          }
        }
      } catch {
        // Not authenticated
      }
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

    async function refreshAll() {
      let services = [];
      let certs = [];
      let news = [];
      let media = [];

      try {
        const resp = await fetch('/api/hub-data', {
          credentials: 'same-origin',
          cache: 'no-store'
        });
        if (resp.ok) {
          const d = await resp.json();
          services = Array.isArray(d.services) ? d.services : [];
          certs = Array.isArray(d.certificates) ? d.certificates : [];
          news = Array.isArray(d.newsItems) ? d.newsItems : [];
          media = Array.isArray(d.mediaResources) ? d.mediaResources : [];
        }
      } catch {
        // ignore
      }

      try {
        const fb = fbContext ? fbContext.fb : await import('/assets/js/firebase-client.js');
        const db = fbContext ? fbContext.db : (await fb.initFirebase()).db;
        const [certSnap, newsSnap, mediaSnap] = await Promise.all([
          fb.getDocs(fb.query(fb.collection(db, 'certificates'), fb.orderBy('createdAt', 'desc'), fb.limit(50))),
          fb.getDocs(fb.query(fb.collection(db, 'newsItems'), fb.orderBy('createdAt', 'desc'), fb.limit(50))),
          fb.getDocs(fb.query(fb.collection(db, 'mediaResources'), fb.orderBy('createdAt', 'desc'), fb.limit(50)))
        ]);
        const fsCerts = [];
        const fsNews = [];
        const fsMedia = [];
        certSnap.forEach((docSnap) => fsCerts.push({ id: docSnap.id, ...docSnap.data(), fromFirestore: true }));
        newsSnap.forEach((docSnap) => fsNews.push({ id: docSnap.id, ...docSnap.data(), fromFirestore: true }));
        mediaSnap.forEach((docSnap) => fsMedia.push({ id: docSnap.id, ...docSnap.data(), fromFirestore: true }));
        certs = mergeUniqueById(certs, fsCerts);
        news = mergeUniqueById(news, fsNews);
        media = mergeUniqueById(media, fsMedia);
      } catch {
        // Firestore optional when offline
      }

      if (statServices) statServices.textContent = String(services.length);
      if (statCerts) statCerts.textContent = String(certs.length);
      if (statNews) statNews.textContent = String(news.length);
      if (statMedia) statMedia.textContent = String(media.length);

      renderServiceList(services);
      renderCertList(certs);
      renderNewsList(news);
      renderMediaList(media);

      if (fbContext && fbContext.auth && fbContext.auth.currentUser) {
        await loadFirestoreMessages();
      }

      await loadSecurityReport();
    }

    function formatTimestamp(iso) {
      if (!iso) return '';
      try {
        return new Date(iso).toLocaleString();
      } catch {
        return String(iso);
      }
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
        const blockedIps = Array.isArray(d.blockedIps) ? d.blockedIps : [];
        const logs = Array.isArray(d.securityLogs) ? d.securityLogs : [];
        const stats = d.stats || {};

        const blockedCount = typeof stats.blockedIpCount === 'number' ? stats.blockedIpCount : blockedIps.length;
        const eventCount = typeof stats.totalEvents === 'number' ? stats.totalEvents : logs.length;
        const succeededCount = typeof stats.successfulAttacks === 'number' ? stats.successfulAttacks : 0;

        if (statBlockedIps) statBlockedIps.textContent = String(blockedCount);
        if (secSummaryBlocked) secSummaryBlocked.textContent = String(blockedCount);
        if (secSummaryEvents) secSummaryEvents.textContent = String(eventCount);
        if (secSummarySucceeded) secSummarySucceeded.textContent = String(succeededCount);

        renderBlockedIps(blockedIps);
        renderSecurityLogs(logs);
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
        p.textContent = 'No IP addresses are currently blocked.';
        blockedIpsList.appendChild(p);
        return;
      }

      blockedIps.forEach((entry) => {
        const col = document.createElement('div');
        col.className = 'col-md-6';
        const box = document.createElement('div');
        box.className = 'news-card';

        const headerRow = document.createElement('div');
        headerRow.className = 'd-flex justify-content-between align-items-center mb-2 flex-wrap gap-2';

        const ipTitle = document.createElement('h4');
        ipTitle.style.marginBottom = '0';
        ipTitle.textContent = entry.ip || 'Unknown IP';

        const badge = document.createElement('span');
        badge.className = 'security-status-pill is-blocked';
        badge.textContent = 'Blocked (' + String(entry.hitCount || 1) + ' hits)';

        headerRow.appendChild(ipTitle);
        headerRow.appendChild(badge);

        const targetLine = document.createElement('p');
        targetLine.style.marginBottom = '6px';
        targetLine.textContent = 'Target: ' + (entry.target || '/');

        const reasonLine = document.createElement('p');
        reasonLine.textContent = 'Reason: ' + (entry.reason || 'Honeypot trap triggered');

        const footer = document.createElement('div');
        footer.className = 'news-card-footer align-items-center';

        const timeSpan = document.createElement('span');
        timeSpan.textContent = 'Blocked: ' + formatTimestamp(entry.blockedAt);

        const unblockBtn = document.createElement('button');
        unblockBtn.type = 'button';
        unblockBtn.className = 'admin-btn-secondary';
        unblockBtn.style.padding = '5px 12px';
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

        footer.appendChild(timeSpan);
        footer.appendChild(unblockBtn);

        box.appendChild(headerRow);
        box.appendChild(targetLine);
        box.appendChild(reasonLine);
        box.appendChild(footer);
        col.appendChild(box);
        blockedIpsList.appendChild(col);
      });
    }

    function renderSecurityLogs(logs) {
      if (!securityLogsList) return;
      securityLogsList.textContent = '';
      if (!logs.length) {
        const p = document.createElement('p');
        p.style.color = '#64748b';
        p.textContent = 'No honeypot hits or suspicious attack activity logged yet.';
        securityLogsList.appendChild(p);
        return;
      }

      logs.forEach((log) => {
        const col = document.createElement('div');
        col.className = 'col-md-6';
        const box = document.createElement('div');
        box.className = 'news-card';

        const topRow = document.createElement('div');
        topRow.className = 'd-flex justify-content-between align-items-center mb-2 flex-wrap gap-2';

        const catTag = document.createElement('span');
        catTag.className = 'news-card-tag';
        catTag.style.marginBottom = '0';
        catTag.textContent = (log.method || 'GET') + ' · ' + (log.category || 'Security Event');

        const outcomeBadge = document.createElement('span');
        outcomeBadge.className = log.succeeded
          ? 'security-status-pill is-succeeded'
          : 'security-status-pill is-failed';
        outcomeBadge.textContent = log.succeeded
          ? 'Succeeded'
          : log.outcome || 'Unsuccessful (Blocked)';

        topRow.appendChild(catTag);
        topRow.appendChild(outcomeBadge);

        const h4 = document.createElement('h4');
        h4.textContent = 'IP: ' + (log.ip || 'unknown');

        const targetP = document.createElement('p');
        targetP.style.fontWeight = '600';
        targetP.style.marginBottom = '6px';
        targetP.textContent = 'Targeted: ' + (log.target || '/');

        const detailP = document.createElement('p');
        const uaSnippet = log.userAgent ? ' · Agent: ' + log.userAgent : '';
        detailP.textContent = (log.detail || 'Intercepted by security protection') + uaSnippet;

        const footer = document.createElement('div');
        footer.className = 'news-card-footer align-items-center';

        const timeSpan = document.createElement('span');
        timeSpan.textContent = formatTimestamp(log.timestamp);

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

        footer.appendChild(timeSpan);
        footer.appendChild(delBtn);

        box.appendChild(topRow);
        box.appendChild(h4);
        box.appendChild(targetP);
        box.appendChild(detailP);
        box.appendChild(footer);
        col.appendChild(box);
        securityLogsList.appendChild(col);
      });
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
          delBtn.disabled = true;
          delBtn.textContent = 'Deleting...';
          try {
            const resp = await fetch('/api/services/' + encodeURIComponent(srv.id), {
              method: 'DELETE',
              headers: buildAuthHeaders(),
              credentials: 'same-origin'
            });
            if (!resp.ok) {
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
              serviceStatus.textContent = 'Service permanently deleted.';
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
        serviceList.appendChild(col);
      });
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
          if (cert.fromFirestore && !(fbContext && fbContext.auth && fbContext.auth.currentUser)) {
            if (certStatus) {
              certStatus.style.color = '#dc2626';
              certStatus.textContent = 'Click "Connect Cloud Sync" below to permanently delete cloud-stored certificates.';
            }
            return;
          }
          del.disabled = true;
          del.textContent = 'Deleting...';
          try {
            const resp = await fetch('/api/certificates/' + encodeURIComponent(cert.id), {
              method: 'DELETE',
              headers: buildAuthHeaders(),
              credentials: 'same-origin'
            });
            if (fbContext && fbContext.auth && fbContext.auth.currentUser) {
              try {
                await fbContext.fb.deleteDoc(fbContext.fb.doc(fbContext.db, 'certificates', cert.id));
              } catch {
                // ignore if not stored in Firestore
              }
            }
            if (!resp.ok) {
              const errData = await resp.json().catch(() => ({}));
              if (certStatus) {
                certStatus.style.color = '#dc2626';
                certStatus.textContent = errData.error || 'Failed to delete certificate.';
              }
              del.disabled = false;
              del.textContent = 'Delete Permanently';
              return;
            }
            if (certStatus) {
              certStatus.style.color = '#059669';
              certStatus.textContent = 'Certificate permanently deleted.';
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
        certList.appendChild(col);
      });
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
        newsList.appendChild(col);
      });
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
        mediaList.appendChild(col);
      });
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
          tag.textContent = 'Status: ' + (msg.status || 'new');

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
            await fb.updateDoc(fb.doc(db, 'contactMessages', msg.id), { status: nextStatus });
            await loadFirestoreMessages();
          });

          const delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.className = 'admin-btn-danger';
          delBtn.textContent = 'Delete Permanently';
          delBtn.addEventListener('click', async function () {
            delBtn.disabled = true;
            delBtn.textContent = 'Deleting...';
            await fb.deleteDoc(fb.doc(db, 'contactMessages', msg.id));
            await loadFirestoreMessages();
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
        console.error('Firebase read error:', err);
      }
    }

    if (gateForm) {
      gateForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (gateAlert) gateAlert.textContent = '';
        const hpEl = gateForm.querySelector('input[name="website_hp"]');
        const websiteHp = hpEl ? hpEl.value.trim() : '';
        if (websiteHp) {
          if (window.ObiFormGuard && typeof window.ObiFormGuard.reportTrap === 'function') {
            window.ObiFormGuard.reportTrap('/admin.html#admin-gate-form', 'honeypot_field', 'Hidden website_hp field filled on Team sign-in page');
          }
          if (gateAlert) {
            gateAlert.style.color = '#dc2626';
            gateAlert.textContent = 'Verification failed.';
          }
          return;
        }
        const email = document.getElementById('admin-gate-email').value.trim();
        const phone = document.getElementById('admin-gate-phone').value.trim();
        const password = document.getElementById('admin-gate-password').value;

        if (
          window.ObiFormGuard &&
          (typeof window.ObiFormGuard.detectAndReportPayload === 'function'
            ? window.ObiFormGuard.detectAndReportPayload('/admin.html#admin-gate-form', [email, phone, password])
            : window.ObiFormGuard.hasHackingPayload(email) ||
              window.ObiFormGuard.hasHackingPayload(phone) ||
              window.ObiFormGuard.hasHackingPayload(password))
        ) {
          if (gateAlert) {
            gateAlert.style.color = '#dc2626';
            gateAlert.textContent = 'Unsupported characters detected.';
          }
          return;
        }

        try {
          const resp = await fetch('/api/admin-auth', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Requested-With': 'XMLHttpRequest'
            },
            credentials: 'same-origin',
            body: JSON.stringify({ email, phone, password, website_hp: websiteHp })
          });
          const data = await resp.json().catch(() => ({}));
          if (!resp.ok || !data.isAdmin) {
            if (gateAlert) {
              gateAlert.style.color = '#dc2626';
              gateAlert.textContent = data.error || 'Invalid team credentials.';
            }
            return;
          }
          if (data.token) inMemoryAdminToken = data.token;
          setGateState(true);
          await refreshAll();
        } catch {
          if (gateAlert) {
            gateAlert.style.color = '#dc2626';
            gateAlert.textContent = 'Unable to verify team credentials.';
          }
        }
      });
    }

    if (logoutBtn) {
      logoutBtn.addEventListener('click', async function () {
        inMemoryAdminToken = '';
        await fetch('/api/admin-logout', {
          method: 'POST',
          headers: buildAuthHeaders(),
          credentials: 'same-origin'
        });
        setGateState(false);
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

        serviceForm.reset();
        if (serviceStatus) {
          serviceStatus.style.color = '#059669';
          serviceStatus.textContent = 'Service added and published!';
        }
        await refreshAll();
      });
    }

    if (certForm) {
      certForm.addEventListener('submit', async function (e) {
        e.preventDefault();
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

        const fd = new FormData();
        fd.append('recipientName', recipientName);
        fd.append('title', title);
        fd.append('category', category);
        fd.append('description', description);
        if (imageUrl) fd.append('imageUrl', imageUrl);
        if (file) fd.append('certificateImage', file);

        if (certStatus) {
          certStatus.style.color = '#475569';
          certStatus.textContent = 'Publishing certificate...';
        }

        const resp = await fetch('/api/certificates', {
          method: 'POST',
          headers: buildAuthHeaders(),
          credentials: 'same-origin',
          body: fd
        });
        const data = await resp.json().catch(() => ({}));
        if (!resp.ok) {
          if (certStatus) {
            certStatus.style.color = '#dc2626';
            certStatus.textContent = data.error || 'Failed to publish certificate.';
          }
          return;
        }
        // Mirror to Firestore when Firebase Team Sync is connected (using matching ID so permanent delete clears both)
        if (fbContext && fbContext.auth && fbContext.auth.currentUser && data.item && data.item.id) {
          try {
            const { fb, db, auth } = fbContext;
            await fb.setDoc(fb.doc(db, 'certificates', data.item.id), {
              recipientName,
              title: title || 'Certificate of Completion',
              description,
              category: category || 'Cybersecurity & Digital Skills',
              imageUrl: data.item.imageUrl || imageUrl || '',
              issuedDate: new Date().toISOString().split('T')[0],
              ownerId: auth.currentUser.uid,
              createdAt: fb.serverTimestamp()
            });
          } catch {
            // Express record still persisted
          }
        }
        certForm.reset();
        if (certStatus) {
          certStatus.style.color = '#059669';
          certStatus.textContent = 'Certificate published!';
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
        const fd = new FormData();
        fd.append('title', document.getElementById('admin-media-title').value.trim());
        fd.append('mediaType', document.getElementById('admin-media-type').value);
        fd.append('description', document.getElementById('admin-media-desc').value.trim());
        const extUrl = document.getElementById('admin-media-url').value.trim();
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
        mediaForm.reset();
        if (mediaStatus) {
          mediaStatus.style.color = '#059669';
          mediaStatus.textContent = 'Media resource uploaded successfully!';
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
        newsForm.reset();
        if (newsStatus) {
          newsStatus.style.color = '#059669';
          newsStatus.textContent = 'News announcement published!';
        }
        await refreshAll();
      });
    }

    if (fbConnectBtn) {
      fbConnectBtn.addEventListener('click', async function () {
        try {
          const fb = await import('/assets/js/firebase-client.js');
          const { auth, db, googleProvider } = await fb.initFirebase();
          await fb.signInWithPopup(auth, googleProvider);
          fbContext = { fb, auth, db };
          await loadFirestoreMessages();
        } catch (err) {
          if (fbStatus) {
            fbStatus.style.color = '#dc2626';
            fbStatus.textContent = 'Firebase Google sign-in was cancelled or blocked.';
          }
          console.error('Firebase connect error:', err);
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

    await checkSession();
  });
})();
