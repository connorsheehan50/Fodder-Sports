#!/usr/bin/env python3
"""Send the Fodder Sports newsletter.

Two modes, chosen by NEWSLETTER_LIVE:
  test (default)  one recipient, taken from the NEWSLETTER_TEST_TO secret, subject starts "[TEST]".
  live            every confirmed, subscribed account, each with their own teams. Only runs when
                  NEWSLETTER_LIVE=true AND a mailing address and a verified sending address are set in
                  data/newsletter-config.json. NEWSLETTER_ONLY (comma-separated emails) narrows live
                  sends to those people, for a staged rollout.

Safeguards in live mode: no email if a reader's teams have nothing new; no more than one email per
min_hours_between_emails; every email carries a personal unsubscribe link plus the one-click
List-Unsubscribe header; a reader who unsubscribed is never in the audience; the send time is saved per
reader after each send, so a crash mid-run never causes repeats.

Env: RESEND_API_KEY, NEWSLETTER_TEST_TO (test), NEWSLETTER_SECRET (live), NEWSLETTER_LIVE, NEWSLETTER_ONLY.

  python scripts/send_newsletter.py             run in the mode the environment says
  python scripts/send_newsletter.py --dry-run   build everything, print who would get what, send nothing
"""
import argparse, datetime, json, os, sys, time, urllib.request, urllib.error
sys.path.insert(0, os.path.dirname(__file__))
from build_newsletter import build

STATE = 'data/newsletter-state.json'
CONFIG = 'data/newsletter-config.json'
SITE = 'https://www.foddersports.com'
SB = 'https://sqxwiiqfnmdwuknbsskr.supabase.co/rest/v1'
SB_KEY = 'sb_publishable_Dz3z6XgHueHoemn4XP4T3Q_tqzGvwfr'   # public key; the audience calls are guarded by NEWSLETTER_SECRET
DEFAULT_TEST_TEAMS = 'NFL:DET,NFL:CHI,MLB:BOS,NBA:WSH,NHL:CHI,WNBA:IND'
MAX_PER_RUN = 500


def http(url, payload, headers):
    req = urllib.request.Request(url, data=json.dumps(payload).encode(), method='POST',
                                 headers=dict(headers, **{'Content-Type': 'application/json', 'User-Agent': 'fodder-sports-newsletter/1.0'}))
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read().decode()


def rpc(name, payload):
    return json.loads(http('%s/rpc/%s' % (SB, name), payload, {'apikey': SB_KEY, 'Authorization': 'Bearer ' + SB_KEY}) or 'null')


def send(key, sender, to, subject, html, unsub_url=None):
    msg = {'from': sender, 'to': [to], 'subject': subject, 'html': html,
           'text': subject + '\n\nOpen this email in an app that shows HTML, or read the stories at ' + SITE}
    if unsub_url:
        msg['headers'] = {'List-Unsubscribe': '<%s>' % unsub_url, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click'}
    return http('https://api.resend.com/emails', msg, {'Authorization': 'Bearer ' + key})


def parse_teams(teams):
    """{'NFL': [{'abbr': 'chi'}, ...], ...} from the account -> [('NFL', 'CHI'), ...]"""
    out = []
    for sport, lst in (teams or {}).items():
        for t in lst or []:
            if t.get('abbr'):
                out.append((sport, str(t['abbr']).upper()))
    return out


def iso(s):
    return datetime.datetime.fromisoformat(s.replace('Z', '+00:00'))


def run_test(a, cfg, now):
    to = os.environ.get('NEWSLETTER_TEST_TO', '').strip()
    key = os.environ.get('RESEND_API_KEY', '').strip()
    if not a.dry_run and (not to or not key):
        print('Missing RESEND_API_KEY or NEWSLETTER_TEST_TO; nothing sent.')
        return 0
    try:
        state = json.load(open(STATE))
    except Exception:
        state = {}
    since = a.since or state.get('test') or (now - datetime.timedelta(hours=cfg['first_email_lookback_hours'])).isoformat()
    follow = [tuple(p.split(':', 1)) for p in (os.environ.get('NEWSLETTER_TEST_TEAMS') or DEFAULT_TEST_TEAMS).split(',')]
    follow = [(s.strip(), t.strip().upper()) for s, t in follow]
    subject, body = build(follow, since, None, now, None, cfg.get('address') or None)
    if not body:
        print('Nothing new for these teams since %s; no email.' % since)
        return 0
    print('Subject:', subject)
    if a.dry_run:
        print('Dry run; nothing sent.')
        return 0
    try:
        print('Sent:', send(key, cfg['from'], to, '[TEST] ' + subject, body)[:200])
    except urllib.error.HTTPError as e:
        print('Resend refused it: %s %s' % (e.code, e.read().decode()[:300]))
        return 1
    state['test'] = now.isoformat()
    json.dump(state, open(STATE, 'w'), indent=1)
    return 0


def run_live(a, cfg, now):
    secret = os.environ.get('NEWSLETTER_SECRET', '').strip()
    key = os.environ.get('RESEND_API_KEY', '').strip()
    if not secret:
        print('Live mode needs NEWSLETTER_SECRET; nothing sent.')
        return 1
    if not a.dry_run:
        if not key:
            print('Live mode needs RESEND_API_KEY; nothing sent.')
            return 1
        if not (cfg.get('address') or '').strip():
            print('Live mode needs a mailing address in %s; nothing sent.' % CONFIG)
            return 1
        if 'resend.dev' in cfg['from']:
            print('Live mode needs a verified foddersports.com sending address in %s; nothing sent.' % CONFIG)
            return 1
    only = {e.strip().lower() for e in os.environ.get('NEWSLETTER_ONLY', '').split(',') if e.strip()}
    audience = rpc('newsletter_audience', {'p_secret': secret}) or []
    if only:
        audience = [r for r in audience if r['email'].lower() in only]
    print('Audience: %d subscribed%s' % (len(audience), ' (limited by NEWSLETTER_ONLY)' if only else ''))
    gap = datetime.timedelta(hours=cfg['min_hours_between_emails'])
    sent = skipped_gap = nothing = failed = 0
    for r in audience[:MAX_PER_RUN]:
        last = iso(r['last_sent_at']) if r.get('last_sent_at') else None
        if last and now - last < gap:
            skipped_gap += 1
            continue
        since = a.since or (last.isoformat() if last else (now - datetime.timedelta(hours=cfg['first_email_lookback_hours'])).isoformat())
        unsub = '%s/unsubscribe/%s' % (SITE, r['unsub_token'])
        subject, body = build(parse_teams(r['teams']), since, None, now, unsub, cfg.get('address') or None)
        if not body:
            nothing += 1
            continue
        if a.dry_run:
            print('  would send to %s...@: %s' % (r['email'][:2], subject))
            sent += 1
            continue
        try:
            send(key, cfg['from'], r['email'], subject, body, unsub)
        except urllib.error.HTTPError as e:
            print('  FAILED for one reader: %s %s' % (e.code, e.read().decode()[:200]))
            failed += 1
            continue
        rpc('newsletter_mark_sent', {'p_secret': secret, 'p_user_ids': [r['user_id']]})
        sent += 1
        time.sleep(0.6)   # stays under Resend's 2 requests per second
    print('%s: %d %s, %d had nothing new, %d too soon after their last email, %d failed.' %
          ('Dry run' if a.dry_run else 'Done', sent, 'would be sent' if a.dry_run else 'sent', nothing, skipped_gap, failed))
    return 1 if failed else 0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--dry-run', action='store_true')
    ap.add_argument('--since', help='ISO time; overrides each reader\'s last-sent time')
    a = ap.parse_args()
    cfg = json.load(open(CONFIG))
    now = datetime.datetime.now(datetime.timezone.utc)
    if os.environ.get('NEWSLETTER_LIVE', '').lower() == 'true':
        return run_live(a, cfg, now)
    return run_test(a, cfg, now)


if __name__ == '__main__':
    sys.exit(main())
