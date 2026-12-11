(function (global) {
  const DISPOSABLE_DOMAINS = new Set([
    'mailinator.com',
    'mailinator.net',
    'tempmail.com',
    'temp-mail.org',
    'temp-mail.io',
    'tempmailo.com',
    '10minutemail.com',
    '10minutemail.net',
    'guerrillamail.com',
    'guerrillamail.org',
    'guerrillamail.net',
    'sharklasers.com',
    'grr.la',
    'yopmail.com',
    'yopmail.fr',
    'yopmail.net',
    'trashmail.com',
    'trashmail.net',
    'trash-mail.com',
    'throwawaymail.com',
    'fakeinbox.com',
    'fakemail.net',
    'dispostable.com',
    'getnada.com',
    'nada.email',
    'maildrop.cc',
    'mohmal.com',
    'mintemail.com',
    'spam4.me',
    'burnermail.io',
    'mailnesia.com',
    'emailondeck.com',
    'tempail.com',
    'tmpmail.org',
    'tmpmail.net',
    'moakt.com',
    'dropmail.me',
    'crazymailing.com',
    'harakirimail.com',
    'inboxbear.com',
    'mailcatch.com',
    'spamgourmet.com',
    '33mail.com',
    'anonaddy.com',
    'simplelogin.com',
    'generator.email',
    'emailfake.com',
    'inboxes.com',
    'mailpoof.com',
    'tempr.email',
    'discard.email',
    'mytemp.email',
    'tmailor.com',
    'incognitomail.org',
    'example.com',
    'example.org',
    'example.net',
    'test.com',
    'fake.com',
    'invalid.com'
  ]);

  const HACKING_PATTERN =
    /<\s*\/?\s*(script|iframe|object|embed|svg|style|link|meta|img|form|base)\b|javascript\s*:|vbscript\s*:|data\s*:\s*text\/html|\bon(?:error|load|click|mouseover|mouseenter|focus|blur|submit|input|change|keydown)\s*=|document\.cookie|document\.write|window\.location|\beval\s*\(|\bFunction\s*\(|{{\s*.*?\s*}}|\$\{\s*.*?\s*\}|\bunion\s+(?:all\s+)?select\b|\bdrop\s+table\b|;\s*--\s*$/i;

  const FAKE_SEQUENCES = [
    '0123456',
    '1234567',
    '2345678',
    '3456789',
    '9876543',
    '8765432',
    '7654321',
    '6543210',
    '0000000',
    '1111111',
    '2222222',
    '3333333',
    '4444444',
    '5555555',
    '6666666',
    '7777777',
    '8888888',
    '9999999',
    '5550100',
    '5550199'
  ];

  const mountTimes = new WeakMap();
  const lastSubmitTimes = new WeakMap();

  function hasHackingPayload(value) {
    return HACKING_PATTERN.test(String(value || ''));
  }

  function isDisposableEmail(email) {
    const clean = String(email || '').trim().toLowerCase();
    const parts = clean.split('@');
    if (parts.length !== 2) return false;
    const domain = parts[1];
    if (DISPOSABLE_DOMAINS.has(domain)) return true;
    for (const bad of DISPOSABLE_DOMAINS) {
      if (domain.endsWith('.' + bad)) return true;
    }
    return false;
  }

  function isValidStandardEmail(email) {
    const clean = String(email || '').trim().toLowerCase();
    if (clean.length < 5 || clean.length > 150) return false;
    if (hasHackingPayload(clean)) return false;
    if (!/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(clean)) {
      return false;
    }
    const local = clean.split('@')[0];
    if (local.startsWith('.') || local.endsWith('.') || local.includes('..')) {
      return false;
    }
    return !isDisposableEmail(clean);
  }

  function isValidPhoneDigits(rawPhone, countryCode) {
    const raw = String(rawPhone || '').trim();
    if (hasHackingPayload(raw)) return false;
    const digits = raw.replace(/\D/g, '');
    const codeDigits = String(countryCode || '').replace(/\D/g, '');
    const national =
      codeDigits && digits.startsWith(codeDigits) && digits.length > codeDigits.length
        ? digits.slice(codeDigits.length)
        : digits;

    if (digits.length < 7 || digits.length > 15) return false;
    if (national.length < 6) return false;
    if (/^(\d)\1{5,}$/.test(digits) || /^(\d)\1{5,}$/.test(national)) return false;
    for (const seq of FAKE_SEQUENCES) {
      if (digits.includes(seq) || national.includes(seq)) return false;
    }
    return true;
  }

  function reportTrap(target, trigger, detail) {
    try {
      fetch('/api/security/trap', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        },
        credentials: 'same-origin',
        keepalive: true,
        body: JSON.stringify({
          target: String(target || window.location.pathname).slice(0, 200),
          trigger: trigger === 'exploit_payload' ? 'exploit_payload' : 'honeypot_field',
          detail: String(detail || '').slice(0, 260)
        })
      }).catch(function () {});
    } catch {
      // Ignore network errors on trap reporting
    }
  }

  function detectAndReportPayload(target, values) {
    const list = Array.isArray(values) ? values : [values];
    for (let i = 0; i < list.length; i += 1) {
      if (hasHackingPayload(list[i])) {
        reportTrap(target, 'exploit_payload', 'Script or injection payload attempted in form field');
        return true;
      }
    }
    return false;
  }

  function registerFormMount(formEl) {
    if (!formEl) return;
    if (!mountTimes.has(formEl)) {
      mountTimes.set(formEl, Date.now());
    }
  }

  function checkBotProtection(formEl, minElapsedMs) {
    if (!formEl) return { ok: true };
    const hp = formEl.querySelector('input[name="website_hp"]');
    if (hp && String(hp.value || '').trim().length > 0) {
      const target = window.location.pathname + '#' + (formEl.id || 'form');
      reportTrap(target, 'honeypot_field', 'Hidden website_hp honeypot field filled');
      return { ok: false, reason: 'Automated submission blocked.' };
    }
    const mountedAt = mountTimes.get(formEl) || 0;
    const minMs = typeof minElapsedMs === 'number' ? minElapsedMs : 600;
    if (mountedAt && Date.now() - mountedAt < minMs) {
      return { ok: false, reason: 'Please take a moment before submitting the form.' };
    }
    const prevSubmit = lastSubmitTimes.get(formEl) || 0;
    if (prevSubmit && Date.now() - prevSubmit < 2500) {
      return { ok: false, reason: 'Please wait a few seconds before submitting again.' };
    }
    lastSubmitTimes.set(formEl, Date.now());
    return { ok: true };
  }

  global.ObiFormGuard = Object.freeze({
    hasHackingPayload,
    detectAndReportPayload,
    reportTrap,
    isDisposableEmail,
    isValidStandardEmail,
    isValidPhoneDigits,
    registerFormMount,
    checkBotProtection
  });
})(window);
