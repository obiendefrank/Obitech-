(function () {
  const MAX_PARTICLES = 28;
  const COLORS = [
    'radial-gradient(circle, #ff7eb3 0%, #ff758c 100%)',
    'radial-gradient(circle, #ffc3a0 0%, #ffafbd 100%)',
    'radial-gradient(circle, #ffffff 0%, #fbc2eb 100%)'
  ];

  document.querySelectorAll('.btn-siri').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const url = btn.getAttribute('data-href');
      if (!url) return;
      if (!/^https?:\/\//i.test(url)) {
        window.location.href = url;
      } else {
        window.open(url, '_blank', 'noopener,noreferrer');
      }
    });
  });

  const container = document.getElementById('particles-container');
  if (!container) return;

  function spawnParticle() {
    if (document.hidden || container.childElementCount >= MAX_PARTICLES) return;
    const petal = document.createElement('div');
    petal.className = 'kimondo';

    const size = Math.random() * 10 + 5;
    const duration = Math.random() * 5 + 4;
    const delay = Math.random() * 1.5;

    petal.style.width = size.toFixed(1) + 'px';
    petal.style.height = size.toFixed(1) + 'px';
    petal.style.left = (Math.random() * 100).toFixed(2) + '%';
    petal.style.background = COLORS[Math.floor(Math.random() * COLORS.length)];
    petal.style.animation = 'kudondokaMaua ' + duration.toFixed(2) + 's linear ' + delay.toFixed(2) + 's forwards';

    container.appendChild(petal);

    setTimeout(function () {
      petal.remove();
    }, Math.ceil((duration + delay + 0.2) * 1000));
  }

  setInterval(spawnParticle, 280);
})();
