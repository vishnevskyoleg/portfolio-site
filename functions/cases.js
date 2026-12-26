// Only the retired URLs. Never serve a stale gallery from the Pages asset cache.
export function onRequest({request}) {
  const ru = new URL(request.url).pathname.startsWith('/ru/');
  const text = ru ? 'Страница удалена' : 'Page removed';
  const home = ru ? 'На главную' : 'Home';
  const html = `<!doctype html><html lang="${ru ? 'ru' : 'en'}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>410 — ${text}</title><main><h1>${text}</h1><a href="${ru ? '/ru/' : '/'}">${home}</a></main></html>`;
  return new Response(request.method === 'HEAD' ? null : html, {
    status: 410,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store, no-transform',
      'X-Robots-Tag': 'noindex',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; frame-ancestors 'self'; base-uri 'none'; form-action 'none'",
      'Strict-Transport-Security': 'max-age=15552000',
      'X-Frame-Options': 'SAMEORIGIN',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
      'Referrer-Policy': 'strict-origin-when-cross-origin'
    }
  });
}
