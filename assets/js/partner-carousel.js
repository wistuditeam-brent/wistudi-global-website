(() => {
  const track = document.getElementById('partner-ecosystem-track');
  const group = track?.querySelector('.partner-ecosystem-group');
  if (!track || !group || group.children.length < 2) return;

  const duplicate = group.cloneNode(true);
  duplicate.setAttribute('aria-hidden', 'true');
  duplicate.querySelectorAll('a').forEach(link => { link.tabIndex = -1; });
  duplicate.querySelectorAll('img').forEach(image => { image.loading = 'eager'; });
  track.append(duplicate);
  track.classList.add('is-ready');
})();
