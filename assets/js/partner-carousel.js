(() => {
  const track = document.getElementById('partner-ecosystem-track');
  const carousel = track?.closest('.partner-ecosystem-carousel');
  const previous = carousel?.querySelector('[data-partners-prev]');
  const next = carousel?.querySelector('[data-partners-next]');
  const status = carousel?.querySelector('.partner-ecosystem-status');
  if (!track || !previous || !next) return;

  const cards = [...track.querySelectorAll('.partner-ecosystem-card')];
  if (cards.length < 2) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  cards.forEach(card => {
    const clone = card.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    clone.tabIndex = -1;
    track.append(clone);
  });

  let index = 0;
  let timer;
  let resetTimer;
  let inView = false;
  let hovering = false;
  let focused = false;

  function step() {
    return cards[1].offsetLeft - cards[0].offsetLeft;
  }

  function jumpTo(position) {
    const snap = track.style.scrollSnapType;
    track.style.scrollSnapType = 'none';
    track.scrollTo({ left: position * step(), behavior: 'instant' });
    requestAnimationFrame(() => { track.style.scrollSnapType = snap; });
  }

  function advance(direction, manual = false) {
    clearTimeout(resetTimer);
    if (index >= cards.length) {
      jumpTo(0);
      index = 0;
    }
    if (direction < 0 && index === 0) {
      jumpTo(cards.length);
      index = cards.length;
    }
    index += direction;
    track.scrollTo({ left: index * step(), behavior: reducedMotion.matches ? 'instant' : 'smooth' });
    if (manual && status) status.textContent = direction > 0 ? 'Showing next partner' : 'Showing previous partner';

    if (index === cards.length) {
      resetTimer = setTimeout(() => {
        jumpTo(0);
        index = 0;
      }, reducedMotion.matches ? 0 : 700);
    }
  }

  function updateAutoplay() {
    clearInterval(timer);
    if (inView && !hovering && !focused && !document.hidden && !reducedMotion.matches) {
      timer = setInterval(() => advance(1), 3400);
    }
  }

  previous.disabled = false;
  next.disabled = false;
  previous.addEventListener('click', () => advance(-1, true));
  next.addEventListener('click', () => advance(1, true));
  carousel.addEventListener('mouseenter', () => { hovering = true; updateAutoplay(); });
  carousel.addEventListener('mouseleave', () => { hovering = false; updateAutoplay(); });
  carousel.addEventListener('focusin', () => { focused = true; updateAutoplay(); });
  carousel.addEventListener('focusout', () => {
    focused = carousel.contains(document.activeElement);
    updateAutoplay();
  });
  document.addEventListener('visibilitychange', updateAutoplay);
  reducedMotion.addEventListener('change', updateAutoplay);
  window.addEventListener('resize', () => jumpTo(index));

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      updateAutoplay();
    }, { threshold: 0.5 }).observe(carousel);
  } else {
    inView = true;
    updateAutoplay();
  }
})();
