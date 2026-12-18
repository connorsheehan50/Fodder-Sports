/* ============================================================
   FODDER SPORTS — Shared site chrome
   Loaded on every page (before auth.js). Gives every page the
   same header, nav, and trending strip, frozen together at the
   top while scrolling, and owns everything personalized:
   account menu, My Feed filtering, the favorite-teams schedule.
   Generated once from index.html styles; edit this file directly.
   ============================================================ */
(function () {
  if (window.__fsChrome) return;
  window.__fsChrome = true;

  // Tab icon: every page already links it, but pages built without the tags still get it from here.
  if (!document.querySelector('link[rel~="icon"]')) {
    [['icon', '/favicon.ico', null, '48x48'], ['icon', '/favicon-32.png', 'image/png', '32x32'], ['icon', '/favicon-192.png', 'image/png', '192x192'], ['apple-touch-icon', '/apple-touch-icon.png', null, null]].forEach(function (d) {
      var l = document.createElement('link'); l.rel = d[0]; l.href = d[1];
      if (d[2]) l.type = d[2];
      if (d[3]) l.sizes = d[3];
      document.head.appendChild(l);
    });
  }

  // ── Styles (from the homepage, so every page matches) ──────────
  var CSS = "/* \u2500\u2500 Header Buttons \u2500\u2500 */\n    .header-actions {\n      display: flex;\n      align-items: center;\n      gap: 10px;\n      flex-shrink: 0;\n    }\n    .btn-signin {\n      font-family: var(--font-head);\n      font-size: 12px;\n      font-weight: 700;\n      letter-spacing: 0.08em;\n      text-transform: uppercase;\n      color: var(--slate-light);\n      padding: 6px 14px;\n      border: 1px solid #333;\n      border-radius: 3px;\n      cursor: pointer;\n      background: none;\n      transition: color 0.15s, border-color 0.15s;\n    }\n    .btn-signin:hover { color: var(--off-white); border-color: #666; }\n    .btn-signup {\n      font-family: var(--font-head);\n      font-size: 12px;\n      font-weight: 800;\n      letter-spacing: 0.08em;\n      text-transform: uppercase;\n      color: #fff;\n      padding: 7px 16px;\n      background: var(--orange);\n      border: none;\n      border-radius: 3px;\n      cursor: pointer;\n      transition: opacity 0.15s;\n    }\n    .btn-signup:hover { opacity: 0.85; }\n    .btn-account {\n      font-family: var(--font-head);\n      font-size: 12px;\n      font-weight: 700;\n      letter-spacing: 0.08em;\n      text-transform: uppercase;\n      color: var(--off-white);\n      padding: 6px 14px;\n      border: 1px solid #444;\n      border-radius: 3px;\n      cursor: pointer;\n      background: none;\n      display: none;\n      align-items: center;\n      gap: 7px;\n      transition: border-color 0.15s;\n      white-space: nowrap;\n    }\n    .btn-account:hover { border-color: var(--orange); }\n    .btn-account .account-dot {\n      width: 7px; height: 7px;\n      background: var(--orange);\n      border-radius: 50%;\n      display: inline-block;\n    }\n    @media (max-width: 540px) {\n      .btn-signin { display: none; }\n    }\n\n    /* \u2500\u2500 Primary Nav \u2500\u2500 */\n    .primary-nav {\n      background: var(--off-white);\n      border-bottom: 1px solid var(--rule);\n      position: sticky;\n      top: 60px;\n      z-index: 90;\n    }\n    .primary-nav-inner {\n      display: flex;\n      align-items: center;\n      gap: 0;\n      overflow-x: auto;\n      scrollbar-width: none;\n    }\n    .primary-nav-inner::-webkit-scrollbar { display: none; }\n    .nav-item {\n      position: relative;\n      flex-shrink: 0;\n    }\n    .nav-link {\n      display: flex;\n      align-items: center;\n      gap: 4px;\n      font-family: var(--font-head);\n      font-size: 13px;\n      font-weight: 700;\n      letter-spacing: 0.08em;\n      text-transform: uppercase;\n      color: var(--slate);\n      padding: 14px 18px;\n      border-bottom: 3px solid transparent;\n      cursor: pointer;\n      white-space: nowrap;\n      transition: color 0.15s, border-color 0.15s;\n      text-decoration: none;\n      background: none;\n      border-top: none;\n      border-left: none;\n      border-right: none;\n      font-family: var(--font-head);\n    }\n    .nav-link:hover { color: var(--ink); }\n    .nav-link.active {\n      color: var(--ink);\n      border-bottom-color: var(--orange);\n    }\n    .nav-link .nav-badge {\n      font-size: 9px;\n      font-weight: 800;\n      letter-spacing: 0.05em;\n      color: var(--slate-light);\n      margin-left: 2px;\n    }\n    .nav-link .caret {\n      font-size: 8px;\n      color: var(--slate-light);\n      margin-left: 1px;\n      transition: transform 0.15s;\n    }\n    .nav-item:hover .caret { transform: rotate(180deg); }\n\n    /* Dropdown */\n    .nav-dropdown {\n      position: absolute;\n      top: 100%;\n      left: 0;\n      background: var(--card-bg);\n      border: 1px solid var(--rule);\n      border-top: 2px solid var(--orange);\n      border-radius: 0 0 var(--radius-lg) var(--radius-lg);\n      min-width: 190px;\n      box-shadow: 0 8px 24px rgba(0,0,0,.12);\n      display: none;\n      z-index: 200;\n      flex-direction: column;\n      padding: 6px 0;\n    }\n    .nav-item:hover .nav-dropdown { display: flex; }\n    .nav-dropdown a {\n      display: block;\n      font-family: var(--font-head);\n      font-size: 12px;\n      font-weight: 700;\n      letter-spacing: 0.07em;\n      text-transform: uppercase;\n      color: var(--slate);\n      padding: 10px 18px;\n      transition: background 0.1s, color 0.1s;\n    }\n    .nav-dropdown a:hover { background: var(--page-bg); color: var(--ink); }\n    .nav-dropdown .dropdown-divider {\n      height: 1px;\n      background: var(--rule);\n      margin: 4px 12px;\n    }\n\n    /* \u2500\u2500 Trending Strip \u2500\u2500 */\n    .trending-strip {\n      background: var(--ink);\n      padding: 0;\n      border-bottom: 1px solid #222;\n      overflow: hidden;\n    }\n    .trending-inner {\n      display: flex;\n      align-items: center;\n      overflow-x: auto;\n      scrollbar-width: none;\n      gap: 0;\n    }\n    .trending-inner::-webkit-scrollbar { display: none; }\n    .trending-label {\n      font-family: var(--font-head);\n      font-size: 10px;\n      font-weight: 800;\n      letter-spacing: 0.15em;\n      text-transform: uppercase;\n      color: var(--orange);\n      padding: 10px 16px 10px var(--gutter);\n      white-space: nowrap;\n      flex-shrink: 0;\n      border-right: 1px solid #333;\n    }\n    .trending-items {\n      display: flex;\n      align-items: center;\n      gap: 0;\n      overflow-x: auto;\n      scrollbar-width: none;\n      flex: 1;\n      animation: ticker 40s linear infinite;\n    }\n    .trending-items::-webkit-scrollbar { display: none; }\n    .trending-item {\n      display: flex;\n      align-items: center;\n      gap: 8px;\n      padding: 10px 20px;\n      cursor: pointer;\n      text-decoration: none;\n      white-space: nowrap;\n      border-right: 1px solid #222;\n      transition: background 0.1s;\n    }\n    .trending-item:hover { background: #111; }\n    .trending-item-badge {\n      font-family: var(--font-head);\n      font-size: 8px;\n      font-weight: 800;\n      letter-spacing: 0.1em;\n      text-transform: uppercase;\n      padding: 2px 6px;\n      border-radius: 2px;\n      flex-shrink: 0;\n    }\n    .badge-breaking { background: var(--orange); color: #fff; }\n    .badge-hot { background: #c0392b; color: #fff; }\n    .badge-rankings { background: var(--blue); color: #fff; }\n    .trending-item-text {\n      font-family: var(--font-head);\n      font-size: 12px;\n      font-weight: 700;\n      color: var(--off-white);\n      letter-spacing: 0.03em;\n    }\n\n    \n/* \u2500\u2500 Account Dropdown \u2500\u2500 */\n    .account-menu {\n      position: absolute;\n      top: calc(100% + 8px);\n      right: 0;\n      background: var(--card-bg);\n      border: 1px solid var(--rule);\n      border-radius: var(--radius-lg);\n      box-shadow: 0 8px 24px rgba(0,0,0,.12);\n      min-width: 200px;\n      display: none;\n      z-index: 300;\n      padding: 8px 0;\n    }\n    .account-menu.open { display: block; }\n    .account-menu-header {\n      padding: 12px 16px 10px;\n      border-bottom: 1px solid var(--rule);\n    }\n    .account-menu-email {\n      font-family: var(--font-body);\n      font-size: 13px;\n      color: var(--slate);\n    }\n    .account-menu-team {\n      font-family: var(--font-head);\n      font-size: 12px;\n      font-weight: 700;\n      color: var(--ink);\n      margin-top: 2px;\n    }\n    .account-menu a, .account-menu button {\n      display: block;\n      width: 100%;\n      text-align: left;\n      padding: 10px 16px;\n      font-family: var(--font-body);\n      font-size: 14px;\n      color: var(--ink);\n      background: none;\n      border: none;\n      cursor: pointer;\n      transition: background 0.1s;\n    }\n    .account-menu a:hover, .account-menu button:hover { background: var(--page-bg); }\n    .account-menu .sign-out { color: #c0392b; }\n    .account-wrapper {\n      position: relative;\n    }\n  " + [
    '.site-top{position:sticky;top:0;z-index:100;}',
    '.site-top .site-header,.site-top .primary-nav{position:static !important;top:auto !important;}',
    '.site-top .primary-nav{z-index:auto;}',
    '.site-top .trending-items{animation:none;}',
    // one light bar: logo, sections, account
    '.site-top .fs-bar{background:var(--card-bg,#fff);border-bottom:3px solid var(--orange);}',
    '.site-top .fs-bar-inner{height:72px;gap:28px;justify-content:flex-start;}',
    '.fs-logo{display:flex;align-items:center;flex-shrink:0;}',
    '.fs-logo img{height:56px;width:auto;display:block;}',
    '.fs-nav{display:flex;align-items:stretch;align-self:stretch;flex:1;min-width:0;}',
    '.fs-nav .nav-item{display:flex;}',
    '.fs-nav .nav-link{padding:0 11px;font-size:14px;border-bottom:3px solid transparent;margin-bottom:-3px;height:auto;color:var(--slate);}',
    '.fs-nav .nav-link:hover,.fs-nav .nav-link.active{color:var(--ink);}',
    '.fs-nav .nav-link.active{border-bottom-color:var(--ink);}',
    '.fs-nav .nav-soon{cursor:default;opacity:.7;}',
    '.fs-nav .fs-nav-how{color:#C2410C;}',
    '.fs-nav .nav-soon:hover{color:var(--slate);}',
    '.fs-nav .nav-dropdown{top:100%;margin-top:3px;padding:0;}',
    '.fs-nav .nav-dd-links{display:flex;flex-direction:column;padding:6px 0;min-width:190px;}',
    '.fs-nav .nav-dropdown a.nav-teams{display:flex;justify-content:space-between;align-items:center;}',
    '.fs-nav .nav-arrow{font-size:10px;color:var(--slate-light);}',
    '.fs-nav .nav-dropdown.show-teams a.nav-teams{background:var(--page-bg);color:var(--ink);}',
    '.fs-nav .nav-teams-panel{display:none;border-left:1px solid var(--rule);padding:12px 16px 14px;gap:6px 22px;align-content:start;}',
    '.fs-nav .nav-dropdown.show-teams{flex-direction:row;align-items:stretch;}',
    '.fs-nav .nav-dropdown.show-teams .nav-teams-panel{display:grid;}',
    '.fs-nav .nav-tp-group{min-width:0;}',
    '.fs-nav .nav-tp-head{font-family:var(--font-head);font-size:11px;font-weight:900;letter-spacing:.1em;text-transform:uppercase;color:var(--ink);border-bottom:2px solid var(--ink);padding:2px 0 4px;margin-bottom:2px;}',
    '.fs-nav .nav-teams-panel a{display:flex;align-items:center;gap:8px;padding:5px 2px;font-size:13px;letter-spacing:.02em;text-transform:none;white-space:nowrap;color:var(--ink);}',
    '.fs-nav .nav-teams-panel a:hover{color:var(--orange);background:none;}',
    '.fs-nav .nav-teams-panel img{width:18px;height:18px;object-fit:contain;flex-shrink:0;}',
    '.fs-nav .nav-tp-all{grid-column:1/-1;font-weight:800 !important;color:var(--orange) !important;text-transform:uppercase !important;font-size:11px !important;letter-spacing:.08em !important;padding-top:8px !important;}',
    '.fs-nav .nav-dd-more .nav-dd-links{min-width:170px;}',
    '.fs-nav .nav-dropdown a.nav-sub{display:flex;justify-content:space-between;align-items:center;}',
    '.fs-nav .nav-dropdown a.nav-sub.on{background:var(--page-bg);color:var(--ink);}',
    '.fs-nav .nav-teams-panel .nav-sub-menu{display:flex;flex-direction:column;margin:-12px -16px -14px;padding:6px 0;min-width:190px;}',
    '.fs-nav .nav-teams-panel .nav-sub-menu a{display:block;padding:10px 18px;font-size:12px;letter-spacing:.07em;text-transform:uppercase;color:var(--slate);}',
    '.fs-nav .nav-teams-panel .nav-sub-menu a:hover{background:var(--page-bg);color:var(--ink);}',
    '.fs-nav .nav-dd-head{font-family:var(--font-head);font-size:11px;font-weight:900;letter-spacing:.12em;text-transform:uppercase;color:var(--ink);padding:8px 18px 2px;}',
    '.fs-nav .nav-dd-row{display:flex;padding:0 8px 4px;}',
    '.fs-nav .nav-dd-row a{padding:6px 10px !important;font-size:12px;}',
    '.fs-nav .nav-item:hover .nav-dropdown,.fs-nav .nav-item:focus-within .nav-dropdown{display:flex;}',
    '.site-top .header-actions{margin-left:0;}',
    '.fs-search{position:relative;margin-left:auto;flex-shrink:0;width:180px;height:38px;}',
    '.fs-search-box{display:flex;align-items:center;gap:8px;border:1px solid var(--rule);border-radius:4px;background:var(--page-bg);padding:0 10px;height:38px;width:240px;transition:width .2s,border-color .2s;color:var(--slate);}',
    '.fs-search-box{width:100%;}',
    '.fs-search-box:focus-within{position:absolute;right:0;top:0;width:320px;z-index:401;border-color:var(--ink);background:var(--card-bg);}',
    '.fs-search-box input{border:none;background:none;outline:none;font-family:var(--font-body);font-size:14px;color:var(--ink);width:100%;min-width:0;}',
    '.fs-search-toggle{display:none;background:none;border:1px solid var(--rule);border-radius:4px;width:38px;height:38px;align-items:center;justify-content:center;color:var(--ink);cursor:pointer;}',
    '.fs-search-results{display:none;position:absolute;top:calc(100% + 8px);right:0;width:420px;max-width:calc(100vw - 32px);background:var(--card-bg);border:1px solid var(--rule);border-top:2px solid var(--orange);border-radius:0 0 8px 8px;box-shadow:0 10px 30px rgba(0,0,0,.14);z-index:400;max-height:70vh;overflow-y:auto;}',
    '.fs-search-results.open{display:block;}',
    '.fs-sr-group{font-family:var(--font-head);font-size:10px;font-weight:900;letter-spacing:.14em;text-transform:uppercase;color:var(--slate);padding:10px 14px 4px;}',
    '.fs-sr{display:block;padding:9px 14px;text-decoration:none;color:inherit;border-bottom:1px solid var(--rule);}',
    '.fs-sr:hover,.fs-sr.sel{background:var(--page-bg);}',
    '.fs-sr-meta{font-family:var(--font-head);font-size:10px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--slate);}',
    '.fs-sr-meta b{color:var(--orange);font-weight:900;}',
    '.fs-sr-title{font-family:var(--font-head);font-size:15px;font-weight:800;color:var(--ink);line-height:1.25;margin-top:2px;}',
    '.fs-sr-all{display:block;padding:11px 14px;font-family:var(--font-head);font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--orange);text-decoration:none;}',
    '.fs-sr-empty{padding:14px;font-family:var(--font-body);font-size:13px;color:var(--slate);}',
    '.site-top .btn-signin{color:var(--ink);border-color:var(--rule);}',
    '.site-top .btn-signin:hover{color:var(--ink);border-color:var(--ink);}',
    '.site-top .btn-account{color:var(--ink);border-color:var(--rule);}',
    '@media (max-width:1260px) and (min-width:901px){' +
      '.site-top .fs-bar-inner{gap:18px;position:relative;}' +
      '.fs-nav .nav-link{padding:0 9px;}' +
      '.fs-search{width:38px;}' +
      '.fs-search-toggle{display:flex;}' +
      '.fs-search .fs-search-box{display:none;}' +
      '.fs-search.open .fs-search-box{display:flex;position:absolute;right:0;top:-1px;width:320px;z-index:401;background:var(--card-bg);}' +
    '}' +
    '@media (max-width:900px){' +
      '.site-top .fs-bar-inner{height:auto;flex-wrap:wrap;row-gap:0;padding-top:8px;}' +
      '.fs-logo img{height:44px;}' +
      '.fs-nav{order:3;flex-basis:100%;overflow-x:auto;scrollbar-width:none;margin:0 -4px;}' +
      '.fs-nav::-webkit-scrollbar{display:none;}' +
      '.fs-nav .nav-link{padding:12px 12px;white-space:nowrap;}' +
      '.fs-nav .nav-dropdown{display:none !important;}' +
      '.fs-search{margin-left:auto;position:static;width:auto;height:auto;}' +
      '.fs-search-toggle{display:flex;}' +
      '.fs-search .fs-search-box{display:none;}' +
      '.fs-search.open .fs-search-box{display:flex;position:absolute;left:16px;right:16px;top:8px;width:auto;z-index:401;background:var(--card-bg);height:44px;}' +
      '.fs-search .fs-search-results{top:58px;left:16px;right:16px;width:auto;max-width:none;}' +
      '.site-top .fs-bar-inner{position:relative;}' +
    '}',
    // sign-up prompt
    '.fs-pop{position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(10,10,10,.55);opacity:0;transition:opacity .25s;}',
    '.fs-pop.show{opacity:1;}',
    '.fs-pop-card{position:relative;background:var(--card-bg,#fff);border-radius:10px;border-top:4px solid var(--orange);max-width:440px;width:100%;padding:28px 28px 22px;box-shadow:0 20px 60px rgba(0,0,0,.3);text-align:center;}',
    '.fs-pop-card img{height:64px;width:auto;margin:0 auto 14px;display:block;}',
    '.fs-pop-title{font-family:var(--font-head);font-size:26px;font-weight:900;line-height:1.15;color:var(--ink);margin-bottom:8px;}',
    '.fs-pop-sub{font-family:var(--font-body);font-size:15px;line-height:1.5;color:var(--slate);margin-bottom:20px;}',
    '.fs-pop-cta{display:block;width:100%;font-family:var(--font-head);font-size:15px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#fff;background:var(--orange);border:none;border-radius:4px;padding:13px 16px;cursor:pointer;}',
    '.fs-pop-cta:hover{opacity:.9;}',
    '.fs-pop-later{margin-top:10px;background:none;border:none;font-family:var(--font-body);font-size:13px;color:var(--slate);cursor:pointer;text-decoration:underline;}',
    '.fs-pop-x{position:absolute;top:8px;right:10px;background:none;border:none;font-size:26px;line-height:1;color:var(--slate);cursor:pointer;padding:4px 8px;}',
    '.fs-sched-row{display:block;padding:12px 16px;border-bottom:1px solid var(--rule);color:inherit;text-decoration:none;}',
    'a.fs-sched-row:hover{background:rgba(0,0,0,.02);}',
    '.fs-sched-meta{display:flex;gap:8px;align-items:center;font-family:var(--font-head);font-size:11px;font-weight:700;color:var(--slate);letter-spacing:.08em;text-transform:uppercase;margin-bottom:3px;}',
    '.fs-sched-league{font-size:9px;font-weight:900;color:#fff;background:var(--ink);padding:2px 5px;border-radius:2px;letter-spacing:.08em;}',
    '.fs-sched-teams{font-family:var(--font-head);font-size:15px;font-weight:700;color:var(--slate);}',
    '.fs-sched-teams b{color:var(--ink);font-weight:900;}',
    '.fs-sched-sub{font-family:var(--font-body);font-size:12px;color:var(--slate);margin-top:2px;}'
  ].join('\n');
  var style = document.createElement('style');
  style.id = 'fs-chrome-css';
  style.textContent = CSS;
  document.head.appendChild(style);

  // ── Account helpers ────────────────────────────────────────────
  function getAcc() {
    try { return JSON.parse(localStorage.getItem('fs_account') || 'null'); } catch (e) { return null; }
  }
  var SPORT_ORDER = ['NFL', 'NBA', 'MLB', 'NHL', 'NCAAF', 'NCAAB', 'NCAAW', 'WNBA', 'Soccer'];
  function favorites(acc) {
    acc = acc || getAcc();
    var teams = (acc && acc.teams) || {};
    var out = [];
    SPORT_ORDER.concat(Object.keys(teams).filter(function (k) { return SPORT_ORDER.indexOf(k) < 0; }))
      .forEach(function (sport) {
        (teams[sport] || []).forEach(function (t) {
          if (t && t.name) out.push({ sport: sport, abbr: String(t.abbr || ''), name: t.name });
        });
      });
    return out;
  }
  window.fsFavorites = favorites;

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function here() { return location.pathname + location.search; }
  function isMyFeed() { return new URLSearchParams(location.search).get('tab') === 'myfeed'; }
  window.fsIsMyFeed = isMyFeed;

  window.fsEditPreferences = function () {
    location.href = '/account.html#teams';
  };
  window.fsGoSignup = function () {
    location.href = '/signup.html?next=' + encodeURIComponent(here());
  };
  window.fsMyFeedClick = function (e) {
    var acc = getAcc();
    if (!acc || !acc.email) {
      e.preventDefault();
      location.href = '/signup.html?next=' + encodeURIComponent('/?tab=myfeed');
      return false;
    }
    return true;
  };

  // ── My Feed filtering (all sports blend into one feed) ─────────
  window.fsFilterMyFeed = function (items) {
    var favs = favorites();
    var names = favs.map(function (f) { return f.name; });
    var hasNfl = favs.some(function (f) { return f.sport === 'NFL'; });
    var acc = getAcc() || {};
    var types = acc.feed_types && acc.feed_types.length ? acc.feed_types : null;
    return (items || []).filter(function (i) {
      if (types && types.indexOf(i.type) < 0) return false;
      if (i.type === 'rankings') return hasNfl;
      return (i.teams_full || []).some(function (n) { return names.indexOf(n) >= 0; });
    });
  };
  window.fsTeamSummary = function (max) {
    var favs = favorites();
    if (!favs.length) return '';
    max = max || 3;
    var shown = favs.slice(0, max).map(function (f) { return f.name; }).join(', ');
    return favs.length > max ? shown + ' +' + (favs.length - max) + ' more' : shown;
  };

  // ── Standard header + nav + trending ───────────────────────────
  function section() {
    var p = location.pathname;
    if (isMyFeed()) return 'myfeed';
    if (/^\/nfl(\/|$)/.test(p)) return 'nfl';
    var hub = /^\/(nba|mlb|nhl|cfb|ncaam|ncaaw|wnba|soccer)(\/|$)/.exec(p);
    if (hub) return /^(nba|mlb|nhl|cfb)$/.test(hub[1]) ? hub[1] : 'more';
    if (/^\/(standings|stats|leaders|teams|team)(\.html)?$/.test(p)) {
      var sp = (new URLSearchParams(location.search).get('sport') || 'nfl').toLowerCase();
      return { nfl: 'nfl', nba: 'nba', mlb: 'mlb', nhl: 'nhl', ncaaf: 'cfb', cfb: 'cfb' }[sp] || 'more';
    }
    if (/^\/how-it-works(\.html)?$/.test(p)) return 'how';
    if (p === '/' || /^\/index(\.html)?$/.test(p)) return 'home';
    return '';
  }

  var SEARCH_ICON = '<svg class="fs-search-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M20 20l-4.2-4.2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';

  // Every sport gets the same menu as the NFL. Sections other than the NFL live at /<slug>/.
  var SPORT_NAV = {
    NFL: { slug: 'nfl', label: 'NFL', home: '/nfl/index.html', rankings: '/nfl/power-rankings.html', panel: true },
    NBA: { slug: 'nba', label: 'NBA', panel: true },
    MLB: { slug: 'mlb', label: 'MLB', panel: true },
    NHL: { slug: 'nhl', label: 'NHL', panel: true },
    NCAAF: { slug: 'cfb', label: 'CFB' },
    NCAAB: { slug: 'ncaam', label: 'NCAAM' },
    NCAAW: { slug: 'ncaaw', label: 'NCAAW' },
    WNBA: { slug: 'wnba', label: 'WNBA', panel: true },
    Soccer: { slug: 'soccer', label: 'Soccer' }
  };
  function sportHome(key) { var n = SPORT_NAV[key]; return n.home || '/' + n.slug + '/'; }
  function sportMenu(key, allowPanel) {
    var n = SPORT_NAV[key], home = sportHome(key), q = 'sport=' + n.slug;
    var tab = function (t) { return home + '?tab=' + t; };
    var panel = allowPanel && n.panel;
    return '<a href="' + home + '">All ' + n.label + ' Stories</a><div class="dropdown-divider"></div>' +
      '<a href="' + (n.rankings || tab('rankings')) + '">Power Rankings</a>' +
      '<a href="' + tab('preview') + '">Game Previews</a>' +
      '<a href="' + tab('recap') + '">Game Recaps</a>' +
      '<a href="' + tab('trade') + '">Trades</a>' +
      '<a href="' + tab('breaking') + '">Breaking News</a><div class="dropdown-divider"></div>' +
      '<a href="/standings?' + q + '">Standings</a><a href="/stats?' + q + '">Stats</a>' +
      (panel ? '<a href="/teams?' + q + '" class="nav-teams" data-sport="' + key + '">Teams <span class="nav-arrow">▸</span></a>'
             : '<a href="/teams?' + q + '">Teams</a>');
  }
  function sportItem(key) {
    var n = SPORT_NAV[key], on = section() === n.slug;
    return '<div class="nav-item"><a href="' + sportHome(key) + '" class="nav-link' + (on ? ' active' : '') + '" aria-haspopup="true">' + n.label + ' <span class="caret">▾</span></a>' +
      '<div class="nav-dropdown"><div class="nav-dd-links">' + sportMenu(key, true) + '</div>' + (n.panel ? '<div class="nav-teams-panel"></div>' : '') + '</div></div>';
  }
  window.fsSportMenu = sportMenu;

  function topHtml() {
    var s = section();
    function act(k) { return s === k ? ' active' : ''; }
    return '' +
      '<header class="site-header fs-bar"><div class="container"><div class="header-inner fs-bar-inner">' +
        '<a href="/" class="fs-logo" aria-label="Fodder Sports home"><img src="/img/fodder-logo-header.png" alt="Fodder Sports" width="113" height="56"></a>' +
        '<nav class="fs-nav" aria-label="Sections">' +
          '<div class="nav-item"><a href="/" class="nav-link' + act('home') + '">Home</a></div>' +
          '<div class="nav-item"><a href="/?tab=myfeed" class="nav-link' + act('myfeed') + '" id="nav-myfeed" onclick="return fsMyFeedClick(event)">My Feed</a></div>' +
          sportItem('NFL') + sportItem('NBA') + sportItem('MLB') + sportItem('NHL') + sportItem('NCAAF') +
          '<div class="nav-item"><a href="/ncaam/" class="nav-link' + act('more') + '" aria-haspopup="true">More <span class="caret">▾</span></a>' +
            '<div class="nav-dropdown nav-dd-more"><div class="nav-dd-links">' +
              ['NCAAB', 'NCAAW', 'WNBA', 'Soccer'].map(function (k) {
                return '<a href="' + sportHome(k) + '" class="nav-sub" data-sport="' + k + '">' + SPORT_NAV[k].label + ' <span class="nav-arrow">▸</span></a>';
              }).join('') +
            '</div><div class="nav-teams-panel"></div></div></div>' +
          '<div class="nav-item"><a href="/how-it-works.html" class="nav-link fs-nav-how' + act('how') + '">How It Works</a></div>' +
        '</nav>' +
        '<form class="fs-search" id="fs-search" role="search" action="/search.html" onsubmit="return fsSearchSubmit(event)">' +
          '<button type="button" class="fs-search-toggle" aria-label="Search" onclick="fsSearchOpen()">' + SEARCH_ICON + '</button>' +
          '<div class="fs-search-box">' + SEARCH_ICON +
            '<input type="search" name="q" id="fs-search-input" placeholder="Search teams, trades, rankings" autocomplete="off" aria-label="Search Fodder Sports">' +
          '</div>' +
          '<div class="fs-search-results" id="fs-search-results" role="listbox"></div>' +
        '</form>' +
        '<div class="header-actions">' +
          '<button class="btn-signin" onclick="fsGoSignup()">Sign In</button>' +
          '<button class="btn-signup" id="btn-signup-header" onclick="fsGoSignup()">Sign Up Free</button>' +
          '<div class="account-wrapper">' +
            '<button class="btn-account" id="btn-account" onclick="toggleAccountMenu()"><span class="account-dot"></span><span id="account-label">My Account</span></button>' +
            '<div class="account-menu" id="account-menu">' +
              '<div class="account-menu-header"><div class="account-menu-email" id="account-email"></div><div class="account-menu-team" id="account-team-display"></div></div>' +
              '<a href="/?tab=myfeed">My Feed</a>' +
              '<a href="/account.html#teams">My Teams</a>' +
              '<a href="/account.html#profile">Account Settings</a>' +
              '<a href="/account.html#email">Email Preferences</a>' +
              '<button class="sign-out" onclick="signOut()">Sign Out</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div></div></header>' +
      '<div class="trending-strip"><div class="container"><div class="trending-inner">' +
        '<div class="trending-label">Trending</div>' +
        '<div class="trending-items" id="trending-items"></div>' +
      '</div></div></div>';
  }

  function mountTop() {
    var old = document.querySelectorAll('.site-header, .primary-nav, .trending-strip, .sport-nav');
    var top = document.createElement('div');
    top.className = 'site-top';
    top.id = 'site-top';
    top.innerHTML = topHtml();
    var anchor = old[0];
    if (anchor && anchor.parentNode === document.body) {
      document.body.insertBefore(top, anchor);
    } else {
      var banner = document.getElementById('signup-banner');
      if (banner && banner.parentNode === document.body) banner.after(top);
      else document.body.insertBefore(top, document.body.firstChild);
    }
    Array.prototype.forEach.call(old, function (el) { el.remove(); });
  }

  var feedPromise = null;
  function loadFeed() {
    if (!feedPromise) {
      feedPromise = fetch('/data/nfl/feed.json?t=' + Date.now())
        .then(function (r) { return r.ok ? r.json() : null; })
        .catch(function () { return null; });
    }
    return feedPromise;
  }
  window.fsLoadFeed = loadFeed;

  // Feed dates are written like "Nov. 10" or "Sun, Nov. 8 · SNF"; the year is the feed's season.
  var MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
  function itemTime(item, season) {
    var m = String(item.date || '').toLowerCase().match(/(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})/);
    if (m) {
      var mon = MONTHS[m[1]];
      var yr = season + (mon <= 2 ? 1 : 0);   // Jan-Mar games belong to the next calendar year
      return new Date(yr, mon, Number(m[2]), 12).getTime();
    }
    var u = String(item.url || '').match(/(20\d\d)(\d\d)(\d\d)/);
    return u ? new Date(Number(u[1]), Number(u[2]) - 1, Number(u[3]), 12).getTime() : 0;
  }
  window.fsItemTime = itemTime;

  var rankPromise = null;
  function loadRankingsMeta() {
    if (!rankPromise) {
      rankPromise = fetch('/data/nfl/power-rankings-history.json?t=' + Date.now())
        .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
    }
    return rankPromise;
  }

  // Every rankings week as a searchable item; the latest week points at the current page.
  function rankingsItems(hist) {
    if (!hist || !hist.weeks) return [];
    var weeks = Object.keys(hist.weeks).map(Number).sort(function (a, b) { return a - b; });
    var latest = weeks[weeks.length - 1];
    return weeks.map(function (w) {
      var wk = hist.weeks[String(w)];
      var title = wk.title || ('Week ' + w + ' Power Rankings');
      if (!/week\s*\d+/i.test(title)) title = 'Week ' + w + ' Power Rankings: ' + title;
      var t = Date.parse(wk.updated) || 0;
      return {
        id: 'rankings-w' + w, type: 'rankings', week: w, current: w === latest,
        title: title, desc: 'Consensus NFL power rankings from the national outlets, Week ' + w + '.',
        teams: [], teams_full: [], time: t,
        date: t ? new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '',
        url: w === latest ? '/nfl/power-rankings.html' : '/nfl/power-rankings-w' + w + '.html'
      };
    });
  }
  window.fsRankingsItems = function () { return loadRankingsMeta().then(rankingsItems); };

  var TRENDING_DAYS = 14;
  function fillTrending() {
    Promise.all([loadFeed(), loadRankingsMeta()]).then(function (res) {
      var d = res[0], hist = res[1];
      var el = document.getElementById('trending-items');
      if (!el) return;
      var season = (d && d.season) || new Date().getFullYear();
      var now = Date.now(), cutoff = now - TRENDING_DAYS * 864e5;
      var today = new Date(); today.setHours(0, 0, 0, 0);
      var items = ((d && d.items) || []).filter(function (i) {
        if (!i.url || i.url === '#') return false;
        if (i.type === 'rankings') return false;               // only the current week, added below
        var t = itemTime(i, season);
        if (!t || t < cutoff || t > now + 7 * 864e5) return false;
        if (i.type === 'preview' && t < today.getTime()) return false;   // game already played
        return true;
      }).sort(function (a, b) { return itemTime(b, season) - itemTime(a, season); });
      var current = rankingsItems(hist).filter(function (r) { return r.current; })[0];
      if (current) items.unshift(current);
      items = items.slice(0, 8);
      el.innerHTML = items.map(function (item) {
        var cls = item.type === 'breaking' ? 'badge-breaking' : item.type === 'rankings' ? 'badge-rankings' : 'badge-hot';
        var lbl = item.type === 'breaking' ? 'Breaking' : item.type === 'rankings' ? 'Rankings' : 'NFL';
        return '<a href="' + esc(item.url) + '" class="trending-item" data-fs-track="trending"><span class="trending-item-badge ' + cls + '">' + lbl +
          '</span><span class="trending-item-text">' + esc(item.title) + '</span></a>';
      }).join('');
    });
  }

  // ── Search ─────────────────────────────────────────────────────
  var TYPE_WORDS = {
    trade: 'trade trades traded deal acquire acquires acquired move',
    preview: 'preview game preview matchup pregame',
    recap: 'recap result final postgame game recap',
    rankings: 'power rankings rankings ranking poll consensus',
    breaking: 'breaking news',
    story: 'story news'
  };
  var STOP = { the: 1, a: 1, an: 1, of: 1, in: 1, on: 1, at: 1, for: 1, and: 1, to: 1, vs: 1, v: 1, with: 1, about: 1 };
  function norm(t) { return String(t || '').toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }

  var indexPromise = null;
  function loadIndex() {
    if (!indexPromise) {
      indexPromise = Promise.all([loadFeed(), loadRankingsMeta()]).then(function (res) {
        var d = res[0], season = (d && d.season) || new Date().getFullYear();
        var feed = ((d && d.items) || []).filter(function (i) { return i.url && i.url !== '#' && i.type !== 'rankings'; })
          .map(function (i) { var c = Object.assign({}, i); c.time = itemTime(i, season); return c; });
        // Trade deadline: the latest trade story that mentions "deadline" marks the day;
        // trades in the week before it (and the day after) count as deadline moves.
        var deadline = 0;
        feed.forEach(function (i) {
          if ((i.type === 'trade' || i.type === 'breaking') && /deadline/i.test(i.title + ' ' + i.desc) && i.time > deadline) deadline = i.time;
        });
        feed.forEach(function (i) {
          if (deadline && (i.type === 'trade' || (i.type === 'breaking' && /trade/i.test(i.title))) &&
              i.time >= deadline - 7 * 864e5 && i.time <= deadline + 864e5) i.deadline = true;
        });
        return feed.concat(rankingsItems(res[1])).map(function (i) {
          var yr = String(new Date(i.time || Date.now()).getFullYear());
          var f = {
            title: norm(i.title),
            teams: norm((i.teams_full || []).join(' ') + ' ' + (i.teams || []).join(' ')),
            type: norm((TYPE_WORDS[i.type] || i.type) + ' nfl football ' + season + ' ' + yr + (i.week ? ' week ' + i.week : '') + (i.deadline ? ' trade deadline deadline day' : '')),
            desc: norm((i.desc || '') + ' ' + (i.because || ''))
          };
          // joined-up text, so "tradedeadline" or "powerrankings" still match
          f.compact = [f.title, f.teams, f.type, f.desc].join(' ').replace(/ /g, '');
          return { item: i, f: f };
        });
      });
    }
    return indexPromise;
  }

  function scoreDoc(doc, tokens) {
    var score = 0, hits = 0, W = { title: 3, teams: 3, type: 2, desc: 1 };
    tokens.forEach(function (tok) {
      var best = 0;
      Object.keys(W).forEach(function (k) {
        var words = doc.f[k].split(' ');
        var hit = words.indexOf(tok) >= 0 ? 1 : (tok.length >= 3 && words.some(function (w) { return w.indexOf(tok) === 0; }) ? 0.7 : 0);
        if (hit * W[k] > best) best = hit * W[k];
      });
      if (!best && tok.length >= 5 && doc.f.compact.indexOf(tok) >= 0) best = 1.5;
      if (best) { hits++; score += best; }
    });
    return { score: score, hits: hits };
  }

  function isFavItem(item, favNames, hasNfl) {
    if (item.type === 'rankings') return hasNfl;
    return (item.teams_full || []).some(function (n) { return favNames.indexOf(n) >= 0; });
  }

  window.fsSearch = function (q) {
    var tokens = norm(q).split(' ').filter(function (t) { return t && !STOP[t]; });
    return loadIndex().then(function (docs) {
      if (!tokens.length) return { results: [], partial: false, tokens: tokens };
      var favs = favorites(), favNames = favs.map(function (f) { return f.name; });
      var hasNfl = favs.some(function (f) { return f.sport === 'NFL'; });
      var scored = docs.map(function (d) { var r = scoreDoc(d, tokens); r.item = d.item; return r; })
        .filter(function (r) { return r.hits > 0; });
      var full = scored.filter(function (r) { return r.hits === tokens.length; });
      var partial = !full.length;
      var list = partial ? scored.filter(function (r) { return r.hits >= Math.max(1, tokens.length - 1); }) : full;
      list.forEach(function (r) { r.fav = isFavItem(r.item, favNames, hasNfl) ? 1 : 0; });
      list.sort(function (a, b) {
        return (b.fav - a.fav) || (b.hits - a.hits) || (b.score - a.score) || ((b.item.time || 0) - (a.item.time || 0));
      });
      return { results: list, partial: partial, tokens: tokens };
    });
  };

  var TYPE_LABEL = { trade: 'Trade', preview: 'Game Preview', recap: 'Game Recap', rankings: 'Power Rankings', breaking: 'Breaking', story: 'Story' };
  window.fsTypeLabel = function (t) { return TYPE_LABEL[t] || t; };

  var searchTimer = null, searchSel = -1;
  function renderDropdown(q) {
    var box = document.getElementById('fs-search-results');
    if (!box) return;
    if (!q.trim()) { box.classList.remove('open'); box.innerHTML = ''; return; }
    window.fsSearch(q).then(function (res) {
      var input = document.getElementById('fs-search-input');
      if (!input || input.value !== q) return;   // a newer query is on screen
      var top = res.results.slice(0, 6);
      var html = '';
      if (!top.length) {
        html = '<div class="fs-sr-empty">No matches for “' + esc(q) + '” yet. Try a team, a player, or a word like “trade”.</div>';
      } else {
        var lastGroup = null;
        top.forEach(function (r, i) {
          var group = r.fav ? 'From your teams' : (res.partial ? 'Closest matches' : 'Results');
          if (group !== lastGroup) { html += '<div class="fs-sr-group">' + group + '</div>'; lastGroup = group; }
          html += '<a class="fs-sr" role="option" data-fs-track="search_result" data-q="' + esc(q) + '" href="' + esc(r.item.url) + '">' +
            '<div class="fs-sr-meta"><b>' + esc(TYPE_LABEL[r.item.type] || r.item.type) + '</b> · ' + esc(r.item.date || '') +
            ((r.item.teams_full || []).length ? ' · ' + esc(r.item.teams_full.join(', ')) : '') + '</div>' +
            '<div class="fs-sr-title">' + esc(r.item.title) + '</div></a>';
        });
        html += '<a class="fs-sr-all" href="/search.html?q=' + encodeURIComponent(q) + '">See all ' + res.results.length + ' result' + (res.results.length === 1 ? '' : 's') + ' →</a>';
      }
      box.innerHTML = html;
      box.classList.add('open');
      searchSel = -1;
      clearTimeout(window.__fsSearchTrack);
      window.__fsSearchTrack = setTimeout(function () { track('search', { query: q, results: res.results.length, partial: res.partial }); }, 1200);
    });
  }

  window.fsSearchSubmit = function (e) {
    e.preventDefault();
    var input = document.getElementById('fs-search-input');
    var q = input ? input.value.trim() : '';
    var sel = document.querySelector('#fs-search-results .fs-sr.sel');
    if (sel) { location.href = sel.getAttribute('href'); return false; }
    if (q) location.href = '/search.html?q=' + encodeURIComponent(q);
    return false;
  };
  window.fsSearchOpen = function () {
    var f = document.getElementById('fs-search');
    if (!f) return;
    f.classList.toggle('open');
    if (f.classList.contains('open')) { var i = document.getElementById('fs-search-input'); if (i) i.focus(); }
  };

  function wireSearch() {
    var input = document.getElementById('fs-search-input');
    if (!input) return;
    var q0 = new URLSearchParams(location.search).get('q');
    if (q0 && /\/search(\.html)?$/.test(location.pathname)) input.value = q0;
    input.addEventListener('input', function () {
      clearTimeout(searchTimer);
      var q = input.value;
      searchTimer = setTimeout(function () { renderDropdown(q); }, 120);
    });
    input.addEventListener('focus', function () { if (input.value.trim()) renderDropdown(input.value); });
    input.addEventListener('keydown', function (e) {
      var rows = document.querySelectorAll('#fs-search-results .fs-sr');
      if (e.key === 'Escape') {
        document.getElementById('fs-search-results').classList.remove('open');
        var f = document.getElementById('fs-search'); if (f) f.classList.remove('open');
        input.blur(); return;
      }
      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && rows.length) {
        e.preventDefault();
        searchSel = (searchSel + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length;
        rows.forEach(function (r, i) { r.classList.toggle('sel', i === searchSel); });
      }
    });
    document.addEventListener('click', function (e) {
      var f = document.getElementById('fs-search');
      if (f && !f.contains(e.target)) {
        var b = document.getElementById('fs-search-results'); if (b) b.classList.remove('open');
        f.classList.remove('open');
      }
    });
  }

  // ── Account rendering (runs after each page's own version) ────
  function renderAccount() {
    var acc = getAcc();
    var signedIn = !!(acc && acc.email);
    var banner = document.getElementById('signup-banner');
    var su = document.getElementById('btn-signup-header');
    var si = document.querySelector('.site-top .btn-signin');
    var ac = document.getElementById('btn-account');
    if (banner) banner.classList.toggle('hidden', signedIn);
    if (su) su.style.display = signedIn ? 'none' : '';
    if (si) si.style.display = signedIn ? 'none' : '';
    if (ac) ac.style.display = signedIn ? 'flex' : 'none';
    if (signedIn) {
      var label = document.getElementById('account-label');
      if (label) label.textContent = acc.display_name || (acc.name ? acc.name.split(' ')[0] : acc.email.split('@')[0]);
      var em = document.getElementById('account-email');
      if (em) em.textContent = acc.email;
      var td = document.getElementById('account-team-display');
      if (td) {
        var n = favorites(acc).length;
        td.textContent = n ? '★ ' + n + ' team' + (n === 1 ? '' : 's') + ': ' + window.fsTeamSummary(2) : 'No teams yet';
      }
    }
    var nf = document.getElementById('nav-myfeed');
    if (nf) nf.textContent = 'My Feed';
  }
  window.fsRenderAccount = renderAccount;

  function wrapPageFunctions() {
    var orig = window.applyAccountState;
    window.applyAccountState = function () {
      if (typeof orig === 'function') { try { orig(); } catch (e) {} }
      renderAccount();
    };
    // Every page's own sign-in/preferences modal is replaced by the real flow.
    window.openModal = function (panel) {
      if (panel === 'account') window.fsEditPreferences();
      else window.fsGoSignup();
    };
    window.handleMyFeedClick = function (e) { return window.fsMyFeedClick(e); };
    window.toggleAccountMenu = function () {
      var m = document.getElementById('account-menu');
      if (m) m.classList.toggle('open');
    };
  }

  document.addEventListener('click', function (e) {
    var w = document.querySelector('.site-top .account-wrapper');
    if (w && !w.contains(e.target)) {
      var m = document.getElementById('account-menu');
      if (m) m.classList.remove('open');
    }
  });

  // ── Favorite-teams schedule (My Feed) ──────────────────────────
  var ESPN = 'https://site.api.espn.com/apis/site/v2/sports/';
  var SPORT_PATH = {
    NFL: 'football/nfl', NBA: 'basketball/nba', MLB: 'baseball/mlb', NHL: 'hockey/nhl',
    NCAAF: 'football/college-football', NCAAB: 'basketball/mens-college-basketball',
    NCAAW: 'basketball/womens-college-basketball', WNBA: 'basketball/wnba', Soccer: 'soccer/all'
  };
  var LEAGUE_LABEL = { NCAAB: 'NCAAM' };

  // "NFL:chi" for pro teams (abbreviation), "NCAAF:333" for college and soccer (ESPN number): the ids readers' picks use
  function teamKey(sport, t) {
    if (!t) return '';
    var pro = /^(NFL|NBA|MLB|NHL|WNBA)$/.test(sport);
    return sport + ':' + (pro ? String(t.abbreviation || '').toLowerCase() : String(t.id || ''));
  }
  function leagueBadgeHtml(sport) {
    var logo = { NFL: 'nfl', NBA: 'nba', MLB: 'mlb', NHL: 'nhl', WNBA: 'wnba' }[sport];
    return '<span class="fs-league">' + (logo ? '<img src="https://a.espncdn.com/i/teamlogos/leagues/500/' + logo + '.png" alt="" loading="lazy" onerror="this.remove()">' : '') +
      esc(({ NCAAB: 'NCAAM', NCAAF: 'CFB' })[sport] || sport) + '</span>';
  }

  function teamGames(fav) {
    var path = SPORT_PATH[fav.sport];
    if (!path || !fav.abbr) return Promise.resolve([]);
    // ids saved before a team moved or the team list was rebuilt (same table as js/teams-data.js)
    var AL = window.FS_TEAM_ALIASES || { MLB: { oak: 'ath' }, NHL: { utah: 'uta' }, WNBA: { conn: 'con' },
      Soccer: { '1138': '362', '18594': '18418', '18924': '18966', '32783': '20232', '528': '187', '10740': '9723' } };
    var abbr = ((AL[fav.sport] || {})[String(fav.abbr).toLowerCase()]) || fav.abbr;
    var url = ESPN + path + '/teams/' + encodeURIComponent(abbr) + '/schedule' + (fav.sport === 'Soccer' ? '?fixture=true' : '');
    var cutoff = Date.now() - 4 * 3600 * 1000;
    return fetch(url).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      if (!d || !d.events) return [];
      return d.events.map(function (e) {
        var c = (e.competitions || [])[0] || {};
        var st = (((c.status || e.status || {}).type) || {}).state;
        var comps = c.competitors || [];
        var home = comps.find(function (x) { return x.homeAway === 'home'; }) || comps[0] || {};
        var away = comps.find(function (x) { return x.homeAway === 'away'; }) || comps[1] || {};
        var b = (c.broadcasts || [])[0];
        return {
          id: fav.sport + ':' + e.id,
          sport: fav.sport,
          time: Date.parse(e.date),
          tbd: !!c.timeValid === false && c.timeValid !== undefined,
          state: st,
          home: (home.team || {}).shortDisplayName || (home.team || {}).displayName || '',
          away: (away.team || {}).shortDisplayName || (away.team || {}).displayName || '',
          homeFull: (home.team || {}).displayName || '',
          awayFull: (away.team || {}).displayName || '',
          homeKey: teamKey(fav.sport, home.team), awayKey: teamKey(fav.sport, away.team),
          neutral: !!c.neutralSite,
          tv: b ? ((b.media && b.media.shortName) || (b.names || [])[0] || '') : '',
          fav: fav.name
        };
      }).filter(function (g) {
        return g.state !== 'post' && g.time >= cutoff && g.home && g.away;
      }).sort(function (a, b) { return a.time - b.time; }).slice(0, 5);
    }).catch(function () { return []; });
  }

  // Rules: every favorite's next game; at least 3 games total. Short of 3,
  // fill with the soonest remaining games involving any favorite.
  function pickGames(lists) {
    var seen = {}, picked = [];
    lists.forEach(function (games) {
      for (var i = 0; i < games.length; i++) {
        if (!seen[games[i].id]) { seen[games[i].id] = 1; picked.push(games[i]); break; }
        // next game already listed (favorites playing each other): that counts
        if (seen[games[i].id]) break;
      }
    });
    if (picked.length < 3) {
      var pool = [];
      lists.forEach(function (g) { pool = pool.concat(g); });
      pool.sort(function (a, b) { return a.time - b.time; });
      for (var j = 0; j < pool.length && picked.length < 3; j++) {
        if (!seen[pool[j].id]) { seen[pool[j].id] = 1; picked.push(pool[j]); }
      }
    }
    return picked.sort(function (a, b) { return a.time - b.time; });
  }

  function fmtDate(t) {
    var d = new Date(t);
    var opts = { timeZone: 'America/New_York' };
    var day = d.toLocaleDateString('en-US', Object.assign({ weekday: 'short', month: 'short', day: 'numeric' }, opts));
    var tm = d.toLocaleTimeString('en-US', Object.assign({ hour: 'numeric', minute: '2-digit' }, opts));
    return { day: day, time: tm + ' ET' };
  }

  function previewUrl(g, feed) {
    if (!feed || !feed.items) return '';
    var hit = feed.items.find(function (i) {
      return i.type === 'preview' && i.url && i.url !== '#' && i.teams_full &&
        i.teams_full.indexOf(g.homeFull) >= 0 && i.teams_full.indexOf(g.awayFull) >= 0;
    });
    return hit ? hit.url : '';
  }

  window.fsRenderMySchedule = function (el) {
    var favs = favorites();
    if (!el || !favs.length) return Promise.resolve(false);
    var widget = el.closest('.sidebar-widget');
    var lbl = widget && widget.querySelector('.widget-label');
    var ttl = widget && widget.querySelector('.widget-title');
    if (lbl) lbl.textContent = 'Your Teams · Up Next';
    if (ttl) ttl.textContent = 'On the Schedule';
    el.innerHTML = '<div style="font-family:var(--font-body);font-size:13px;color:var(--slate);padding:16px;">Loading your teams’ games…</div>';
    return Promise.all([Promise.all(favs.map(teamGames)), loadFeed()]).then(function (res) {
      var games = pickGames(res[0]);
      var feed = res[1];
      var favNames = favs.map(function (f) { return f.name; });
      if (!games.length) {
        el.innerHTML = '<div style="font-family:var(--font-body);font-size:13px;color:var(--slate);padding:16px;">No upcoming games found for your teams.</div>';
        return true;
      }
      el.innerHTML = games.map(function (g) {
        var dt = fmtDate(g.time);
        function nm(short, full, key) {
          var mine = favNames.indexOf(full) >= 0 || favNames.some(function (n) { return full.indexOf(n) === 0; });
          return mine ? '<b class="fs-sched-fav" data-chip="' + esc(key) + '">' + esc(short) + '</b>' : esc(short);
        }
        var url = previewUrl(g, feed);
        var tag = url ? 'a href="' + esc(url) + '"' : 'div';
        return '<' + tag + ' class="fs-sched-row" data-teams="' + esc(g.awayKey + ' ' + g.homeKey) + '">' +
          '<div class="fs-sched-meta">' + leagueBadgeHtml(g.sport) + esc(dt.day) + '</div>' +
          '<div class="fs-sched-teams">' + nm(g.away, g.awayFull, g.awayKey) + ' <span style="font-weight:600;">' + (g.neutral ? 'vs' : 'at') + '</span> ' + nm(g.home, g.homeFull, g.homeKey) + '</div>' +
          '<div class="fs-sched-sub">' + esc(dt.time) + (g.tv ? ' · ' + esc(g.tv) : '') + (url ? ' · <span style="color:var(--orange);font-weight:700;">Read the preview →</span>' : '') + '</div>' +
          '</' + (url ? 'a' : 'div') + '>';
      }).join('');
      return true;
    });
  };

  // ── Sign-up prompt (home page only) ────────────────────────────
  var POP_KEY = 'fs_signup_prompt_dismissed';
  function popDismissedRecently() {
    try {
      var t = Number(localStorage.getItem(POP_KEY) || 0);
      return t && (Date.now() - t) < 3 * 24 * 3600 * 1000;   // ask again after 3 days
    } catch (e) { return false; }
  }
  function closePop() {
    var el = document.getElementById('fs-pop');
    if (!el) return;
    try { localStorage.setItem(POP_KEY, String(Date.now())); } catch (e) {}
    track('signup_prompt_dismissed');
    el.classList.remove('show');
    document.removeEventListener('keydown', popKeys);
    setTimeout(function () { el.remove(); }, 250);
  }
  function popKeys(e) { if (e.key === 'Escape') closePop(); }
  window.fsClosePop = closePop;
  function showPop() {
    var acc = getAcc();
    if ((acc && acc.email) || popDismissedRecently() || document.getElementById('fs-pop')) return;
    var ae = document.activeElement;
    if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) { setTimeout(showPop, 8000); return; }   // don't interrupt typing
    var el = document.createElement('div');
    el.className = 'fs-pop';
    el.id = 'fs-pop';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', 'fs-pop-title');
    el.innerHTML = '<div class="fs-pop-card">' +
      '<button class="fs-pop-x" aria-label="Close" onclick="fsClosePop()">×</button>' +
      '<img src="/img/fodder-logo-header.png" alt="Fodder Sports">' +
      '<div class="fs-pop-title" id="fs-pop-title">Every side of your team\u2019s story.</div>' +
      '<div class="fs-pop-sub">Your team\u2019s beat writers, the writers covering this week\u2019s opponent, and the national media rarely see a game the same way. We sift through the noise and bring it into one view, so you can see where the consensus lands and which coverage is worth your time.</div>' +
      '<div class="fs-pop-sub" style="margin-top:-10px;font-size:13px;">Free. Every team you follow, across every sport.</div>' +
      '<button class="fs-pop-cta" onclick="fsGoSignup()">Build My Free Feed</button>' +
      '<button class="fs-pop-later" onclick="fsClosePop()">Maybe later</button>' +
      '</div>';
    el.addEventListener('click', function (e) { if (e.target === el) closePop(); });
    el.querySelector('.fs-pop-cta').addEventListener('click', function () { track('signup_prompt_clicked'); });
    document.body.appendChild(el);
    track('signup_prompt_shown');
    document.addEventListener('keydown', popKeys);
    requestAnimationFrame(function () { el.classList.add('show'); });
    var cta = el.querySelector('.fs-pop-cta');
    if (cta) cta.focus();
  }
  if (section() === 'home') setTimeout(showPop, 10000);

  // ── Analytics (PostHog) ────────────────────────────────────────
  // Paste the PostHog project API key (starts with phc_) to switch tracking on.
  // It is a public key, meant to live in the page.
  var PH_KEY = 'phc_rwTfRCGjX9tHw8pP9acmqbrxHd8K3JtoDXmsYQ9L3QXC';
  var PH_HOST = 'https://us.i.posthog.com';
  var phReady = false;
  function track(event, props) {
    if (phReady && window.posthog && window.posthog.capture) window.posthog.capture(event, props || {});
  }
  window.fsTrack = track;

  function pageContext() {
    var p = location.pathname, ctx = { page_type: 'other', sport: '' };
    if (p === '/' || /^\/index(\.html)?$/.test(p)) ctx.page_type = isMyFeed() ? 'my_feed' : 'home';
    else if (/^\/search/.test(p)) ctx.page_type = 'search';
    else if (/^\/account/.test(p)) ctx.page_type = 'account';
    else if (/^\/nfl\/power-rankings/.test(p)) { ctx.page_type = 'rankings'; ctx.sport = 'NFL'; }
    else if (/^\/nfl\/?(index(\.html)?)?$/.test(p)) { ctx.page_type = 'section'; ctx.sport = 'NFL'; }
    else if (/^\/(nba|mlb|nhl|cfb|ncaam|ncaaw|wnba|soccer)\/?(index(\.html)?)?$/.test(p)) {
      ctx.page_type = 'section';
      ctx.sport = { nba: 'NBA', mlb: 'MLB', nhl: 'NHL', cfb: 'NCAAF', ncaam: 'NCAAB', ncaaw: 'NCAAW', wnba: 'WNBA', soccer: 'Soccer' }[p.split('/')[1]];
    }
    else if (/^\/nfl\/pages\//.test(p)) {
      ctx.sport = 'NFL';
      ctx.page_type = /trade/.test(p) ? 'trade' : /recap/.test(p) ? 'recap' : 'preview';
    }
    return ctx;
  }

  // The teams an article is about, from the feed entry for this page.
  // Page details are registered fresh on every page (PostHog keeps registered values
  // between pages), then the pageview is sent with them.
  function registerPageTeams() {
    window.posthog.unregister('page_teams');
    window.posthog.unregister('content_type');
    var sent = false;
    function sendPageview() { if (!sent) { sent = true; window.posthog.capture('$pageview'); } }
    setTimeout(sendPageview, 1500);   // don't hold the pageview hostage to the feed
    loadFeed().then(function (d) {
      var clean = function (u) { return String(u || '').replace(/\.html$/, '').replace(/\/index$/, '/'); };
      var here = clean(location.pathname);
      var item = ((d && d.items) || []).find(function (i) { return clean(i.url) === here; });
      if (item && phReady) window.posthog.register({ page_teams: item.teams_full || [], content_type: item.type });
      sendPageview();
    }, sendPageview);
  }

  function cardInfo(a) {
    var href = a.getAttribute('href') || '';
    var t = a.querySelector('.card-title') || a.querySelector('.trending-item-text') || a.querySelector('.fs-sr-title') || a;
    var teams = Array.prototype.map.call(a.querySelectorAll('.card-meta span[style]'), function (x) { return x.textContent.trim(); });
    var type = a.querySelector('.card-type');
    var pos = a.parentNode ? Array.prototype.indexOf.call(a.parentNode.children, a) + 1 : 0;
    return { url: href, title: t.textContent.trim().slice(0, 140), teams: teams, content_type: type ? type.textContent.trim() : '', position: pos };
  }

  function wireTracking() {
    var ctx = pageContext();
    // story cards seen on screen vs. clicked = click-through rate
    if ('IntersectionObserver' in window) {
      var seen = new WeakSet();
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting && !seen.has(e.target)) {
            seen.add(e.target);
            io.unobserve(e.target);
            track('card_impression', Object.assign(cardInfo(e.target), { list: ctx.page_type }));
          }
        });
      }, { threshold: 0.5 });
      var watch = function () { document.querySelectorAll('a.card').forEach(function (c) { if (!seen.has(c)) io.observe(c); }); };
      watch();
      new MutationObserver(watch).observe(document.body, { childList: true, subtree: true });
    }
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a');
      if (!a) return;
      if (a.classList.contains('card')) track('card_click', Object.assign(cardInfo(a), { list: ctx.page_type }));
      else if (a.dataset.fsTrack === 'trending') track('trending_click', cardInfo(a));
      else if (a.dataset.fsTrack === 'search_result') track('search_result_click', Object.assign(cardInfo(a), { query: a.dataset.q }));
      else if (a.classList.contains('fs-sched-row')) track('schedule_click', { url: a.getAttribute('href') });
      else if (a.host && a.host !== location.host) track('outbound_click', { url: a.href, domain: a.host });
    }, true);
    // how far down a page people read
    var marks = [25, 50, 75, 100], hit = {};
    window.addEventListener('scroll', function () {
      var h = document.documentElement.scrollHeight - innerHeight;
      if (h <= 0) return;
      var pct = Math.round(scrollY / h * 100);
      marks.forEach(function (m) { if (pct >= m && !hit[m]) { hit[m] = 1; track('scroll_depth', { percent: m }); } });
    }, { passive: true });
  }

  function identify() {
    if (!phReady || !window.posthog) return;
    var acc = getAcc();
    if (!acc || !acc.id) return;
    var favs = favorites(acc), sports = {};
    favs.forEach(function (f) { sports[f.sport] = 1; });
    window.posthog.identify(acc.id, {
      email: acc.email,
      name: acc.name || '',
      favorite_teams: favs.map(function (f) { return f.name; }),
      favorite_team_keys: favs.map(function (f) { return f.sport + ':' + f.name; }),
      favorite_sports: Object.keys(sports),
      team_count: favs.length,
      email_prefs: acc.email_prefs || {}
    });
  }
  window.addEventListener('fs-account', identify);

  function startAnalytics() {
    if (!PH_KEY) return;
    /* PostHog loader snippet */
    !function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="capture identify alias people.set people.set_once set_config register register_once unregister opt_out_capturing has_opted_out_capturing opt_in_capturing reset isFeatureEnabled onFeatureFlags getFeatureFlag getFeatureFlagPayload reloadFeatureFlags group getActiveMatchingSurveys getSurveys onSessionId".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);
    // Sent through our own domain (see worker.js) so ad blockers don't drop it; localhost goes direct.
    var local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    window.posthog.init(PH_KEY, {
      api_host: local ? PH_HOST : location.origin + '/ingest',
      ui_host: 'https://us.posthog.com',
      person_profiles: 'identified_only',
      capture_pageview: false,       // sent by registerPageTeams once page details are set
      capture_pageleave: true,     // time on page and exit pages
      capture_performance: true,   // page speed
      autocapture: true
    });
    phReady = true;
    window.posthog.register(pageContext());
    registerPageTeams();
    identify();
    try {
      if (localStorage.getItem('fs_just_signed_up')) {
        localStorage.removeItem('fs_just_signed_up');
        track('signed_up', { team_count: favorites().length });
      }
    } catch (e) {}
    wireTracking();
  }

  // ── Your teams, highlighted in rankings ────────────────────────
  // Each team's most vibrant color. Edit freely: hex values only.
  var NFL_COLORS = {
    ARI: '#97233F', ATL: '#A71930', BAL: '#241773', BUF: '#00338D', CAR: '#0085CA', CHI: '#C83803',
    CIN: '#FB4F14', CLE: '#FF3C00', DAL: '#003594', DEN: '#FB4F14', DET: '#0076B6', GB: '#FFB612',
    HOU: '#A71930', IND: '#002C5F', JAX: '#006778', KC: '#E31837', LV: '#A5ACAF', LAC: '#0080C6',
    LAR: '#003594', MIA: '#008E97', MIN: '#4F2683', NE: '#C60C30', NO: '#D3BC8D', NYG: '#0B2265',
    NYJ: '#125740', PHI: '#004C54', PIT: '#FFB612', SF: '#AA0000', SEA: '#69BE28', TB: '#D50A0A',
    TEN: '#4B92DB', WAS: '#773141'
  };
  window.FS_NFL_COLORS = NFL_COLORS;

  function favNfl() {
    var set = {};
    favorites().forEach(function (f) {
      if (f.sport !== 'NFL') return;
      var a = String(f.abbr || '').toUpperCase();
      set[a === 'WSH' ? 'WAS' : a] = 1;
    });
    return set;
  }
  function hexRgb(h) {
    var m = String(h).replace('#', '').match(/^([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
    return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [255, 77, 0];
  }
  function tagText(rgb) {   // dark text on light team colors (gold, powder blue), white otherwise
    var l = (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255;
    return l > 0.55 ? '#0A0A0A' : '#FFFFFF';
  }

  function applyFavHighlights() {
    var favs = favNfl();
    document.querySelectorAll('[data-team]').forEach(function (el) {
      var abbr = String(el.getAttribute('data-team')).toUpperCase();
      if (abbr === 'WSH') abbr = 'WAS';
      var on = !!favs[abbr];
      if (on === el.classList.contains('fs-fav')) return;
      el.classList.toggle('fs-fav', on);
      var slot = el.querySelector('[data-fav-tag]');
      if (on) {
        var rgb = hexRgb(NFL_COLORS[abbr] || '#FF4D00');
        el.style.setProperty('--fav', 'rgb(' + rgb.join(',') + ')');
        el.style.setProperty('--fav-tint', 'rgba(' + rgb.join(',') + ',.12)');
        el.style.setProperty('--fav-text', tagText(rgb));
        if (slot) slot.innerHTML = '<span class="fs-fav-tag">Your team</span>';
      } else if (slot) {
        slot.innerHTML = '';
      }
    });
  }
  window.fsApplyFavHighlights = applyFavHighlights;

  // ── Your teams in the feed and the schedule ─────────────────────
  // Anything with data-teams="NFL:chi NFL:det" (feed cards, schedule rows) gets a team-color edge
  // when one of those teams is yours (two colors when both are), and its [data-chip] tags fill with
  // the team color. NFL colors are the hand-picked ones above; other sports come from js/teams-data.js.
  function favKeySet() {
    var set = {};
    favorites().forEach(function (f) {
      var a = String(f.abbr || '').toLowerCase();
      if (f.sport === 'NFL' && (a === 'was' || a === 'wsh')) { set['NFL:was'] = 1; set['NFL:wsh'] = 1; }
      set[f.sport + ':' + a] = 1;
      var al = window.FS_TEAM_ALIASES && (window.FS_TEAM_ALIASES[f.sport] || {})[a];
      if (al) set[f.sport + ':' + al] = 1;
    });
    return set;
  }
  var colorWait = null;
  function teamHex(key) {
    var i = key.indexOf(':'), sport = key.slice(0, i), abbr = key.slice(i + 1);
    if (sport === 'NFL') { var A = abbr.toUpperCase(); return NFL_COLORS[A === 'WSH' ? 'WAS' : A] || null; }
    if (window.fsFindTeam) { var t = window.fsFindTeam(sport, abbr); return t && t.c ? '#' + t.c : null; }
    // other sports need the team list once; repaint when it arrives
    if (!colorWait && typeof loadTeams === 'function') colorWait = loadTeams().then(function () { paintFavItems(true); });
    return null;
  }
  function paintFavItems(force) {
    var favs = favKeySet();
    document.querySelectorAll('[data-teams]').forEach(function (el) {
      var keys = String(el.getAttribute('data-teams') || '').split(/\s+/).filter(function (k) { return favs[k]; });
      var sig = keys.join(' ');
      if (!force && el.getAttribute('data-fav-sig') === sig) return;
      el.setAttribute('data-fav-sig', sig);
      el.classList.toggle('fs-fav-item', keys.length > 0);
      el.querySelectorAll('[data-chip]').forEach(function (c) {
        var k = c.getAttribute('data-chip'), on = !!favs[k];
        c.classList.toggle('fs-chip-fav', on);
        if (on) {
          var rgb = hexRgb(teamHex(k) || '#FF4D00');
          c.style.background = 'rgb(' + rgb.join(',') + ')';
          c.style.color = tagText(rgb);
        } else if (c.classList.contains('card-team')) {
          c.style.background = 'var(--ink)'; c.style.color = 'var(--off-white)';
        } else { c.style.background = ''; c.style.color = ''; }
      });
      if (!keys.length) return;
      var c1 = hexRgb(teamHex(keys[0]) || '#FF4D00'), c2 = keys[1] ? hexRgb(teamHex(keys[1]) || '#FF4D00') : c1;
      el.style.setProperty('--fav1', 'rgb(' + c1.join(',') + ')');
      el.style.setProperty('--fav2', 'rgb(' + c2.join(',') + ')');
      el.style.setProperty('--fav-tint', 'rgba(' + c1.join(',') + ',.07)');
    });
  }
  window.fsPaintFavItems = paintFavItems;
  window.fsTeamColor = function (sport, abbr) { return abbr ? teamHex(sport + ':' + String(abbr).toLowerCase()) : null; };

  var favCss = document.createElement('style');
  favCss.textContent = [
    'tr.fs-fav > td{background:var(--fav-tint) !important;border-top:2px solid var(--fav) !important;border-bottom:2px solid var(--fav) !important;}',
    'tr.fs-fav > td:first-child{border-left:2px solid var(--fav) !important;}',
    'tr.fs-fav > td:last-child{border-right:2px solid var(--fav) !important;}',
    '.ranking-row.fs-fav{background:var(--fav-tint);box-shadow:inset 0 0 0 2px var(--fav);border-radius:4px;}',
    '.ranking-row.rank-extra:not(.fs-fav){display:none !important;}',
    '.ranking-row.rank-extra.fs-fav{margin-top:6px;}',
    '.card.fs-fav-item{position:relative;}',
    '.fs-fav-item::before{content:"";position:absolute;left:0;top:0;bottom:0;width:6px;z-index:5;background:linear-gradient(var(--fav1) 0 50%,var(--fav2) 50% 100%);}',
    '.card.fs-fav-item .card-body{background:linear-gradient(90deg,var(--fav-tint),transparent 70%);}',
    '.card.fs-fav-item{border-color:var(--fav1) !important;}',
    '.fs-sched-row.fs-fav-item{position:relative;padding-left:20px;}',
    '.fs-sched-fav{display:inline-block;padding:1px 7px;border-radius:3px;background:var(--ink);color:#fff;}',
    '.card-league,.fs-league{display:inline-flex;align-items:center;gap:4px;font-family:var(--font-head);font-size:10px;font-weight:900;letter-spacing:.08em;text-transform:uppercase;color:var(--ink);border:1px solid var(--rule);background:var(--card-bg);padding:1px 6px 1px 4px;border-radius:3px;line-height:16px;}',
    '.card-league img,.fs-league img{width:14px;height:14px;object-fit:contain;}',
    '.fs-fav-tag{display:inline-block;font-family:var(--font-head);font-size:10px;font-weight:900;letter-spacing:.1em;text-transform:uppercase;line-height:1;color:var(--fav-text);background:var(--fav);padding:3px 6px;border-radius:2px;margin-left:8px;vertical-align:middle;white-space:nowrap;}'
  ].join('\n');
  document.head.appendChild(favCss);

  var favTimer = null;
  new MutationObserver(function () {
    clearTimeout(favTimer);
    favTimer = setTimeout(function () { applyFavHighlights(); paintFavItems(); }, 30);
  }).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('fs-account', function () {
    document.querySelectorAll('.fs-fav').forEach(function (el) { el.classList.remove('fs-fav'); });
    applyFavHighlights();
    paintFavItems(true);
  });
  document.addEventListener('DOMContentLoaded', function () { applyFavHighlights(); paintFavItems(); });

  // ── Nav: teams panel inside each sport's dropdown ─────────────
  var teamsData = null;
  function loadTeams() {
    if (window.FS_SPORTS) return Promise.resolve(window.FS_SPORTS);
    if (!teamsData) teamsData = new Promise(function (res, rej) {
      var sc = document.createElement('script');
      sc.src = '/js/teams-data.js';
      sc.onload = function () { res(window.FS_SPORTS); };
      sc.onerror = rej;
      document.head.appendChild(sc);
    });
    return teamsData;
  }
  function esc(x) { return String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function fillPanel(panel, key) {
    if (panel.dataset.filled) return;
    loadTeams().then(function (S) {
      var sp = S && S[key]; if (!sp) return;
      var groups = [], by = {};
      sp.teams.forEach(function (t) { if (!by[t.g]) { by[t.g] = []; groups.push(t.g); } by[t.g].push(t); });
      var cols = groups.length % 4 === 0 ? 4 : groups.length % 3 === 0 ? 3 : Math.min(groups.length, 4);
      panel.style.gridTemplateColumns = 'repeat(' + cols + ', max-content)';
      var q = 'sport=' + key.toLowerCase();
      panel.innerHTML = groups.map(function (g) {
        var short = g.replace(/^(American League|National League)\s/, function (m, x) { return x === 'American League' ? 'AL ' : 'NL '; }).replace(/ Division$/, '').replace(/ Conference$/, '');
        return '<div class="nav-tp-group"><div class="nav-tp-head">' + esc(short) + '</div>' + by[g].map(function (t) {
          return '<a href="/team?' + q + '&t=' + encodeURIComponent(t.abbr) + '"><img src="' + esc(sp.logo(t.abbr)) + '" alt="" loading="lazy">' + esc(t.name) + '</a>';
        }).join('') + '</div>';
      }).join('') + '<a class="nav-tp-all" href="/teams?' + q + '">All ' + esc(sp.label || key) + ' teams</a>';
      panel.dataset.filled = '1';
      keepOnScreen(panel.closest('.nav-dropdown'));
    });
  }
  function keepOnScreen(dd) {
    if (!dd) return;
    dd.style.left = '';
    var r = dd.getBoundingClientRect(), over = r.right - (window.innerWidth - 12);
    if (over > 0) dd.style.left = (-Math.min(over, r.left - 12)) + 'px';
  }
  function wireNav() {
    var nav = document.querySelector('.fs-nav');
    if (!nav) return;
    function openTeams(a) {
      var dd = a.closest('.nav-dropdown'), panel = dd && dd.querySelector('.nav-teams-panel');
      if (!panel) return;
      dd.classList.add('show-teams');
      fillPanel(panel, a.dataset.sport);
      keepOnScreen(dd);
    }
    function openSub(a) {
      var dd = a.closest('.nav-dropdown'), panel = dd && dd.querySelector('.nav-teams-panel');
      if (!panel || panel.dataset.sub === a.dataset.sport) { if (dd) dd.classList.add('show-teams'); return; }
      panel.dataset.sub = a.dataset.sport;
      panel.removeAttribute('data-filled');
      panel.style.gridTemplateColumns = 'max-content';
      panel.innerHTML = '<div class="nav-sub-menu">' + sportMenu(a.dataset.sport, false) + '</div>';
      dd.querySelectorAll('a.nav-sub').forEach(function (x) { x.classList.toggle('on', x === a); });
      dd.classList.add('show-teams');
      keepOnScreen(dd);
    }
    nav.addEventListener('mouseover', function (e) {
      var a = e.target.closest('a.nav-teams');
      if (a) { openTeams(a); return; }
      var sub = e.target.closest('a.nav-sub');
      if (sub) { openSub(sub); return; }
      if (e.target.closest('.nav-dd-more')) return;
      var link = e.target.closest('.nav-dd-links a');
      if (link) { var dd = link.closest('.nav-dropdown'); if (dd && !dd.querySelector('.nav-teams-panel:hover')) dd.classList.remove('show-teams'); }
      var item = e.target.closest('.nav-item');
      if (item) { loadTeams(); keepOnScreen(item.querySelector('.nav-dropdown')); }
    });
    nav.addEventListener('focusin', function (e) {
      var a = e.target.closest('a.nav-teams');
      if (a) openTeams(a);
      var sub = e.target.closest('a.nav-sub');
      if (sub) openSub(sub);
    });
    nav.addEventListener('mouseout', function (e) {
      var item = e.target.closest('.nav-item');
      if (item && !item.contains(e.relatedTarget)) {
        var dd = item.querySelector('.nav-dropdown');
        if (dd) dd.classList.remove('show-teams');
      }
    });
  }

  // ── Article sources: publication names only ───────────────────
  // The page renderer labels some sources with the feed address ("jaguars.com (RSS-Bridge)").
  // Readers see the publication's name instead; the list lives in data/publications.json.
  function cleanSources() {
    var spans = document.querySelectorAll('span.src-out');
    if (!spans.length) return;
    var FEEDS = /^(feeds\.feedburner\.com|feedproxy\.google\.com|rss\.app)$/;
    function strip(t) { return t.replace(/^-\s*/, '').replace(/\s*\((rss[\s-]*bridge|rss|feed|feedburner)\)\s*/ig, '').trim(); }
    // plumbing notes go right away, names follow once the list loads
    spans.forEach(function (sp) { var t = strip(sp.textContent); if (('- ' + t) !== sp.textContent) sp.textContent = '- ' + t; });
    fetch('/data/publications.json').then(function (r) { return r.ok ? r.json() : {}; }).then(function (N) {
      spans.forEach(function (sp) {
        var t = strip(sp.textContent), k = t.toLowerCase().replace(/^www\./, '');
        var name = N[k];
        if (!name && / /.test(k) === false && k.indexOf('.') > 0) {
          var a = sp.previousElementSibling, host = '';
          try { host = a && a.href ? new URL(a.href).hostname.replace(/^www\./, '') : ''; } catch (e) {}
          if (FEEDS.test(k) || N[k.split('/')[0]]) name = N[host] || N[k.split('/')[0]];
        }
        if (name && name !== t) sp.textContent = '- ' + name;
      });
    }).catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', cleanSources); else cleanSources();

  // ── Share bar ─────────────────────────────────────────────────
  // Every article page (anything under /pages/, plus the power rankings) gets a share
  // bar under the headline and another at the end. New pages get it automatically as
  // long as they load this file, which every page does.
  function isArticle() {
    var p = location.pathname;
    return /\/pages\//.test(p) || /\/power-rankings/.test(p);
  }
  function shareInfo() {
    var canon = document.querySelector('link[rel="canonical"]');
    var url = canon && canon.href ? canon.href : 'https://www.foddersports.com' + location.pathname.replace(/\.html$/, '');
    var og = document.querySelector('meta[property="og:title"]');
    var title = (og && og.content) || document.title.replace(/\s*\|\s*Fodder Sports\s*$/i, '');
    return { url: url, title: title };
  }
  function shareHtml(where) {
    var b = function (net, label) { return '<button type="button" class="fs-share-btn" data-net="' + net + '">' + label + '</button>'; };
    return '<span class="fs-share-label">' + (where === 'end' ? 'Share this' : 'Share') + '</span>' +
      (navigator.share ? '<button type="button" class="fs-share-btn fs-share-native" data-net="native">Share…</button>' : '') +
      b('x', 'X') + b('reddit', 'Reddit') + b('facebook', 'Facebook') + b('bluesky', 'Bluesky') + b('copy', 'Copy link');
  }
  function doShare(net, btn) {
    var s = shareInfo(), u = encodeURIComponent(s.url), t = encodeURIComponent(s.title), href = '';
    if (net === 'native') { navigator.share({ title: s.title, url: s.url }).catch(function () {}); }
    else if (net === 'x') href = 'https://x.com/intent/post?text=' + t + '&url=' + u;
    else if (net === 'reddit') href = 'https://www.reddit.com/submit?url=' + u + '&title=' + t;
    else if (net === 'facebook') href = 'https://www.facebook.com/sharer/sharer.php?u=' + u;
    else if (net === 'bluesky') href = 'https://bsky.app/intent/compose?text=' + encodeURIComponent(s.title + ' ' + s.url);
    else if (net === 'copy') {
      var done = function () { var o = btn.textContent; btn.textContent = 'Copied'; btn.classList.add('on'); setTimeout(function () { btn.textContent = o; btn.classList.remove('on'); }, 1600); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(s.url).then(done, function () { window.prompt('Copy this link:', s.url); });
      else window.prompt('Copy this link:', s.url);
    }
    if (href) window.open(href, '_blank', 'noopener,width=620,height=560');
    track('share', { network: net, url: s.url });
  }
  function mountShare() {
    if (!isArticle() || document.querySelector('.fs-share')) return;
    var h1 = null;
    Array.prototype.some.call(document.querySelectorAll('h1'), function (h) { if (!h.closest('.site-top')) { h1 = h; return true; } return false; });
    if (!h1) return;
    var st = document.createElement('style');
    st.textContent = [
      '.fs-share{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:14px 0 14px;}',
      '.fs-share-label{font-family:var(--display,var(--font-head,"Barlow Condensed",sans-serif));font-size:13px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--muted,var(--slate,#6b6f76));margin-right:2px;}',
      '.fs-share-btn{font-family:var(--display,var(--font-head,"Barlow Condensed",sans-serif));font-size:13px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--ink,#0a0a0a);background:var(--surface,var(--card-bg,#fff));border:1px solid var(--line,var(--rule,#d9dde4));border-radius:3px;padding:6px 11px;cursor:pointer;line-height:1.2;transition:border-color .15s,color .15s;}',
      '.fs-share-btn:hover,.fs-share-btn:focus-visible{border-color:#FF4D00;color:#FF4D00;outline:none;}',
      '.fs-share-btn.on{border-color:#FF4D00;color:#FF4D00;}',
      '.fs-share-native{background:#FF4D00;border-color:#FF4D00;color:#fff;}',
      '.fs-share-native:hover{color:#fff;opacity:.88;}',
      '.fs-share-end{margin-top:8px;padding-top:18px;border-top:1px solid var(--line,var(--rule,#d9dde4));}'
    ].join('');
    document.head.appendChild(st);

    var top = document.createElement('div');
    top.className = 'fs-share fs-share-top';
    top.innerHTML = shareHtml('top');
    if (h1.parentElement && h1.parentElement.tagName === 'HEADER' && !h1.parentElement.classList.contains('site-header')) {
      h1.parentElement.appendChild(top);
    } else {
      var after = h1, n = h1.nextElementSibling;
      if (n && (n.tagName === 'P' || /dek|sub|byline|meta/i.test(n.className || ''))) after = n;
      after.after(top);
    }

    var end = document.createElement('div');
    end.className = 'fs-share fs-share-end';
    end.innerHTML = shareHtml('end');
    // End bar: the article's outer wrapper (the block holding the headline that sits right under <body>).
    var box = document.querySelector('.wrap');
    if (!box) { box = h1; while (box.parentElement && box.parentElement !== document.body) box = box.parentElement; }
    if (box && box !== h1) box.appendChild(end);

    document.addEventListener('click', function (e) {
      var btn = e.target.closest && e.target.closest('.fs-share-btn');
      if (btn) doShare(btn.getAttribute('data-net'), btn);
    });
  }

  // ── Byline and publish time at the top of every story ─────────
  // "By Fodder Sports Staff · Dec. 2, 2026, 4:38 p.m. ET". The time is when the story first went up,
  // from data/published.json (built from the git history by scripts/build_feed_extras.py).
  function fmtPublished(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return '';
    var o = { timeZone: 'America/New_York' };
    var part = function (opt) { return d.toLocaleString('en-US', Object.assign({}, o, opt)); };
    var mon = part({ month: 'short' });
    var monTxt = { May: 'May', Jun: 'June', Jul: 'July' }[mon] || (mon + '.');
    if (mon === 'Sep') monTxt = 'Sept.';
    var t = part({ hour: 'numeric', minute: '2-digit' }).replace(' AM', ' a.m.').replace(' PM', ' p.m.');
    return monTxt + ' ' + part({ day: 'numeric' }) + ', ' + part({ year: 'numeric' }) + ', ' + t + ' ET';
  }
  function mountByline() {
    if (!isArticle() || document.querySelector('.fs-byline')) return;
    var h1 = null;
    Array.prototype.some.call(document.querySelectorAll('h1'), function (h) { if (!h.closest('.site-top')) { h1 = h; return true; } return false; });
    if (!h1) return;
    var st = document.createElement('style');
    st.textContent = '.fs-byline{font-family:var(--font-body,"Barlow",Arial,sans-serif);font-size:14px;line-height:1.4;color:var(--muted,var(--slate,#5c6067));margin:10px 0 0;}' +
      '.fs-byline b{font-weight:700;color:var(--ink,#0a0a0a);}';
    document.head.appendChild(st);
    var el = document.createElement('p');
    el.className = 'fs-byline';
    el.innerHTML = 'By <b>Fodder Sports Staff</b><span class="fs-byline-time"></span>';
    var share = document.querySelector('.fs-share-top');
    if (share && share.parentElement) share.parentElement.insertBefore(el, share);
    else {
      var after = h1, n = h1.nextElementSibling;
      if (n && (n.tagName === 'P' || /dek|sub/i.test(n.className || ''))) after = n;
      after.after(el);
    }
    var key = function (u) { return String(u || '').split(/[?#]/)[0].replace(/\.html$/, '').replace(/\/index$/, '/'); };
    fetch('/data/published.json').then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      var pages = (d && d.pages) || {}, here = key(location.pathname), when = null;
      Object.keys(pages).some(function (u) { if (key(u) === here) { when = pages[u]; return true; } return false; });
      var txt = when ? fmtPublished(when) : '';
      if (txt) el.querySelector('.fs-byline-time').textContent = ' · ' + txt;
    }).catch(function () {});
  }

  // ── Links to other sites open in a new tab ─────────────────────
  // Sources and references keep the reader on Fodder Sports, whatever the page's own markup says.
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.target || e.defaultPrevented) return;
    var href = a.getAttribute('href') || '';
    if (!/^https?:\/\//i.test(href)) return;
    try { if (new URL(href).host === location.host) return; } catch (err) { return; }
    a.target = '_blank';
    a.rel = ((a.rel || '') + ' noopener').trim();
  }, true);

  // ── Boot ───────────────────────────────────────────────────────
  mountTop();
  mountShare();
  mountByline();
  wireNav();
  wrapPageFunctions();
  renderAccount();
  fillTrending();
  wireSearch();
  startAnalytics();
  document.addEventListener('DOMContentLoaded', renderAccount);
  window.addEventListener('load', renderAccount);
  window.addEventListener('fs-account', renderAccount);
})();
