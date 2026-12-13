// STAGING ONLY: read-only visual review; do not merge this file into production.
export async function onRequest(context) {
  const url = new URL(context.request.url);
  const path = url.pathname;
  const headers = { 'X-Robots-Tag': 'noindex, nofollow, noarchive', 'Cache-Control': 'no-store' };
  const allowed = /^(GET|HEAD)$/.test(context.request.method);
  const privateRoute = /^\/(?:api|document-signing|room-manager|room-management|distributor-room|investor-room)(?:\/|$)/i.test(path) ||
    (/^\/client-room(?:\/|$)/i.test(path) && path !== '/client-room/wordwise-partner-white-v3.png');
  if (!allowed || privateRoute) return new Response('Read-only staging preview: live services and private areas are disabled.', {status: 403, headers});
  const response = await context.env.ASSETS.fetch(context.request);
  const result = new Response(response.body, response);
  for (const [key,value] of Object.entries(headers)) result.headers.set(key,value);
  result.headers.set('Content-Security-Policy', "connect-src 'self'; form-action 'self'; object-src 'none'");
  return result;
}
