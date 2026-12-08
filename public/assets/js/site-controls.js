(function () {
  const COUNTRIES = [
    { name: 'Kenya', iso: 'KE', code: '+254' },
    { name: 'Nigeria', iso: 'NG', code: '+234' },
    { name: 'Uganda', iso: 'UG', code: '+256' },
    { name: 'Tanzania', iso: 'TZ', code: '+255' },
    { name: 'Rwanda', iso: 'RW', code: '+250' },
    { name: 'South Africa', iso: 'ZA', code: '+27' },
    { name: 'Ghana', iso: 'GH', code: '+233' },
    { name: 'United States', iso: 'US', code: '+1' },
    { name: 'United Kingdom', iso: 'GB', code: '+44' },
    { name: 'Canada', iso: 'CA', code: '+1' },
    { name: 'India', iso: 'IN', code: '+91' },
    { name: 'Germany', iso: 'DE', code: '+49' }
  ];

  function normalizePhoneWithPrefix(rawPhone, prefix) {
    const cleaned = String(rawPhone || '').trim().replace(/[^\d+]/g, '');
    if (!cleaned) return '';
    if (cleaned.startsWith('+')) return cleaned;
    if (cleaned.startsWith('254') && cleaned.length >= 12) return '+' + cleaned;
    if (cleaned.startsWith('0')) return (prefix || '+254') + cleaned.slice(1);
    return (prefix || '+254') + cleaned;
  }

  document.addEventListener('DOMContentLoaded', function () {
    const authModal = document.getElementById('auth-modal');
    const navTrigger = document.getElementById('nav-auth-trigger');
    const closeBtn = document.getElementById('auth-modal-close');

    if (!authModal) return;

    const tabRegister = document.getElementById('auth-tab-register');
    const tabLogin = document.getElementById('auth-tab-login');
    const tabsBar = document.getElementById('auth-tabs-bar');
    const registerForm = document.getElementById('auth-register-form');
    const loginForm = document.getElementById('auth-login-form');
    const profileView = document.getElementById('auth-profile-view');
    const alertBox = document.getElementById('auth-modal-alert');

    const regEmail = document.getElementById('auth-reg-email');
    const regCountry = document.getElementById('auth-reg-country');
    const regPrefixBadge = document.getElementById('auth-reg-prefix-badge');
    const regPhone = document.getElementById('auth-reg-phone');
    const regPassword = document.getElementById('auth-reg-password');
    const regSubmitBtn = document.getElementById('auth-reg-submit-btn');

    const regEmailErr = document.getElementById('auth-reg-email-error');
    const regPhoneErr = document.getElementById('auth-reg-phone-error');
    const regPwdErr = document.getElementById('auth-reg-password-error');

    const loginEmail = document.getElementById('auth-login-email');
    const loginPhone = document.getElementById('auth-login-phone');
    const loginPassword = document.getElementById('auth-login-password');
    const loginSubmitBtn = document.getElementById('auth-login-submit-btn');
    const googleBtn = document.getElementById('auth-google-btn');

    const profileEmailEl = document.getElementById('auth-profile-email');
    const profileCategoryEl = document.getElementById('auth-profile-category');
    const profilePhoneEl = document.getElementById('auth-profile-phone');
    const signOutBtn = document.getElementById('auth-signout-btn');
    const continueBtn = document.getElementById('auth-continue-btn');

    function showAuthAlert(msg, isError) {
      if (!alertBox) return;
      const span = alertBox.querySelector('.alert-text');
      if (span) span.textContent = msg;
      alertBox.classList.remove('is-error', 'is-success', 'is-visible');
      alertBox.classList.add('is-visible', isError ? 'is-error' : 'is-success');
    }

    function clearAuthAlert() {
      if (!alertBox) return;
      alertBox.classList.remove('is-visible', 'is-error', 'is-success');
    }

    function openModal() {
      authModal.classList.add('is-open');
      authModal.setAttribute('aria-hidden', 'false');
    }

    function closeModal() {
      authModal.classList.remove('is-open');
      authModal.setAttribute('aria-hidden', 'true');
    }

    if (navTrigger) {
      navTrigger.addEventListener('click', function (e) {
        e.preventDefault();
        openModal();
      });
    }
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (continueBtn) continueBtn.addEventListener('click', closeModal);
    authModal.addEventListener('click', function (e) {
      if (e.target === authModal) closeModal();
    });

    // Populate registration countries
    if (regCountry) {
      COUNTRIES.forEach(function (c, i) {
        const opt = document.createElement('option');
        opt.value = c.code;
        opt.dataset.iso = c.iso;
        opt.textContent = c.name + ' (' + c.code + ')';
        if (i === 0) opt.selected = true;
        regCountry.appendChild(opt);
      });
      const syncRegBadge = function () {
        const sel = regCountry.options[regCountry.selectedIndex];
        if (regPrefixBadge && sel) {
          regPrefixBadge.textContent = (sel.dataset.iso || 'KE') + ' ' + sel.value;
        }
      };
      regCountry.addEventListener('change', syncRegBadge);
      syncRegBadge();
    }

    // Tab switching
    function switchTab(mode) {
      clearAuthAlert();
      if (profileView) profileView.style.display = 'none';
      if (tabsBar) tabsBar.style.display = 'grid';
      if (mode === 'register') {
        if (tabRegister) tabRegister.classList.add('is-active');
        if (tabLogin) tabLogin.classList.remove('is-active');
        if (registerForm) registerForm.style.display = 'block';
        if (loginForm) loginForm.style.display = 'none';
      } else {
        if (tabLogin) tabLogin.classList.add('is-active');
        if (tabRegister) tabRegister.classList.remove('is-active');
        if (registerForm) registerForm.style.display = 'none';
        if (loginForm) loginForm.style.display = 'block';
      }
    }

    if (tabRegister) tabRegister.addEventListener('click', function () { switchTab('register'); });
    if (tabLogin) tabLogin.addEventListener('click', function () { switchTab('login'); });

    // Password toggles
    function wireToggle(btnId, inputEl) {
      const btn = document.getElementById(btnId);
      if (!btn || !inputEl) return;
      btn.addEventListener('click', function () {
        const isPwd = inputEl.type === 'password';
        inputEl.type = isPwd ? 'text' : 'password';
        btn.classList.toggle('is-visible', isPwd);
      });
    }
    wireToggle('auth-reg-pwd-toggle', regPassword);
    wireToggle('auth-login-pwd-toggle', loginPassword);

    // Password strength meter
    const strengthBar = document.getElementById('auth-pwd-strength-bar');
    const strengthLabel = document.getElementById('auth-pwd-strength-label');
    const ruleLength = document.getElementById('pwd-rule-length');
    const ruleCase = document.getElementById('pwd-rule-case');
    const ruleNumber = document.getElementById('pwd-rule-number');
    const ruleSpecial = document.getElementById('pwd-rule-special');

    if (regPassword) {
      regPassword.addEventListener('input', function () {
        const val = regPassword.value;
        const hasLen = val.length >= 8;
        const hasCase = /[a-z]/.test(val) && /[A-Z]/.test(val);
        const hasNum = /\d/.test(val);
        const hasSpec = /[^a-zA-Z0-9]/.test(val);

        if (ruleLength) ruleLength.classList.toggle('is-met', hasLen);
        if (ruleCase) ruleCase.classList.toggle('is-met', hasCase);
        if (ruleNumber) ruleNumber.classList.toggle('is-met', hasNum);
        if (ruleSpecial) ruleSpecial.classList.toggle('is-met', hasSpec);

        let score = [hasLen, hasCase, hasNum, hasSpec].filter(Boolean).length;
        if (!val) score = 0;
        const labels = ['Enter a password', 'Weak', 'Fair', 'Good', 'Strong'];
        if (strengthBar) strengthBar.setAttribute('data-level', String(score));
        if (strengthLabel) {
          strengthLabel.setAttribute('data-level', String(score));
          strengthLabel.textContent = labels[score];
        }
      });
    }

    // Category selection highlighting
    const categoryCards = authModal.querySelectorAll('.auth-category-card');
    categoryCards.forEach(function (card) {
      card.addEventListener('click', function () {
        categoryCards.forEach(function (c) { c.classList.remove('is-selected'); });
        card.classList.add('is-selected');
      });
    });

    function showSignedInProfile(email, category, phone) {
      if (registerForm) registerForm.style.display = 'none';
      if (loginForm) loginForm.style.display = 'none';
      if (tabsBar) tabsBar.style.display = 'none';
      if (profileView) profileView.style.display = 'block';
      if (profileEmailEl) profileEmailEl.textContent = email || '-';
      if (profileCategoryEl) profileCategoryEl.textContent = category || 'User';
      if (profilePhoneEl) profilePhoneEl.textContent = phone || '-';
    }

    async function verifyAdminOnServer(email, password, phone) {
      const resp = await fetch('/api/admin-auth', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        },
        credentials: 'same-origin',
        body: JSON.stringify({ email, password, phone })
      });
      const data = await resp.json().catch(function () { return {}; });
      return { ok: resp.ok && data.isAdmin, data };
    }

    // Create Account Submit
    if (registerForm) {
      registerForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        clearAuthAlert();
        if (regEmailErr) regEmailErr.textContent = '';
        if (regPhoneErr) regPhoneErr.textContent = '';
        if (regPwdErr) regPwdErr.textContent = '';

        const email = String(regEmail ? regEmail.value : '').trim().toLowerCase();
        const prefix = String(regCountry ? regCountry.value : '+254');
        const fullPhone = normalizePhoneWithPrefix(regPhone ? regPhone.value : '', prefix);
        const password = String(regPassword ? regPassword.value : '');
        const selectedCatEl = authModal.querySelector('input[name="authCategory"]:checked');
        const category = selectedCatEl ? selectedCatEl.value : 'User';

        if (!email || email.length < 3) {
          if (regEmailErr) regEmailErr.textContent = 'Enter a valid email or admin identifier.';
          return;
        }
        if (fullPhone.replace(/\D/g, '').length < 8) {
          if (regPhoneErr) regPhoneErr.textContent = 'Enter a valid phone number.';
          return;
        }
        if (password.length < 8) {
          if (regPwdErr) regPwdErr.textContent = 'Password must be at least 8 characters.';
          return;
        }

        if (regSubmitBtn) {
          regSubmitBtn.disabled = true;
          regSubmitBtn.classList.add('is-loading');
        }

        try {
          // Check server-side whether credentials match authorized Admin account
          const adminCheck = await verifyAdminOnServer(email, password, fullPhone);
          if (adminCheck.ok) {
            showAuthAlert('Admin credentials recognized! Redirecting to Admin Dashboard...', false);
            window.location.href = adminCheck.data.redirect || 'admin.html';
            return;
          }

          if (email === 'admin.account.com') {
            showAuthAlert('Admin sign-up requires the authorized admin password and phone number.', true);
            return;
          }

          if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
            if (regEmailErr) regEmailErr.textContent = 'Please enter a valid email address.';
            return;
          }

          const regResp = await fetch('/api/register', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Requested-With': 'XMLHttpRequest'
            },
            body: JSON.stringify({ email, phone: fullPhone, password, category })
          });
          const regData = await regResp.json().catch(function () { return {}; });
          if (!regResp.ok) {
            showAuthAlert(regData.error || 'Could not complete registration.', true);
            return;
          }

          showAuthAlert('Account created successfully!', false);
          showSignedInProfile(email, category, fullPhone);
        } catch (err) {
          console.error('Registration error:', err);
          showAuthAlert('Unable to connect to authentication server.', true);
        } finally {
          if (regSubmitBtn) {
            regSubmitBtn.disabled = false;
            regSubmitBtn.classList.remove('is-loading');
          }
        }
      });
    }

    // Sign In Submit
    if (loginForm) {
      loginForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        clearAuthAlert();
        const email = String(loginEmail ? loginEmail.value : '').trim().toLowerCase();
        const phone = normalizePhoneWithPrefix(loginPhone ? loginPhone.value : '', '+254');
        const password = String(loginPassword ? loginPassword.value : '');

        if (!email || !password) {
          showAuthAlert('Please enter your email and password.', true);
          return;
        }

        if (loginSubmitBtn) {
          loginSubmitBtn.disabled = true;
          loginSubmitBtn.classList.add('is-loading');
        }

        try {
          const adminCheck = await verifyAdminOnServer(email, password, phone);
          if (adminCheck.ok) {
            showAuthAlert('Admin verified! Redirecting to Admin Dashboard...', false);
            window.location.href = adminCheck.data.redirect || 'admin.html';
            return;
          }
          showAuthAlert('For standard accounts, use "Continue with Google" below or create a new account.', true);
        } catch {
          showAuthAlert('Authentication failed. Please try again.', true);
        } finally {
          if (loginSubmitBtn) {
            loginSubmitBtn.disabled = false;
            loginSubmitBtn.classList.remove('is-loading');
          }
        }
      });
    }

    // Google Sign-In via Firebase Auth
    if (googleBtn) {
      googleBtn.addEventListener('click', async function () {
        clearAuthAlert();
        try {
          const fb = await import('/assets/js/firebase-client.js');
          const { auth, googleProvider, db } = await fb.initFirebase();
          const result = await fb.signInWithPopup(auth, googleProvider);
          const user = result.user;
          if (user) {
            try {
              await fb.setDoc(fb.doc(db, 'userAccounts', user.uid), {
                uid: user.uid,
                email: user.email || 'user@obitech-hub',
                phone: user.phoneNumber || '+254000000000',
                category: 'User',
                role: 'member',
                createdAt: fb.serverTimestamp()
              });
            } catch {
              // Ignore if profile already exists (immutable createdAt)
            }
            showAuthAlert('Signed in with Google!', false);
            showSignedInProfile(user.email, 'Google Member', user.phoneNumber || 'Not provided');
          }
        } catch (err) {
          console.error('Google Sign-In error:', err);
          showAuthAlert('Google Sign-In was cancelled or blocked.', true);
        }
      });
    }

    if (signOutBtn) {
      signOutBtn.addEventListener('click', async function () {
        try {
          const fb = await import('/assets/js/firebase-client.js');
          const { auth } = await fb.initFirebase();
          await fb.signOut(auth);
        } catch {
          // ignore
        }
        switchTab('register');
      });
    }
  });
})();
