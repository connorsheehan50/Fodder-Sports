#!/usr/bin/env python3
"""Send the Fodder Sports newsletter. TEST MODE ONLY: exactly one recipient, taken from the
NEWSLETTER_TEST_TO secret. There is no subscriber list here on purpose; nothing can go to
anyone else until real sending is built and approved.

Env: RESEND_API_KEY, NEWSLETTER_TEST_TO, optional NEWSLETTER_TEST_TEAMS (e.g. NFL:CHI,NBA:BOS).
State: data/newsletter-state.json holds the time of the last email, so each run only
covers stories published since then. State moves forward only after a successful send.

  python scripts/send_newsletter.py            send if the teams have anything new
  python scripts/send_newsletter.py --dry-run  build and print, send nothing
"""
import argparse, datetime, json, os, sys, urllib.request, urllib.error
sys.path.insert(0, os.path.dirname(__file__))
from build_newsletter import build

STATE = 'data/newsletter-state.json'
DEFAULT_TEAMS = 'NFL:DET,NFL:CHI,MLB:BOS,NBA:WSH,NHL:CHI,WNBA:IND'
FROM = 'Fodder Sports <onboarding@resend.dev>'  # swap for a foddersports.com address once the domain is verified


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--dry-run', action='store_true')
    ap.add_argument('--since', help='ISO time; overrides saved state')
    ap.add_argument('--out', help='also write the HTML here')
    a = ap.parse_args()

    to = os.environ.get('NEWSLETTER_TEST_TO', '').strip()
    key = os.environ.get('RESEND_API_KEY', '').strip()
    if not a.dry_run and (not to or not key):
        print('Missing RESEND_API_KEY or NEWSLETTER_TEST_TO; nothing sent.')
        return 0
    now = datetime.datetime.now(datetime.timezone.utc)
    try:
        state = json.load(open(STATE))
    except Exception:
        state = {}
    since = a.since or state.get('test') or (now - datetime.timedelta(hours=36)).isoformat()
    teams = os.environ.get('NEWSLETTER_TEST_TEAMS') or DEFAULT_TEAMS
    follow = [tuple(p.split(':', 1)) for p in teams.split(',')]
    follow = [(s.strip(), t.strip().upper()) for s, t in follow]

    subject, body = build(follow, since, None, now)
    if not body:
        print('Nothing new for these teams since %s; no email.' % since)
        return 0
    if a.out:
        open(a.out, 'w', encoding='utf-8').write(body)
    print('Subject:', subject)
    if a.dry_run:
        print('Dry run; nothing sent.')
        return 0

    payload = json.dumps({
        'from': FROM, 'to': [to], 'subject': '[TEST] ' + subject, 'html': body,
        'text': subject + '\n\nOpen this email in an app that shows HTML, or read the stories at https://www.foddersports.com',
    }).encode()
    req = urllib.request.Request('https://api.resend.com/emails', data=payload, method='POST', headers={
        'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json', 'User-Agent': 'fodder-sports-newsletter/1.0'})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            print('Sent:', r.read().decode()[:200])
    except urllib.error.HTTPError as e:
        print('Resend refused it: %s %s' % (e.code, e.read().decode()[:300]))
        return 1
    state['test'] = now.isoformat()
    json.dump(state, open(STATE, 'w'), indent=1)
    return 0


if __name__ == '__main__':
    sys.exit(main())
