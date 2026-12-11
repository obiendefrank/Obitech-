(function () {
  const COUNTRIES = [
    { name: 'Kenya', iso: 'KE', code: '+254' },
    { name: 'Nigeria', iso: 'NG', code: '+234' },
    { name: 'Uganda', iso: 'UG', code: '+256' },
    { name: 'Tanzania', iso: 'TZ', code: '+255' },
    { name: 'Rwanda', iso: 'RW', code: '+250' },
    { name: 'South Africa', iso: 'ZA', code: '+27' },
    { name: 'Ghana', iso: 'GH', code: '+233' },
    { name: 'Ethiopia', iso: 'ET', code: '+251' },
    { name: 'United States', iso: 'US', code: '+1' },
    { name: 'United Kingdom', iso: 'GB', code: '+44' },
    { name: 'Canada', iso: 'CA', code: '+1' },
    { name: 'India', iso: 'IN', code: '+91' },
    { name: 'Germany', iso: 'DE', code: '+49' },
    { name: 'France', iso: 'FR', code: '+33' },
    { name: 'Australia', iso: 'AU', code: '+61' },
    { name: 'UAE', iso: 'AE', code: '+971' },
    { name: 'Egypt', iso: 'EG', code: '+20' },
    { name: 'Morocco', iso: 'MA', code: '+212' },
    { name: 'Cameroon', iso: 'CM', code: '+237' },
    { name: 'Zambia', iso: 'ZM', code: '+260' },
    { name: 'Zimbabwe', iso: 'ZW', code: '+263' },
    { name: 'Botswana', iso: 'BW', code: '+267' },
    { name: 'Namibia', iso: 'NA', code: '+264' },
    { name: 'Senegal', iso: 'SN', code: '+221' },
    { name: 'Ivory Coast', iso: 'CI', code: '+225' },
    { name: 'Somalia', iso: 'SO', code: '+252' },
    { name: 'Sudan', iso: 'SD', code: '+249' },
    { name: 'South Sudan', iso: 'SS', code: '+211' },
    { name: 'DRC', iso: 'CD', code: '+243' },
    { name: 'Malawi', iso: 'MW', code: '+265' },
    { name: 'Mozambique', iso: 'MZ', code: '+258' },
    { name: 'Brazil', iso: 'BR', code: '+55' },
    { name: 'Mexico', iso: 'MX', code: '+52' },
    { name: 'Spain', iso: 'ES', code: '+34' },
    { name: 'Italy', iso: 'IT', code: '+39' },
    { name: 'Netherlands', iso: 'NL', code: '+31' },
    { name: 'Sweden', iso: 'SE', code: '+46' },
    { name: 'Norway', iso: 'NO', code: '+47' },
    { name: 'Switzerland', iso: 'CH', code: '+41' },
    { name: 'Poland', iso: 'PL', code: '+48' },
    { name: 'Turkey', iso: 'TR', code: '+90' },
    { name: 'Saudi Arabia', iso: 'SA', code: '+966' },
    { name: 'Qatar', iso: 'QA', code: '+974' },
    { name: 'Singapore', iso: 'SG', code: '+65' },
    { name: 'Malaysia', iso: 'MY', code: '+60' },
    { name: 'Indonesia', iso: 'ID', code: '+62' },
    { name: 'Philippines', iso: 'PH', code: '+63' },
    { name: 'Japan', iso: 'JP', code: '+81' },
    { name: 'South Korea', iso: 'KR', code: '+82' },
    { name: 'China', iso: 'CN', code: '+86' },
    { name: 'New Zealand', iso: 'NZ', code: '+64' },
    { name: 'Ireland', iso: 'IE', code: '+353' },
    { name: 'Portugal', iso: 'PT', code: '+351' },
    { name: 'Belgium', iso: 'BE', code: '+32' },
    { name: 'Austria', iso: 'AT', code: '+43' }
  ];

  const FALLBACK_DISPOSABLE = new Set([
    'mailinator.com',
    'tempmail.com',
    'temp-mail.org',
    '10minutemail.com',
    'guerrillamail.com',
    'yopmail.com',
    'trashmail.com',
    'throwawaymail.com',
    'fakeinbox.com',
    'dispostable.com',
    'getnada.com',
    'maildrop.cc',
    'mohmal.com'
  ]);

  document.addEventListener('DOMContentLoaded', function () {
    const form = document.getElementById('contact-form');
    if (!form) return;

    const guard = window.ObiFormGuard || null;
    if (guard) guard.registerFormMount(form);

    const emailInput = document.getElementById('contact-email');
    const countrySelect = document.getElementById('contact-country');
    const prefixBadge = document.getElementById('contact-prefix-badge');
    const phoneInput = document.getElementById('contact-phone');
    const messageInput = document.getElementById('contact-message');
    const charCounter = document.getElementById('contact-message-count');
    const submitBtn = document.getElementById('contact-submit-btn');
    const alertBox = document.getElementById('contact-form-alert');

    const emailErr = document.getElementById('contact-email-error');
    const phoneErr = document.getElementById('contact-phone-error');
    const msgErr = document.getElementById('contact-message-error');

    const modal = document.getElementById('contact-success-modal');
    const modalClose = document.getElementById('contact-modal-close');
    const modalOk = document.getElementById('contact-modal-ok');

    let syncBadge = function () {};
    if (countrySelect) {
      COUNTRIES.forEach(function (c, idx) {
        const opt = document.createElement('option');
        opt.value = c.code;
        opt.dataset.iso = c.iso;
        opt.textContent = c.name + ' (' + c.code + ')';
        if (idx === 0) opt.selected = true;
        countrySelect.appendChild(opt);
      });

      syncBadge = function () {
        const selected = countrySelect.options[countrySelect.selectedIndex];
        if (prefixBadge && selected) {
          prefixBadge.textContent = (selected.dataset.iso || 'KE') + ' ' + selected.value;
        }
      };
      countrySelect.addEventListener('change', syncBadge);
      syncBadge();
    }

    if (messageInput && charCounter) {
      messageInput.addEventListener('input', function () {
        charCounter.textContent = String(messageInput.value.length) + ' / 2000';
      });
    }

    function showAlert(msg, isError) {
      if (!alertBox) return;
      const span = alertBox.querySelector('.alert-text');
      if (span) span.textContent = msg;
      alertBox.classList.remove('is-error', 'is-success', 'is-visible');
      alertBox.classList.add('is-visible', isError ? 'is-error' : 'is-success');
    }

    function clearAlert() {
      if (!alertBox) return;
      alertBox.classList.remove('is-visible', 'is-error', 'is-success');
    }

    function openSuccessModal() {
      if (!modal) return;
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
    }

    function closeSuccessModal() {
      if (!modal) return;
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
    }

    if (modalClose) modalClose.addEventListener('click', closeSuccessModal);
    if (modalOk) modalOk.addEventListener('click', closeSuccessModal);
    if (modal) {
      modal.addEventListener('click', function (e) {
        if (e.target === modal) closeSuccessModal();
      });
    }

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      clearAlert();
      if (emailErr) emailErr.textContent = '';
      if (phoneErr) phoneErr.textContent = '';
      if (msgErr) msgErr.textContent = '';

      if (guard) {
        const botRes = guard.checkBotProtection(form, 600);
        if (!botRes.ok) {
          showAlert(botRes.reason || 'Submission blocked by security filter.', true);
          return;
        }
      } else {
        const hp = form.querySelector('input[name="website_hp"]');
        if (hp && hp.value.trim()) {
          showAlert('Submission blocked by security filter.', true);
          return;
        }
      }

      const email = String(emailInput ? emailInput.value : '').trim().toLowerCase();
      const countryCode = String(countrySelect ? countrySelect.value : '+254').trim();
      const rawPhone = String(phoneInput ? phoneInput.value : '').trim();
      const phoneDigits = rawPhone.replace(/\D/g, '');
      const message = String(messageInput ? messageInput.value : '').trim();

      let valid = true;
      const emailDomain = email.split('@')[1] || '';

      if (
        guard &&
        (typeof guard.detectAndReportPayload === 'function'
          ? guard.detectAndReportPayload('/homepage.html#contact-form', [email, rawPhone, message])
          : guard.hasHackingPayload(email) || guard.hasHackingPayload(rawPhone) || guard.hasHackingPayload(message))
      ) {
        showAlert('Unsupported characters or script patterns detected. Please revise your input.', true);
        return;
      }

      const emailValid = guard
        ? guard.isValidStandardEmail(email)
        : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && !FALLBACK_DISPOSABLE.has(emailDomain);

      if (!emailValid) {
        if (emailErr) {
          emailErr.textContent =
            (guard && guard.isDisposableEmail(email)) || FALLBACK_DISPOSABLE.has(emailDomain)
              ? 'Temporary or disposable email addresses are not allowed.'
              : 'Please enter a valid email address.';
        }
        valid = false;
      }

      const phoneValid = guard
        ? guard.isValidPhoneDigits(rawPhone, countryCode)
        : phoneDigits.length >= 7 && phoneDigits.length <= 15 && !/^(\d)\1{5,}$/.test(phoneDigits);

      if (!phoneValid) {
        if (phoneErr) phoneErr.textContent = 'Please enter a valid, real phone number.';
        valid = false;
      }

      if (message.length < 3 || message.length > 2000) {
        if (msgErr) msgErr.textContent = 'Please enter a message between 3 and 2000 characters.';
        valid = false;
      }

      if (!valid) {
        showAlert('Please correct the highlighted fields before submitting.', true);
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.classList.add('is-loading');
      }

      try {
        const fb = await import('/assets/js/firebase-client.js');
        const fullPhone = rawPhone.startsWith('+') ? rawPhone : countryCode + phoneDigits;

        await fb.saveContactMessage('msg', {
          email: email.slice(0, 150),
          countryCode: countryCode.slice(0, 16),
          phone: fullPhone.slice(0, 30),
          message: message.slice(0, 2000)
        });

        form.reset();
        syncBadge();
        if (charCounter) charCounter.textContent = '0 / 2000';
        showAlert('THANK YOU FOR SUBMITTING YOUR MESSAGE, OUR TEAM WILL REACH TO YOU SOON', false);
        openSuccessModal();
      } catch (err) {
        console.error('Contact submission failed:', err);
        showAlert('Unable to submit right now. Please try again shortly.', true);
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.classList.remove('is-loading');
        }
      }
    });
  });
})();
