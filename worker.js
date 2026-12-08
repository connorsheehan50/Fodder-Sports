// Forwards /ingest/* to PostHog (US) and /espn/* to ESPN's public data feed, and handles /unsubscribe/<token>
// for the newsletter. Everything else is served from the static files.
const API_HOST = 'us.i.posthog.com';
const ASSET_HOST = 'us-assets.i.posthog.com';
// Standings/stats pages read ESPN directly; when ESPN refuses a browser request they retry here.
const ESPN_HOSTS = { site: 'site.api.espn.com', web: 'site.web.api.espn.com' };

async function espn(request, url, ctx) {
  const m = /^\/espn\/(site|web)(\/apis\/.*)$/.exec(url.pathname);
  if (!m || request.method !== 'GET') return new Response('Not found', { status: 404 });
  const cache = caches.default;
  const key = new Request(url.toString(), { method: 'GET' });
  let res = await cache.match(key);
  if (res) return res;
  const upstream = await fetch('https://' + ESPN_HOSTS[m[1]] + m[2] + url.search, { headers: { 'User-Agent': 'FodderSports/1.0', 'Accept': 'application/json' } });
  res = new Response(upstream.body, { status: upstream.status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=120' } });
  if (upstream.ok) ctx.waitUntil(cache.put(key, res.clone()));
  return res;
}

// Newsletter unsubscribe. GET shows a button (so link scanners that open the URL don't unsubscribe anyone);
// POST unsubscribes, which is also what the mail app's one-click "Unsubscribe" sends.
const SB_URL = 'https://sqxwiiqfnmdwuknbsskr.supabase.co';
const SB_KEY = 'sb_publishable_Dz3z6XgHueHoemn4XP4T3Q_tqzGvwfr';   // the public key, same one the site pages use
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function unsubPage(title, body) {
  const html = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<meta name="robots" content="noindex"><title>' + title + ' | Fodder Sports</title></head>' +
    '<body style="margin:0;background:#F5F2EB;font-family:Arial,Helvetica,sans-serif;color:#0A0A0A">' +
    '<div style="max-width:480px;margin:12vh auto;padding:0 20px"><a href="/"><img src="/img/fodder-logo-header.png" width="112" height="56" alt="Fodder Sports" style="display:block;margin-bottom:24px"></a>' +
    '<div style="background:#fff;border:1px solid #E0DDD5;border-left:5px solid #FF4D00;border-radius:6px;padding:24px">' + body + '</div></div></body></html>';
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
}

async function unsubscribe(request, url) {
  const token = url.pathname.replace(/^\/unsubscribe\//, '').replace(/\/$/, '');
  if (!UUID.test(token)) return unsubPage('Link problem', '<h1 style="margin:0 0 10px;font-size:22px">That link did not work</h1><p style="margin:0;line-height:1.5">Open the newest email from Fodder Sports and use its unsubscribe link, or email us from the address on your account.</p>');
  if (request.method === 'POST') {
    const r = await fetch(SB_URL + '/rest/v1/rpc/newsletter_unsubscribe', {
      method: 'POST',
      headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_token: token })
    });
    const ok = r.ok && (await r.json()) === true;
    if (!ok) return unsubPage('Link problem', '<h1 style="margin:0 0 10px;font-size:22px">We could not find that subscription</h1><p style="margin:0;line-height:1.5">It may already be removed. Nothing else is needed.</p>');
    return unsubPage('Unsubscribed', '<h1 style="margin:0 0 10px;font-size:22px">You are unsubscribed</h1><p style="margin:0 0 14px;line-height:1.5">We will not send you the newsletter anymore. Your account and your teams are unchanged.</p><a href="/" style="color:#C2410C">Back to Fodder Sports</a>');
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });
  return unsubPage('Unsubscribe', '<h1 style="margin:0 0 10px;font-size:22px">Unsubscribe from the newsletter?</h1><p style="margin:0 0 18px;line-height:1.5">You will stop getting emails about your teams. You can still read everything on the site.</p>' +
    '<form method="post"><button type="submit" style="background:#FF4D00;color:#fff;border:0;border-radius:4px;padding:11px 20px;font-size:14px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;cursor:pointer">Unsubscribe</button></form>');
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/espn/')) return espn(request, url, ctx);
    if (url.pathname.startsWith('/unsubscribe/')) return unsubscribe(request, url);
    if (!url.pathname.startsWith('/ingest')) return env.ASSETS.fetch(request);

    const path = url.pathname.replace(/^\/ingest/, '') || '/';
    const isAsset = path.startsWith('/static/') || path.startsWith('/array/');
    const target = 'https://' + (isAsset ? ASSET_HOST : API_HOST) + path + url.search;

    if (isAsset) {
      const cache = caches.default;
      let res = await cache.match(request);
      if (!res) {
        res = await fetch(target);
        if (res.ok) ctx.waitUntil(cache.put(request, res.clone()));
      }
      return res;
    }

    const headers = new Headers(request.headers);
    headers.delete('cookie');
    const ip = request.headers.get('CF-Connecting-IP');
    if (ip) headers.set('X-Forwarded-For', ip);   // keeps visitor location accurate
    return fetch(new Request(target, {
      method: request.method,
      headers,
      body: request.method === 'GET' || request.method === 'HEAD' ? undefined : request.body,
      redirect: 'follow'
    }));
  }
};
