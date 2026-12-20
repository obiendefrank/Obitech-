(function () {
  const SERVICES = {
    'digital-skills': {
      category: 'Digital Skills',
      title: 'Online & Physical Classes',
      costLabel: 'Service Cost · Per Skill',
      costValue: '$65',
      deliveryBadge: 'Weekly · Online & In-Person',
      image: 'assets/images/digital_skills_training_1796675144504.jpg',
      imageAlt: 'Online and physical digital skills training workshop',
      summary: 'Practical training in computer literacy, online safety, productivity tools, remote online jobs, and modern technological skills.',
      description: 'Our Digital Skills program offers both online sessions (via Google Meet on Android or Zoom on Windows) and physical hands-on classes at our Nakuru and Mombasa branches. Learners build real fluency in office productivity suites, digital hygiene, freelance remote-work tools, and foundational software workflows backed by our 30-day satisfaction guarantee.',
      highlights: [
        'Hands-on practical assignments & live instructor guidance',
        'Available both online (Google Meet / Zoom) and at Nakuru & Mombasa branches',
        'Covers productivity tools, online safety, and remote digital job readiness',
        'Verified completion certificate eligible upon assessment'
      ]
    },
    'digital-forensics': {
      category: 'Digital Forensics & Cyber Crime Investigation',
      title: 'Forensics & Investigation',
      costLabel: 'Service Cost',
      costValue: '$150',
      deliveryBadge: 'Confidential Lab',
      image: 'assets/images/digital_forensics_lab_1796675144404.jpg',
      imageAlt: 'Digital forensics and cybercrime evidence investigation lab',
      summary: 'Professional recovery and forensic analysis of digital evidence from mobile phones, laptops, storage media, and organizational systems.',
      description: 'OBITECH-HUB assists individuals, businesses, and institutions in preserving, recovering, and analyzing digital evidence from smartphones, Windows computers, and network logs. Every investigation follows strict chain-of-custody acquisition procedures and produces clear, court-ready forensic findings.',
      highlights: [
        'Forensic imaging & deleted-data recovery for phones and computers',
        'Strict chain-of-custody documentation and timeline reconstruction',
        'Fraud, cybercrime, and unauthorized access log analysis',
        'Detailed technical and executive investigation report'
      ]
    },
    'cybersecurity-audit': {
      category: 'Cybersecurity Audit & Vulnerability Assessment',
      title: 'Hire Our Cybersecurity Team',
      costLabel: 'Service Cost · Team Assessment',
      costValue: '$500',
      deliveryBadge: 'Full System Audit',
      image: 'assets/images/cybersecurity_audit_team_1796675144933.jpg',
      imageAlt: 'Cybersecurity audit and vulnerability assessment team',
      summary: 'Our specialist team identifies, prioritizes, and helps remediate security weaknesses across your infrastructure before attackers exploit them.',
      description: 'Designed for SMEs, NGOs, schools, and growing enterprises, our cybersecurity audit evaluates your networks, web applications, cloud permissions, and staff configurations. You receive a prioritized vulnerability matrix and hands-on patching guidance from our specialists.',
      highlights: [
        'Comprehensive network, web app, and configuration weakness scanning',
        'Risk-ranked remediation roadmap tailored to your engineering stack',
        'Credential, access-control, and firewall posture review',
        'Post-fix verification re-scan included'
      ]
    },
    'career-mentorship': {
      category: 'Career Mentorship in Tech & Cybersecurity',
      title: 'Career Mentorship',
      costLabel: 'Service Cost',
      costValue: '$25',
      deliveryBadge: '1-on-1 Guidance',
      image: 'assets/images/tech_career_mentorship_1796675144769.jpg',
      imageAlt: 'Tech and cybersecurity career mentorship session',
      summary: 'Structured guidance, certification preparation, portfolio reviews, and hands-on mentorship for aspiring tech and security professionals.',
      description: 'Whether you are transitioning into ethical hacking, digital forensics, software engineering, or UI/UX design, our mentors map out a concrete 90-day learning path, review your GitHub/Vercel projects, and prepare you for interviews and industry certifications.',
      highlights: [
        'Personalized cybersecurity or software engineering career roadmap',
        'Portfolio, CV, and live Git/Vercel project review',
        'Certification preparation strategy and lab practice tips',
        'Direct Q&A with practicing OBITECH-HUB specialists'
      ]
    },
    'ethical-hacking': {
      category: 'Ethical Hacking & Penetration Testing',
      title: 'Hire Our Best Team',
      costLabel: 'Service Cost · Engagement Fee',
      costValue: '$550',
      deliveryBadge: 'Authorized Red Team',
      image: 'assets/images/ethical_hacking_pentest_1796675145574.jpg',
      imageAlt: 'Ethical hacking and penetration testing workstation',
      summary: 'Authorized adversary simulation testing your networks, APIs, and applications like an ethical hacker to harden real-world defenses.',
      description: 'Our ethical hacking team conducts controlled, authorized penetration tests against your web applications, APIs, internal networks, and authentication flows. Instead of automated noise alone, we validate exploitability and show your team exactly how to close every attack path.',
      highlights: [
        'Manual & automated OWASP Web, API, and network penetration testing',
        'Authentication, privilege escalation, and business-logic checks',
        'Proof-of-concept findings with clear developer remediation steps',
        'Executive risk summary plus re-test validation after fixes'
      ]
    },
    'awareness-training': {
      category: 'Cybersecurity Awareness Training',
      title: 'Awareness & Training',
      costLabel: 'Service Cost · Training Fee',
      costValue: '$55',
      deliveryBadge: 'Teams & Schools',
      image: 'assets/images/cybersecurity_awareness_training_1796675145841.jpg',
      imageAlt: 'Cybersecurity awareness and phishing prevention seminar',
      summary: 'Interactive workshops equipping staff, students, NGOs, and industries to recognize phishing, social engineering, scams, and online threats.',
      description: 'Human error is the leading entry point in cyber incidents. Our interactive awareness workshops train employees, educators, and students to spot fraudulent emails, SMS/WhatsApp scams, weak passwords, and unsafe downloads using practical real-world drills.',
      highlights: [
        'Tailored workshops for organizations, schools, industries, and NGOs',
        'Practical phishing, scam, and social engineering recognition drills',
        'Password hygiene, MFA adoption, and safe remote-work habits',
        'Available virtually nationwide or on-site in Kenya'
      ]
    },
    'parental-control': {
      category: 'Parental Control & Social Media Safety Solutions',
      title: 'Control & Safety',
      costLabel: 'Service Cost',
      costValue: '$100',
      deliveryBadge: 'Family Protection',
      image: 'assets/images/parental_control_safety.svg',
      imageAlt: 'Parental control and social media safety protection solutions',
      summary: 'Dedicated setup and advisory protecting children and families from online abuse, harmful content, cyberbullying, and unsafe social media exposure.',
      description: 'We help parents, guardians, and schools configure reliable device-level parental controls, DNS content filtering, screen-time boundaries, and private social media safety settings so children can learn online safely without intrusive friction.',
      highlights: [
        'Device & home router DNS filtering setup for Android, iOS, and Windows',
        'Social media privacy hardening and safe account configuration',
        'Parent & youth orientation on preventing online grooming and scams',
        'Ongoing support for family safety adjustments'
      ]
    },
    'it-consultancy': {
      category: 'IT Consultancy & System Security Hardening',
      title: 'IT & Security',
      costLabel: 'Service Cost',
      costValue: '$400',
      deliveryBadge: 'Architecture & Hardening',
      image: 'assets/images/it_security_hardening.svg',
      imageAlt: 'IT consultancy and system security hardening architecture',
      summary: 'Expert advisory, secure infrastructure setup, and system hardening for business networks, servers, endpoints, and websites.',
      description: 'Our IT consultancy team partners with growing businesses to design resilient network segmentation, enforce least-privilege access, configure automated backups, and harden servers and workstations against ransomware and misconfigurations.',
      highlights: [
        'End-to-end IT architecture advisory & secure network setup',
        'Server, endpoint, firewall, and cloud configuration hardening',
        'Encrypted backup strategy and disaster-recovery readiness',
        'Documentation and handover training for your internal IT staff'
      ]
    },
    'web-security': {
      category: 'Website & System Security Services',
      title: 'Web and Security',
      costLabel: 'Service Cost',
      costValue: '$400',
      deliveryBadge: 'Build, Clean & Protect',
      image: 'assets/images/web_security_services.svg',
      imageAlt: 'Website and system security malware removal and WAF protection',
      summary: 'Secure website and software engineering, emergency malware removal, vulnerability patching, and continuous web protection.',
      description: 'Whether you need a brand-new security-hardened website, recovery from a website hack/defacement, or ongoing Web Application Firewall (WAF) protection, our engineering and security specialists keep your online presence fast, clean, and protected.',
      highlights: [
        'Secure website & web application development with clean code standards',
        'Rapid malware cleanup, backdoor removal, and blacklist recovery',
        'HTTPS/TLS, security headers, WAF, and uptime monitoring setup',
        'Ongoing maintenance and security update protection'
      ]
    },
    'cpent-red-team': {
      category: 'Ad Penetration Testing & Red Team Assessment',
      title: 'CPENT & Red Team Assessment',
      costLabel: 'Service Fee',
      costValue: '$1500',
      deliveryBadge: 'Full-Scope Red Team',
      image: 'assets/images/ethical_hacking_pentest_1796675145574.jpg',
      imageAlt: 'CPENT and Red Team Assessment',
      summary: 'As a team we simulate real, full-scale cyber attacks on a whole organization networks, apps, staff and systems to test all defenses.',
      description: 'Our certified penetration testing and red team specialists execute full-scope adversary emulation covering external perimeters, internal active directory, web APIs, and social engineering resilience—delivering executive risk metrics and concrete engineering remediation.',
      highlights: [
        'Full-scope network, web application, API, and internal red-team simulation',
        'Privilege escalation, lateral movement, and detection readiness validation',
        'Actionable proof-of-concept remediation walkthrough with your engineers',
        'Follow-up verification testing upon patch completion'
      ],
      isHomepageFeatured: true
    },
    'expert-witness': {
      category: 'Digital Forensics Investigation & Expert Witness',
      title: 'Investigation & Expert Witness',
      costLabel: 'Service Fee',
      costValue: '$2000',
      deliveryBadge: 'Court-Ready Forensics',
      image: 'assets/images/digital_forensics_lab_1796675144404.jpg',
      imageAlt: 'Digital Forensics Investigation and Expert Witness',
      summary: 'We do deep forensic recovery, analysis and court-ready evidence reporting for cybercrime, fraud or data theft cases.',
      description: 'OBITECH-HUB forensic investigators conduct deep acquisition, deleted-artifact recovery, malware & fraud tracing, and chain-of-custody documentation suitable for legal proceedings, corporate disputes, and regulatory investigations.',
      highlights: [
        'Forensic imaging & deep artifact recovery across mobile and desktop devices',
        'Strict chain-of-custody preservation and cryptographic integrity logs',
        'Cybercrime, financial fraud, and insider data-theft timeline reconstruction',
        'Court-ready expert witness report and specialist testimony support'
      ],
      isHomepageFeatured: true
    },
    'soc-architecture': {
      category: 'SOC Setup & Security Architecture Design',
      title: 'SOC & Architecture Design',
      costLabel: 'Service Cost',
      costValue: '$1000',
      deliveryBadge: 'Enterprise Architecture',
      image: 'assets/images/cybersecurity_audit_team_1796675144933.jpg',
      imageAlt: 'SOC Setup and Security Architecture Design',
      summary: 'We help organizations and companies build a complete enterprise security system from scratch.',
      description: 'We architect and deploy Security Operations Center (SOC) telemetry, centralized SIEM alerting, zero-trust network segmentation, and defensive playbooks tailored to protect growing enterprises continuously.',
      highlights: [
        'End-to-end enterprise security architecture and zero-trust segmentation',
        'SIEM log aggregation, intrusion detection rules, and alert triage workflows',
        'Endpoint protection, identity hardening, and backup resilience planning',
        'Operational runbooks and training for internal security staff'
      ],
      isHomepageFeatured: true
    },
    'incident-response': {
      category: 'Incident Response & Ransomware Recovery',
      title: 'Incident Response & Recovery',
      costLabel: 'Service Cost',
      costValue: '$1000',
      deliveryBadge: '24/7 Emergency Response',
      image: 'assets/images/it_security_hardening.svg',
      imageAlt: 'Incident Response and Ransomware Recovery',
      summary: 'TripleC limited (cyber crew chaos) is our emergency response team to contain a major breach, remove hackers, recover systems and prevent future attacks.',
      description: 'When an active breach, ransomware infection, or account takeover strikes, our rapid incident response team isolates compromised hosts, eradicates attacker persistence, restores clean systems, and hardens your environment against repeat intrusion.',
      highlights: [
        'Rapid containment of active breaches, ransomware, and compromised servers',
        'Threat hunting, backdoor eradication, and credential rotation guidance',
        'Clean system recovery and root-cause forensic summary',
        'Post-incident perimeter and endpoint security hardening'
      ],
      isHomepageFeatured: true
    }
  };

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

  const FALLBACK_DISPOSABLE = new Set([
    'mailinator.com',
    'tempmail.com',
    'temp-mail.org',
    '10minutemail.com',
    'guerrillamail.com',
    'yopmail.com',
    'trashmail.com',
    'throwawaymail.com',
    'fakeinbox.com'
  ]);

  document.addEventListener('DOMContentLoaded', async function () {
    const params = new URLSearchParams(window.location.search);
    const key = String(params.get('service') || '').trim();

    let activeServices = Object.assign({}, SERVICES);
    let deletedIds = new Set();

    try {
      const resp = await fetch('/api/hub-data', { cache: 'no-store' });
      if (resp.ok) {
        const data = await resp.json();
        if (Array.isArray(data.deletedServiceIds)) {
          deletedIds = new Set(data.deletedServiceIds);
          deletedIds.forEach(function (delId) {
            delete activeServices[delId];
          });
        }
        if (Array.isArray(data.services)) {
          const merged = {};
          Object.keys(SERVICES).forEach(function (id) {
            if (SERVICES[id] && SERVICES[id].isHomepageFeatured && !deletedIds.has(id)) {
              merged[id] = SERVICES[id];
            }
          });
          data.services.forEach(function (srv) {
            if (srv && srv.id && !deletedIds.has(srv.id)) {
              merged[srv.id] = srv;
            }
          });
          activeServices = merged;
        }
      }
    } catch {
      // Fall back to static catalog if offline
    }

    try {
      const fb = await import('/assets/js/firebase-client.js');
      const { db } = await fb.initFirebase();
      const snap = await fb.getDocs(
        fb.query(fb.collection(db, 'services'), fb.orderBy('createdAt', 'desc'), fb.limit(50))
      );
      snap.forEach(function (docSnap) {
        const srv = docSnap.data();
        if (srv && docSnap.id && !deletedIds.has(docSnap.id)) {
          activeServices[docSnap.id] = Object.assign({ id: docSnap.id, fromFirestore: true }, srv);
        }
      });
    } catch {
      // Firestore optional when offline or empty
    }

    const activeKeys = Object.keys(activeServices);
    const isExplicitlyDeleted = Boolean(key && (deletedIds.has(key) || !activeServices[key]));
    let service = null;

    if (key && activeServices[key]) {
      service = activeServices[key];
    } else if (!key && activeKeys.length) {
      service = activeServices[activeKeys[0]];
    } else if (isExplicitlyDeleted) {
      service = {
        category: 'Service Removed',
        title: 'Service No Longer Available',
        costLabel: 'Status',
        costValue: 'Unavailable',
        image: 'assets/images/web_security_services.svg',
        imageAlt: 'Service unavailable',
        summary: 'This service has been permanently removed from our active catalog.',
        description: 'Please return to the Services list to explore our currently active training and cybersecurity services.',
        highlights: ['Browse all active services on the Services page'],
        isUnavailable: true
      };
    } else {
      service = SERVICES['digital-skills'];
    }

    const heroSub = document.getElementById('service-hero-subtitle');
    const heroTitle = document.getElementById('service-hero-title');
    const priceBadge = document.getElementById('service-price-badge');
    const costLabelEl = document.getElementById('service-cost-label');
    const costValueEl = document.getElementById('service-cost-value');
    const detailImg = document.getElementById('service-detail-img');
    const detailTitle = document.getElementById('service-detail-title');
    const detailSummary = document.getElementById('service-detail-summary');
    const detailDesc = document.getElementById('service-detail-description');
    const highlightsList = document.getElementById('service-highlights-list');
    const requestBtn = document.getElementById('request-service-btn');

    if (heroSub) heroSub.textContent = service.category;
    if (heroTitle) heroTitle.textContent = service.title;
    if (priceBadge) priceBadge.textContent = service.category;
    if (costLabelEl) costLabelEl.textContent = service.costLabel;
    if (costValueEl) costValueEl.textContent = service.costValue;
    if (detailImg) {
      detailImg.src = service.image;
      detailImg.alt = service.imageAlt || service.title;
    }
    if (detailTitle) detailTitle.textContent = service.title;
    if (detailSummary) detailSummary.textContent = service.summary;
    if (detailDesc) detailDesc.textContent = service.description;

    if (requestBtn && service.isUnavailable) {
      requestBtn.style.display = 'none';
    }

    if (highlightsList) {
      highlightsList.textContent = '';
      (Array.isArray(service.highlights) ? service.highlights : []).forEach(function (item) {
        const li = document.createElement('li');
        li.textContent = item;
        highlightsList.appendChild(li);
      });
    }

    document.title = service.title + ' | ObiTech-Hub';

    // Modal elements for Request Service
    const modal = document.getElementById('service-request-modal');
    const modalClose = document.getElementById('service-req-close');
    const modalTitle = document.getElementById('service-req-modal-title');
    const selectedLabel = document.getElementById('service-req-selected-name');
    const reqForm = document.getElementById('service-req-form');
    const reqSuccessBox = document.getElementById('service-req-success');
    const reqDoneBtn = document.getElementById('service-req-done');
    const reqAlert = document.getElementById('service-req-alert');

    const reqEmail = document.getElementById('service-req-email');
    const reqCountry = document.getElementById('service-req-country');
    const reqPrefixBadge = document.getElementById('service-req-prefix-badge');
    const reqPhone = document.getElementById('service-req-phone');
    const reqNotes = document.getElementById('service-req-notes');
    const reqSubmitBtn = document.getElementById('service-req-submit-btn');

    const guard = window.ObiFormGuard || null;
    if (guard && reqForm) guard.registerFormMount(reqForm);

    let syncBadge = function () {};
    if (reqCountry) {
      COUNTRIES.forEach(function (c, idx) {
        const opt = document.createElement('option');
        opt.value = c.code;
        opt.dataset.iso = c.iso;
        opt.textContent = c.name + ' (' + c.code + ')';
        if (idx === 0) opt.selected = true;
        reqCountry.appendChild(opt);
      });
      syncBadge = function () {
        const sel = reqCountry.options[reqCountry.selectedIndex];
        if (reqPrefixBadge && sel) {
          reqPrefixBadge.textContent = (sel.dataset.iso || 'KE') + ' ' + sel.value;
        }
      };
      reqCountry.addEventListener('change', syncBadge);
      syncBadge();
    }

    function showReqAlert(msg, isError) {
      if (!reqAlert) return;
      const span = reqAlert.querySelector('.alert-text');
      if (span) span.textContent = msg;
      reqAlert.classList.remove('is-error', 'is-success', 'is-visible');
      reqAlert.classList.add('is-visible', isError ? 'is-error' : 'is-success');
    }

    function openRequestModal() {
      if (!modal) return;
      if (modalTitle) modalTitle.textContent = 'Request: ' + service.category;
      if (selectedLabel) {
        selectedLabel.textContent = service.category + ' — ' + service.title + ' (' + service.costValue + ')';
      }
      if (reqForm) reqForm.style.display = 'block';
      if (reqSuccessBox) reqSuccessBox.style.display = 'none';
      if (reqAlert) reqAlert.classList.remove('is-visible');
      if (reqNotes && !reqNotes.value.trim()) {
        reqNotes.value =
          'I would like to request "' +
          service.category +
          ' (' +
          service.title +
          ')" listed at ' +
          service.costValue +
          '. Please contact me with onboarding details.';
      }
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
    }

    function closeRequestModal() {
      if (!modal) return;
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
    }

    if (requestBtn) requestBtn.addEventListener('click', openRequestModal);
    if (modalClose) modalClose.addEventListener('click', closeRequestModal);
    if (reqDoneBtn) reqDoneBtn.addEventListener('click', closeRequestModal);
    if (modal) {
      modal.addEventListener('click', function (e) {
        if (e.target === modal) closeRequestModal();
      });
    }

    if (reqForm) {
      reqForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (reqAlert) reqAlert.classList.remove('is-visible');

        if (guard) {
          const botRes = guard.checkBotProtection(reqForm, 600);
          if (!botRes.ok) {
            showReqAlert(botRes.reason || 'Submission blocked by security filter.', true);
            return;
          }
        } else {
          const hp = reqForm.querySelector('input[name="website_hp"]');
          if (hp && hp.value.trim()) {
            showReqAlert('Submission blocked by security filter.', true);
            return;
          }
        }

        const email = String(reqEmail ? reqEmail.value : '').trim().toLowerCase();
        const countryCode = String(reqCountry ? reqCountry.value : '+254').trim();
        const rawPhone = String(reqPhone ? reqPhone.value : '').trim();
        const phoneDigits = rawPhone.replace(/\D/g, '');
        const notes = String(reqNotes ? reqNotes.value : '').trim();

        if (
          guard &&
          (typeof guard.detectAndReportPayload === 'function'
            ? guard.detectAndReportPayload('/Event-details.html#service-req-form', [email, rawPhone, notes])
            : guard.hasHackingPayload(email) || guard.hasHackingPayload(rawPhone) || guard.hasHackingPayload(notes))
        ) {
          showReqAlert('Unsupported script or markup characters detected.', true);
          return;
        }

        const emailDomain = email.split('@')[1] || '';
        const emailValid = guard
          ? guard.isValidStandardEmail(email)
          : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && !FALLBACK_DISPOSABLE.has(emailDomain);
        if (!emailValid) {
          showReqAlert('Please enter a valid non-temporary email address.', true);
          return;
        }

        const phoneValid = guard
          ? guard.isValidPhoneDigits(rawPhone, countryCode)
          : phoneDigits.length >= 7 && phoneDigits.length <= 15 && !/^(\d)\1{5,}$/.test(phoneDigits);
        if (!phoneValid) {
          showReqAlert('Please enter a valid, real phone number.', true);
          return;
        }

        if (notes.length < 3) {
          showReqAlert('Please enter brief details about your service request.', true);
          return;
        }

        if (reqSubmitBtn) {
          reqSubmitBtn.disabled = true;
          reqSubmitBtn.classList.add('is-loading');
        }

        try {
          const fb = await import('/assets/js/firebase-client.js');
          const fullPhone = rawPhone.startsWith('+') ? rawPhone : countryCode + phoneDigits;
          const formattedMessage = ('[Service Request: ' + service.category + ' - ' + service.costValue + '] ' + notes).slice(0, 2000);

          await fb.saveContactMessage('srv', {
            email: email.slice(0, 150),
            countryCode: countryCode.slice(0, 16),
            phone: fullPhone.slice(0, 30),
            message: formattedMessage
          });

          reqForm.reset();
          syncBadge();
          reqForm.style.display = 'none';
          if (reqSuccessBox) reqSuccessBox.style.display = 'block';
        } catch (err) {
          console.error('Service request submission error:', err);
          showReqAlert('Unable to send request right now. Please try again shortly.', true);
        } finally {
          if (reqSubmitBtn) {
            reqSubmitBtn.disabled = false;
            reqSubmitBtn.classList.remove('is-loading');
          }
        }
      });
    }
  });
})();
