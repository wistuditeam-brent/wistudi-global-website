const ROOT = '/demo-day-2026/';
const COOKIE = 'wistudi_demo_day_locale';

export function isDemoDayAttendeePath(path) {
  return /^\/demo-day-2026(?:\/(?:index\.html|vi(?:\/index\.html|\/)?)?)?$/.test(path);
}

export function preferredDemoDayLocale(request) {
  const explicit = new URL(request.url).searchParams.get('lang')?.toLowerCase();
  if (explicit === 'en' || explicit === 'vi') return explicit;
  const saved = (request.headers.get('cookie') || '').match(/(?:^|;\s*)wistudi_demo_day_locale=(en|vi)(?:;|$)/i)?.[1];
  if (saved) return saved.toLowerCase();
  const country = String(request.cf?.country || '').toUpperCase();
  if (/^[A-Z]{2}$/.test(country) && !['XX', 'T1'].includes(country)) return country === 'VN' ? 'vi' : 'en';
  // Preview environments and requests without edge country data use the browser fallback.
  for (const part of (request.headers.get('accept-language') || '').split(',')) {
    const [tag, quality] = part.trim().toLowerCase().split(';');
    if (quality && Number(quality.replace(/^q=/, '')) === 0) continue;
    if (tag === 'vi' || tag.startsWith('vi-')) return 'vi';
    if (tag === 'en' || tag.startsWith('en-')) return 'en';
  }
  return 'en';
}

export async function demoDayAttendeeResponse(context, render) {
  const { request } = context;
  const url = new URL(request.url);
  if (!['GET', 'HEAD'].includes(request.method)) return render(context);
  if (url.pathname !== ROOT) {
    const target = new URL(url);
    target.pathname = ROOT;
    if (url.pathname.includes('/vi')) target.searchParams.set('lang', 'vi');
    return new Response(null, { status: 302, headers: {
      Location: target.href, 'Cache-Control': 'private, no-store'
    } });
  }
  const locale = preferredDemoDayLocale(request);
  // Keep the public URL stable, render translated HTML before first paint, and retain
  // the site's existing analytics/consent processing through the supplied renderer.
  const response = await render({ ...context, next: () => {
    if (locale === 'en') return context.next();
    const assetUrl = new URL(url);
    assetUrl.pathname = ROOT + 'vi/';
    assetUrl.search = '';
    return context.env.ASSETS.fetch(assetUrl);
  } });
  if (response.status !== 200 || !(response.headers.get('content-type') || '').includes('text/html')) return response;
  const localized = new Response(request.method === 'HEAD' ? null : response.body, response);
  localized.headers.set('Content-Language', locale);
  localized.headers.set('Cache-Control', 'private, no-store');
  localized.headers.set('CDN-Cache-Control', 'no-store');
  localized.headers.set('Vary', 'Cookie, Accept-Language, CF-IPCountry');
  const explicit = url.searchParams.get('lang')?.toLowerCase();
  if (explicit === 'en' || explicit === 'vi') {
    localized.headers.append('Set-Cookie', `${COOKIE}=${explicit}; Path=${ROOT}; Max-Age=31536000; SameSite=Lax; Secure`);
  }
  return localized;
}
