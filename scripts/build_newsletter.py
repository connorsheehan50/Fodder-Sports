"""Builds one reader's Fodder Sports email: their teams' newest stories, plus the other big
stories from the leagues they follow.

  python scripts/build_newsletter.py --teams NFL:CHI --since 2026-12-07T00:00:00Z --out email.html

What goes in:
  - Your teams: every story published since --since that involves one of the reader's teams.
  - Also big in <league>: from the same window, breaking news and power rankings always; then
    upsets (a top-10 team losing to a team ranked at least 8 spots lower); then the most-covered
    recaps. Four at most.
No email is built when none of the reader's teams have a new story (prints NOTHING and exits 3).

Email HTML is tables and inline styles only, since mail apps drop most CSS and web fonts.
--inline-images embeds the logos as data URIs (for previews; real emails link to the images).
"""
import argparse, base64, datetime, html, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://www.foddersports.com'
SLUG = {'NFL': 'nfl', 'NBA': 'nba', 'MLB': 'mlb', 'NHL': 'nhl', 'NCAAF': 'cfb', 'NCAAB': 'ncaam', 'NCAAW': 'ncaaw', 'WNBA': 'wnba', 'Soccer': 'soccer'}
LOGO_DIR = {'NFL': 'nfl', 'NBA': 'nba', 'MLB': 'mlb', 'NHL': 'nhl', 'WNBA': 'wnba', 'NCAAF': 'ncaa', 'NCAAB': 'ncaa', 'NCAAW': 'ncaa', 'Soccer': 'soccer'}
TYPE = {'recap': ('Game Recap', '#1A6B3A'), 'preview': ('Game Preview', '#0A0A0A'), 'trade': ('Trade', '#B08A00'),
        'breaking': ('Breaking', '#FF4D00'), 'rankings': ('Rankings', '#1D4ED8'), 'story': ('Story', '#2D1050')}
W = {'home': 0.5, 'nat': 0.3, 'opp': 0.2}   # internal only, same as js/feed-home.js
FONT = "Arial, Helvetica, sans-serif"
HEAD = "'Arial Narrow', Arial, Helvetica, sans-serif"
esc = lambda s: html.escape(str(s or ''), quote=True)


def load(path, default=None):
    p = os.path.join(ROOT, path)
    return json.load(open(p, encoding='utf-8')) if os.path.isfile(p) else default


def team_colors():
    src = open(os.path.join(ROOT, 'js', 'chrome.js'), encoding='utf-8').read()
    m = re.search(r'var NFL_COLORS = \{(.*?)\};', src, re.S)
    return {k.upper(): v for k, v in re.findall(r"(\w+):\s*'(#[0-9A-Fa-f]{6})'", m.group(1))} if m else {}


def average(t):
    s = w = 0.0
    for k in ('home', 'nat', 'opp'):
        if t.get(k) and isinstance(t[k].get('s'), (int, float)):
            s += W[k] * t[k]['s']; w += W[k]
    return s / w if w else None


def word(x):
    a = abs(x)
    if a < 0.145: return 'Neutral'
    if a < 0.43: return 'Leaning positive' if x > 0 else 'Leaning critical'
    if a < 0.75: return 'Positive' if x > 0 else 'Critical'
    return 'Glowing' if x > 0 else 'Harsh'


def ranked_title(item, ranks):
    t = item.get('title', '')
    if item.get('type') != 'recap' or t.startswith('#') or not ranks:
        return t
    full = item.get('teams_full') or []
    abbrs = [a.upper() for a in item.get('teams') or []]
    def rank_for(name):
        for f, a in zip(full, abbrs):
            if f.lower().endswith(name.lower()):
                return ranks.get(a)
    def sub(m):
        ra, rb = rank_for(m.group(1)), rank_for(m.group(3))
        return ('#%s ' % ra if ra else '') + m.group(1) + ' ' + m.group(2) + ', ' + ('#%s ' % rb if rb else '') + m.group(3) + ' ' + m.group(4)
    return re.sub(r"^([A-Za-z0-9.' ]+?) (\d+), ([A-Za-z0-9.' ]+?) (\d+)", sub, t, count=1)


def score(item):
    m = re.match(r"^([A-Za-z0-9.' ]+?) (\d+), ([A-Za-z0-9.' ]+?) (\d+)", item.get('title', ''))
    return m.groups() if m else None


def upset(item, ranks):
    """A top-10 team lost to a team ranked at least 8 spots lower."""
    s = score(item)
    if not s or not ranks:
        return False
    full = item.get('teams_full') or []
    abbrs = [a.upper() for a in item.get('teams') or []]
    def r(name):
        for f, a in zip(full, abbrs):
            if f.lower().endswith(name.lower()):
                return ranks.get(a)
    win, lose = r(s[0]), r(s[2])
    return bool(win and lose and lose <= 10 and win - lose >= 8)


def articles(item):
    t = (item.get('extras', {}).get('tone') or [None])[0]
    return sum(((t.get(k) or {}).get('n') or 0) for k in ('home', 'opp', 'nat')) if t else 0


class Images:
    def __init__(self, inline):
        self.inline = inline
    def logo(self, sport, abbr):
        a = abbr.lower()
        if self.inline:
            p = os.path.join(self.inline, a + '.png')
            if os.path.isfile(p):
                return 'data:image/png;base64,' + base64.b64encode(open(p, 'rb').read()).decode()
        return 'https://a.espncdn.com/i/teamlogos/%s/500/%s.png' % (LOGO_DIR.get(sport, 'nfl'), 'wsh' if a == 'was' else a)
    def site_logo(self):
        if self.inline:
            p = os.path.join(ROOT, 'img', 'fodder-logo-header.png')
            return 'data:image/png;base64,' + base64.b64encode(open(p, 'rb').read()).decode()
        return SITE + '/img/fodder-logo-header.png'


def chip(item, label=None, color=None):
    name, bg = TYPE.get(item.get('type'), ('Story', '#2D1050'))
    return ('<span style="display:inline-block;font-family:%s;font-size:11px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;'
            'color:#ffffff;background:%s;padding:3px 7px;border-radius:2px">%s</span>') % (HEAD, color or bg, esc(label or name))


def tone_rows(item, colors, img):
    out = []
    for t in item.get('extras', {}).get('tone') or []:
        x = average(t)
        if x is None:
            continue
        w = round(min(abs(x), 1) * 50)
        left = 50 - w if x < 0 else 50
        right = 100 - left - w
        color = colors.get((t.get('team') or '').upper()) or t.get('color') or '#6B6F76'
        cells = ''
        if left: cells += '<td width="%d%%" style="background:#E9E5DC;height:10px;font-size:0;line-height:0">&nbsp;</td>' % left
        if w: cells += '<td width="%d%%" style="background:%s;height:10px;font-size:0;line-height:0">&nbsp;</td>' % (w, color)
        if right: cells += '<td width="%d%%" style="background:#E9E5DC;height:10px;font-size:0;line-height:0">&nbsp;</td>' % right
        out.append(
            '<tr><td width="34%" style="padding:5px 8px 5px 0;font-family:' + HEAD + ';font-size:14px;font-weight:bold;text-transform:uppercase;color:#0A0A0A;white-space:nowrap">'
            '<img src="' + img.logo(item['sport'], t.get('team') or '') + '" width="18" height="18" alt="" style="vertical-align:middle;border:0;margin-right:6px">' + esc(t.get('short')) + '</td>'
            '<td style="padding:5px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;border-radius:5px;overflow:hidden"><tr>' + cells + '</tr></table></td>'
            '<td width="30%" align="right" style="padding:5px 0 5px 10px;font-family:' + HEAD + ';font-size:14px;font-weight:bold;color:#3E4248;white-space:nowrap">' + word(x) + '</td></tr>')
    if not out:
        return ''
    return ('<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:14px;border-top:1px solid #E0DDD5;padding-top:10px">'
            '<tr><td colspan="3" style="padding:10px 0 4px;font-family:' + HEAD + ';font-size:11px;font-weight:bold;letter-spacing:1.5px;text-transform:uppercase;color:#5C6067">How everyone feels about each team</td></tr>'
            + ''.join(out) + '</table>')


def main_card(item, ranks, colors, img):
    url = SITE + item['url'].replace('.html', '')
    return (
        '<tr><td style="padding:0 0 16px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border:1px solid #E0DDD5;border-left:5px solid '
        + (colors.get((item.get('focus') or '').upper()) or '#FF4D00') + ';border-radius:6px">'
        '<tr><td style="padding:20px 22px">'
        + chip(item) + '<span style="font-family:' + FONT + ';font-size:12px;color:#5C6067;margin-left:8px">' + esc(item.get('date')) + '</span>'
        '<h2 style="margin:12px 0 8px;font-family:' + HEAD + ';font-size:24px;line-height:1.15;color:#0A0A0A;font-weight:bold">'
        '<a href="' + url + '" style="color:#0A0A0A;text-decoration:none">' + esc(ranked_title(item, ranks)) + '</a></h2>'
        '<p style="margin:0;font-family:' + FONT + ';font-size:15px;line-height:1.5;color:#3E4248">' + esc(item.get('desc')) + '</p>'
        + tone_rows(item, colors, img) +
        '<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:16px"><tr><td style="background:#FF4D00;border-radius:4px">'
        '<a href="' + url + '" style="display:inline-block;padding:10px 18px;font-family:' + HEAD + ';font-size:14px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;color:#ffffff;text-decoration:none">'
        + {'recap': 'Read the recap', 'preview': 'Read the preview', 'trade': 'Read the trade breakdown', 'rankings': 'See the rankings'}.get(item.get('type'), 'Read the story') +
        ' &rarr;</a></td></tr></table></td></tr></table></td></tr>')


def small_row(item, ranks, img, label=None, color=None):
    url = SITE + item['url'].replace('.html', '')
    teams = item.get('teams') or []
    logos = ''.join('<img src="%s" width="22" height="22" alt="" style="border:0;display:block;margin:0 0 4px">' % img.logo(item['sport'], a) for a in teams[:2])
    return (
        '<tr><td style="padding:14px 0;border-top:1px solid #E0DDD5"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>'
        '<td width="34" valign="top" style="padding-right:12px">' + logos + '</td>'
        '<td valign="top">' + chip(item, label, color) +
        '<div style="margin:7px 0 4px;font-family:' + HEAD + ';font-size:18px;line-height:1.2;font-weight:bold"><a href="' + url + '" style="color:#0A0A0A;text-decoration:none">' + esc(ranked_title(item, ranks)) + '</a></div>'
        '<div style="font-family:' + FONT + ';font-size:14px;line-height:1.45;color:#4A4E55">' + esc(item.get('desc')) + '</div>'
        '</td></tr></table></td></tr>')


def build(follow, since, inline=None, now=None, unsub_url=None, address=None):
    colors, img = team_colors(), Images(inline)
    since_t = datetime.datetime.fromisoformat(since.replace('Z', '+00:00'))
    mine, major, sports_used, names = [], [], [], []
    ranks_by = {}
    for sport in sorted({s for s, _ in follow}):
        slug = SLUG.get(sport)
        feed = load('data/%s/feed.json' % slug, {}) or {}
        extras = (load('data/%s/feed-extras.json' % slug, {}) or {}).get('items', {})
        hist = load('data/%s/power-rankings-history.json' % slug, {}) or {}
        mine_abbrs = {a for s, a in follow if s == sport}
        fresh = []
        for i in feed.get('items', []):
            e = extras.get(i.get('id'), {})
            if not e.get('published'):
                continue
            if datetime.datetime.fromisoformat(e['published'].replace('Z', '+00:00')) < since_t:
                continue
            i = dict(i, sport=sport, extras=e)
            fresh.append(i)
        # a preview is stale once the game's recap is out; skip it
        def gk(i):
            m = re.search(r'-w(\d+)', i.get('id', ''))
            return (frozenset(t.upper() for t in (i.get('teams') or [])), m.group(1) if m else None)
        played = {gk(i) for i in fresh if i.get('type') == 'recap'}
        fresh = [i for i in fresh if not (i.get('type') == 'preview' and gk(i) in played)]
        def ranks_for(item):
            m = re.search(r'-w(\d+)', item.get('id', ''))
            wk = (hist.get('weeks') or {}).get(m.group(1)) if m else None
            return {t['abbr'].upper(): t['rank'] for t in (wk or {}).get('teams', [])}
        for i in fresh:
            i['ranks'] = ranks_for(i)
            hit = [a for a in (i.get('teams') or []) if a.upper() in mine_abbrs]
            if hit:
                i['focus'] = hit[0]
                mine.append(i)
        rest = [i for i in fresh if i not in mine and i.get('type') != 'preview']
        pick = [i for i in rest if i.get('type') in ('breaking', 'rankings')]
        ups = [i for i in rest if i.get('type') == 'recap' and upset(i, i['ranks']) and i not in pick]
        big = sorted([i for i in rest if i.get('type') in ('recap', 'trade') and i not in pick and i not in ups], key=articles, reverse=True)
        chosen = (pick + ups + big)[:4]
        for i in chosen:
            i['label'] = 'Upset' if i in ups else None
        major.append((sport, chosen))
    if not mine:
        return None, None
    lead = mine[0]
    subject = ranked_title(lead, lead['ranks'])
    subject = re.sub(r':.*$', '', subject) if lead.get('type') == 'recap' else subject
    extra = sum(len(c) for _, c in major) + len(mine) - 1
    subject += ' and %d more stories' % extra if extra else ''
    team_names = []
    for s, a in follow:
        for i in mine:
            for f, ab in zip(i.get('teams_full') or [], i.get('teams') or []):
                if ab.upper() == a and f not in team_names:
                    team_names.append(f)
    now = now or datetime.datetime.now(datetime.timezone.utc)
    from zoneinfo import ZoneInfo
    when = now.astimezone(ZoneInfo('America/New_York'))
    date_txt = when.strftime('%a, %b. ') + str(when.day)

    yours = ''.join(main_card(i, i['ranks'], colors, img) for i in mine)
    also = ''
    for sport, chosen in major:
        if chosen:
            also += ('<tr><td style="padding:12px 0 2px;font-family:' + HEAD + ';font-size:13px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:#0A0A0A">Also big in the ' + esc(sport) + '</td></tr>'
                     + ''.join(small_row(i, i['ranks'], img, i.get('label'), '#A1261B' if i.get('label') else None) for i in chosen))
    following = ', '.join(team_names) or 'your teams'
    body = (
        '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(subject) + '</title></head>'
        '<body style="margin:0;padding:0;background:#F5F2EB">'
        '<div style="display:none;max-height:0;overflow:hidden;color:transparent">' + esc(lead.get('desc')) + '</div>'
        '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F5F2EB"><tr><td align="center" style="padding:24px 12px">'
        '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">'
        '<tr><td style="padding:0 0 18px;border-bottom:3px solid #FF4D00"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>'
        '<td><a href="' + SITE + '"><img src="' + img.site_logo() + '" width="112" height="56" alt="Fodder Sports" style="border:0;display:block"></a></td>'
        '<td align="right" style="font-family:' + HEAD + ';font-size:12px;font-weight:bold;letter-spacing:1.5px;text-transform:uppercase;color:#5C6067">Your teams<br><span style="color:#0A0A0A">' + esc(date_txt) + '</span></td>'
        '</tr></table></td></tr>'
        '<tr><td style="padding:22px 0 12px;font-family:' + HEAD + ';font-size:13px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:#0A0A0A">New on your teams</td></tr>'
        + yours + also +
        '<tr><td style="padding:22px 0 0;border-top:1px solid #E0DDD5;font-family:' + FONT + ';font-size:12px;line-height:1.6;color:#6B6F76">'
        'You get this email because you follow the ' + esc(following) + ' on Fodder Sports. '
        '<a href="' + SITE + '/account" style="color:#C2410C">Change your teams</a> &middot; <a href="' + esc(unsub_url or SITE + '/account') + '" style="color:#C2410C">Unsubscribe</a><br>'
        'Written with AI from published coverage. <a href="' + SITE + '/how-it-works" style="color:#C2410C">How it works</a><br>'
        'Fodder Sports &middot; ' + esc(address or '[mailing address required before launch]') +
        '</td></tr></table></td></tr></table></body></html>')
    return subject, body


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--teams', required=True, help='e.g. NFL:CHI,NBA:BOS')
    ap.add_argument('--since', required=True, help='ISO time of the reader\'s last email')
    ap.add_argument('--out', required=True)
    ap.add_argument('--now', help='send time (ISO), for previews; default is now')
    ap.add_argument('--inline-images', help='folder of <abbr>.png logos to embed (previews only)')
    a = ap.parse_args()
    follow = [tuple(p.split(':', 1)) for p in a.teams.split(',')]
    follow = [(s, t.upper()) for s, t in follow]
    now = datetime.datetime.fromisoformat(a.now.replace('Z', '+00:00')) if a.now else None
    subject, body = build(follow, a.since, a.inline_images, now)
    if not body:
        print('NOTHING'); sys.exit(3)
    open(a.out, 'w', encoding='utf-8').write(body)
    print(subject)
