/* Top-50 page for one stat category (?sport=nfl&cat=passingYards). Ranks share a number when players tie. */
(function () {
  var F = window.FS, S = window.FS_STATS, E = F.esc;
  var qs = new URLSearchParams(location.search);
  var SPORT = F.sportFromUrl(), C = F.sports[SPORT];
  var CAT = qs.get('cat') || '', TYPE = qs.get('type') || '2';
  var LEAGUE = qs.get('league') || (C.leagues ? C.leagues[0][0] : null);
  var CFG = (S.FULL[SPORT] || {})[CAT];
  function $(id) { return document.getElementById(id); }
  var sportKey = SPORT === 'NCAAB' ? 'ncaam' : SPORT.toLowerCase();
  var statsHref = '/stats?sport=' + sportKey + (C.soccer ? '' : '');

  $('sp-sports').innerHTML = Object.keys(F.sports).map(function (k) {
    return '<a href="/stats?sport=' + (k === 'NCAAB' ? 'ncaam' : k.toLowerCase()) + '">' + E(F.label(k)) + '</a>';
  }).join('');
  F.subnav(SPORT, 'stats');
  $('ld-back').innerHTML = '<a href="' + statsHref + '" class="sp-reset">← All ' + E(F.label(SPORT)) + ' stats</a>';

  if (!CFG) {
    $('sp-title').textContent = 'Stat leaders';
    $('sp-body').innerHTML = '<div class="sp-msg">That leaderboard is not available. <a href="' + statsHref + '">Back to the stats page</a>.</div>';
    return;
  }

  function fail() { $('sp-body').innerHTML = '<div class="sp-msg">This leaderboard did not load. Try again in a moment.</div>'; }
  function title(season) {
    var who = C.soccer ? ((C.leagues.filter(function (l) { return l[0] === LEAGUE; })[0] || [])[1] || '') : F.label(SPORT);
    var t = who + ' ' + CFG.label + ' leaders, ' + season;
    $('sp-title').textContent = t;
    document.title = t + ' | Fodder Sports';
  }
  function table(head, rows) {
    return '<div class="sp-scroll"><table class="sp-table sp-stats"><thead><tr><th class="rk">#</th><th class="team-col" scope="col">Player</th>' +
      head.map(function (h) { return '<th scope="col">' + E(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows + '</tbody></table></div>';
  }

  if (CFG.soccer) {
    F.json(F.API + 'site/v2/sports/soccer/' + LEAGUE + '/statistics').then(function (d) {
      var s = (d.stats || []).filter(function (x) { return x.name === CAT; })[0];
      var list = ((s && s.leaders) || []).slice(0, 50);
      var yr = d.season && d.season.year ? F.seasonLabel(SPORT, d.season.year, LEAGUE) : '';
      title(yr);
      if (!list.length) { $('sp-body').innerHTML = '<div class="sp-msg">No leaders yet this season.</div>'; return; }
      var vals = list.map(function (l) { return S.n(l.value != null ? l.value : (/(\d+)\s*$/.exec(l.displayValue || '') || [])[1]); });
      var rk = S.ranks(vals);
      $('sp-body').innerHTML = table(['Team', CFG.label, 'Matches'], list.map(function (l, i) {
        var a = l.athlete || {}, t = S.teamBits(SPORT, l.team || a.team), m = /Matches:\s*(\d+)/.exec(l.displayValue || '');
        return '<tr><td class="rk">' + rk[i] + '</td><td class="team-col pl">' + E(a.displayName) + '</td><td>' + t.link + '</td><td class="sorted"><b>' + E(vals[i] == null ? '-' : vals[i]) + '</b></td><td>' + (m ? m[1] : '-') + '</td></tr>';
      }).join(''));
    }).catch(fail);
    return;
  }

  S.leaderRows(SPORT, C.path, CFG, TYPE).then(function (res) {
    var d = res.d, R = res.R, rows = res.rows;
    var yr = d.requestedSeason && d.requestedSeason.year ? F.seasonLabel(SPORT, d.requestedSeason.year) : '';
    title(yr);
    if (!rows.length) { $('sp-body').innerHTML = '<div class="sp-msg">No leaders yet this season.</div>'; return; }
    var key = CFG.cat + '.' + CFG.name;
    var vals = rows.map(function (r) { return R.num(r, key); });
    var rk = S.ranks(vals);
    var gpKey = R.idx.general && R.idx.general.names.indexOf('gamesPlayed') >= 0 ? 'general.gamesPlayed' : (R.idx.general && R.idx.general.names.indexOf('games') >= 0 ? 'general.games' : null);
    var head = [gpKey ? 'GP' : null, CFG.label].filter(Boolean);
    $('sp-body').innerHTML = table(['Team'].concat(head), rows.map(function (r, i) {
      var a = r.athlete || {}, t = S.teamBits(SPORT, { abbreviation: a.teamShortName, id: a.teamId });
      return '<tr><td class="rk">' + rk[i] + '</td><td class="team-col pl">' + E(a.displayName) +
        (a.position && a.position.abbreviation ? '<span class="tm">' + E(a.position.abbreviation) + '</span>' : '') + '</td><td>' + t.link + '</td>' +
        (gpKey ? '<td>' + E(R.raw(r, gpKey) == null ? '-' : R.raw(r, gpKey)) + '</td>' : '') +
        '<td class="sorted"><b>' + E(R.raw(r, key) == null ? '-' : R.raw(r, key)) + '</b></td></tr>';
    }).join(''));
  }).catch(fail);
})();
