"""Adds link-preview tags (Open Graph + X card) to every page on the site.

These tags are what X, Reddit, Facebook, Bluesky, iMessage, and Slack read to draw the
preview card when someone shares a Fodder Sports link. Without them a shared link shows
up as a bare URL.

Run it from the repo root before every push:
    python scripts/add_share_meta.py            # every page
    python scripts/add_share_meta.py nfl/pages/some-page.html   # just these pages

It is safe to run any number of times: the tags live between <!-- fs:social --> markers
and are rebuilt from the page's own <title> and <meta name="description"> each run.
"""
import html
import os
import re
import sys

SITE = 'https://www.foddersports.com'
IMAGE = SITE + '/img/share-card.png'
TAGLINE = "All sides for all teams: who's panicking, who's hyped, and who's in denial."
SKIP_DIRS = {'.git', 'scripts', 'supabase', 'node_modules', '.github'}
SKIP_FILES = {'account.html', 'signup.html'}

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BLOCK = re.compile(r'\s*<!-- fs:social -->.*?<!-- /fs:social -->', re.S)


def clean_path(rel):
    """nfl/pages/x.html -> /nfl/pages/x ; nfl/index.html -> /nfl/ ; index.html -> /"""
    rel = rel.replace(os.sep, '/')
    if rel == 'index.html':
        return '/'
    if rel.endswith('/index.html'):
        return '/' + rel[:-len('index.html')]
    return '/' + re.sub(r'\.html$', '', rel)


def canonical_for(rel):
    # Older copies in /pages/ duplicate pages in /nfl/pages/; point them at the NFL copy.
    rel = rel.replace(os.sep, '/')
    if rel.startswith('pages/') and os.path.exists(os.path.join(ROOT, 'nfl', rel)):
        return SITE + clean_path('nfl/' + rel)
    return SITE + clean_path(rel)


def tags_for(rel, doc):
    m = re.search(r'<title[^>]*>(.*?)</title>', doc, re.S | re.I)
    title = html.unescape(m.group(1).strip()) if m else 'Fodder Sports'
    title = re.sub(r'\s*\|\s*Fodder Sports\s*$', '', title, flags=re.I) or 'Fodder Sports'
    m = re.search(r'<meta\s+name=["\']description["\']\s+content=["\'](.*?)["\']', doc, re.S | re.I)
    desc = html.unescape(m.group(1).strip()) if m else TAGLINE
    p = rel.replace(os.sep, '/')
    kind = 'article' if ('/pages/' in '/' + p or 'power-rankings' in p) else 'website'
    url = canonical_for(rel)
    e = lambda s: html.escape(s, quote=True)
    has_canonical = re.search(r'<link\s+rel=["\']canonical["\']', BLOCK.sub('', doc), re.I)
    lines = [
        '<!-- fs:social -->',
        '' if has_canonical else '<link rel="canonical" href="%s">' % e(url),
        '<meta property="og:site_name" content="Fodder Sports">',
        '<meta property="og:type" content="%s">' % kind,
        '<meta property="og:title" content="%s">' % e(title),
        '<meta property="og:description" content="%s">' % e(desc),
        '<meta property="og:url" content="%s">' % e(url),
        '<meta property="og:image" content="%s">' % IMAGE,
        '<meta property="og:image:width" content="1200">',
        '<meta property="og:image:height" content="630">',
        '<meta property="og:image:alt" content="Fodder Sports">',
        '<meta name="twitter:card" content="summary_large_image">',
        '<meta name="twitter:title" content="%s">' % e(title),
        '<meta name="twitter:description" content="%s">' % e(desc),
        '<meta name="twitter:image" content="%s">' % IMAGE,
        '<!-- /fs:social -->',
    ]
    return '\n'.join(l for l in lines if l)


def process(path):
    rel = os.path.relpath(path, ROOT)
    with open(path, encoding='utf-8') as f:
        doc = f.read()
    if '</head>' not in doc.lower():
        return False
    block = tags_for(rel, doc)
    stripped = BLOCK.sub('', doc)
    i = stripped.lower().index('</head>')
    new = stripped[:i].rstrip() + '\n' + block + '\n' + stripped[i:]
    if new != doc:
        with open(path, 'w', encoding='utf-8', newline='') as f:
            f.write(new)
        return True
    return False


def all_pages():
    for d, dirs, files in os.walk(ROOT):
        dirs[:] = [x for x in dirs if x not in SKIP_DIRS]
        for fn in files:
            if fn.endswith('.html') and fn not in SKIP_FILES:
                yield os.path.join(d, fn)


if __name__ == '__main__':
    targets = [os.path.abspath(a) for a in sys.argv[1:]] or list(all_pages())
    changed = sum(process(p) for p in targets)
    print('link-preview tags: %d of %d pages updated' % (changed, len(targets)))
