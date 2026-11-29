"""Posts new Fodder Sports stories to social media. Runs in GitHub Actions after a push.

A story is "new" when its id appears in a data/<sport>/feed.json item that was not in
the feed before the push. Republishing an existing page (same id) never posts again.

Platforms turn on when their keys exist as GitHub repository secrets:
  Bluesky (free):  BSKY_HANDLE, BSKY_APP_PASSWORD
  X (paid per post): X_API_KEY, X_API_SECRET, X_ACCESS_TOKEN, X_ACCESS_SECRET,
                     plus the repository variable X_ENABLED set to "true".
                     X charges per post, and more for a post containing a link,
                     so X stays off until that variable is set on purpose.

Post text: a feed item may carry an optional "social" field, written for social media.
Without it, the post is built from the item's type, title, and desc.

Usage:
  python scripts/social_post.py --before <sha>        # new items since that commit
  python scripts/social_post.py --ids id1,id2         # post these items now
  add --dry-run to print what would be posted without posting
"""
import argparse
import base64
import glob
import hashlib
import hmac
import html
import json
import os
import re
import secrets
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

SITE = 'https://www.foddersports.com'
MAX_PER_RUN = 4
LABEL = {'preview': 'Preview', 'recap': 'Recap', 'trade': 'Trade', 'breaking': 'Breaking',
         'rankings': 'Power Rankings', 'story': ''}
UA = 'FodderSports-social/1.0'


# ── Feed reading ────────────────────────────────────────────────
def items_in(text):
    try:
        d = json.loads(text)
    except Exception:
        return []
    return d.get('items', []) if isinstance(d, dict) else (d if isinstance(d, list) else [])


def feed_items_now():
    out = []
    for path in sorted(glob.glob('data/*/feed.json')):
        with open(path, encoding='utf-8') as f:
            out += items_in(f.read())
    return out


def feed_ids_at(sha):
    ids = set()
    files = subprocess.run(['git', 'ls-tree', '-r', '--name-only', sha, 'data'],
                           capture_output=True, text=True).stdout.split()
    for path in files:
        if re.fullmatch(r'data/[^/]+/feed\.json', path):
            text = subprocess.run(['git', 'show', '%s:%s' % (sha, path)], capture_output=True, text=True).stdout
            ids |= {i.get('id') for i in items_in(text)}
    return ids


def page_url(item):
    u = item.get('url') or ''
    if u.startswith('http'):
        return u
    return SITE + re.sub(r'\.html$', '', u)


# ── Post text ───────────────────────────────────────────────────
def base_text(item):
    if item.get('social'):
        return item['social'].strip()
    label = LABEL.get(item.get('type', ''), '')
    title = (item.get('title') or '').strip()
    head = '%s: %s' % (label, title) if label else title
    desc = (item.get('desc') or '').strip()
    return head + ('\n\n' + desc if desc else '')


def fit(text, limit):
    if len(text) <= limit:
        return text
    cut = text[:limit - 1].rsplit(' ', 1)[0].rstrip(' ,;:-')
    return cut + '…'


# ── HTTP helpers ────────────────────────────────────────────────
def request(url, data=None, headers=None, method=None):
    h = {'User-Agent': UA}
    h.update(headers or {})
    req = urllib.request.Request(url, data=data, headers=h, method=method)
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, r.read()
    except urllib.error.HTTPError as e:
        return e.code, e.read()


def page_meta(url):
    status, body = request(url)
    if status != 200:
        return None
    doc = body.decode('utf-8', 'replace')
    def og(prop):
        m = re.search(r'<meta\s+property=["\']og:%s["\']\s+content=["\'](.*?)["\']' % prop, doc, re.I | re.S)
        return html.unescape(m.group(1)) if m else ''
    return {'title': og('title'), 'description': og('description'), 'image': og('image')}


def wait_until_live(url, minutes=10):
    deadline = time.time() + minutes * 60
    while time.time() < deadline:
        if page_meta(url):
            return True
        time.sleep(30)
    return False


# ── Bluesky ─────────────────────────────────────────────────────
class Bluesky:
    name = 'Bluesky'
    host = 'https://bsky.social/xrpc/'

    def __init__(self):
        self.handle = os.environ.get('BSKY_HANDLE', '').strip().lstrip('@')
        self.pw = os.environ.get('BSKY_APP_PASSWORD', '').strip()
        self.session = None

    def ready(self):
        return bool(self.handle and self.pw)

    def call(self, method, payload=None, raw=None, ctype='application/json'):
        h = {'Content-Type': ctype}
        if self.session:
            h['Authorization'] = 'Bearer ' + self.session['accessJwt']
        data = raw if raw is not None else json.dumps(payload).encode()
        status, body = request(self.host + method, data=data, headers=h, method='POST')
        if status != 200:
            raise RuntimeError('%s %s: %s' % (method, status, body[:300]))
        return json.loads(body)

    def post(self, item, url):
        if not self.session:
            self.session = self.call('com.atproto.server.createSession',
                                     {'identifier': self.handle, 'password': self.pw})
        meta = page_meta(url) or {}
        embed = {'$type': 'app.bsky.embed.external',
                 'external': {'uri': url, 'title': meta.get('title') or item.get('title', ''),
                              'description': meta.get('description') or item.get('desc', '')}}
        if meta.get('image'):
            st, img = request(meta['image'])
            if st == 200 and len(img) < 950_000:
                ctype = 'image/png' if meta['image'].lower().endswith('.png') else 'image/jpeg'
                blob = self.call('com.atproto.repo.uploadBlob', raw=img, ctype=ctype)['blob']
                embed['external']['thumb'] = blob
        record = {'$type': 'app.bsky.feed.post', 'text': fit(base_text(item), 300),
                  'createdAt': time.strftime('%Y-%m-%dT%H:%M:%S.000Z', time.gmtime()),
                  'langs': ['en'], 'embed': embed}
        r = self.call('com.atproto.repo.createRecord',
                      {'repo': self.session['did'], 'collection': 'app.bsky.feed.post', 'record': record})
        rkey = r['uri'].rsplit('/', 1)[-1]
        return 'https://bsky.app/profile/%s/post/%s' % (self.handle, rkey)


# ── X ───────────────────────────────────────────────────────────
def oauth1_header(method, url, ck, cs, tk, ts, nonce=None, stamp=None):
    """OAuth 1.0a header. A JSON body is not part of the signature."""
    p = {'oauth_consumer_key': ck, 'oauth_nonce': nonce or secrets.token_hex(16),
         'oauth_signature_method': 'HMAC-SHA1', 'oauth_timestamp': stamp or str(int(time.time())),
         'oauth_token': tk, 'oauth_version': '1.0'}
    q = lambda s: urllib.parse.quote(str(s), safe='~')
    parsed = urllib.parse.urlsplit(url)
    allp = dict(p)
    allp.update(dict(urllib.parse.parse_qsl(parsed.query)))
    params = '&'.join('%s=%s' % (q(k), q(v)) for k, v in sorted(allp.items()))
    base_url = '%s://%s%s' % (parsed.scheme, parsed.netloc, parsed.path)
    base = '&'.join([method.upper(), q(base_url), q(params)])
    key = q(cs) + '&' + q(ts)
    p['oauth_signature'] = base64.b64encode(hmac.new(key.encode(), base.encode(), hashlib.sha1).digest()).decode()
    return 'OAuth ' + ', '.join('%s="%s"' % (q(k), q(v)) for k, v in sorted(p.items()))


class X:
    name = 'X'
    endpoint = 'https://api.x.com/2/tweets'

    def __init__(self):
        self.k = [os.environ.get(n, '').strip() for n in ('X_API_KEY', 'X_API_SECRET', 'X_ACCESS_TOKEN', 'X_ACCESS_SECRET')]
        self.enabled = os.environ.get('X_ENABLED', '').strip().lower() == 'true'

    def ready(self):
        return self.enabled and all(self.k)

    def post(self, item, url):
        # X counts any link as 23 characters.
        text = fit(base_text(item), 280 - 25) + '\n\n' + url
        auth = oauth1_header('POST', self.endpoint, *self.k)
        status, body = request(self.endpoint, data=json.dumps({'text': text}).encode(),
                               headers={'Authorization': auth, 'Content-Type': 'application/json'}, method='POST')
        if status not in (200, 201):
            raise RuntimeError('X %s: %s' % (status, body[:300]))
        tid = json.loads(body)['data']['id']
        return 'https://x.com/i/status/' + tid


# ── Main ────────────────────────────────────────────────────────
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--before', default='')
    ap.add_argument('--ids', default='')
    ap.add_argument('--dry-run', action='store_true')
    a = ap.parse_args()

    items = feed_items_now()
    if a.ids:
        want = [s.strip() for s in a.ids.split(',') if s.strip()]
        new = [i for w in want for i in items if i.get('id') == w]
    else:
        if not a.before or set(a.before) == {'0'}:
            print('No earlier commit to compare against; nothing to post.')
            return 0
        seen = feed_ids_at(a.before)
        new = [i for i in items if i.get('id') and i.get('id') not in seen]
        new.reverse()  # feeds list newest first; post oldest first
    if not new:
        print('No new stories in this push.')
        return 0
    if len(new) > MAX_PER_RUN:
        print('%d new stories; posting the newest %d (the rest look like a bulk change).' % (len(new), MAX_PER_RUN))
        new = new[-MAX_PER_RUN:]

    platforms = [p for p in (Bluesky(), X()) if p.ready()]
    print('Platforms on: %s' % (', '.join(p.name for p in platforms) or 'none (no keys set)'))
    failures = 0
    for item in new:
        url = page_url(item)
        print('\n== %s  %s' % (item.get('id'), url))
        if a.dry_run or not platforms:
            print('-- text --\n' + base_text(item))
            continue
        if not wait_until_live(url):
            print('Page never went live; skipped.')
            failures += 1
            continue
        for p in platforms:
            try:
                print('%s: %s' % (p.name, p.post(item, url)))
            except Exception as e:
                failures += 1
                print('%s FAILED: %s' % (p.name, e))
        time.sleep(5)
    return 1 if failures else 0


if __name__ == '__main__':
    sys.exit(main())
