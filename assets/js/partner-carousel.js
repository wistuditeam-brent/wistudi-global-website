(() => {
  const track = document.getElementById('partner-ecosystem-track');
  const carousel = track?.closest('.partner-ecosystem-carousel');
  const previous = carousel?.querySelector('[data-partners-prev]');
  const next = carousel?.querySelector('[data-partners-next]');
  const status = carousel?.querySelector('.partner-ecosystem-status');
  if (!track || !previous || !next) return;

  const cards = [...track.querySelectorAll('.partner-ecosystem-card')];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function update() {
    const maximum = Math.max(0, track.scrollWidth - track.clientWidth);
    previous.disabled = track.scrollLeft <= 2;
    next.disabled = track.scrollLeft >= maximum - 2;
  }

  function advance(direction) {
    const step = cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : track.clientWidth;
    track.scrollBy({ left: direction * step, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    if (status) status.textContent = direction > 0 ? 'Showing next partner' : 'Showing previous partner';
  }

  previous.addEventListener('click', () => advance(-1));
  next.addEventListener('click', () => advance(1));
  track.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
})();
