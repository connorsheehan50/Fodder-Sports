# Fodder-Sports
## Sections for every sport

Each sport has a section page with the same tabs as the NFL (all stories, power rankings, previews, recaps, trades, breaking news):
`/nba/`, `/mlb/`, `/nhl/`, `/cfb/`, `/ncaam/`, `/ncaaw/`, `/wnba/`, `/soccer/`. The NFL keeps `/nfl/index.html`.

Stories for a sport go in `data/<slug>/feed.json` (same item format as `data/nfl/feed.json`; `type` is preview, recap, trade, or breaking).
Until a feed has items, the page says coverage is coming and points to that sport's standings, stats, and team pages.
Standings (`/standings?sport=nba`), Stats (`/stats?sport=nba`), Teams (`/teams?sport=nba`), and team pages (`/team?sport=nba&t=chi`) read ESPN live.
The full team list is `js/teams-data.js`, built by `python scripts/build_teams_data.py`.

## Sharing and social posts

- **Share buttons** (X, Reddit, Facebook, Bluesky, copy link, and the phone share sheet) are added by `js/chrome.js` to every page under `/pages/` and every power rankings page, under the headline and at the end. Any new page that loads `chrome.js` gets them automatically.
- **Link previews**: run `python scripts/add_share_meta.py` before every push. It writes the Open Graph and X card tags (between `<!-- fs:social -->` markers) from each page's `<title>` and `<meta name="description">`, so shared links show a card instead of a bare URL. Safe to run any number of times. The preview image is `img/share-card.png`.
- **Auto-posting**: `.github/workflows/social-post.yml` runs `scripts/social_post.py` after any push that adds a new item to a `data/<sport>/feed.json`, waits for the page to go live, and posts it. Bluesky turns on with the `BSKY_HANDLE` and `BSKY_APP_PASSWORD` secrets. X needs `X_API_KEY`, `X_API_SECRET`, `X_ACCESS_TOKEN`, `X_ACCESS_SECRET`, and the repository variable `X_ENABLED=true` (X charges per post). A feed item may carry an optional `"social"` field with the post text; otherwise the post is built from its type, title, and desc. Republishing an existing id never posts again.

## Photos (Getty Images free Embed)

Recaps can carry a Getty Images photo under the headline, using Getty's free Embed (no watermark; Getty's small credit bar stays).
Pick a photo on gettyimages.com, copy its page link, then run:
`python scripts/add_getty_photo.py nfl/pages/<page>.html <getty photo link> ["optional caption"]`
The script fetches the embed code and caption from Getty and logs the page in `data/getty-photos.json`.
Getty's free Embed is for non-commercial sites only: before Fodder Sports earns money, every page in that log needs its photo replaced or licensed.

## Home, My Feed, and the sport feed

The home page, My Feed (`/?tab=myfeed`), and `/nfl/` share one layout from `js/feed-home.js` and `css/feed-home.css`: a top story, three "Also leading" cards, the latest list, and the top 10.

- **Tone bars on cards** come from `data/<sport>/feed-extras.json`, which `scripts/build_feed_extras.py` builds by reading each page's coverage bars and Getty photo. A GitHub Action (`.github/workflows/feed-extras.yml`) reruns it after every push that changes a page or a feed, so page skills need no extra step. Each card shows one bar per team, the average across every side; the weighting lives only in `js/feed-home.js` and is never shown on the site.
- **Recap headlines** get each team's rank going into the game automatically, from `data/nfl/power-rankings-history.json`.
- **Top story:** previews never lead. A story leads for at most 24 hours after it goes up. Among stories published in the last 24 hours: breaking news first, then power rankings, then the most-covered story. `"lead": true` on a feed item puts it first, still only for its first 24 hours. If nothing new went up in a day, the next story from the past week takes over, so the top story changes daily.
- **Publish times** come from the git history (when an item first appeared in the feed) and are written to `data/published.json`. Every story page shows "By Fodder Sports Staff" and that time under the headline (`js/chrome.js`).
- **Links to other sites** open in a new tab on every page, whatever the page's own markup says (`js/chrome.js`).
- **Home's latest list** shows a preview once its game is within two days; the week's slate card links to all of them.
- **Home** has one card per league for the week's game previews, opening that league's feed. My Feed and `/nfl/` list every preview.
- **How It Works** lives at `/how-it-works.html`; the nav links to it from every page.

## Tab icon

The browser tab icon is the logo emblem (shield and pin, cropped from `img/fodder-logo.png`): `favicon.ico`, `favicon-32.png`, `favicon-192.png`, `favicon-512.png`, and `apple-touch-icon.png` at the site root. Every page links them in its `<head>`, `js/chrome.js` adds them to any page that lacks the tags, and browsers also find `/favicon.ico` on their own. New pages need nothing.
