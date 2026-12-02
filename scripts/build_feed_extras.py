"""Builds data/<sport>/feed-extras.json: what the home page and My Feed show on each card
beyond the feed item itself.

For every feed item whose page is on the site, it reads the page and records:
  - tone: each team's tone score from each side (home media, the other team's media, national),
    read from the page's coverage bars, plus how many articles each side had.
  - photo: the Getty embed on the page, if there is one.
  - published: when the item first appeared in the feed (from git history), for the top-story
    rules and the timestamp at the top of each page. Also written to data/published.json by page URL.

The home page averages each team's tone into one bar; that weighting lives in js/feed-home.js,
never here and never on a page. Run with no arguments; GitHub runs it after every push that
changes a page or a feed (.github/workflows/feed-extras.yml).
"""
import json, os, re, sys, html, subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def page_path(url):
    if not url or not url.startswith('/'):
        return None
    p = os.path.join(ROOT, url.lstrip('/').split('?')[0].split('#')[0])
    return p if os.path.isfile(p) else None


def text(s):
    return html.unescape(re.sub(r'<[^>]+>', '', s)).strip()


def css_vars(src):
    out = {}
    for block in re.findall(r':root\{([^}]*)\}', src):
        for k, v in re.findall(r'--(a|b):\s*(#[0-9A-Fa-f]{3,8})', block):
            out.setdefault(k, v)
    return out


def counts(src):
    """Article counts per side from the references, e.g. 'Chicago (84)'."""
    out = {}
    for label, n in re.findall(r'<div class="covgrp"><span class="eyebrow[^"]*">([^<(]+?)\s*\((\d+)\)</span>', src):
        out[label.strip().lower()] = int(n)
    return out


def tone(src, teams, teams_full):
    i = src.find('class="sent"')
    if i < 0:
        return None
    end = src.find('class="scale"', i)
    block = src[i:end if end > 0 else len(src)]
    colors = css_vars(src)
    cnt = counts(src)
    out = []
    for m in re.finditer(r'<div class="steam"><h3 class="(a|b)">(.*?)</h3>(.*?)(?=<div class="steam">|$)', block, re.S):
        side, name, body = m.group(1), text(m.group(2)), m.group(3)
        rows = []
        for r in re.finditer(r'<div class="srow"><span class="lbl">(.*?)</span><div class="track([^"]*)">(.*?)</div><span class="val">(.*?)</span></div>', body, re.S):
            label, trackcls, inner, word = text(r.group(1)), r.group(2), r.group(3), text(r.group(4))
            if 'nocov' in trackcls:
                rows.append({'label': label, 's': None, 'word': word})
                continue
            f = re.search(r'class="fill (pos|neg)[^"]*" style="width:([\d.]+)%', inner)
            s = 0.0
            if f:
                s = round(float(f.group(2)) / 50.0, 3) * (1 if f.group(1) == 'pos' else -1)
            rows.append({'label': label, 's': s, 'word': word})
        if not rows:
            continue
        abbr = None
        for a, full in zip(teams or [], teams_full or []):
            if full.lower().endswith(name.lower()) or name.lower() in full.lower():
                abbr = a
        def side_of(row):
            return {'city': row['label'], 's': row['s'], 'n': cnt.get(row['label'].lower())}
        nat = [r for r in rows if r['label'].lower() == 'national']
        local = [r for r in rows if r['label'].lower() != 'national']
        entry = {'team': abbr, 'short': name, 'color': colors.get(side),
                 'home': side_of(local[0]) if local else None,
                 'opp': side_of(local[1]) if len(local) > 1 else None,
                 'nat': side_of(nat[0]) if nat else None}
        if entry['home'] is None:
            continue
        out.append(entry)
    return out or None


def photo(src):
    m = re.search(r"gie\.widgets\.load\(\{id:'([^']+)',sig:'([^']+)',w:'(\d+)px',h:'(\d+)px',items:'(\d+)'", src)
    if not m:
        return None
    return {'id': m.group(1), 'sig': m.group(2), 'w': int(m.group(3)), 'h': int(m.group(4)), 'items': m.group(5)}


def first_seen(feed_rel, items):
    """When each item first showed up in the feed, from one pass over git history.
    An item counts as published the first time its id or its title was added."""
    try:
        log = subprocess.run(['git', '-C', ROOT, 'log', '--reverse', '--format=@@C %cI', '-p', '--unified=0', '--', feed_rel],
                             capture_output=True, text=True, timeout=300).stdout
    except Exception:
        return {}
    by_title = {i.get('title'): i.get('id') for i in items if i.get('title')}
    ids = {i.get('id') for i in items}
    seen, when = {}, None
    for line in log.splitlines():
        if line.startswith('@@C '):
            when = line[4:].strip()
            continue
        if not line.startswith('+') or not when:
            continue
        m = re.search(r'"id":\s*"([^"]+)"', line)
        if m and m.group(1) in ids:
            seen.setdefault(m.group(1), when)
        m = re.search(r'"title":\s*"((?:[^"\\]|\\.)*)"', line)
        if m:
            t = json.loads('"' + m.group(1) + '"')
            if t in by_title:
                seen.setdefault(by_title[t], when)
    # the earliest of the id and the title wins
    return seen


def main():
    published = {}
    getty = {}
    gp = os.path.join(ROOT, 'data', 'getty-photos.json')
    if os.path.isfile(gp):
        getty = json.load(open(gp, encoding='utf-8')).get('pages', {})
    for sport in sorted(os.listdir(os.path.join(ROOT, 'data'))):
        feed_p = os.path.join(ROOT, 'data', sport, 'feed.json')
        if not os.path.isfile(feed_p):
            continue
        feed = json.load(open(feed_p, encoding='utf-8'))
        extras = {}
        seen = first_seen(os.path.relpath(feed_p, ROOT).replace(os.sep, '/'), feed.get('items', []))
        for item in feed.get('items', []):
            p = page_path(item.get('url'))
            if not p or not item.get('id'):
                continue
            src = open(p, encoding='utf-8', errors='replace').read()
            e = {}
            t = tone(src, item.get('teams'), item.get('teams_full'))
            if t:
                e['tone'] = t
            ph = photo(src)
            if ph:
                rel = os.path.relpath(p, ROOT).replace(os.sep, '/')
                g = getty.get(rel, {})
                if g.get('photographer'):
                    ph['credit'] = g['photographer']
                e['photo'] = ph
            if seen.get(item.get('id')):
                e['published'] = seen[item['id']]
                url = item.get('url', '').split('?')[0].split('#')[0]
                if url and (url not in published or published[url] < e['published']):
                    published[url] = e['published']
            if e:
                extras[item['id']] = e
        out_p = os.path.join(ROOT, 'data', sport, 'feed-extras.json')
        new = json.dumps({'_note': 'Built by scripts/build_feed_extras.py from the pages. Do not edit by hand.', 'items': extras},
                         indent=2, ensure_ascii=False) + '\n'
        old = open(out_p, encoding='utf-8').read() if os.path.isfile(out_p) else ''
        if new != old:
            open(out_p, 'w', encoding='utf-8').write(new)
            print('updated', os.path.relpath(out_p, ROOT), len(extras), 'items')
    pub_p = os.path.join(ROOT, 'data', 'published.json')
    new = json.dumps({'_note': 'When each page was first published (UTC), by URL. Built by scripts/build_feed_extras.py.',
                      'pages': dict(sorted(published.items()))}, indent=2) + '\n'
    old = open(pub_p, encoding='utf-8').read() if os.path.isfile(pub_p) else ''
    if new != old:
        open(pub_p, 'w', encoding='utf-8').write(new)
        print('updated data/published.json', len(published), 'pages')


if __name__ == '__main__':
    main()
