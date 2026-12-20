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
      '      <p id="team-modal-subtitle">Enter your team email and password to open the Team Workspace.</p>',
      '    </div>',
      '  </div>',
      '  <div id="team-modal-alert" class="auth-alert" role="alert"><span class="alert-text"></span></div>',
      '  <form id="team-signin-form" class="auth-form" novalidate>',
      '    <div class="obi-hp-field" aria-hidden="true">',
      '      <label for="team-website-hp">Website</label>',
      '      <input type="text" id="team-website-hp" name="website_hp" tabindex="-1" autocomplete="off">',
      '    </div>',
      '    <div class="auth-field-group">',
      '      <label for="team-signin-email" class="auth-field-label">Email</label>',
      '      <input type="email" id="team-signin-email" placeholder="Enter your team email" autocomplete="username" required>',
      '    </div>',
      '    <div class="auth-field-group">',
      '      <label for="team-signin-passcode" id="team-passcode-label" class="auth-field-label">Password</label>',
      '      <div class="auth-pwd-wrap">',
      '        <input type="password" id="team-signin-passcode" placeholder="Enter your password" autocomplete="current-password" required>',
      '        <button type="button" id="team-pwd-toggle" class="auth-pwd-toggle" aria-label="Show password">',
      '          <svg class="icon-eye" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">',
      '            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>',
      '            <circle cx="12" cy="12" r="3"></circle>',
      '          </svg>',
      '          <svg class="icon-eye-off" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">',
      '            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>',
      '            <line x1="1" y1="1" x2="23" y2="23"></line>',
      '          </svg>',
      '        </button>',
      '      </div>',
      '    </div>',
      '    <div id="team-confirm-group" class="auth-field-group" style="display: none;">',
      '      <label for="team-signin-confirm" class="auth-field-label">Confirm Password</label>',
      '      <input type="password" id="team-signin-confirm" placeholder="Re-enter password (min 6 chars)" autocomplete="new-password">',
      '    </div>',
      '    <button type="submit" id="team-signin-submit" class="auth-submit-btn">',
      '      <svg class="btn-spinner" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true">',
      '        <path d="M21 12a9 9 0 1 1-6.219-8.56"></path>',
      '      </svg>',
      '      <span id="team-submit-label">Sign In to Team Workspace</span>',
      '    </button>',
      '  </form>',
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
    const modalTitle = document.getElementById('team-modal-title');
    const modalSubtitle = document.getElementById('team-modal-subtitle');
    const alertBox = document.getElementById('team-modal-alert');
    const form = document.getElementById('team-signin-form');
    const emailInput = document.getElementById('team-signin-email');
    const passcodeLabel = document.getElementById('team-passcode-label');
    const passcodeInput = document.getElementById('team-signin-passcode');
    const pwdToggle = document.getElementById('team-pwd-toggle');
    const confirmGroup = document.getElementById('team-confirm-group');
    const confirmInput = document.getElementById('team-signin-confirm');
    const submitBtn = document.getElementById('team-signin-submit');
    const submitLabel = document.getElementById('team-submit-label');
    const hpInput = document.getElementById('team-website-hp');

    let isSetupMode = false;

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

    function applyModalMode(setupRequired, envConfigRequired) {
      isSetupMode = Boolean(setupRequired);
      if (isSetupMode) {
        if (modalTitle) modalTitle.textContent = 'Set Up Team Credentials';
        if (modalSubtitle) modalSubtitle.textContent = 'Create your team email and password (at least 6 characters) to protect the Team Workspace.';
        if (passcodeLabel) passcodeLabel.textContent = 'New Password';
        if (passcodeInput) {
          passcodeInput.placeholder = 'Create password (min 6 characters)';
          passcodeInput.setAttribute('autocomplete', 'new-password');
        }
        if (confirmGroup) confirmGroup.style.display = 'block';
        if (confirmInput) confirmInput.required = true;
        if (submitLabel) submitLabel.textContent = 'Save Credentials & Open Workspace';
      } else {
        if (modalTitle) modalTitle.textContent = 'Team Member Sign In';
        if (modalSubtitle) modalSubtitle.textContent = 'Enter your team email and password to open the Team Workspace.';
        if (passcodeLabel) passcodeLabel.textContent = 'Password';
        if (passcodeInput) {
          passcodeInput.placeholder = 'Enter your password';
          passcodeInput.setAttribute('autocomplete', 'current-password');
        }
        if (confirmGroup) confirmGroup.style.display = 'none';
        if (confirmInput) {
          confirmInput.required = false;
          confirmInput.value = '';
        }
        if (submitLabel) submitLabel.textContent = 'Sign In to Team Workspace';
      }
      if (envConfigRequired) {
        showTeamAlert('Add ADMIN_EMAIL and TEAM_PASSCODE in your Vercel Project Settings -> Environment Variables and redeploy to enable sign-in.', true);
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
            await new Promise(function (resolve) { setTimeout(resolve, 350); });
          }
        }
      }
      throw lastErr || new Error('Failed to fetch');
    }

    async function refreshModalSessionState() {
      try {
        const headers = {};
        try {
          const existingToken = sessionStorage.getItem(ADMIN_TOKEN_KEY) || '';
          if (existingToken) headers.Authorization = 'Bearer ' + existingToken;
        } catch {
          // Ignore storage restrictions
        }
        const resp = await fetchWithAuthFallback(['/api/team-session', '/api/admin-session'], {
          headers: headers,
          credentials: 'same-origin',
          cache: 'no-store'
        });
        if (!resp.ok) return;
        const data = await resp.json().catch(function () { return null; });
        if (!data) return;
        if (data.authenticated) {
          showTeamAlert('Active Team session detected! Opening Team Workspace...', false);
          let token = '';
          try {
            token = sessionStorage.getItem(ADMIN_TOKEN_KEY) || '';
          } catch {
            token = '';
          }
          const targetUrl = token ? '/team-workspace#team_auth=' + encodeURIComponent(token) : '/team-workspace';
          window.location.assign(targetUrl);
          return;
        }
        applyModalMode(Boolean(data.setupRequired), Boolean(data.envConfigRequired));
      } catch {
        // Keep standard passcode sign-in form
      }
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
      if (emailInput) emailInput.focus();
      refreshModalSessionState();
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

    if (pwdToggle && passcodeInput) {
      pwdToggle.addEventListener('click', function () {
        const isPwd = passcodeInput.type === 'password';
        passcodeInput.type = isPwd ? 'text' : 'password';
        pwdToggle.classList.toggle('is-visible', isPwd);
      });
    }

    if (form) {
      form.addEventListener('submit', async function (e) {
        e.preventDefault();
        clearTeamAlert();

        const websiteHp = hpInput ? hpInput.value.trim() : '';
        if (websiteHp) {
          if (window.ObiFormGuard && typeof window.ObiFormGuard.reportTrap === 'function') {
            window.ObiFormGuard.reportTrap('/#team-signin-form', 'honeypot_field', 'Hidden website_hp field filled in Team Sign-In modal');
          }
          showTeamAlert('Verification failed.', true);
          return;
        }

        const email = emailInput ? emailInput.value.trim().toLowerCase() : '';
        const password = String(passcodeInput ? passcodeInput.value : '');
        const confirmPassword = String(confirmInput ? confirmInput.value : '');

        if (!email || !password) {
          showTeamAlert('Please enter both your email and password.', true);
          return;
        }

        if (isSetupMode) {
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            showTeamAlert('Please enter a valid email address.', true);
            return;
          }
          if (password.length < 6) {
            showTeamAlert('Password must be at least 6 characters long.', true);
            return;
          }
          if (password !== confirmPassword) {
            showTeamAlert('Passwords do not match.', true);
            return;
          }
        }

        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.classList.add('is-loading');
        }

        try {
          const endpoints = isSetupMode
            ? ['/api/admin-setup']
            : ['/api/team-signin', '/api/admin-auth'];
          const payload = isSetupMode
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

          if (data.setupRequired && !isSetupMode) {
            applyModalMode(true, false);
            showTeamAlert(data.error || 'Configure your team email and password below to get started.', true);
            return;
          }

          if (!resp.ok || !data.isAdmin) {
            showTeamAlert(data.error || ('Authentication failed (HTTP ' + resp.status + ').'), true);
            return;
          }

          if (data.token) {
            try {
              sessionStorage.setItem(ADMIN_TOKEN_KEY, data.token);
            } catch {
              // Ignore restricted storage environments
            }
          }

          showTeamAlert('Verified! Redirecting to Team Workspace...', false);
          const baseRedirect = data.redirect || '/team-workspace';
          const targetUrl = data.token
            ? baseRedirect + '#team_auth=' + encodeURIComponent(data.token)
            : baseRedirect;
          window.location.assign(targetUrl);
        } catch (err) {
          showTeamAlert(
            'Unable to reach authentication server' +
              (err && err.message ? ' (' + err.message + ')' : '') +
              '. Please refresh the page, check your connection, or disable any browser blocker for this site and try again.',
            true
          );
        } finally {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.classList.remove('is-loading');
          }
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

  function isCopyableTarget(el) {
    if (!el || !el.closest) return false;
    return Boolean(
      el.closest('.allow-copy, .certificate-card, .certificate-recipient-name, .certificate-title, .media-card h4')
    );
  }

  function enableContentAndInspectProtection() {
    document.addEventListener('contextmenu', function (e) {
      if (isEditableTarget(e.target) || isCopyableTarget(e.target)) return;
      e.preventDefault();
    });

    document.addEventListener('selectstart', function (e) {
      if (isEditableTarget(e.target) || isCopyableTarget(e.target)) return;
      e.preventDefault();
    });

    document.addEventListener('copy', function (e) {
      if (isEditableTarget(e.target) || isCopyableTarget(e.target)) return;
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

      if (mod && !isEditableTarget(e.target) && !isCopyableTarget(e.target) && (key === 'c' || key === 'a' || key === 'x')) {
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
