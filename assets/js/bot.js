var Tawk_API = window.Tawk_API || window.TawkAPI || {};
var TawkAPI = Tawk_API;
var Tawk_LoadStart = new Date();

(function () {
  if (!window.__obiTawkXhrPatched && typeof window.XMLHttpRequest === 'function') {
    window.__obiTawkXhrPatched = true;
    var origOpen = window.XMLHttpRequest.prototype.open;
    var origSend = window.XMLHttpRequest.prototype.send;

    window.XMLHttpRequest.prototype.open = function (method, url) {
      this.__isTawkAudioXhr =
        typeof url === 'string' && /embed\.tawk\.to\/.*\/assets\/audio\//i.test(url);
      return origOpen.apply(this, arguments);
    };

    window.XMLHttpRequest.prototype.send = function () {
      if (this.__isTawkAudioXhr) {
        if (typeof this.onerror === 'function') {
          var origOnError = this.onerror;
          this.onerror = function () {
            try {
              return origOnError.apply(this, arguments);
            } catch (_err) {
              return undefined;
            }
          };
        }
        if (typeof this.onload === 'function') {
          var origOnLoad = this.onload;
          this.onload = function () {
            if (this.status && this.status >= 400) return undefined;
            try {
              return origOnLoad.apply(this, arguments);
            } catch (_err) {
              return undefined;
            }
          };
        }
      }
      return origSend.apply(this, arguments);
    };

    window.addEventListener(
      'error',
      function (ev) {
        var msg = String((ev && ev.message) || '');
        var src = String((ev && ev.filename) || '');
        if (
          (msg.indexOf('BufferLoader') !== -1 || src.indexOf('embed.tawk.to') !== -1) &&
          typeof ev.preventDefault === 'function'
        ) {
          ev.preventDefault();
        }
      },
      true
    );
  }

  var s1 = document.createElement('script');
  var s0 = document.getElementsByTagName('script')[0];
  s1.async = true;
  s1.src = 'https://embed.tawk.to/6a77c0d6c010c21d4b63235a/1jvhsihq8';
  s1.charset = 'UTF-8';
  s1.setAttribute('crossorigin', '*');
  s1.onerror = function () {
    // Ignore third-party chat widget unavailability
  };
  if (s0 && s0.parentNode) {
    s0.parentNode.insertBefore(s1, s0);
  } else if (document.head) {
    document.head.appendChild(s1);
  }
})();

