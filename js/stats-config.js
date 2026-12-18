/* Fodder Sports: shared rules for the Stats page and the top-50 leader pages.
   Needs js/fs-sports.js first. */
(function () {
  var F = window.FS;

  // ── Full leaderboards ──────────────────────────────────────
  // Each entry is one card on the Stats page. The top 5 on the card come from ESPN's leaders feed (it only hands out about 10 names);
  // the top 50 behind "See top 50" come from ESPN's player-stats feed sorted by the same stat.
  //   param: ESPN's player group; sort: "category.stat" (ESPN's sort key); cat/name: where the value sits in the response
  //   rate: a rate stat (average, percentage), so ESPN's "qualified" rule applies; counting stats never filter players out
  //   asc: lower is better
  function e(label, param, sort, rate, asc, more) { var p = sort.split('.'); var o = { label: label, param: param, sort: sort, cat: p[0].toLowerCase(), name: p[1], rate: !!rate, asc: !!asc }; for (var k in (more || {})) o[k] = more[k]; return o; }
  function football(defParam) { return {
    passingYards: e('Passing Yards', 'offense:passing', 'passing.passingYards'),
    rushingYards: e('Rushing Yards', 'offense:rushing', 'rushing.rushingYards'),
    receivingYards: e('Receiving Yards', 'offense:receiving', 'receiving.receivingYards'),
    passingTouchdowns: e('Passing Touchdowns', 'offense:passing', 'passing.passingTouchdowns'),
    rushingTouchdowns: e('Rushing Touchdowns', 'offense:rushing', 'rushing.rushingTouchdowns'),
    receptions: e('Receptions', 'offense:receiving', 'receiving.receptions'),
    totalTackles: e('Total Tackles', defParam, 'defensive.totalTackles'),
    sacks: e('Sacks', defParam, 'defensive.sacks'),
    interceptions: e('Interceptions', defParam, 'defensiveInterceptions.interceptions')
  }; }
  var FB = football('defense:defensive'), CFB = football('defense');   // college feed wants plain "defense"
  var HOOPS = {
    pointsPerGame: e('Points Per Game', null, 'offensive.avgPoints', 1),
    reboundsPerGame: e('Rebounds Per Game', null, 'general.avgRebounds', 1),
    assistsPerGame: e('Assists Per Game', null, 'offensive.avgAssists', 1),
    stealsPerGame: e('Steals Per Game', null, 'defensive.avgSteals', 1),
    blocksPerGame: e('Blocks Per Game', null, 'defensive.avgBlocks', 1),
    fieldGoalPercentage: e('Field Goal %', null, 'offensive.fieldGoalPct', 1, 0, { made: 'fg' }),
    '3PointsMadePerGame': e('3-Pointers Made Per Game', null, 'offensive.avgThreePointFieldGoalsMade', 1),
    FreeThrowPct: e('Free Throw %', null, 'offensive.freeThrowPct', 1, 0, { made: 'ft' })
  };
  var FULL = {
    NFL: FB, NCAAF: CFB, NBA: HOOPS, WNBA: HOOPS, NCAAB: HOOPS, NCAAW: HOOPS,
    MLB: {
      avg: e('Batting Average', 'batting', 'batting.avg', 1),
      homeRuns: e('Home Runs', 'batting', 'batting.homeRuns'),
      RBIs: e('Runs Batted In', 'batting', 'batting.RBIs'),
      OPS: e('OPS', 'batting', 'batting.OPS', 1),
      ERA: e('ERA', 'pitching', 'pitching.ERA', 1, 1),
      wins: e('Wins', 'pitching', 'pitching.wins'),
      strikeouts: e('Strikeouts', 'pitching', 'pitching.strikeouts'),
      saves: e('Saves', 'pitching', 'pitching.saves')
    },
    NHL: {
      goals: e('Goals', 'skaters', 'offensive.goals'),
      assists: e('Assists', 'skaters', 'offensive.assists'),
      points: e('Points', 'skaters', 'offensive.points'),
      plusMinus: e('Plus/Minus', 'skaters', 'general.plusMinus'),
      penaltyMinutes: e('Penalty Minutes', 'skaters', 'penalties.penaltyMinutes'),
      wins: e('Goalie Wins', 'goalies', 'general.wins'),
      savePct: e('Save %', 'goalies', 'defensive.savePct', 1, 0, { vol: ['defensive', 'shotsAgainst', 100] }),
      avgGoalsAgainst: e('Goals Against Average', 'goalies', 'defensive.avgGoalsAgainst', 1, 1, { vol: ['defensive', 'shotsAgainst', 100] })
    },
    Soccer: {
      goalsLeaders: { label: 'Goals', soccer: true },
      assistsLeaders: { label: 'Assists', soccer: true }
    }
  };
  var BASKETBALL = { NBA: 1, WNBA: 1, NCAAB: 1, NCAAW: 1 }, COLLEGE_HOOPS = { NCAAB: 1, NCAAW: 1 };
  // Shooting percentages need a made-shots minimum, or a player who hit his only shot tops the list. Minimum = this many makes
  // per game the league has played (the most games anyone has appeared in), scaled from each league's own full-season rule.
  var MADE_K = { NBA: { fg: 3.5, ft: 1.5, tp: 1 }, WNBA: { fg: 2.3, ft: 1.1, tp: 0.8 }, NCAAB: { fg: 3.5, ft: 1.5, tp: 1 }, NCAAW: { fg: 3.5, ft: 1.5, tp: 1 } };
  var MADE_KEYS = { fg: ['offensive.fieldGoalsMade', 'offensive.avgFieldGoalsMade'], ft: ['offensive.freeThrowsMade', 'offensive.avgFreeThrowsMade'],
    tp: ['offensive.threePointFieldGoalsMade', 'offensive.avgThreePointFieldGoalsMade'] };
  // Player-table percentage columns -> which made-shots minimum applies
  var PCT_COLS = { fieldGoalPct: 'fg', freeThrowPct: 'ft', threePointFieldGoalPct: 'tp' };

  // ── Numbers and ranks ──────────────────────────────────────
  function n(x) { var v = parseFloat(String(x == null ? '' : x).replace(/[,%]/g, '').replace(/^\+/, '')); return isNaN(v) ? null : v; }
  // Rank by the value in the sorted column: tied rows share a number and the next row skips ahead (1, 1, 3).
  // vals: the sort column's numbers in the order the rows are shown.
  function ranks(vals) {
    var out = [], first = 0;
    for (var i = 0; i < vals.length; i++) {
      if (i > 0 && !(vals[i] !== null && vals[i] === vals[i - 1])) first = i;
      out.push(first + 1);
    }
    return out;
  }

  // ESPN's "qualified" flag is not applied for college basketball, so those lists are qualified here: at least 60% of the most games
  // anyone has played. Shooting percentages (any level) also need the made-shots minimum above.
  // rule: { gp: true to apply the games rule, made: 'fg' | 'ft' | 'tp', sport }. get(row, 'cat.name') returns a number.
  function qualifyHoops(rows, get, rule) {
    rule = rule || {};
    var max = 0;
    rows.forEach(function (r) { var g = get(r, 'general.gamesPlayed'); if (g !== null && g > max) max = g; });
    var keys = rule.made ? MADE_KEYS[rule.made] : null, k = rule.made ? MADE_K[rule.sport || 'NBA'][rule.made] : 0;
    return rows.filter(function (r) {
      var g = get(r, 'general.gamesPlayed');
      if (g === null) return false;
      if (rule.gp && g < 0.6 * max) return false;
      if (keys) {
        var m = get(r, keys[0]);
        if (m === null) { var a = get(r, keys[1]); m = a === null ? null : a * g; }   // WNBA lists averages only
        if (m === null || m < k * max) return false;
      }
      return true;
    });
  }

  // The stat value for one athlete: entry.categories[].totals lined up with the response's category names
  function athleteReader(d) {
    var idx = {};
    (d.categories || []).forEach(function (c) { if (c.labels && c.labels.length && !idx[c.name]) idx[c.name] = c; });
    function raw(entry, key) {
      var p = key.split('.'), cn = p[0].toLowerCase(), vn = p[1];
      var meta = idx[cn] || idx[p[0]]; if (!meta) return null;
      var cat = (entry.categories || []).filter(function (x) { return x.name.toLowerCase() === cn; })[0];
      var i = meta.names.indexOf(vn);
      return cat && i >= 0 && cat.totals ? cat.totals[i] : null;
    }
    return { idx: idx, raw: raw, num: function (entry, key) { return n(raw(entry, key)); } };
  }

  // URL for a sorted player list
  function playersUrl(sport, path, o) {
    var a = ['region=us', 'lang=en', 'contentorigin=espn', 'isqualified=' + (o.q ? 'true' : 'false'),
      'limit=' + (BASKETBALL[sport] ? 300 : 50), 'sort=' + o.sort + ':' + (o.asc ? 'asc' : 'desc')];
    if (o.param) a.push('category=' + o.param);
    a.push('seasontype=' + (o.type || '2'));
    return F.WEB + 'common/v3/sports/' + path + '/statistics/byathlete?' + a.join('&');
  }

  // The top 50 for one leaderboard card: ESPN's player-stats feed, sorted and qualified as described above.
  // Resolves to { d, R, rows } with rows already in rank order.
  function leaderRows(sport, path, cfg, type) {
    var college = !!COLLEGE_HOOPS[sport], pct = !!cfg.made;
    var url = playersUrl(sport, path, { sort: pct ? MADE_KEYS[cfg.made][1] : cfg.sort, asc: pct ? false : cfg.asc, param: cfg.param, type: type,
      q: cfg.rate && !college && !pct && !cfg.vol });
    return F.json(url).then(function (d) {
      var R = athleteReader(d), rows = d.athletes || [];
      if (college || pct) rows = qualifyHoops(rows, R.num, { gp: college, made: pct ? cfg.made : null, sport: sport });
      if (cfg.vol) rows = rows.filter(function (r) { var v = R.num(r, cfg.vol[0] + '.' + cfg.vol[1]); return v !== null && v >= cfg.vol[2]; });
      if (pct) {
        var key = cfg.cat + '.' + cfg.name;
        rows = rows.map(function (r, i) { return { r: r, v: R.num(r, key), i: i }; })
          .filter(function (x) { return x.v !== null; })
          .sort(function (a, b) { return (b.v - a.v) || (a.i - b.i); }).map(function (x) { return x.r; });
      }
      return { d: d, R: R, rows: rows.slice(0, 50) };
    });
  }

  // Team abbreviation + link for a player or leader entry; t: {abbreviation, id} in any of ESPN's shapes
  function teamBits(sport, t) {
    var C = F.sports[sport];
    if (!t || (!t.abbreviation && !t.id)) return { link: '', abbr: '' };
    var pro = !(C.college || C.soccer);
    var key = pro ? String(t.abbreviation || '').toLowerCase() : String(t.id);
    if (window.fsFindTeam) { var f = window.fsFindTeam(sport, key); if (f) key = f.abbr; }
    var label = t.abbreviation || t.shortDisplayName || '';
    return { abbr: label, link: label ? '<a href="' + F.teamUrl(sport, key) + '">' + F.esc(label) + '</a>' : '' };
  }

  window.FS_STATS = { leaderRows: leaderRows, PCT_COLS: PCT_COLS, MADE_KEYS: MADE_KEYS, COLLEGE_HOOPS: COLLEGE_HOOPS, teamBits: teamBits, FULL: FULL, BASKETBALL: BASKETBALL, n: n, ranks: ranks, qualifyHoops: qualifyHoops, athleteReader: athleteReader, playersUrl: playersUrl };
})();
