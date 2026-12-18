/* Stats page: league leaders, player stats, team stats for the current season (or the latest one a finished sport has had).
   Tabs and sorting change in place (no new URL). Ranks share a number when rows tie. Lists stop at 50. */
(function () {
  var F = window.FS, S = window.FS_STATS, E = F.esc;
  var SPORT = F.sportFromUrl(), C = F.sports[SPORT];
  var MAX = 50;

  // Player tables. cols: 'cat' = every column in that ESPN category; ['cat','name'] = one column.
  // sort = the column ESPN ranks by first ("cat.name"), asc = lower is better, rate = a rate stat (ESPN's "qualified" rule applies)
  var HOOPS = [
    { label: 'Per game', sort: 'offensive.avgPoints', rate: 1, cols: [['general', 'gamesPlayed'], ['general', 'avgMinutes'], ['offensive', 'avgPoints'],
      ['general', 'avgRebounds'], ['offensive', 'avgAssists'], ['defensive', 'avgSteals'], ['defensive', 'avgBlocks'], ['offensive', 'avgTurnovers'],
      ['offensive', 'fieldGoalPct'], ['offensive', 'avgThreePointFieldGoalsMade'], ['offensive', 'threePointFieldGoalPct'], ['offensive', 'freeThrowPct'],
      ['general', 'doubleDouble']] },
    { label: 'Totals', sort: 'offensive.points', cols: [['general', 'gamesPlayed'], ['general', 'minutes'], ['offensive', 'points'], ['general', 'rebounds'],
      ['offensive', 'assists'], ['defensive', 'steals'], ['defensive', 'blocks'], ['offensive', 'turnovers'], ['offensive', 'fieldGoalsMade'],
      ['offensive', 'fieldGoalsAttempted'], ['offensive', 'threePointFieldGoalsMade'], ['offensive', 'threePointFieldGoalsAttempted'],
      ['offensive', 'freeThrowsMade'], ['offensive', 'freeThrowsAttempted']] }
  ];
  var FOOTBALL = [
    { label: 'Passing', param: 'offense:passing', sort: 'passing.passingYards', cols: [['general', 'gamesPlayed'], 'passing'] },
    { label: 'Rushing', param: 'offense:rushing', sort: 'rushing.rushingYards', cols: [['general', 'gamesPlayed'], 'rushing'] },
    { label: 'Receiving', param: 'offense:receiving', sort: 'receiving.receivingYards', cols: [['general', 'gamesPlayed'], 'receiving'] },
    { label: 'Defense', param: 'defense:defensive', sort: 'defensive.totalTackles', cols: [['general', 'gamesPlayed'], 'defensive', 'defensiveinterceptions'] },
    { label: 'Kicking', param: 'specialTeams:kicking', sort: 'kicking.fieldGoalsMade', cols: [['general', 'gamesPlayed'], 'kicking'] },
    { label: 'Punting', param: 'specialTeams:punting', sort: 'punting.punts', cols: [['general', 'gamesPlayed'], 'punting'] }
  ];
  var GROUPS = {
    NFL: FOOTBALL, NCAAF: FOOTBALL.slice(0, 4),
    NBA: HOOPS, WNBA: HOOPS.slice(0, 1), NCAAB: HOOPS, NCAAW: HOOPS,
    MLB: [
      { label: 'Batting', param: 'batting', sort: 'batting.avg', rate: 1, cols: ['batting'] },
      { label: 'Pitching', param: 'pitching', sort: 'pitching.ERA', asc: true, rate: 1, cols: ['pitching'] }
    ],
    NHL: [
      { label: 'Skaters', param: 'skaters', sort: 'offensive.points', cols: [['general', 'games'], ['offensive', 'goals'], ['offensive', 'assists'],
        ['offensive', 'points'], ['general', 'plusMinus'], ['penalties', 'penaltyMinutes'], ['offensive', 'powerPlayGoals'], ['offensive', 'powerPlayAssists'],
        ['offensive', 'shotsTotal'], ['offensive', 'shootingPct'], ['offensive', 'gameWinningGoals'], ['offensive', 'faceoffPercent'], ['general', 'timeOnIcePerGame']] },
      { label: 'Goalies', param: 'goalies', sort: 'defensive.savePct', rate: 1, cols: [['general', 'games'], ['general', 'wins'], ['general', 'losses'],
        ['defensive', 'overtimeLosses'], ['defensive', 'avgGoalsAgainst'], ['defensive', 'shotsAgainst'], ['defensive', 'goalsAgainst'],
        ['defensive', 'saves'], ['defensive', 'savePct'], ['defensive', 'shutouts']] }
    ],
    Soccer: [{ label: 'Goals', key: 'goalsLeaders' }, { label: 'Assists', key: 'assistsLeaders' }]
  };

  // Which way is "better" for a stat. LOWER_OWN: lower is better for the team itself (turnovers, penalties, runs allowed...).
  // On the Defense side the table shows what opponents did, so the direction flips.
  var LOWER_OWN = /^(interceptions|sacks|sackYardsLost|rushingFumbles|rushingFumblesLost|receivingFumbles|receivingFumblesLost|totalPenalties|totalPenaltyYards|turnovers|avgTurnovers|ERA|WHIP|losses|errors|goalsAgainst|avgGoalsAgainst|shotsAgainst|overtimeLosses|penaltyMinutes|avgFouls|fouls|technicalFouls|opponentAvg|earnedRuns|puntsBlocked|firstDownsPenalty)$/;
  function lowerBetter(cat, name, side) {
    var base = LOWER_OWN.test(name) || (cat === 'batting' && name === 'strikeouts') || (cat === 'pitching' && /^(hits|walks|homeRuns)$/.test(name));
    return side ? !base : base;
  }
  var RATE = /(avg|Avg|Pct|ERA|WHIP|OPS|Rating|QBR|PerGame|PerNine|yardsPer|plusMinus)/;   // player stats that ESPN qualifies by volume

  // Team columns whose ESPN labels clash or are wrong
  var LABEL_FIX = { 'passing.totalYards': 'TOT YDS', 'passing.yardsPerGame': 'TOT YDS/G', 'passing.totalPoints': 'PTS', 'passing.totalPointsPerGame': 'PTS/G',
    'miscellaneous.firstDowns': '1ST', 'miscellaneous.turnOverDifferential': 'TO DIFF' };
  var DROP = { 'receiving.yardsPerGame': 1, 'miscellaneous.totalTakeaways': 1, 'miscellaneous.totalGiveaways': 1, 'offensive.threePointPct': 1 };
  // Column each team table is sorted by first
  var DEFSORT = { passing: 'passingYards', rushing: 'rushingYards', receiving: 'receivingYards', miscellaneous: 'firstDowns', returning: 'kickReturnYards',
    kicking: 'fieldGoalsMade', punting: 'punts', offensive: ['avgPoints', 'avgGoals'], defensive: ['avgSteals', 'avgGoalsAgainst'], differential: 'avgPointsDifferential',
    batting: 'avg', pitching: 'ERA', fielding: 'fieldingPct', penalties: 'penaltyMinutes', turnovers: 'tot' };

  var state = {
    tab: 'leaders', group: 0, side: 0, teamCat: null,
    league: C.leagues ? C.leagues[0][0] : null,
    type: '2', sort: null, dir: 1     // sort: player = "cat.name"; team = the column's key
  };
  function $(id) { return document.getElementById(id); }
  function path() { return C.soccer ? 'soccer/' + state.league : C.path; }
  function leagueName() { return (C.leagues.filter(function (l) { return l[0] === state.league; })[0] || [])[1] || ''; }
  var teamBits = function (t) { return S.teamBits(SPORT, t); };
  var n = S.n;
  function sportKey() { return SPORT === 'NCAAB' ? 'ncaam' : SPORT.toLowerCase(); }
  function noRows(what) { return '<div class="sp-msg">No ' + what + ' for this season yet.</div>'; }

  // ── Leaders ────────────────────────────────────────────────
  function leadersUrl() {
    if (C.soccer) return F.API + 'site/v2/sports/' + path() + '/statistics';
    return F.WEB + 'site/v3/sports/' + path() + '/leaders?limit=5&seasontype=' + state.type;
  }
  // The number on a leader card. ESPN's displayValue is sometimes wrong, so the exact value is used where it can be:
  // half sacks are rounded up (13.5 shows as 14), x.x5 averages are rounded down (28.05 shows as 28.0), college free-throw % is a 0 to 1 fraction,
  // and MLB entries carry a whole stat line instead of the number.
  function leaderVal(l, soccerKey, cat) {
    if (soccerKey) return l.value != null ? String(l.value) : (/(\d+)\s*$/.exec(l.displayValue || '') || [])[1] || '';
    var d = l.displayValue, v = l.value;
    if (typeof v !== 'number') return d;
    if (/^(fieldGoalPercentage|FreeThrowPct|3PointPct)$/.test(cat || '')) return (v <= 1 ? v * 100 : v).toFixed(1);
    if (d && /[A-Za-z]/.test(d)) {
      if (/^(avg|OPS|onBasePct|slugAvg)$/.test(cat)) { var t = v.toFixed(3); return v < 1 ? t.replace(/^0/, '') : t; }
      if (/^(ERA|WHIP)$/.test(cat)) return v.toFixed(2);
      return String(Math.round(v));
    }
    if (/^[\d,]+$/.test(d || '')) return v % 1 !== 0 ? String(v) : (d.length >= 4 && /^\d+$/.test(d) ? Number(d).toLocaleString('en-US') : d);
    var m = /^\d*\.(\d+)$/.exec(d || '');
    if (m && d.charAt(0) !== '.') { var f = Math.pow(10, m[1].length); return (Math.round(v * f + 1e-4) / f).toFixed(m[1].length); }
    return d;
  }
  function seeAll(cat) {
    if (!(S.FULL[SPORT] || {})[cat]) return '';
    var q = 'sport=' + sportKey() + '&cat=' + encodeURIComponent(cat) + (C.soccer ? '&league=' + state.league : '&type=' + state.type);
    return '<a class="ld-more" href="/leaders?' + q + '">See top 50 →</a>';
  }
  function card(title, list, cat, soccerKey) {
    list = list.slice(0, 5);
    if (!list.length) return '';
    var top = list[0], a = top.athlete || {}, tb = teamBits(top.team || a.team);
    var hs = a.headshot && a.headshot.href ? a.headshot.href : '';
    var rk = S.ranks(list.map(function (l) { return n(leaderVal(l, soccerKey, cat)); }));
    return '<div class="ld-card" data-cat="' + E(cat || '') + '"><h3>' + E(title) + '</h3>' +
      '<div class="ld-top">' + (hs ? '<img class="hs" src="' + E(hs) + '" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'">' : '') +
      '<div class="who"><div class="nm">' + E(a.displayName || '') + '</div><div class="tm">' + tb.link +
      (a.position && a.position.abbreviation ? ' · ' + E(a.position.abbreviation) : '') + '</div></div>' +
      '<div class="val">' + E(leaderVal(top, soccerKey, cat)) + '</div></div>' +
      list.slice(1).map(function (l, i) {
        var la = l.athlete || {}, t = teamBits(l.team || la.team);
        return '<div class="ld-row"><span class="rk">' + rk[i + 1] + '</span><span class="nm">' + E(la.displayName || '') + '</span>' +
          '<span class="tm">' + t.link + '</span><span class="val">' + E(leaderVal(l, soccerKey, cat)) + '</span></div>';
      }).join('') + seeAll(cat) + '</div>';
  }
  // Basketball shooting-percentage cards are built from the same qualified list as their top-50 page, so the two always agree
  // (ESPN's own leader card for these mixes in players with too few shots, and shows college free-throw % as 1.0).
  function rowsCard(title, res, cfg, cat) {
    var R = res.R, rows = res.rows.slice(0, 5);
    if (!rows.length) return '';
    var key = cfg.cat + '.' + cfg.name;
    var rk = S.ranks(rows.map(function (r) { return R.num(r, key); }));
    function who(r) { var a = r.athlete || {}; return { a: a, t: teamBits({ abbreviation: a.teamShortName, id: a.teamId }) }; }
    var top = who(rows[0]), hs = top.a.headshot && top.a.headshot.href ? top.a.headshot.href : '';
    return '<div class="ld-card" data-cat="' + E(cat) + '"><h3>' + E(title) + '</h3>' +
      '<div class="ld-top">' + (hs ? '<img class="hs" src="' + E(hs) + '" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'">' : '') +
      '<div class="who"><div class="nm">' + E(top.a.displayName || '') + '</div><div class="tm">' + top.t.link +
      (top.a.position && top.a.position.abbreviation ? ' · ' + E(top.a.position.abbreviation) : '') + '</div></div>' +
      '<div class="val">' + E(R.raw(rows[0], key)) + '</div></div>' +
      rows.slice(1).map(function (r, i) {
        var w = who(r);
        return '<div class="ld-row"><span class="rk">' + rk[i + 1] + '</span><span class="nm">' + E(w.a.displayName || '') + '</span><span class="tm">' + w.t.link +
          '</span><span class="val">' + E(R.raw(r, key)) + '</span></div>';
      }).join('') + seeAll(cat) + '</div>';
  }
  function upgradeCards(body, my) {
    var cfgs = S.FULL[SPORT] || {};
    Array.prototype.forEach.call(body.querySelectorAll('.ld-card'), function (el) {
      var cat = el.getAttribute('data-cat'), cfg = cfgs[cat];
      if (!cfg || !cfg.made) return;
      S.leaderRows(SPORT, C.path, cfg, state.type).then(function (res) {
        if (my !== reqId || !el.parentNode) return;
        var html = rowsCard(cfg.label, res, cfg, cat);
        if (html) { var t = document.createElement('div'); t.innerHTML = html; el.parentNode.replaceChild(t.firstChild, el); }
      }).catch(function () {});
    });
  }
  function renderLeaders(d) {
    if (C.soccer) {
      var h = (d.stats || []).map(function (s) { return card(s.displayName || s.name, s.leaders || [], s.name, s.name); }).join('');
      return h ? '<div class="ld-grid">' + h + '</div>' : noRows('leaders');
    }
    var cats = ((d.leaders && d.leaders.categories) || []);
    var by = {}; cats.forEach(function (c) { by[c.name] = c; });
    var order = (C.leaders || []).filter(function (k) { return by[k]; });
    if (!order.length) order = cats.slice(0, 8).map(function (c) { return c.name; });
    var h2 = order.map(function (k) { return card(by[k].displayName, by[k].leaders || [], k); }).join('');
    return h2 ? '<div class="ld-grid">' + h2 + '</div>' : noRows('leaders');
  }

  // ── Player tables ──────────────────────────────────────────
  function curSort(g) { return state.sort || (g.sort + ':' + (g.asc ? 'asc' : 'desc')); }
  function sk0(g) { return curSort(g).split(':')[0]; }
  function sortName(g) { return (curSort(g).split(':')[0].split('.')[1]) || ''; }
  function playersUrl(g) {
    var cs = curSort(g).split(':'), sk = cs[0], nm = sk.split('.')[1];
    var hoops = !!S.BASKETBALL[SPORT], pool = hoops && S.PCT_COLS[nm];
    var rate = state.sort ? RATE.test(nm) : !!g.rate;
    // a shooting-percentage sort pulls the players with the most made shots, then ranks them by percentage here (see stats-config.js)
    return S.playersUrl(SPORT, C.path, { sort: pool ? S.MADE_KEYS[pool][1] : sk.replace(/^defensiveinterceptions\./, 'defensiveInterceptions.'), asc: pool ? false : cs[1] === 'asc',
      q: rate && !S.COLLEGE_HOOPS[SPORT] && !pool, param: SPORT === 'NCAAF' && g.param === 'defense:defensive' ? 'defense' : g.param, type: state.type });
  }
  function buildCols(d, g) {
    var idx = {};
    (d.categories || []).forEach(function (c) { if (c.labels && c.labels.length && !idx[c.name]) idx[c.name] = c; });
    var cols = [];
    g.cols.forEach(function (spec) {
      if (typeof spec === 'string') {
        var c = idx[spec]; if (!c) return;
        c.names.forEach(function (nm, i) { cols.push({ cat: spec, name: nm, label: c.labels[i], title: (c.displayNames || [])[i] || '' }); });
      } else {
        var c2 = idx[spec[0]]; if (!c2) return;
        var i2 = c2.names.indexOf(spec[1]); if (i2 < 0) return;
        cols.push({ cat: spec[0], name: spec[1], label: c2.labels[i2], title: (c2.displayNames || [])[i2] || '' });
      }
    });
    var seen = {};
    return cols.filter(function (c) { var k = c.cat + '.' + c.name; if (seen[k]) return false; seen[k] = 1; return true; });
  }
  function renderPlayers(d, g) {
    var cols = buildCols(d, g), R = S.athleteReader(d);
    var rows = d.athletes || [], nm = sortName(g), pool = S.BASKETBALL[SPORT] && S.PCT_COLS[nm];
    if ((S.COLLEGE_HOOPS[SPORT] && RATE.test(nm)) || pool) rows = S.qualifyHoops(rows, R.num, { gp: !!S.COLLEGE_HOOPS[SPORT], made: pool || null, sport: SPORT });
    if (pool) {
      var pk = sk0(g), asc = /:asc$/.test(curSort(g));
      rows = rows.map(function (r, i) { return { r: r, v: R.num(r, pk), i: i }; }).filter(function (x) { return x.v !== null; })
        .sort(function (a, b) { return (asc ? a.v - b.v : b.v - a.v) || (a.i - b.i); }).map(function (x) { return x.r; });
    }
    rows = rows.slice(0, MAX);
    if (!rows.length || !cols.length) return noRows('player stats');
    var cs = curSort(g), sk = cs.split(':')[0], skLow = sk.toLowerCase();
    var vals = rows.map(function (e) { return R.num(e, sk); });
    var rk = S.ranks(vals);
    var h = '<div class="sp-scroll"><table class="sp-table sp-stats"><thead><tr><th class="rk">#</th><th class="team-col" scope="col">Player</th>' +
      cols.map(function (c, i) {
        var key = c.cat + '.' + c.name, on = key.toLowerCase() === skLow, asc = /:asc$/.test(cs);
        return '<th scope="col" class="sort' + (on ? ' sorted' + (asc ? ' asc' : '') : '') + '" data-pcol="' + i + '" tabindex="0" title="' + E(c.title + ' (click to sort)') +
          '" aria-sort="' + (on ? (asc ? 'ascending' : 'descending') : 'none') + '">' + E(c.label) + '</th>';
      }).join('') + '</tr></thead><tbody>' +
      rows.map(function (e, r) {
        var a = e.athlete || {};
        var t = teamBits({ abbreviation: a.teamShortName, id: a.teamId });
        return '<tr><td class="rk">' + rk[r] + '</td><td class="team-col pl">' + E(a.displayName) +
          '<span class="tm">' + t.link + (a.position && a.position.abbreviation ? ' · ' + E(a.position.abbreviation) : '') + '</span></td>' +
          cols.map(function (c) {
            var v = R.raw(e, c.cat + '.' + c.name);
            return '<td class="' + ((c.cat + '.' + c.name).toLowerCase() === skLow ? 'sorted' : '') + '">' + E(v == null ? '-' : v) + '</td>';
          }).join('') + '</tr>';
      }).join('') + '</tbody></table></div>';
    state.cols = cols;
    return h;
  }
  function renderSoccerPlayers(d, g) {
    var s = (d.stats || []).filter(function (x) { return x.name === g.key; })[0];
    var list = ((s && s.leaders) || []).slice(0, MAX);
    if (!list.length) return noRows('player stats');
    var rk = S.ranks(list.map(function (l) { return n(leaderVal(l, true)); }));
    return '<div class="sp-scroll"><table class="sp-table sp-stats"><thead><tr><th class="rk">#</th><th class="team-col" scope="col">Player</th><th>Team</th><th>' + E(g.label) + '</th><th>Matches</th></tr></thead><tbody>' +
      list.map(function (l, i) {
        var a = l.athlete || {}, t = teamBits(l.team || a.team);
        var m = /Matches:\s*(\d+)/.exec(l.displayValue || '');
        return '<tr><td class="rk">' + rk[i] + '</td><td class="team-col pl">' + E(a.displayName) + '</td><td>' + t.link + '</td><td class="sorted"><b>' + E(leaderVal(l, true)) + '</b></td><td>' + (m ? m[1] : '-') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }

  // ── Team tables ────────────────────────────────────────────
  function teamsUrl() {
    return F.WEB + 'common/v3/sports/' + path() + '/statistics/byteam?' + ['region=us', 'lang=en', 'contentorigin=espn', 'limit=400', 'seasontype=' + state.type].join('&');
  }
  var CAT_NAME = { miscellaneous: 'Downs & penalties', returning: 'Returns', offensive: 'Offense', defensive: 'Defense', differential: 'Differential', turnovers: 'Turnovers' };
  function catName(k) { return CAT_NAME[k] || k.charAt(0).toUpperCase() + k.slice(1); }

  // One team's numbers for a category. side 0 = the team's own, 1 = what opponents did against it (only where ESPN splits them).
  function teamCatVals(t, name, opp, hasOpp) {
    var c = (t.categories || []).filter(function (x) {
      return x.name === name && (!hasOpp || (opp ? /^Opponent/.test(x.displayName || '') : !/^Opponent/.test(x.displayName || '')));
    })[0];
    return c ? c.totals || [] : [];
  }
  function teamNum(model, t, cat, name, opp) {
    var meta = model.cats[cat]; if (!meta) return null;
    var i = meta.names.indexOf(name); if (i < 0) return null;
    return n(teamCatVals(t, cat, opp, model.hasOpp)[i]);
  }
  function buildTeamModel(d) {
    var cats = {}, order = [];
    (d.categories || []).forEach(function (c) { if (c.labels && c.labels.length && !cats[c.name]) { cats[c.name] = c; order.push(c.name); } });
    var m = { cats: cats, hasOpp: (d.teams[0].categories || []).some(function (c) { return /^Opponent/.test(c.displayName || ''); }) };
    var football = !!(cats.passing && cats.general && cats.general.names.indexOf('fumblesRecovered') >= 0);
    var tabs = [];
    order.forEach(function (k) {
      if (k === 'general' || k === 'defensiveinterceptions') return;
      tabs.push(k);
      if (k === 'receiving' && football) tabs.push('turnovers');
    });
    if (football && tabs.indexOf('turnovers') < 0) tabs.push('turnovers');
    m.tabs = tabs; m.football = football;
    return m;
  }
  // Columns for one category and side. get(team) returns the number.
  function teamCols(model, cat, side) {
    if (cat === 'turnovers') {
      // Offense: what the team gave away. Defense: what it took away. Fumbles lost = opponent fumble recoveries, and the reverse.
      var intF = function (t) { return side ? teamNum(model, t, 'passing', 'interceptions', 1) : teamNum(model, t, 'passing', 'interceptions', 0); };
      var fumF = function (t) {
        if (side) return teamNum(model, t, 'general', 'fumblesRecovered', 0);
        var lost = teamNum(model, t, 'general', 'fumblesLost', 0);                      // the NFL feed has it; college does not
        return lost != null ? lost : teamNum(model, t, 'general', 'fumblesRecovered', 1);
      };
      var totF = function (t) { var a = intF(t), b = fumF(t); return a == null || b == null ? null : a + b; };
      var who = side ? 'taken away' : 'given away';
      return [
        { key: 'int', label: 'INT', title: 'Interceptions ' + (side ? 'made' : 'thrown'), get: intF, lower: !side },
        { key: 'fum', label: 'FUM', title: 'Fumbles ' + (side ? 'recovered from opponents' : 'lost'), get: fumF, lower: !side },
        { key: 'tot', label: 'TOT', title: 'Total turnovers ' + who, get: totF, lower: !side }
      ];
    }
    var meta = model.cats[cat], seen = {}, cols = [], count = {};
    meta.names.forEach(function (nm, i) { var l = meta.labels[i]; count[l] = (count[l] || 0) + 1; });
    meta.names.forEach(function (nm, i) {
      var k = cat + '.' + nm;
      if (seen[nm] || DROP[k]) return;
      seen[nm] = 1;
      var label = LABEL_FIX[k] || meta.labels[i];
      if (!LABEL_FIX[k] && count[meta.labels[i]] > 1 && /^avg/.test(nm) && !/\/G$/.test(label)) label += '/G';
      cols.push({ key: nm, label: label, title: (meta.displayNames || [])[i] || '', lower: lowerBetter(cat, nm, side),
        get: (function (idx) { return function (t) { return n(teamCatVals(t, cat, side, model.hasOpp)[idx]); }; })(i),
        raw: (function (idx) { return function (t) { var v = teamCatVals(t, cat, side, model.hasOpp)[idx]; return v == null ? '-' : v; }; })(i) });
    });
    return cols;
  }
  function pickDefaultSort(cat, cols) {
    var want = [].concat(DEFSORT[cat] || []);
    for (var i = 0; i < want.length; i++) for (var j = 0; j < cols.length; j++) if (cols[j].key === want[i]) return cols[j];
    return cols[0];
  }
  function renderTeams(d) {
    if (!(d.teams || []).length) return noRows('team stats');
    var model = buildTeamModel(d);
    if (!model.tabs.length) return noRows('team stats');
    if (!state.teamCat || model.tabs.indexOf(state.teamCat) < 0) state.teamCat = model.tabs.filter(function (k) { return k !== 'miscellaneous'; })[0] || model.tabs[0];
    var cat = state.teamCat, side = model.hasOpp || cat === 'turnovers' ? state.side : 0;
    var cols = teamCols(model, cat, side);
    if (!cols.length) return noRows('team stats');
    var col = cols.filter(function (c) { return c.key === state.sort; })[0];
    var dir = state.dir;
    if (!col) { col = pickDefaultSort(cat, cols); dir = col.lower ? 1 : -1; state.sort = col.key; state.dir = dir; }
    var rows = d.teams.map(function (t) { return { team: t.team, t: t, v: col.get(t) }; });
    rows.sort(function (a, b) {
      if (a.v === null && b.v === null) return a.team.displayName.localeCompare(b.team.displayName);
      if (a.v === null) return 1;
      if (b.v === null) return -1;
      return (a.v === b.v) ? a.team.displayName.localeCompare(b.team.displayName) : dir * (a.v - b.v);
    });
    var rk = S.ranks(rows.map(function (r) { return r.v; }));
    rows = rows.slice(0, MAX);

    var h = '<div class="sp-cats" id="st-teamcats">' + model.tabs.map(function (k) {
      return '<button type="button" data-tcat="' + E(k) + '" class="' + (k === cat ? 'on' : '') + '">' + E(catName(k)) + '</button>';
    }).join('') + '</div>';
    if (model.hasOpp || cat === 'turnovers') {
      var note = cat === 'turnovers' ? (side ? 'Takeaways: interceptions made and fumbles recovered from opponents.' : 'Giveaways: interceptions thrown and fumbles lost.')
        : (side ? 'What opponents did against each team.' : 'What each team did.');
      h = '<div class="sp-controls" style="margin-bottom:12px"><div class="sp-seg" role="group" aria-label="Side">' +
        ['Offense', 'Defense'].map(function (x, i) { return '<button type="button" data-side="' + i + '" class="' + (state.side === i ? 'on' : '') + '">' + x + '</button>'; }).join('') +
        '</div><span class="sp-note" style="margin:0">' + note + '</span></div>' + h;
    }
    h += '<div class="sp-scroll"><table class="sp-table sp-stats"><thead><tr><th class="rk">#</th><th class="team-col" scope="col">Team</th>' +
      cols.map(function (c) {
        var on = c.key === col.key;
        return '<th scope="col" class="sort' + (on ? ' sorted' + (dir > 0 ? ' asc' : '') : '') + '" data-col="' + E(c.key) + '" tabindex="0" title="' + E(c.title + ' (click to sort)') +
          '" aria-sort="' + (on ? (dir > 0 ? 'ascending' : 'descending') : 'none') + '">' + E(c.label) + '</th>';
      }).join('') + '</tr></thead><tbody>' +
      rows.map(function (r, i) {
        var t = r.team, key = F.teamAbbr(SPORT, t);
        return '<tr><td class="rk">' + rk[i] + '</td><td class="team-col"><a class="sp-team" href="' + F.teamUrl(SPORT, key) + '"><img src="' + E(F.logoOf(t)) +
          '" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'"><span class="sp-team-name"><span class="full">' + E(t.displayName) + '</span><span class="short">' + E(t.abbreviation) + '</span></span></a></td>' +
          cols.map(function (c) {
            var v = c.raw ? c.raw(r.t) : (c.get(r.t) == null ? '-' : c.get(r.t));
            return '<td class="' + (c.key === col.key ? 'sorted' : '') + '">' + E(v) + '</td>';
          }).join('') + '</tr>';
      }).join('') + '</tbody></table></div>';
    state.tcols = cols;
    return h;
  }

  // ── Draw ───────────────────────────────────────────────────
  function tabs() {
    var t = [['leaders', 'Leaders'], ['players', 'Players']];
    if (!C.soccer) t.push(['teams', 'Teams']);
    return t;
  }
  function renderTabs() {
    $('sp-tabs').innerHTML = tabs().map(function (t) {
      return '<button type="button" role="tab" class="sp-tab' + (state.tab === t[0] ? ' on' : '') + '" aria-selected="' + (state.tab === t[0]) + '" data-tab="' + t[0] + '">' + t[1] + '</button>';
    }).join('');
  }
  function renderControls() {
    var h = '';
    if (C.leagues) h += '<select class="sp-select" id="sp-league" aria-label="League">' + C.leagues.map(function (l) {
      return '<option value="' + l[0] + '"' + (state.league === l[0] ? ' selected' : '') + '>' + l[1] + '</option>';
    }).join('') + '</select>';
    if (!C.soccer) {
      h += '<select class="sp-select" id="sp-type" aria-label="Season type">' + [['2', 'Regular Season'], ['3', 'Postseason']].map(function (t) {
        return '<option value="' + t[0] + '"' + (state.type == t[0] ? ' selected' : '') + '>' + t[1] + '</option>';
      }).join('') + '</select>';
    }
    $('sp-controls').innerHTML = h;
    var groups = GROUPS[SPORT] || [];
    $('st-groups').innerHTML = state.tab === 'players' && groups.length > 1 && !C.soccer ? groups.map(function (g, i) {
      return '<button type="button" data-group="' + i + '" class="' + (state.group === i ? 'on' : '') + '">' + E(g.label) + '</button>';
    }).join('') : '';
  }

  var reqId = 0;
  function load() {
    var my = ++reqId, body = $('sp-body'), g = (GROUPS[SPORT] || [])[state.group];
    body.classList.add('sp-loading');
    var u = state.tab === 'leaders' || (state.tab === 'players' && C.soccer) ? leadersUrl() : state.tab === 'players' ? playersUrl(g) : teamsUrl();
    renderControls();
    F.json(u).then(function (d) {
      if (my !== reqId) return;
      var html = state.tab === 'leaders' ? renderLeaders(d) : state.tab === 'players' ? (C.soccer ? renderSoccerPlayers(d, g) : renderPlayers(d, g)) : renderTeams(d);
      body.innerHTML = html;
      body.classList.remove('sp-loading');
      if (state.tab === 'leaders' && !C.soccer) upgradeCards(body, my);
      var yr = (d.requestedSeason && d.requestedSeason.year) || (d.season && d.season.year) || (d.currentSeason && d.currentSeason.year);
      var who = C.soccer ? leagueName() : F.label(SPORT);
      var lbl = yr ? ' ' + F.seasonLabel(SPORT, yr, state.league) : '';
      $('sp-title').textContent = who + ' Stats' + lbl;
      document.title = who + ' Stats' + lbl + ' | Fodder Sports';
    }).catch(function () {
      if (my !== reqId) return;
      body.classList.remove('sp-loading');
      body.innerHTML = '<div class="sp-msg">Stats did not load. Check your connection and try again.</div>';
    });
  }
  function reset() { state.sort = null; state.dir = 1; }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-tab]');
    if (b && b.closest('#sp-tabs')) { state.tab = b.dataset.tab; reset(); renderTabs(); load(); return; }
    if ((b = e.target.closest('[data-group]'))) { state.group = +b.dataset.group; reset(); load(); return; }
    if ((b = e.target.closest('[data-tcat]'))) { state.teamCat = b.dataset.tcat; reset(); load(); return; }
    if ((b = e.target.closest('[data-side]'))) { state.side = +b.dataset.side; reset(); load(); return; }
    if ((b = e.target.closest('th[data-pcol]'))) { sortPlayers(+b.dataset.pcol); return; }
    if ((b = e.target.closest('th[data-col]'))) { sortTeams(b.dataset.col); return; }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var th = e.target.closest && e.target.closest('th[data-pcol],th[data-col]');
    if (!th) return;
    e.preventDefault();
    if (th.dataset.pcol) sortPlayers(+th.dataset.pcol); else sortTeams(th.dataset.col);
  });
  function sortPlayers(i) {
    // ESPN ranks the whole league by that column, so the top 50 is right, not just a re-sort of what is shown
    var c = state.cols[i], key = c.cat + '.' + c.name, g = GROUPS[SPORT][state.group];
    var cur = curSort(g);
    var dir = cur.toLowerCase().indexOf(key.toLowerCase() + ':') === 0 ? (/:asc$/.test(cur) ? 'desc' : 'asc') : (lowerBetter(c.cat, c.name, 0) ? 'asc' : 'desc');
    state.sort = key + ':' + dir;
    load();
  }
  function sortTeams(key) {
    var c = state.tcols.filter(function (x) { return x.key === key; })[0];
    if (!c) return;
    if (state.sort === key) state.dir = -state.dir; else { state.sort = key; state.dir = c.lower ? 1 : -1; }
    load();
  }
  document.addEventListener('change', function (e) {
    var id = e.target.id;
    if (id === 'sp-type') state.type = e.target.value;
    else if (id === 'sp-league') state.league = e.target.value;
    else return;
    reset();
    load();
  });

  $('sp-sports').innerHTML = Object.keys(F.sports).map(function (k) {
    return '<a href="/stats?sport=' + (k === 'NCAAB' ? 'ncaam' : k.toLowerCase()) + '" class="' + (k === SPORT ? 'on' : '') + '">' + E(F.label(k)) + '</a>';
  }).join('');
  renderTabs(); load();
  F.subnav(SPORT, 'stats');
})();
