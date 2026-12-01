"""Puts a Getty Images photo (free Embed) at the top of an article page, under the headline.

Run:  python scripts/add_getty_photo.py <page.html> <getty photo link> [caption]
      python scripts/add_getty_photo.py nfl/pages/bears-at-lions-recap-w12.html https://www.gettyimages.com/detail/news-photo/.../2307039875

- The link is the address of the photo's page on gettyimages.com (any country site). Only the number at the end matters.
- Getty's embed service returns the code and the photo's caption; with no caption given, the script shortens Getty's.
- Running it again on the same page replaces the photo (handy when swapping one).
- Every use is recorded in data/getty-photos.json. Getty's free Embed is for non-commercial sites only,
  so once Fodder Sports earns money, that list is every page whose photo has to be replaced or licensed.
"""
import datetime
import html
import json
import os
import re
import sys
import urllib.request

ROOT = os.path.join(os.path.dirname(__file__), '..')
LOG = os.path.join(ROOT, 'data', 'getty-photos.json')
START, END = '<!-- getty-photo -->', '<!-- /getty-photo -->'


def photo_id(link):
    m = re.search(r'(\d{6,})(?:\D*)$', link.split('?')[0].rstrip('/'))
    if not m:
        raise SystemExit('No photo number found in ' + link)
    return m.group(1)


def oembed(pid):
    u = 'https://embed.gettyimages.com/oembed?url=' + urllib.request.quote('https://www.gettyimages.com/detail/' + pid, safe='')
    with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'FodderSports/1.0'}), timeout=30) as r:
        return json.load(r)


def short_caption(c):
    # "DETROIT, MICHIGAN - NOVEMBER 26:  Rome Odunze ... (Photo by X/Getty Images)" -> "Rome Odunze ..."
    c = re.sub(r"^[A-Z .,'-]+?\s?[-–]\s?[A-Z]+\s\d+:\s*", '', c or '').strip()
    c = re.sub(r'\s*\(Photo by [^)]*\)\s*$', '', c).strip()
    return c


def block(d, caption):
    code = d['html'].replace("src='//embed-cdn.gettyimages.com", "src='https://embed-cdn.gettyimages.com")
    w = int(d.get('width') or 594)
    return (START + '<figure class="fs-photo" style="margin:0 0 22px">'
            '<div class="fs-photo-frame" style="position:relative;width:100%;max-width:' + str(w) + 'px;margin:0 auto;overflow:hidden">' + code + '</div>'
            '<figcaption style="font-family:var(--sans,inherit);font-size:13px;line-height:1.45;color:#6b6f76;margin:6px auto 0;max-width:' + str(w) + 'px">'
            + html.escape(caption) + '</figcaption></figure>' + END)


def add(page, link, caption=None):
    pid = photo_id(link)
    d = oembed(pid)
    caption = caption or short_caption(d.get('caption', ''))
    s = open(page, encoding='utf-8').read()
    s = re.sub(re.escape(START) + '.*?' + re.escape(END), '', s, flags=re.S)
    if s.count('</header>') < 1:
        raise SystemExit('No </header> in ' + page)
    s = s.replace('</header>', '</header>' + block(d, caption), 1)
    open(page, 'w', encoding='utf-8').write(s)

    log = json.load(open(LOG, encoding='utf-8')) if os.path.exists(LOG) else {'_note': '', 'pages': {}}
    log['_note'] = ('Pages using a free Getty Images embed (non-commercial use only). '
                    'Replace or license these photos before Fodder Sports earns money.')
    rel = os.path.relpath(os.path.abspath(page), os.path.abspath(ROOT)).replace(os.sep, '/')
    log['pages'][rel] = {'getty_id': pid, 'title': d.get('title'), 'photographer': d.get('photographer'),
                         'added': datetime.date.today().isoformat()}
    json.dump(log, open(LOG, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    print(rel, '<-', pid, '|', caption[:80])


if __name__ == '__main__':
    if len(sys.argv) < 3:
        raise SystemExit(__doc__)
    add(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None)
