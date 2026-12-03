/* Fodder Sports media lens: how each publication tends to talk about each team.
   Data: /data/nfl/media-lens.json, built by fodder.media_lens on Connor's PC (zero tokens).
   Fills three places when they exist on the page:
   - #lens-widget  (homepage sidebar): the league's most glowing and most harsh outlets; in My Feed, the followed teams' outlets
   - team page aside (NFL team pages): that team's warmest and harshest outlets
   - #lens-page    (nfl/media-lens.html): the full view */
(function () {
  var URL = '/data/nfl/media-lens.json';
  var ALT = { WSH: 'WAS', WAS: 'WSH', JAC: 'JAX', JAX: 'JAC' };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var dataP = null;
  function data() {
    if (!dataP) dataP = fetch(URL + '?h=' + Math.floor(Date.now() / 36e5)).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
    return dataP;
  }
  function teamKey(d, abbr) {
    var k = String(abbr || '').toUpperCase();
    return d.teams[k] ? k : (ALT[k] && d.teams[ALT[k]] ? ALT[k] : null);
  }
  function color(abbr) {
    var c = window.fsTeamColor ? window.fsTeamColor('NFL', abbr) : null;
    return c ? (c.charAt(0) === '#' ? c : '#' + c) : null;
  }
  (function css() {
    var s = document.createElement('style');
    s.textContent =
      '.ml-row{display:grid;grid-template-columns:1fr 88px;gap:2px 10px;align-items:center;padding:7px 0;border-bottom:1px solid var(--rule)}' +
      '.ml-row:last-child{border-bottom:0}.ml-name{font-family:var(--font-head);font-weight:700;font-size:15px;line-height:1.15;color:var(--ink)}' +
      '.ml-sub{grid-column:1/3;font-family:var(--font-body);font-size:11.5px;color:var(--slate)}' +
      '.ml-bar{position:relative;height:8px;background:var(--rule);border-radius:4px}.ml-bar i{position:absolute;top:0;bottom:0;border-radius:4px}' +
      '.ml-bar:after{content:"";position:absolute;left:50%;top:-3px;bottom:-3px;width:2px;background:var(--slate);transform:translateX(-1px)}' +
      '.ml-h{font-family:var(--font-head);font-size:12px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:var(--slate);margin:12px 0 2px}' +
      '.ml-h:first-child{margin-top:0}.ml-pad{padding:12px 16px}.ml-note{font-family:var(--font-body);font-size:11.5px;color:var(--slate);line-height:1.45;margin-top:8px}' +
      '.ml-link{font-family:var(--font-head);font-size:11px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:var(--orange);text-decoration:none}' +
      '.ml-team{font-family:var(--font-head);font-weight:800;font-size:13px;letter-spacing:.06em;text-transform:uppercase;margin:12px 0 2px}';
    document.head.appendChild(s);
  })();
  // lean of +-0.3 fills half the bar; warm goes right, harsh goes left
  function bar(lean, col) {
    var w = Math.min(Math.abs(lean) / 0.3, 1) * 50, warm = lean >= 0;
    var c = col || (warm ? 'var(--orange)' : 'var(--blue)');
    return '<div class="ml-bar" aria-hidden="true"><i style="' + (warm ? 'left:50%' : 'right:50%') + ';width:' + Math.max(w, 2).toFixed(1) + '%;background:' + c + '"></i></div>';
  }
  function row(x, col, extra) {
    return '<div class="ml-row"><div class="ml-name">' + esc(x.outlet) + '</div>' + bar(x.lean, col) +
      '<div class="ml-sub">' + esc(x.lean_word) + ' · ' + esc(x.kind) + ' · ' + x.n + ' articles' + (extra || '') + '</div></div>';
  }
  function warmHarsh(list, k) {
    var L = list.filter(function (x) { return x.kind.indexOf('site') < 0; });
    var warm = L.slice(0, k).filter(function (x) { return x.lean > 0.05; });
    var harsh = L.slice().reverse().slice(0, k).filter(function (x) { return x.lean < -0.05; });
    return { warm: warm, harsh: harsh };
  }
  function teamBlock(d, key, k, showName) {
    var t = d.teams[key], col = color(key), wh = warmHarsh(t.outlets, k);
    var h = showName ? '<div class="ml-team" style="color:' + (col || 'var(--ink)') + '">' + esc(t.name) + ' · coverage overall: ' + esc(t.tone) + '</div>' : '';
    if (wh.warm.length) h += '<div class="ml-h">Warmest on the ' + esc(t.name) + '</div>' + wh.warm.map(function (x) { return row(x, col); }).join('');
    if (wh.harsh.length) h += '<div class="ml-h">Harshest on the ' + esc(t.name) + '</div>' + wh.harsh.map(function (x) { return row(x, col); }).join('');
    if (!wh.warm.length && !wh.harsh.length) h += '<div class="ml-note">Every outlet covering the ' + esc(t.name) + ' plays it close to the rest.</div>';
    return h;
  }
  var NOTE = 'Lean compares each outlet with everyone else covering the same team in the same week, so a winning team does not make every outlet look glowing.';

  // ---------- homepage sidebar ----------
  function followedNfl() {
    try {
      var acc = JSON.parse(localStorage.getItem('fs_account') || 'null');
      return ((acc && acc.teams && acc.teams.NFL) || []).map(function (t) { return t.abbr; });
    } catch (e) { return []; }
  }
  function home(d) {
    var el = document.getElementById('lens-widget'); if (!el) return;
    var banner = document.getElementById('my-feed-banner');
    var mine = banner && banner.classList.contains('visible') ? followedNfl().map(function (a) { return teamKey(d, a); }).filter(Boolean) : [];
    var label = document.getElementById('lens-label'), h;
    if (mine.length) {
      if (label) label.textContent = 'Your teams · Season';
      h = mine.slice(0, 4).map(function (k) { return teamBlock(d, k, 2, true); }).join('');
    } else {
      if (label) label.textContent = 'NFL · Season';
      h = '<div class="ml-h">Most glowing</div>' + d.top_glowing.map(function (x) { return row(x); }).join('') +
          '<div class="ml-h">Most harsh</div>' + d.top_harsh.map(function (x) { return row(x); }).join('');
    }
    el.innerHTML = '<div class="ml-pad">' + h + '<div class="ml-note">' + esc(NOTE) + '</div></div>';
  }

  // ---------- team page ----------
  function teamPage(d) {
    if (!/\/team(\.html)?$/.test(location.pathname)) return;
    var qs = new URLSearchParams(location.search);
    var sport = (qs.get('s') || qs.get('sport') || 'NFL').toUpperCase();
    if (sport !== 'NFL') return;
    var key = teamKey(d, qs.get('t')); if (!key) return;
    var aside = document.querySelector('.tm-layout aside'); if (!aside || document.getElementById('tm-lens')) return;
    var box = document.createElement('div'); box.className = 'tm-box'; box.id = 'tm-lens';
    box.innerHTML = '<h2 class="tm-h2">How the media covers them</h2>' + teamBlock(d, key, 3, false) +
      '<div class="ml-note">' + esc(NOTE) + '</div><div style="margin-top:10px"><a class="ml-link" href="/nfl/media-lens.html#' + key.toLowerCase() + '">Every outlet →</a></div>';
    aside.appendChild(box);
  }

  // ---------- full page ----------
  function page(d) {
    var el = document.getElementById('lens-page'); if (!el) return;
    var keys = Object.keys(d.teams).sort(function (a, b) { return d.teams[a].name.localeCompare(d.teams[b].name); });
    var start = (location.hash || '').slice(1).toUpperCase();
    if (!d.teams[start]) start = keys[0];
    var opts = keys.map(function (k) { return '<option value="' + k + '"' + (k === start ? ' selected' : '') + '>' + esc(d.teams[k].name) + '</option>'; }).join('');
    el.innerHTML =
      '<div class="ml-grid">' +
      '<section class="tm-box"><h2 class="tm-h2">Most glowing outlets</h2>' + d.top_glowing.map(function (x) { return row(x, null, ' · ' + x.teams + ' teams'); }).join('') + '</section>' +
      '<section class="tm-box"><h2 class="tm-h2">Most harsh outlets</h2>' + d.top_harsh.map(function (x) { return row(x, null, ' · ' + x.teams + ' teams'); }).join('') + '</section></div>' +
      '<section class="tm-box"><h2 class="tm-h2">By team</h2><label class="ml-note" for="ml-sel">Team </label><select id="ml-sel">' + opts + '</select><div id="ml-team"></div></section>' +
      '<section class="tm-box"><h2 class="tm-h2">Every outlet, all teams</h2><details><summary class="ml-note" style="cursor:pointer">Show all ' + d.league.length + ' outlets</summary>' + d.league.map(function (x) { return row(x, null, ' · ' + x.teams + ' teams'); }).join('') + '</details></section>' +
      '<p class="ml-note">' + esc(d.method) + ' Updated ' + esc(String(d.updated).slice(0, 10)) + ', covering coverage since ' + esc(d.since) + '.</p>';
    function showTeam(k) {
      var t = d.teams[k], col = color(k);
      document.getElementById('ml-team').innerHTML = '<div class="ml-team" style="color:' + (col || 'var(--ink)') + '">' + esc(t.name) + ' · coverage overall: ' + esc(t.tone) + '</div>' +
        t.outlets.map(function (x) { return row(x, col, ' · average tone ' + esc(x.tone)); }).join('');
      history.replaceState(null, '', '#' + k.toLowerCase());
    }
    document.getElementById('ml-sel').addEventListener('change', function (e) { showTeam(e.target.value); });
    showTeam(start);
  }

  function run() {
    data().then(function (d) {
      if (!d) return;
      home(d); teamPage(d); page(d);
      var banner = document.getElementById('my-feed-banner');
      if (banner && window.MutationObserver) new MutationObserver(function () { home(d); }).observe(banner, { attributes: true, attributeFilter: ['class'] });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
