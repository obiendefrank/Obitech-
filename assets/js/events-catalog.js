(function () {
  function isSafeAssetUrl(url) {
    if (!url || typeof url !== 'string') return false;
    return /^(\/uploads\/|assets\/|https?:\/\/)/i.test(url.trim());
  }

  function extractServiceId(href) {
    if (!href) return '';
    try {
      const u = new URL(href, window.location.origin);
      return String(u.searchParams.get('service') || '').trim();
    } catch {
      const m = String(href).match(/[?&]service=([^&#]+)/);
      return m ? decodeURIComponent(m[1]) : '';
    }
  }

  function buildServiceCard(srv, reflowLayout) {
    const col = document.createElement('div');
    const filterTag = String(srv.filterTag || 'att').trim() || 'att';
    col.className = 'col-lg-4 col-md-6 obitech-item-col all ' + filterTag;

    const item = document.createElement('div');
    item.className = 'Event-item';
    const dest = 'Event-details.html?service=' + encodeURIComponent(srv.id || '');
    item.setAttribute('data-service-href', dest);

    const thumb = document.createElement('div');
    thumb.className = 'thumb';

    const priceBox = document.createElement('div');
    priceBox.className = 'price';
    const priceSpan = document.createElement('span');
    priceSpan.textContent = srv.category || 'Service';
    priceBox.appendChild(priceSpan);

    const thumbLink = document.createElement('a');
    thumbLink.href = dest;
    const img = document.createElement('img');
    img.src = isSafeAssetUrl(srv.image) ? srv.image.trim() : 'assets/images/web_security_services.svg';
    img.alt = srv.imageAlt || srv.title || 'OBITECH-HUB service';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.setAttribute('referrerpolicy', 'no-referrer');
    img.addEventListener('load', reflowLayout);
    thumbLink.appendChild(img);

    thumb.appendChild(priceBox);
    thumb.appendChild(thumbLink);

    const down = document.createElement('div');
    down.className = 'down-content';

    const dateBox = document.createElement('div');
    dateBox.className = 'date';
    const h6 = document.createElement('h6');
    h6.appendChild(document.createTextNode(srv.costLabel || 'Service Cost'));
    const costSpan = document.createElement('span');
    costSpan.textContent = srv.costValue || 'Custom';
    h6.appendChild(costSpan);
    dateBox.appendChild(h6);

    const titleLink = document.createElement('a');
    titleLink.href = dest;
    const h4 = document.createElement('h4');
    h4.textContent = srv.title || 'Service';
    titleLink.appendChild(h4);

    const p = document.createElement('p');
    p.textContent = srv.summary || '';

    down.appendChild(dateBox);
    down.appendChild(titleLink);
    down.appendChild(p);

    item.appendChild(thumb);
    item.appendChild(down);
    item.addEventListener('click', function (e) {
      if (e.target && e.target.closest('a')) return;
      window.location.href = dest;
    });

    col.appendChild(item);
    return col;
  }

  function reflowIsotope() {
    if (window.jQuery && window.jQuery.fn && window.jQuery.fn.isotope) {
      const $grid = window.jQuery('.grid');
      if ($grid.length && $grid.data('isotope')) {
        $grid.isotope('reloadItems').isotope('layout');
      }
    }
  }

  document.addEventListener('DOMContentLoaded', async function () {
    const gridEl = document.querySelector('.row.grid');
    if (!gridEl) return;

    let serverServices = null;
    let deletedIds = [];

    try {
      const resp = await fetch('/api/hub-data', { cache: 'no-store' });
      if (resp.ok) {
        const data = await resp.json();
        if (Array.isArray(data.services)) serverServices = data.services;
        if (Array.isArray(data.deletedServiceIds)) deletedIds = data.deletedServiceIds;
      }
    } catch {
      // Static deploy fallback
    }

    const fsServices = [];
    try {
      const fb = await import('/assets/js/firebase-client.js');
      const { db } = await fb.initFirebase();
      const snap = await fb.getDocs(
        fb.query(fb.collection(db, 'services'), fb.orderBy('createdAt', 'desc'), fb.limit(50))
      );
      snap.forEach((docSnap) => {
        fsServices.push({ id: docSnap.id, ...docSnap.data(), fromFirestore: true });
      });
    } catch {
      // Firestore optional when offline or empty
    }

    const deletedSet = new Set(deletedIds);
    const hasServerList = Array.isArray(serverServices);
    const combinedList = [];
    const seenIds = new Set();
    [...fsServices, ...(hasServerList ? serverServices : [])].forEach((s) => {
      if (!s || !s.id || deletedSet.has(s.id) || seenIds.has(s.id)) return;
      seenIds.add(s.id);
      combinedList.push(s);
    });

    if (!combinedList.length && !deletedIds.length && !hasServerList) return;

    const existingIds = new Set();
    gridEl.querySelectorAll('.obitech-item-col').forEach(function (col) {
      const card = col.querySelector('.Event-item[data-service-href]');
      const srvId = extractServiceId(card ? card.getAttribute('data-service-href') : '');
      if (!srvId) return;
      if (deletedSet.has(srvId) || (hasServerList && !seenIds.has(srvId))) {
        col.remove();
      } else {
        existingIds.add(srvId);
      }
    });

    const customToAdd = combinedList.filter((s) => !existingIds.has(s.id));
    if (customToAdd.length) {
      const frag = document.createDocumentFragment();
      customToAdd.forEach((srv) => {
        frag.appendChild(buildServiceCard(srv, reflowIsotope));
      });
      gridEl.insertBefore(frag, gridEl.firstChild);
    }

    reflowIsotope();
  });
})();
