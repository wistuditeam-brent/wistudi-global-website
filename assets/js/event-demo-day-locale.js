(() => {
  'use strict';
  const current = document.documentElement.lang === 'vi' ? 'vi' : 'en';
  document.querySelectorAll('[data-demo-language]').forEach(link => {
    const locale = link.dataset.demoLanguage;
    const target = new URL(location.href);
    target.pathname = '/demo-day-2026/';
    target.searchParams.set('lang', locale);
    link.href = target.href;
    if (locale === current) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
    link.addEventListener('click', () => {
      document.cookie = `wistudi_demo_day_locale=${locale};path=/demo-day-2026/;max-age=31536000;SameSite=Lax;Secure`;
    });
  });
})();
