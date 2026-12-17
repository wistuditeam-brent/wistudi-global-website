import { onRequest as legacyOnRequest } from './_middleware-core.js';
import { clientRoomLanguageRedirect } from './_client-room-locale.mjs';
import { isDemoDayAttendeePath, demoDayAttendeeResponse } from './_demo-day-locale.mjs';

const SUPPORTED = ['en','vi','zh-cn','th','id','ms','ar'];

function localeFromPath(pathname='') {
  const first = pathname.split('/').filter(Boolean)[0]?.toLowerCase();
  return SUPPORTED.includes(first) ? first : null;
}

function stripLocalePrefix(pathname='/') {
  const hadTrailingSlash = pathname.endsWith('/');
  const parts = pathname.split('/').filter(Boolean);
  if (parts.length && SUPPORTED.includes(parts[0].toLowerCase())) parts.shift();
  let path = '/' + parts.join('/');
  if (!parts.length) path = '/';
  else if (hadTrailingSlash && !path.endsWith('/')) path += '/';
  return path;
}

function redirectLegacyLocale(url, locale) {
  const target = new URL(url.toString());
  target.pathname = stripLocalePrefix(url.pathname);
  if (locale === 'en') target.searchParams.delete('lang');
  else target.searchParams.set('lang', locale);
  return new Response(null, {
    status: 301,
    headers: {
      Location: target.toString(),
      'Cache-Control': 'public, max-age=300'
    }
  });
}

function requestWithoutAutomaticLanguageRedirect(request) {
  const headers = new Headers(request.headers);
  const existing = headers.get('cookie') || '';
  const cookies = existing
    .split(';')
    .map(part => part.trim())
    .filter(Boolean)
    .filter(part => !/^wistudi_locale=/i.test(part));
  cookies.push('wistudi_locale=en');
  headers.set('cookie', cookies.join('; '));
  headers.set('accept-language', 'en');
  return new Request(request, { headers });
}

const CLIENT_LOCALE_GUARD = `<script id="ws-locale-routing-guard">(function(){
  try{
    var supported=['en','vi','zh-cn','th','id','ms','ar'];
    var q=(new URLSearchParams(location.search).get('lang')||'').toLowerCase();
    var chosen=supported.indexOf(q)>-1?q:'en';
    localStorage.setItem('wistudi_locale',chosen);
    document.cookie='wistudi_locale='+encodeURIComponent(chosen)+';path=/;max-age=31536000;SameSite=Lax';
  }catch(e){
    document.cookie='wistudi_locale=en;path=/;max-age=31536000;SameSite=Lax';
  }
})();</script>`;

function stabilizeClientLocale(response) {
  const type = response.headers.get('content-type') || '';
  if (!type.includes('text/html') || response.status >= 300 && response.status < 400) return response;
  let transformed = new HTMLRewriter()
    .on('head', { element(el) { el.prepend(CLIENT_LOCALE_GUARD, { html:true }); } })
    .transform(response);
  transformed = new Response(transformed.body, transformed);
  return transformed;
}

// All public HTML pages share the same footer runtime, including standalone
// campaign pages. The script is idempotent and only replaces public footer elements.
function injectSharedFooter(response) {
  const type = response.headers.get('content-type') || '';
  if (!type.includes('text/html') || response.status !== 200 || !response.body) return response;
  return new HTMLRewriter()
    .on('head', { element(el) {
      el.append('<script src="/assets/js/footer-unify.js" defer data-ws-footer-unify="true"></script>', { html: true });
    } })
    .on('header.ws-site-header a', { element(el) {
      const href = (el.getAttribute('href') || '').split(/[?#]/)[0];
      const classes = (el.getAttribute('class') || '').split(/\s+/);
      if (el.getAttribute('data-ws-resources-link') === 'true' ||
          classes.includes('ws-resource-nav-link') ||
          /(?:^|\/)resources(?:\/index\.html|\/)?$/i.test(href)) el.remove();
    } })
    .transform(response);
}

export async function onRequest(context) {
  // Agreement pages and their assets are private application surfaces. Serve
  // them directly, without the public site's analytics or locale injection.
  const privatePath = new URL(context.request.url).pathname;
  if (/^\/(?:document-signing|room-manager\/documents)(?:\/|$)/.test(privatePath)) {
    return context.next();
  }
  // Standalone application must not inherit marketing navigation, footer or locale scripts.
  if (/^\/demo-day-2026\/apply(?:\/index\.html|\/)?$/.test(privatePath)) {
    const target = new URL(context.request.url);
    if (privatePath !== '/demo-day-2026/apply/') {
      target.pathname = '/demo-day-2026/apply/';
      return Response.redirect(target.toString(), 308);
    }
    const response = await context.next();
    const headers = new Headers(response.headers);
    headers.set('Cache-Control', 'no-store, max-age=0');
    return new Response(response.body, {status:response.status,statusText:response.statusText,headers});
  }
  // Demo Day attendees have their own country default and saved EN/VI preference.
  // Do not run the public site's English-only client guard over this translated page.
  if (isDemoDayAttendeePath(privatePath)) return injectSharedFooter(await demoDayAttendeeResponse(context, legacyOnRequest));
  // Apply country-based defaults only to the Client Room, never to the
  // Wistudi public site or the Room Manager.
  const clientRoomRedirect = clientRoomLanguageRedirect(context.request);
  if (clientRoomRedirect) return clientRoomRedirect;

  const url = new URL(context.request.url);
  const explicit = localeFromPath(url.pathname);

  // Locale-prefixed URLs were the old routing model. Canonicalise them to the
  // stable path and carry language explicitly in ?lang= so Resources, Events,
  // registration and every other public route use the same URL model.
  if (explicit) return redirectLegacyLocale(url, explicit);

  // The public website must open in English unless the URL explicitly requests
  // another language. The legacy middleware used Accept-Language/cookies to
  // redirect first-time visitors, which caused Vietnamese to appear by default
  // for browsers in Vietnam and created mixed prefix/query URLs.
  const routedRequest = requestWithoutAutomaticLanguageRedirect(context.request);
  const routedContext = { ...context, request: routedRequest };
  const response = await legacyOnRequest(routedContext);
  let output = injectSharedFooter(stabilizeClientLocale(response));
  // All public destinations in the primary navigation share the approved header.
  // The three main marketing pages include the CSS directly; other public destinations
  // are normalised here without touching private apps or registration pages.
  if (/^\/(?:resources|support|contact)(?:\/|$)/.test(url.pathname) &&
      output.status === 200 && (output.headers.get('content-type') || '').includes('text/html')) {
    output = new HTMLRewriter()
      .on('head', { element(el) { el.append('<link rel="stylesheet" href="/assets/css/public-header-2026.css?v=20261214-v5">', { html:true }); } })
      .on('header.ws-site-header', { element(el) { el.setAttribute('id','ws-home-header'); } })
      .on('body', { element(el) { el.setAttribute('class', ((el.getAttribute('class')||'')+' ws-public-page').trim()); } })
      .transform(output);
  }
  // This route is actively maintained; never reuse a previous HTML release.
  if (/^\/organisations\/?$/.test(url.pathname) &&
      (output.headers.get('content-type') || '').includes('text/html')) {
    const headers = new Headers(output.headers);
    headers.set('Cache-Control', 'no-store, max-age=0, must-revalidate');
    headers.set('Cloudflare-CDN-Cache-Control', 'no-store');
    headers.set('CDN-Cache-Control', 'no-store');
    return new Response(output.body, { status: output.status, statusText: output.statusText, headers });
  }
  return output;
}
