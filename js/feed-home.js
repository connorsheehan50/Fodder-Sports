/* ============================================================
   FODDER SPORTS: home, My Feed, and sport feed layout
   - Home: every sport mixed by time. A league's week of game previews
     shows as one card that opens that league's feed.
   - My Feed: the same layout, only the reader's teams, previews included.
   - Sport feed (/nfl/): the same layout, that league only, previews included.
   Reads data/<sport>/feed.json plus data/<sport>/feed-extras.json (tone bars and
   Getty photos, built from the pages by scripts/build_feed_extras.py).
   Needs js/main.js (fetchJSON, escHtml, rkPickMovers) and js/chrome.js.
   ============================================================ */
(function () {
  var SPORTS = [
    { key: 'NFL', slug: 'nfl', logo: 'nfl', home: '/nfl/index.html' },
    { key: 'NBA', slug: 'nba', logo: 'nba' }, { key: 'MLB', slug: 'mlb', logo: 'mlb' },
    { key: 'NHL', slug: 'nhl', logo: 'nhl' }, { key: 'NCAAF', slug: 'cfb', logo: 'ncaa' },
    { key: 'NCAAB', slug: 'ncaam', logo: 'ncaa' }, { key: 'NCAAW', slug: 'ncaaw', logo: 'ncaa' },
    { key: 'WNBA', slug: 'wnba', logo: 'wnba' }, { key: 'Soccer', slug: 'soccer', logo: 'soccer' }
  ];
  var BY_KEY = {};
  SPORTS.forEach(function (s) { BY_KEY[s.key] = s; });
  var DAY = 864e5;
  var esc = function (s) { return window.escHtml ? window.escHtml(s) : String(s == null ? '' : s); };

  function get(path) {
    return fetch('/' + path + '?t=' + Date.now()).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }
  function logoUrl(sport, abbr) {
    var s = BY_KEY[sport] || BY_KEY.NFL;
    var a = String(abbr || '').toLowerCase();
    if (sport === 'NFL' && a === 'was') a = 'wsh';
    return 'https://a.espncdn.com/i/teamlogos/' + s.logo + '/500/' + a + '.png';
  }
  function teamColor(sport, abbr, fallback) {
    var c = window.fsTeamColor ? window.fsTeamColor(sport, abbr) : null;
    return c || fallback || '#6B6F76';
  }
  function nickname(full) {
    var parts = String(full || '').split(' ');
    if (/^(Red|White|Blue|Maple|Golden|Blue)$/.test(parts[parts.length - 2] || '')) return parts.slice(-2).join(' ');
    return parts[parts.length - 1] || '';
  }
  function weekOf(item) {
    var m = String(item.id || '').match(/-w(\d+)/) || String(item.url || '').match(/-w(\d+)/);
    return m ? Number(m[1]) : 0;
  }

  // ── Tone: one bar per team, the average across every side ──
  // Weighting is internal and never shown to readers: home 50%, national 30%, the other side 20%.
  // A side with no coverage (or no opponent at all) drops out and the rest keep their balance.
  var W = { home: 0.5, nat: 0.3, opp: 0.2 };
  function average(t) {
    var sum = 0, w = 0;
    ['home', 'nat', 'opp'].forEach(function (k) {
      if (t[k] && typeof t[k].s === 'number') { sum += W[k] * t[k].s; w += W[k]; }
    });
    return w ? sum / w : null;
  }
  function toneWord(x) {
    var a = Math.abs(x);
    if (a < 0.145) return 'Neutral';
    if (a < 0.43) return x > 0 ? 'Leaning positive' : 'Leaning critical';
    if (a < 0.75) return x > 0 ? 'Positive' : 'Critical';
    return x > 0 ? 'Glowing' : 'Harsh';
  }
  function toneHtml(item, size) {
    var tone = item.extras && item.extras.tone;
    if (!tone || !tone.length) return '';
    var rows = tone.map(function (t) {
      var x = average(t);
      if (x === null) return '';
      var w = Math.min(Math.abs(x), 1) * 50;
      var left = x >= 0 ? 50 : 50 - w;
      var color = teamColor(item.sport, t.team, t.color);
      return '<div class="fh-trow" title="' + esc(t.short + ': ' + toneWord(x).toLowerCase() + ', on average across every side') + '">' +
        '<span class="fh-tname">' + (t.team ? '<img src="' + logoUrl(item.sport, t.team) + '" alt="" loading="lazy">' : '') + '<span>' + esc(t.short) + '</span></span>' +
        '<span class="fh-track"><span class="fh-fill" style="left:' + left.toFixed(1) + '%;width:' + w.toFixed(1) + '%;background:' + color + '"></span></span>' +
        '<span class="fh-tword">' + toneWord(x) + '</span></div>';
    }).join('');
    if (!rows) return '';
    var scale = size === 'lg' ? '<div class="fh-scale"><span></span><span><span>Harsh</span><span>Neutral</span><span>Glowing</span></span><span></span></div>' : '';
    return '<div class="fh-tone ' + (size || 'sm') + '">' + rows + scale + '</div>';
  }
  function articleCount(item) {
    var tone = item.extras && item.extras.tone;
    if (!tone || !tone[0]) return 0;
    var t = tone[0];
    return ['home', 'opp', 'nat'].reduce(function (n, k) { return n + ((t[k] && t[k].n) || 0); }, 0);
  }

  // ── Titles: recaps carry each team's rank going into the game ──
  function rankedTitle(item, hist) {
    var title = item.title || '';
    if (item.type !== 'recap' || /^#/.test(title) || !hist) return title;
    var wk = hist.weeks && hist.weeks[String(weekOf(item))];
    if (!wk) return title;
    var rank = {};
    (wk.teams || []).forEach(function (t) { rank[String(t.abbr).toUpperCase()] = t.rank; });
    function abbrFor(name) {
      var full = item.teams_full || [];
      for (var i = 0; i < full.length; i++) {
        if (full[i].toLowerCase().slice(-name.length) === name.toLowerCase()) return String((item.teams || [])[i] || '').toUpperCase();
      }
      return '';
    }
    return title.replace(/^([A-Za-z0-9.' ]+?) (\d+), ([A-Za-z0-9.' ]+?) (\d+)/, function (m, a, sa, b, sb) {
      var ra = rank[abbrFor(a)], rb = rank[abbrFor(b)];
      return (ra ? '#' + ra + ' ' : '') + a + ' ' + sa + ', ' + (rb ? '#' + rb + ' ' : '') + b + ' ' + sb;
    });
  }
  function scoreLine(item) {
    var m = String(item.title || '').match(/^([A-Za-z0-9.' ]+?) (\d+), ([A-Za-z0-9.' ]+?) (\d+)( \(OT\))?/);
    return m ? m[1] + ' ' + m[2] + ' · ' + m[3] + ' ' + m[4] + (m[5] ? ' · OT' : '') : '';
  }

  // ── Graphics ──
  function gameGfx(item, tag, text) {
    var t = item.teams || [];
    if (t.length < 2) return newsGfx(item);
    var ca = teamColor(item.sport, t[0], '#333'), cb = teamColor(item.sport, t[1], '#555');
    return '<div class="fh-gfx"><div class="g-a" style="background:' + ca + '"></div><div class="g-b" style="background:' + cb + '"></div>' +
      '<div class="g-line"></div><div class="g-shine"></div>' +
      '<img class="g-logo g-la" src="' + logoUrl(item.sport, t[0]) + '" alt="" loading="lazy" onerror="this.remove()">' +
      '<img class="g-logo g-lb" src="' + logoUrl(item.sport, t[1]) + '" alt="" loading="lazy" onerror="this.remove()">' +
      '<div class="g-bar"><span class="g-tag">' + esc(tag) + '</span><span class="g-text">' + esc(text) + '</span></div></div>';
  }
  function previewGfx(item) {
    var full = item.teams_full || [];
    var m = String(item.date || '').match(/^(\w{3})\w*,.*?·\s*(.+)$/);
    var tag = m ? (m[1] + ' ' + m[2]).toUpperCase() : 'PREVIEW';
    return gameGfx(item, tag, nickname(full[0]) + ' at ' + nickname(full[1]));
  }
  function newsGfx(item) {
    var a = (item.teams || [])[0];
    var label = { breaking: 'BREAKING', trade: 'TRADE', story: 'STORY' }[item.type] || 'NEWS';
    return '<div class="fh-gfx">' + (a ? '<div class="n-band" style="background:' + teamColor(item.sport, a, '#333') + '"></div>' +
      '<img class="n-logo" src="' + logoUrl(item.sport, a) + '" alt="" loading="lazy" onerror="this.remove()">' : '') +
      '<div class="n-left"><span class="n-chip">' + label + '</span><span class="n-sub">' + esc(item.sport) + ' · ' + esc(label === 'BREAKING' ? 'NEWS' : label) + '</span></div></div>';
  }
  function rankGfx(item, hist) {
    var week = window.rkWeekFromItem ? window.rkWeekFromItem(item) : weekOf(item);
    var wk = hist && hist.weeks && hist.weeks[String(week)];
    var teams = (wk && wk.teams) || [];
    var pick = window.rkPickMovers || function () { return []; };
    var col = function (label, color, list) {
      return '<div class="r-col"><b style="color:' + color + '">' + label + '</b>' +
        list.map(function (t) { return '<img src="' + logoUrl(item.sport, t.abbr) + '" alt="" loading="lazy">'; }).join('') + '</div>';
    };
    return '<div class="fh-gfx rank"><div class="r-left"><span class="r-chip">POWER RANKINGS</span><span class="r-week">WK ' + (week || '') + '</span>' +
      '<span class="r-sub">The consensus of the national outlets</span></div>' +
      (teams.length ? '<div class="r-cols">' + col('▲ UP', '#6EE7B7', pick(teams, 1)) + col('▼ DOWN', '#FCA5A5', pick(teams, -1)) + '</div>' : '') + '</div>';
  }
  function slateGfx(slate) {
    return '<div class="fh-gfx slate"><div class="s-head"><span class="g-tag" style="font-size:3.8cqw">PREVIEWS</span><span>' + esc(slate.sport + ' WEEK ' + slate.week) + '</span></div>' +
      '<div class="s-grid">' + slate.items.slice(0, 16).map(function (p) {
        var t = p.teams || [];
        return '<div class="s-game"><img src="' + logoUrl(p.sport, t[0]) + '" alt="" loading="lazy"><i>AT</i><img src="' + logoUrl(p.sport, t[1]) + '" alt="" loading="lazy"></div>';
      }).join('') + '</div></div>';
  }
  function photoHtml(photo) {
    return '<div class="fh-getty" data-getty=\'' + esc(JSON.stringify(photo)) + '\'></div>';
  }
  function mediaHtml(item, hist) {
    var ph = item.extras && item.extras.photo;
    if (item.kind === 'slate') return '<div class="fh-media">' + slateGfx(item.slate) + '</div>';
    // Getty photos stay inside the story pages: the free embed's credit bars can't be removed, so cards use our graphics.
    if (ph && window.FS_CARD_PHOTOS) return '<div class="fh-media fh-photo">' + photoHtml(ph) + '</div>';
    var inner;
    if (item.type === 'rankings') inner = rankGfx(item, hist);
    else if (item.type === 'preview') inner = previewGfx(item);
    else if (item.type === 'recap') {
      // logos in the same order as the score line (the winner first)
      var g = item, f = item.teams_full || [];
      if (f[1] && String(item.title || '').indexOf(nickname(f[1]) + ' ') === 0) g = Object.assign({}, item, { teams: (item.teams || []).slice().reverse() });
      inner = gameGfx(g, 'FINAL', scoreLine(item) || 'FINAL');
    }
    else inner = newsGfx(item);
    return '<div class="fh-media">' + inner + '</div>';
  }

  // ── Getty embeds load as they come into view, sized to fit their box ──
  function loadGettyScript() {
    if (window.__fhGetty) return;
    window.__fhGetty = 1;
    window.gie = window.gie || function (c) { (window.gie.q = window.gie.q || []).push(c); };
    var s = document.createElement('script');
    s.src = 'https://embed-cdn.gettyimages.com/widgets.js';
    s.async = true; s.charset = 'utf-8';
    document.body.appendChild(s);
  }
  function mountGetty(el) {
    if (el.dataset.done) return;
    el.dataset.done = '1';
    var p; try { p = JSON.parse(el.getAttribute('data-getty')); } catch (e) { return; }
    var box = el.getBoundingClientRect();
    var ratio = p.w / p.h;
    // Getty adds its own 'Embed from Getty Images' line (about 16px) above the photo
    var w = Math.floor(Math.min(box.width || p.w, ((box.height || p.h + 16) - 16) * ratio, p.w));
    var h = Math.round(w / ratio);
    el.innerHTML = '<div style="width:' + w + 'px;max-width:100%"><a id="' + esc(p.id) + '" class="gie-single" href="https://www.gettyimages.com/detail/' + esc(p.items) + '" target="_blank" rel="noopener" style="color:#a7a7a7;text-decoration:none;font-weight:normal !important;border:none;display:inline-block;">Embed from Getty Images</a></div>';
    loadGettyScript();
    window.gie(function () {
      window.gie.widgets.load({ id: p.id, sig: p.sig, w: w + 'px', h: h + 'px', items: p.items, caption: false, tld: 'com', is360: false });
    });
  }
  var gettyObserver = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { gettyObserver.unobserve(e.target); mountGetty(e.target); } });
  }, { rootMargin: '400px 0px' }) : null;
  function watchGetty(root) {
    root.querySelectorAll('.fh-getty:not([data-done])').forEach(function (el) {
      if (gettyObserver) gettyObserver.observe(el); else mountGetty(el);
    });
  }

  // ── Cards ──
  var TYPE = { preview: 'Game Preview', recap: 'Game Recap', trade: 'Trade', breaking: 'Breaking', story: 'Story', rankings: 'Rankings', slate: 'Game Previews' };
  function leagueBadge(sport) {
    return window.leagueBadge ? window.leagueBadge(sport) : '<span class="card-league">' + esc(sport) + '</span>';
  }
  function card(item, style, hist) {
    var kind = item.kind === 'slate' ? 'slate' : item.type;
    var teamKeys = (item.teams || []).map(function (a) { return item.sport + ':' + String(a).toLowerCase(); }).join(' ');
    var title = item.kind === 'slate' ? item.title : rankedTitle(item, hist);
    var tone = toneHtml(item, style === 'lead' ? 'lg' : 'sm');
    var lead = style === 'lead';
    var body = '<div class="fh-meta">' + leagueBadge(item.sport) + '<span class="fh-type t-' + kind + '">' + (TYPE[kind] || esc(kind)) + '</span>' +
      '<span class="fh-date">' + esc(item.date || '') + '</span></div>' +
      '<h3 class="fh-title"><a href="' + esc(item.url || '#') + '">' + esc(title) + '</a></h3>';
    var showDesc = lead || style === 'row' || !tone;
    if (showDesc && item.desc) body += '<p class="fh-desc">' + esc(item.desc) + '</p>';
    if (tone) {
      body += '<div class="fh-tonewrap">' + (lead ? '<div class="fh-tonehead">How everyone feels about each team</div>' : '') + tone +
        (lead ? '<div class="fh-tonenote">' + (articleCount(item) ? articleCount(item) + ' articles read. ' : '') + '<b>See every side\'s take inside.</b></div>' : '') + '</div>';
    }
    if (item.kind === 'slate') body += '<span class="fh-more-link">Open the ' + esc(item.sport) + ' feed →</span>';
    var cls = { lead: 'fh-lead', tile: 'fh-tile', row: 'fh-row' }[style];
    var leadColor = lead && item.teams && item.teams[0] ? ' style="--lead:' + teamColor(item.sport, item.teams[0]) + '"' : '';
    return '<article class="fh-card ' + cls + (item.kind === 'slate' ? ' fh-slate' : '') + '" data-sport="' + esc(item.sport) + '" data-teams="' + esc(teamKeys) + '"' + leadColor + '>' +
      mediaHtml(item, hist) + '<div class="fh-body">' + body + '</div></article>';
  }

  // ── Picking what leads ──
  // Top story rules:
  // - Previews never lead. Recaps, breaking news, power rankings, trades, and stories can.
  // - A story leads for at most 24 hours after it is published. Among stories published in the
  //   last 24 hours: breaking news first, then power rankings, then the most-covered story.
  //   ("lead": true on a feed item puts it first, still only for its first 24 hours.)
  // - If nothing new came out in the last 24 hours, the next story in that order from the past
  //   week takes over each day, so the top story always changes daily.
  var PRIO = { breaking: 3, rankings: 2 };
  function leadOrder(a, b) {
    return ((b.lead ? 1 : 0) - (a.lead ? 1 : 0)) || ((PRIO[b.type] || 1) - (PRIO[a.type] || 1)) ||
      (articleCount(b) - articleCount(a)) || (b.pub - a.pub);
  }
  function pickLead(items, now) {
    var all = items.filter(function (i) { return i.type !== 'preview' && i.kind !== 'slate'; });
    if (!all.length) return null;
    var fresh = all.filter(function (i) { return now - i.pub <= DAY; }).sort(leadOrder);
    if (fresh.length) return fresh[0];
    var week = all.filter(function (i) { return now - i.pub <= 7 * DAY; });
    if (!week.length) return all.slice().sort(function (a, b) { return b.pub - a.pub; })[0];
    week.sort(function (a, b) { return ((PRIO[b.type] || 1) - (PRIO[a.type] || 1)) || (articleCount(b) - articleCount(a)) || (b.pub - a.pub); });
    var newest = Math.max.apply(null, week.map(function (i) { return i.pub; }));
    var k = Math.floor((now - newest) / DAY);
    return week[k % week.length];
  }
  function bySize(a, b) { return (articleCount(b) - articleCount(a)) || (b.time - a.time); }

  // A league's newest week of previews, while those games are still to come
  function slateFor(items, sport, now) {
    var previews = items.filter(function (i) { return i.sport === sport && i.type === 'preview' && weekOf(i); });
    if (!previews.length) return null;
    var week = Math.max.apply(null, previews.map(weekOf));
    var list = previews.filter(function (i) { return weekOf(i) === week; }).sort(function (a, b) { return a.time - b.time; });
    if (Math.max.apply(null, list.map(function (i) { return i.time; })) < now - DAY) return null;
    var first = list[0], last = list[list.length - 1];
    var matchup = function (p) { var f = p.teams_full || []; return nickname(f[0]) + '-' + nickname(f[1]); };
    var day = function (p) { var m = String(p.date || '').match(/^(\w+),/); return m ? ({ Sun: 'Sunday', Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday' }[m[1]] || m[1]) : ''; };
    var home = (BY_KEY[sport] && BY_KEY[sport].home) || '/' + BY_KEY[sport].slug + '/';
    var desc = list.length > 1
      ? 'From ' + matchup(first) + ' on ' + day(first) + ' to ' + matchup(last) + ' on ' + day(last) + ': the line, who is out, and how each side feels.'
      : matchup(first) + ' on ' + day(first) + ': the line, who is out, and how each side feels.';
    return { kind: 'slate', type: 'preview', sport: sport, time: Math.max.apply(null, list.map(function (i) { return i.time; })),
      title: 'The Week ' + week + ' Slate: Game Previews Are Live', desc: desc, date: 'Week ' + week,
      url: home + '?tab=preview', teams: [], slate: { sport: sport, week: week, items: list } };
  }

  // ── Sidebar: top 10 ──
  function renderTop10(el, data, sport) {
    if (!el || !data || !data.teams) return;
    var teams = data.teams.slice().sort(function (a, b) { return a.rank - b.rank; }).slice(0, 10);
    var home = sport === 'NFL' ? '/nfl/power-rankings.html' : '/' + BY_KEY[sport].slug + '/?tab=rankings';
    el.innerHTML = teams.map(function (t, i) {
      var mv = t.move > 0 ? '<span class="mv up">▲' + t.move + '</span>' : t.move < 0 ? '<span class="mv down">▼' + Math.abs(t.move) + '</span>' : '<span class="mv">–</span>';
      return '<a class="fh-rank" href="' + home + '" data-team="' + esc(t.abbr) + '"><span class="n">' + String(i + 1).padStart(2, '0') + '</span>' +
        '<img src="' + logoUrl(sport, t.abbr) + '" alt="" loading="lazy"><span class="nm">' + esc(t.name) + '</span>' + mv + '</a>';
    }).join('');
    var head = el.parentNode && el.parentNode.querySelector('.widget-title');
    if (head) head.textContent = 'Power Rankings: Top 10';
    var label = el.parentNode && el.parentNode.querySelector('.widget-label');
    if (label && data.week) label.textContent = sport + ' · Week ' + data.week;
  }

  // ── Main ──
  window.fsFeedHome = function (opts) {
    opts = opts || {};
    var mode = opts.mode || 'home';            // 'home' | 'mine' | 'sport'
    var only = mode === 'sport' ? (opts.sport || 'NFL') : null;
    var listEl = opts.listEl;
    var anchor = opts.topBefore;               // the element the top story goes above
    var sports = only ? [BY_KEY[only]] : SPORTS;

    return Promise.all(sports.map(function (s) {
      return Promise.all([get('data/' + s.slug + '/feed.json'), get('data/' + s.slug + '/feed-extras.json')]).then(function (r) {
        var feed = r[0], extras = (r[1] && r[1].items) || {};
        if (!feed || !feed.items || !feed.items.length) return { sport: s.key, items: [], season: feed && feed.season };
        var season = feed.season || new Date().getFullYear();
        return Promise.resolve(s.key === 'NFL' || feed.items.some(function (i) { return i.type === 'recap' || i.type === 'rankings'; })
          ? get('data/' + s.slug + '/power-rankings-history.json') : null).then(function (hist) {
          return { sport: s.key, hist: hist, items: feed.items.map(function (i) {
            var c = Object.assign({}, i);
            c.sport = i.sport || s.key;
            c.extras = extras[i.id] || null;
            c.time = window.fsItemTime ? window.fsItemTime(i, season) : 0;
            c.pub = (c.extras && Date.parse(c.extras.published)) || c.time;   // when it went up
            return c;
          }) };
        });
      });
    })).then(function (feeds) {
      var hists = {}, all = [];
      feeds.forEach(function (f) { hists[f.sport] = f.hist; all = all.concat(f.items); });
      var now = Date.now();
      all = all.filter(function (i) { return i.url && i.url !== '#'; });
      all.sort(function (a, b) { return b.time - a.time; });
      // the newest rankings per league are current; older weeks stay in the list
      var tab = opts.tab && opts.tab !== 'all' ? opts.tab : '';
      if (mode === 'mine' && window.fsFilterMyFeed) all = window.fsFilterMyFeed(all);
      if (tab) all = all.filter(function (i) { return i.type === tab; });

      var used = {};
      var take = function (i) { if (i) used[i.id || i.title] = 1; return i; };
      var free = function (i) { return !used[i.id || i.title]; };
      var hist = function (i) { return hists[i.sport]; };
      var top = [];

      if (!tab) {
        var lead = take(pickLead(all, now));
        var tiles = [];
        var currentRk = all.filter(function (i) { return i.type === 'rankings'; })[0];
        if (currentRk && free(currentRk) && now - currentRk.time < 9 * DAY) tiles.push(take(currentRk));
        if (mode === 'home') {
          SPORTS.forEach(function (s) { var sl = slateFor(all, s.key, now); if (sl) tiles.push(sl); });
        } else {
          all.filter(function (i) { return i.type === 'preview' && i.time >= now - DAY && free(i); })
            .sort(function (a, b) { return a.time - b.time; }).slice(0, 2).forEach(function (p) { tiles.push(take(p)); });
        }
        var newestNews = Math.max.apply(null, all.filter(function (i) { return i.type !== 'preview' && i.type !== 'rankings'; }).map(function (i) { return i.time; }).concat([0]));
        all.filter(function (i) { return free(i) && i.type !== 'preview' && i.type !== 'rankings' && newestNews - i.time <= 4 * DAY; })
          .sort(bySize).forEach(function (i) { if (tiles.length < 3) tiles.push(take(i)); });
        if (lead) top.push('<section class="fh-section"><h2 class="fh-h">Top story</h2>' + card(lead, 'lead', hist(lead)) + '</section>');
        if (tiles.length) top.push('<section class="fh-section"><h2 class="fh-h">Also leading</h2><div class="fh-grid">' +
          tiles.map(function (t) { return card(t, 'tile', hist(t)); }).join('') + '</div></section>');
      }

      // Home rolls every preview into its league's slate card; My Feed and sport feeds list them.
      // Home lists a preview once its game is within two days (the slate card covers the whole week);
      // My Feed and sport feeds list every preview.
      var soon = function (i) { return i.time >= now - DAY && i.time <= now + 2 * DAY; };
      var rest = all.filter(function (i) { return free(i) && !(mode === 'home' && i.type === 'preview' && !soon(i)); });
      var topEl = document.getElementById('fh-top');
      if (!topEl && anchor) {
        topEl = document.createElement('div');
        topEl.id = 'fh-top'; topEl.className = 'fh-top';
        anchor.parentNode.insertBefore(topEl, anchor);
      }
      if (topEl) { topEl.innerHTML = top.join(''); topEl.hidden = !top.length; watchGetty(topEl); }
      var banner = document.getElementById('my-feed-banner');
      if (topEl && banner && mode === 'mine' && banner.classList.contains('visible')) { topEl.parentNode.insertBefore(banner, topEl); banner.style.margin = '24px 0 0'; }
      var note = document.getElementById('feed-note');
      if (note) note.textContent = mode === 'mine' ? 'Your teams · every sport' : (mode === 'home' ? 'Every sport' : 'All teams');

      if (listEl) {
        var PAGE = 20, shown = 0;
        var label = document.getElementById('feed-label');
        if (label && label.firstChild && label.firstChild.nodeType === 3) label.firstChild.nodeValue = (mode === 'mine' ? 'More on your teams ' : 'Latest ');
        listEl.classList.add('fh-list');
        listEl.classList.remove('feed');
        var more = function () {
          var chunk = rest.slice(shown, shown + PAGE);
          shown += chunk.length;
          var btn = listEl.querySelector('.fh-showmore'); if (btn) btn.remove();
          listEl.insertAdjacentHTML('beforeend', chunk.map(function (i) { return card(i, 'row', hist(i)); }).join(''));
          if (shown < rest.length) {
            listEl.insertAdjacentHTML('beforeend', '<button type="button" class="fh-showmore">Show more</button>');
            listEl.querySelector('.fh-showmore').onclick = more;
          }
          watchGetty(listEl);
        };
        listEl.innerHTML = '';
        if (!rest.length && !top.length) {
          listEl.innerHTML = '<div class="fh-empty">' + (mode === 'mine' ? 'No stories for your teams yet.' : 'No stories yet.') + '</div>';
        } else {
          more();
        }
        if (mode === 'home' && !tab) {
          var live = {}; all.forEach(function (i) { live[i.sport] = 1; });
          if (Object.keys(live).length < 2) listEl.insertAdjacentHTML('afterend', '<div class="fh-room" id="fh-room"><b>Room for every sport</b><span>As the NBA, NHL, and the rest go live, their stories mix into this list, and each league\'s week of game previews gets one card like the NFL\'s.</span></div>');
        }
      }

      // the static schedule list on the home page is replaced by the slate cards; My Feed keeps its live one
      var sched = document.getElementById('schedule-widget');
      if (sched && mode === 'home') { var sw = sched.closest('.sidebar-widget'); if (sw) sw.hidden = true; }
      var rkEl = document.getElementById('rankings-widget');
      if (rkEl) get('data/nfl/power-rankings.json').then(function (d) { renderTop10(rkEl, d, 'NFL'); });
      if (mode !== 'sport' && rkEl && !document.getElementById('fh-promo')) {
        var widget = rkEl.closest('.sidebar-widget');
        if (widget) widget.insertAdjacentHTML('afterend', '<a class="fh-promo" id="fh-promo" href="/how-it-works.html"><b>New here?</b><span>How the tone bars and the consensus rankings work</span><b>How It Works →</b></a>');
      }
      if (window.fsPaintFavItems) window.fsPaintFavItems(true);
    });
  };
})();
