(function () {
  const YOUTUBE_CHANNEL_URL = 'https://youtube.com/@obitechdigitalsolitions?si=zbZ1-IWcIllGtSy2';
  const THEME_STORAGE_KEY = 'obitech_theme';
  const ADMIN_TOKEN_KEY = 'obitech_admin_token';

  function applyTheme(mode) {
    const isDark = mode === 'dark';
    const root = document.documentElement;
    root.classList.remove('obi-dark', 'obi-light');
    root.classList.add(isDark ? 'obi-dark' : 'obi-light');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage access restrictions
    }
    const toggleBtn = document.getElementById('obi-theme-toggle');
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
      toggleBtn.setAttribute('title', isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode');
      toggleBtn.setAttribute('data-theme-mode', isDark ? 'dark' : 'light');
    }
  }

  function mountTopTicker() {
    if (document.getElementById('obi-top-ticker')) return;
    const bar = document.createElement('div');
    bar.id = 'obi-top-ticker';
    bar.className = 'obi-top-ticker';

    const link = document.createElement('a');
    link.href = YOUTUBE_CHANNEL_URL;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.className = 'obi-top-ticker-link';
    link.setAttribute('aria-label', 'Watch new ObiTech Digital Solutions videos and tutorials');

    const badge = document.createElement('span');
    badge.className = 'obi-ticker-badge';
    badge.textContent = 'NEW VIDEOS';

    const trackWrap = document.createElement('span');
    trackWrap.className = 'obi-ticker-viewport';

    const track = document.createElement('span');
    track.className = 'obi-ticker-track';

    const tickerCopy =
      'NEW VIDEOS & FEATURED TRAINING: Ethical Hacking & Cybersecurity Labs ($20 Courses)  •  Practical Windows Forensics  •  Online & Physical Digital Skills ($65)  •  Click Here to Watch New Tutorials on ObiTech Digital Solutions Channel →';

    const item1 = document.createElement('span');
    item1.className = 'obi-ticker-text';
    item1.textContent = tickerCopy;

    const item2 = document.createElement('span');
    item2.className = 'obi-ticker-text';
    item2.setAttribute('aria-hidden', 'true');
    item2.textContent = tickerCopy;

    track.appendChild(item1);
    track.appendChild(item2);
    trackWrap.appendChild(track);
    link.appendChild(badge);
    link.appendChild(trackWrap);
    bar.appendChild(link);

    document.body.appendChild(bar);
  }

  function mountThemeToggle() {
    if (document.getElementById('obi-theme-toggle')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'obi-theme-toggle';
    btn.className = 'obi-theme-toggle';
    btn.textContent = '<';
    btn.setAttribute('aria-label', 'Toggle dark or light mode');
    btn.setAttribute('title', 'Switch Dark / Light Mode');

    btn.addEventListener('click', function () {
      const currentlyDark = document.documentElement.classList.contains('obi-dark');
      applyTheme(currentlyDark ? 'light' : 'dark');
    });

    document.body.appendChild(btn);

    // Sync initial visual state
    const isDark = document.documentElement.classList.contains('obi-dark');
    applyTheme(isDark ? 'dark' : 'light');
  }

  function ensureTeamSignInModal() {
    let modal = document.getElementById('team-signin-modal');
    if (modal) return modal;

    const overlay = document.createElement('div');
    overlay.id = 'team-signin-modal';
    overlay.className = 'auth-modal-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'team-modal-title');
    overlay.setAttribute('aria-hidden', 'true');

    overlay.innerHTML = [
      '<div class="auth-modal-card">',
      '  <button type="button" id="team-modal-close" class="contact-modal-close" aria-label="Close Team Sign In">',
      '    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">',
      '      <line x1="18" y1="6" x2="6" y2="18"></line>',
      '      <line x1="6" y1="6" x2="18" y2="18"></line>',
      '    </svg>',
      '  </button>',
      '  <div class="auth-modal-header">',
      '    <div class="auth-modal-badge">',
      '      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">',
      '        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>',
      '        <circle cx="9" cy="7" r="4"></circle>',
      '        <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>',
      '        <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>',
      '      </svg>',
      '    </div>',
      '    <div>',
      '      <h3 id="team-modal-title">Team Member Sign In</h3>',
      '      <p>Sign in with your authorized Google account to open the Team Workspace.</p>',
      '    </div>',
      '  </div>',
      '  <div id="team-modal-alert" class="auth-alert" role="alert"><span class="alert-text"></span></div>',
      '  <div class="auth-form">',
      '    <button type="button" id="team-google-signin-btn" class="auth-google-btn">',
      '      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">',
      '        <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"></path>',
      '        <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"></path>',
      '        <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"></path>',
      '        <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"></path>',
      '      </svg>',
      '      <span id="team-google-signin-label">Continue with Google</span>',
      '    </button>',
      '    <p style="margin: 12px 0 0; font-size: 12px; color: #64748b; text-align: center;">Only the authorized OBITECH-HUB Google account can access the Team Workspace.</p>',
      '  </div>',
      '</div>'
    ].join('\n');

    document.body.appendChild(overlay);
    return overlay;
  }

  function wireTeamSignIn() {
    const triggers = document.querySelectorAll('[data-team-signin="true"]');
    if (!triggers.length) return;
    const modal = ensureTeamSignInModal();
    const closeBtn = document.getElementById('team-modal-close');
    const alertBox = document.getElementById('team-modal-alert');
    const googleBtn = document.getElementById('team-google-signin-btn');
    const googleLabel = document.getElementById('team-google-signin-label');

    let prewarmed = null;
    const prewarmPromise = import('/assets/js/firebase-client.js')
      .then(function (fb) {
        return fb.initFirebase().then(function (ctx) {
          prewarmed = { fb: fb, ctx: ctx };
          return prewarmed;
        });
      })
      .catch(function () {
        return null;
      });

    function showTeamAlert(msg, isError) {
      if (!alertBox) return;
      const span = alertBox.querySelector('.alert-text');
      if (span) span.textContent = msg;
      alertBox.classList.remove('is-error', 'is-success', 'is-visible');
      alertBox.classList.add('is-visible', isError ? 'is-error' : 'is-success');
    }

    function clearTeamAlert() {
      if (!alertBox) return;
      alertBox.classList.remove('is-visible', 'is-error', 'is-success');
    }

    function openTeamModal() {
      clearTeamAlert();
      const trigger = document.querySelector('.menu-trigger.active');
      const mobileNav = document.querySelector('.header-area .nav');
      if (trigger && window.innerWidth < 991) {
        trigger.classList.remove('active');
        if (mobileNav) mobileNav.style.display = 'none';
      }
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      if (googleBtn) googleBtn.focus();
    }

    function closeTeamModal() {
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
    }

    triggers.forEach(function (el) {
      el.addEventListener('click', function (e) {
        e.preventDefault();
        openTeamModal();
      });
    });

    if (closeBtn) closeBtn.addEventListener('click', closeTeamModal);
    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeTeamModal();
    });

    if (googleBtn) {
      googleBtn.addEventListener('click', async function () {
        clearTeamAlert();
        googleBtn.disabled = true;
        if (googleLabel) googleLabel.textContent = 'Signing in with Google...';

        try {
          const ready = prewarmed || (await prewarmPromise);
          const fb = ready && ready.fb ? ready.fb : await import('/assets/js/firebase-client.js');
          const ctx = ready && ready.ctx ? ready.ctx : await fb.initFirebase();
          const result = await fb.connectGoogleAuth(ctx, { forcePopup: true });

          if (!result.ok || !result.user) {
            showTeamAlert(result.message || 'Google sign-in could not be completed.', true);
            return;
          }

          const idToken = await result.user.getIdToken(true);
          const resp = await fetch('/api/admin-auth', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Requested-With': 'XMLHttpRequest'
            },
            credentials: 'same-origin',
            body: JSON.stringify({ idToken: idToken })
          });
          const data = await resp.json().catch(function () {
            return {};
          });

          if (!resp.ok || !data.isAdmin) {
            if (resp.status === 403 && result.auth) {
              try {
                await fb.signOut(result.auth);
              } catch {
                // Ignore sign-out error
              }
            }
            showTeamAlert(data.error || 'This Google account is not authorized for Team Workspace.', true);
            return;
          }

          if (data.token) {
            try {
              sessionStorage.setItem(ADMIN_TOKEN_KEY, data.token);
            } catch {
              // Ignore restricted storage environments
            }
          }

          showTeamAlert('Google account verified! Redirecting to Team Workspace...', false);
          const baseRedirect = data.redirect || '/team-workspace';
          const targetUrl = data.token
            ? baseRedirect + '#team_auth=' + encodeURIComponent(data.token)
            : baseRedirect;
          window.location.assign(targetUrl);
        } catch {
          showTeamAlert('Unable to complete Google sign-in. Please try again.', true);
        } finally {
          googleBtn.disabled = false;
          if (googleLabel) googleLabel.textContent = 'Continue with Google';
        }
      });
    }
  }

  function isEditableTarget(el) {
    if (!el || !el.tagName) return false;
    const tag = el.tagName.toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'OPTION') {
      return true;
    }
    return Boolean(el.isContentEditable || (el.closest && el.closest('[contenteditable="true"]')));
  }

  function enableContentAndInspectProtection() {
    document.addEventListener('contextmenu', function (e) {
      if (isEditableTarget(e.target)) return;
      e.preventDefault();
    });

    document.addEventListener('selectstart', function (e) {
      if (isEditableTarget(e.target)) return;
      e.preventDefault();
    });

    document.addEventListener('copy', function (e) {
      if (isEditableTarget(e.target)) return;
      e.preventDefault();
    });

    document.addEventListener('cut', function (e) {
      if (isEditableTarget(e.target)) return;
      e.preventDefault();
    });

    document.addEventListener('dragstart', function (e) {
      if (isEditableTarget(e.target)) return;
      e.preventDefault();
    });

    document.addEventListener('keydown', function (e) {
      const key = String(e.key || '').toLowerCase();
      const code = e.keyCode || e.which || 0;
      const mod = e.ctrlKey || e.metaKey;

      if (key === 'f12' || code === 123) {
        e.preventDefault();
        return false;
      }

      if (mod && e.shiftKey && (key === 'i' || key === 'j' || key === 'c' || key === 'k')) {
        e.preventDefault();
        return false;
      }

      if (mod && (key === 'u' || key === 's')) {
        e.preventDefault();
        return false;
      }

      if (e.metaKey && e.altKey && (key === 'i' || key === 'j' || key === 'c' || key === 'u')) {
        e.preventDefault();
        return false;
      }

      if (mod && !isEditableTarget(e.target) && (key === 'c' || key === 'a' || key === 'x')) {
        e.preventDefault();
        return false;
      }
      return true;
    });
  }

  enableContentAndInspectProtection();

  document.addEventListener('DOMContentLoaded', function () {
    if (!document.querySelector('.sub-header')) {
      document.body.classList.add('obi-no-subheader');
    }
    mountTopTicker();
    mountThemeToggle();
    wireTeamSignIn();
  });
})();
