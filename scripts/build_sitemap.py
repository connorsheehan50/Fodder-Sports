"""Builds sitemap.xml: the list of every public page that tells Google what to crawl.

Runs in GitHub Actions on every push that changes a page (.github/workflows/sitemap.yml),
and commits sitemap.xml if it changed. Can also be run by hand from the repo root:
    python scripts/build_sitemap.py

URLs use the address visitors see (https://www.foddersports.com, no .html). Each page's
lastmod is the date of the last commit that touched it, so the job needs full git history.
Pages whose canonical points elsewhere (older /pages/ copies of /nfl/pages/) are left out.
"""
import os
import re
import subprocess

SITE = 'https://www.foddersports.com'
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP_DIRS = {'.git', '.github', 'scripts', 'supabase', 'node_modules', 'data', 'css', 'js', 'img'}
SKIP_FILES = {'account.html', 'signup.html', 'search.html', 'team.html'}  # private or query-driven pages


def clean_path(rel):
    rel = rel.replace(os.sep, '/')
    if rel == 'index.html':
        return '/'
    if rel.endswith('/index.html'):
        return '/' + rel[:-len('index.html')]
    return '/' + re.sub(r'\.html$', '', rel)


def canonical(doc):
    m = re.search(r'<link\s+rel=["\']canonical["\']\s+href=["\'](.*?)["\']', doc, re.I)
    return m.group(1) if m else None


def lastmod(rel):
    out = subprocess.run(['git', 'log', '-1', '--format=%cs', '--', rel], cwd=ROOT,
                         capture_output=True, text=True).stdout.strip()
    return out or None


def pages():
    for d, dirs, files in os.walk(ROOT):
        dirs[:] = sorted(x for x in dirs if x not in SKIP_DIRS)
        for fn in sorted(files):
            if fn.endswith('.html') and fn not in SKIP_FILES:
                yield os.path.relpath(os.path.join(d, fn), ROOT)


def main():
    rows = []
    for rel in pages():
        with open(os.path.join(ROOT, rel), encoding='utf-8') as f:
            doc = f.read()
        if re.search(r'<meta\s+name=["\']robots["\']\s+content=["\'][^"\']*noindex', doc, re.I):
            continue
        url = SITE + clean_path(rel)
        canon = canonical(doc)
        if canon and canon.rstrip('/') != url.rstrip('/'):
            continue
        rows.append((url, lastmod(rel)))
    rows.sort(key=lambda r: (r[0] != SITE + '/', r[0]))
    lines = ['<?xml version="1.0" encoding="UTF-8"?>',
             '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for url, mod in rows:
        lines.append('  <url><loc>%s</loc>%s</url>' % (url, '<lastmod>%s</lastmod>' % mod if mod else ''))
    lines.append('</urlset>')
    with open(os.path.join(ROOT, 'sitemap.xml'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(lines) + '\n')
    print('sitemap.xml: %d pages' % len(rows))


if __name__ == '__main__':
    main()
