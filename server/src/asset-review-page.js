import { OUTFIT_REGULAR, OUTFIT_BOLD } from './manage-fonts.js';
/* The asset review page (/assets; the owner, 2026-12-11: "log into the server, view each asset and paste feedback under each one. Then I can
   click 'copy for Claude' and generate one big prompt"). Every asset Orlis Play has (assets.js: the 2D assets drawn in code, the AI art slots
   with their versions, the 3D models, the songs and the other sounds), grouped by the games that use them. Under each: Keep / Not now, and a feedback box that saves
   itself. An art slot shows today's code art and every version side by side, as the Art picker (?artpick) does: click one to pick it (kept on
   the server). "See it in a game" shows the versions in the same moment of a game (frames made by app/tools/asset-scenes.mjs), or a frame of
   each game that uses a drawn piece. "Copy for Claude" copies one prompt with every asset that has feedback, a pick, or is marked Not now
   (GET /api/admin/assets/feedback.txt); Claude turns a pick into the slot's file.

   Who may use it: the owner only. Anyone can load the page, but it holds no data: it signs in with the owner's email and password
   (POST /api/signin; the token is kept in this browser until Sign out) and every route it calls is owner(). On the server's own laptop,
   opened from the management page, it uses the management page's key instead (sessionStorage 'k'), so no sign-in is needed there.

   One page, nothing loaded from anywhere (the page CSP: only its own server, pictures and sounds as data). The pictures and sounds need the
   sign-in, so they are fetched and shown as data. (The script is written without backticks and dollar-braces: it lives in a template.) */

const CSS = String.raw`
:root{ --ink:#1d1b2e; --soft:#6b6a82; --faint:#9a99ad; --paper:#f4f5f9; --surface:#fff; --line:#e7e8f0; --hover:#f7f7fb;
  --blue:#3da9ff; --violet:#8b5cf6; --grad:linear-gradient(120deg,#3da9ff,#8b5cf6); --ok:#16a34a; --bad:#dc2626;
  --ui:"Outfit",system-ui,-apple-system,"Segoe UI",sans-serif; --mono:"Cascadia Mono",Consolas,ui-monospace,monospace; color-scheme:light }
*{ box-sizing:border-box }
body{ margin:0; background:var(--paper); color:var(--ink); font:400 15px/1.45 var(--ui) }
button, input, textarea{ font:inherit; color:inherit }
.btn{ border:0; border-radius:10px; padding:8px 14px; min-height:38px; font-weight:600; cursor:pointer; background:var(--surface); box-shadow:inset 0 0 0 1.5px var(--line) }
.btn:hover{ background:var(--hover) }
a.btn{ display:inline-flex; align-items:center; text-decoration:none; color:var(--ink) }
.btn.go{ background:var(--grad); color:#fff; box-shadow:none }
.btn:focus-visible, .chip:focus-visible, textarea:focus-visible, .ver:focus-visible{ outline:2px solid var(--blue); outline-offset:2px }
header.top{ position:sticky; top:0; z-index:5; background:rgba(244,245,249,.94); backdrop-filter:blur(6px); border-bottom:1px solid var(--line); padding:12px 22px 10px }
.row1{ display:flex; gap:12px; align-items:center; flex-wrap:wrap }
h1{ margin:0; font-size:22px; font-weight:700 }
.sub{ color:var(--soft); font-size:13px }
.row1 .right{ margin-left:auto; display:flex; gap:8px; align-items:center; flex-wrap:wrap }
.bar{ display:flex; gap:8px; align-items:center; flex-wrap:wrap; margin-top:8px }
.bar > .sub{ min-width:44px }
.chip{ border:0; border-radius:999px; padding:4px 11px; background:var(--surface); box-shadow:inset 0 0 0 1.5px var(--line); cursor:pointer; font-size:13px }
.chip b{ font-weight:600; color:var(--soft); margin-left:3px }
.chip[aria-pressed=true]{ background:var(--ink); color:#fff; box-shadow:none }
.chip[aria-pressed=true] b{ color:#cfcfe0 }
main{ padding:6px 22px 60px; max-width:1500px }
h2{ font-size:17px; margin:22px 0 4px; font-weight:700 }
h2 .sub{ font-weight:400; margin-left:6px }
.grid{ display:grid; grid-template-columns:repeat(auto-fill,minmax(260px,1fr)); gap:14px; margin-top:8px }
.card{ display:grid; gap:7px; align-content:start; padding:11px; border-radius:14px; background:var(--surface); border:2px solid var(--line); min-width:0 }
.card.kept{ border-color:var(--violet) }
.card.no{ background:#fbfbfd }
.card.no .pic{ opacity:.55 }
.card.has{ box-shadow:0 0 0 3px rgba(61,169,255,.18) }
.pic{ position:relative; aspect-ratio:4/3; border-radius:10px; background:#eeeef4; overflow:hidden; display:grid; place-items:center }
.pic img{ max-width:calc(100% - 16px); max-height:calc(100% - 16px); object-fit:contain }
.pic:not(.sound){ grid-template:100%/100% }
.pic.sound{ aspect-ratio:auto; padding:14px 10px; gap:8px }
.pic.sound audio{ width:100% }
.vers{ display:flex; gap:6px; flex-wrap:wrap }
.ver{ border:2px solid var(--line); background:#eeeef4; border-radius:8px; padding:2px; width:52px; height:52px; cursor:pointer; display:grid; place-items:center }
.ver img{ max-width:100%; max-height:100%; object-fit:contain }
.ver{ position:relative; width:64px; height:72px; align-content:start; padding:3px 2px 0 }
.ver img{ max-height:46px }
.ver > span:last-child{ position:absolute; left:0; right:0; bottom:1px; font-size:10.5px; color:var(--soft); text-align:center; white-space:nowrap; overflow:hidden }
.ver .codeart{ font-size:11px; font-weight:600; color:var(--soft); line-height:1.1; padding-top:8px }
.ver[aria-pressed=true]{ border-color:var(--violet); box-shadow:0 0 0 2px rgba(139,92,246,.25) }
.pic img.frame{ max-width:100%; max-height:100%; object-fit:cover; border-radius:10px }
.btn.see{ min-height:30px; padding:4px 10px; font-size:13px; justify-self:start }
#sdlg{ width:min(1200px,calc(100% - 32px)) }
#sdlg header{ display:flex; gap:12px; align-items:baseline }
#sdlg h2{ margin:0 }
.sgrid{ display:grid; grid-template-columns:repeat(auto-fill,minmax(340px,1fr)); gap:12px; margin:12px 0 }
.scene{ display:grid; gap:4px; margin:0; padding:4px; border:3px solid transparent; border-radius:12px; background:var(--paper); cursor:pointer; text-align:left }
figure.scene{ cursor:default }
.scene img{ width:100%; aspect-ratio:16/9; object-fit:cover; border-radius:8px; background:#e4e4ee }
.scene span{ font-size:13px; font-weight:600; padding:0 4px 2px }
.scene.on{ border-color:var(--violet) }
.dots{ display:flex; gap:6px }
.dot{ width:20px; height:20px; border-radius:50%; border:2px solid #fff; box-shadow:0 0 0 1.5px var(--line); cursor:pointer; padding:0; background:var(--dot) }
.dot[aria-pressed=true]{ box-shadow:0 0 0 2.5px var(--ink) }
.card h3{ margin:0; font-size:15px; font-weight:600; overflow-wrap:anywhere }
.meta{ font-size:12px; color:var(--soft) }
.desc{ font-size:12.5px }
.games{ display:flex; gap:4px; flex-wrap:wrap }
.g{ font-size:11.5px; padding:1px 8px; border-radius:999px; background:#eef0ff; color:#3b3a7a }
.g.none{ background:#fff2e6; color:#8a4a10 }
.file{ font:11px var(--mono); color:var(--faint); overflow-wrap:anywhere }
.btns{ display:grid; grid-template-columns:1fr 1fr; gap:6px }
.btns .btn{ min-height:32px; padding:4px 8px; font-size:13.5px }
.btns .keep[aria-pressed=true]{ background:var(--violet); color:#fff; box-shadow:none }
.btns .no[aria-pressed=true]{ background:var(--ink); color:#fff; box-shadow:none }
textarea.fb{ width:100%; min-height:64px; resize:vertical; border:1px solid var(--line); border-radius:9px; padding:7px 9px; background:#fff; font-size:13.5px }
.saved{ font-size:11.5px; color:var(--faint); min-height:1em }
.saved.bad{ color:var(--bad) }
.empty{ padding:30px 0; color:var(--soft) }
.signin{ max-width:380px; margin:12vh auto; background:var(--surface); border-radius:16px; padding:24px; box-shadow:0 4px 18px rgba(29,27,46,.07); display:grid; gap:12px }
.signin h1{ font-size:22px }
.signin input{ width:100%; border:1px solid var(--line); border-radius:10px; padding:9px 11px; background:#fff }
.signin .err{ color:var(--bad); font-size:13px; min-height:1em }
.toast{ position:fixed; left:50%; bottom:22px; transform:translateX(-50%); background:var(--ink); color:#fff; padding:9px 16px; border-radius:12px; font-size:13px; z-index:40; max-width:min(560px,calc(100% - 32px)) }
.toast.bad{ background:var(--bad) }
.toast[hidden], [hidden]{ display:none !important }
dialog{ border:0; border-radius:16px; padding:18px; width:min(760px,calc(100% - 32px)) }
dialog textarea{ width:100%; height:50vh; font:12.5px/1.5 var(--mono); border:1px solid var(--line); border-radius:10px; padding:10px }
`;

const SCRIPT = String.raw`
(function(){
  var $ = function(id){ return document.getElementById(id); };
  function esc(t){ return String(t == null ? '' : t).replace(/[&<>"']/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]; }); }
  var enc = encodeURIComponent;
  /* who we are: the management page's key on the server's laptop, or the owner's sign-in */
  var key = '', token = '';
  try { key = sessionStorage.getItem('k') || ''; } catch (e) {}
  try { token = localStorage.getItem('orlis.assets.token') || ''; } catch (e) {}
  function auth(){ return key ? { 'X-Orlis-Manage': key } : token ? { Authorization: 'Bearer ' + token } : {}; }
  function call(method, path, body){
    var h = auth(); h['Content-Type'] = 'application/json';
    return fetch(path, { method: method, headers: h, body: body ? JSON.stringify(body) : undefined }).then(function(r){
      return r.json().catch(function(){ return {}; }).then(function(d){ if (!r.ok){ var e = new Error(d.message || 'That didn’t work.'); e.status = r.status; e.code = d.error; throw e; } return d; });
    });
  }
  var toastT = 0;
  function toast(m, bad){ var t = $('toast'); t.textContent = m; t.className = 'toast' + (bad ? ' bad' : ''); t.hidden = false; clearTimeout(toastT); toastT = setTimeout(function(){ t.hidden = true; }, bad ? 6000 : 3500); }

  /* ---------- signing in ---------- */
  function showSignin(msg){
    $('app').hidden = true; $('signin').hidden = false; $('serr').textContent = msg || '';
    setTimeout(function(){ $('semail').focus(); }, 0);
  }
  $('signin').addEventListener('submit', function(e){
    e.preventDefault();
    $('serr').textContent = ''; $('sgo').disabled = true;
    fetch('/api/signin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: $('semail').value, password: $('spass').value, device: 'Asset review page' }) })
      .then(function(r){ return r.json().then(function(d){ if (!r.ok) throw new Error(d.message || 'That didn’t work.'); return d; }); })
      .then(function(d){
        if (!d.account || d.account.role !== 'owner'){
          fetch('/api/signout', { method: 'POST', headers: { Authorization: 'Bearer ' + d.token } });
          throw new Error('This page is for the owner’s account only.');
        }
        token = d.token; try { localStorage.setItem('orlis.assets.token', token); } catch (x) {}
        $('spass').value = ''; start();
      })
      .then(null, function(x){ $('serr').textContent = x.message; })
      .then(function(){ $('sgo').disabled = false; });
  });
  $('signout').addEventListener('click', function(){
    var t = token; token = ''; try { localStorage.removeItem('orlis.assets.token'); } catch (e) {}
    if (t) fetch('/api/signout', { method: 'POST', headers: { Authorization: 'Bearer ' + t } });
    showSignin('Signed out.');
  });

  /* ---------- the assets ---------- */
  var S = { rows: [], games: [], game: '', kind: '', show: 'all', col: {} }, DATA = {};
  var SHOWS = [['all', 'All'], ['notes', 'With feedback'], ['new', 'Not looked at'], ['kept', 'Kept'], ['not-now', 'Not now']];
  var KINDS = [['', 'Everything'], ['picture', 'Pictures'], ['model', '3D models'], ['sound', 'Sounds']];
  var DOTS = { 'fav.sky': ['Blue', '#3da9ff'], 'fav.green': ['Green', '#22c55e'], 'fav.yellow': ['Yellow', '#facc15'], 'fav.pink': ['Pink', '#ff5d8f'], 'fav.purple': ['Purple', '#a855f7'], 'thing.orange': ['Orange', '#ff8a3d'], 'thing.teal': ['Teal', '#14b8a6'], 'thing.cocoa': ['Cocoa', '#803f1e'], 'thing.scarlet': ['Scarlet', '#e23b3b'] };
  function start(){
    $('signin').hidden = true; $('app').hidden = false;
    $('signout').hidden = !!key; $('back').hidden = !key;
    return call('GET', '/api/admin/assets').then(function(r){ S.rows = r.rows; S.games = r.games; draw(); }, function(e){
      if (e.status === 401 || (e.status === 403 && !key)){ token = ''; try { localStorage.removeItem('orlis.assets.token'); } catch (x) {} showSignin(e.status === 403 ? 'This page is for the owner’s account only.' : ''); }
      else { $('list').innerHTML = '<div class="empty">' + esc(e.message) + '</div>'; }
    });
  }
  function shown(a){
    if (S.kind && a.kind !== S.kind) return false;
    if (S.game && (S.game === 'none' ? a.from.length : a.from.indexOf(S.game) < 0)) return false;
    var st = S.show;
    return st === 'all' || (st === 'notes' ? !!a.note : st === 'new' ? !a.status : st === 'kept' ? a.status === 'keep' : a.status === 'not-now');
  }
  function chips(){
    var base = S.rows.filter(function(a){ return (!S.kind || a.kind === S.kind) && (!S.game || (S.game === 'none' ? !a.from.length : a.from.indexOf(S.game) >= 0)); });
    var n = { all: base.length, notes: 0, 'new': 0, kept: 0, 'not-now': 0 };
    base.forEach(function(a){ if (a.note) n.notes++; if (!a.status) n['new']++; else if (a.status === 'keep') n.kept++; else n['not-now']++; });
    $('cgame').innerHTML = [{ id: '', name: 'All games', n: S.rows.length }].concat(S.games).map(function(g){ return '<button class="chip" data-game="' + esc(g.id) + '" aria-pressed="' + (S.game === g.id) + '">' + esc(g.name) + '<b>' + g.n + '</b></button>'; }).join('');
    $('ckind').innerHTML = KINDS.map(function(k){ return '<button class="chip" data-kind="' + k[0] + '" aria-pressed="' + (S.kind === k[0]) + '">' + k[1] + '</button>'; }).join('');
    $('cshow').innerHTML = SHOWS.map(function(s){ return '<button class="chip" data-show="' + s[0] + '" aria-pressed="' + (S.show === s[0]) + '">' + s[1] + '<b>' + n[s[0]] + '</b></button>'; }).join('');
    var fb = S.rows.filter(function(a){ return a.note || a.status === 'not-now' || picked(a); }).length, kept = S.rows.filter(function(a){ return a.status === 'keep'; }).length;
    $('count').textContent = S.rows.length + ' assets · ' + kept + ' kept · ' + fb + ' with feedback, a pick or Not now';
    $('copy').textContent = 'Copy for Claude' + (fb ? ' (' + fb + ')' : '');
  }
  /* the sections: with every game showing, an asset used by more than one game is under "Used in several games", the rest under their one
     game, then the ones no game uses; with one game picked, all of that game's assets */
  function sections(rows){
    if (S.game){ var g = S.games.filter(function(x){ return x.id === S.game; })[0]; return [{ name: g ? g.name : '', rows: rows }]; }
    var many = [], by = {}, none = [];
    rows.forEach(function(a){ if (a.from.length > 1) many.push(a); else if (a.from.length === 1){ (by[a.from[0]] = by[a.from[0]] || []).push(a); } else none.push(a); });
    var out = many.length ? [{ name: 'Used in several games', rows: many }] : [];
    S.games.forEach(function(g){ if (by[g.id]) out.push({ name: g.name, rows: by[g.id] }); });
    if (none.length) out.push({ name: 'Not used by any game', rows: none });
    return out;
  }
  function draw(){
    chips();
    var rows = S.rows.filter(shown);
    if (!rows.length){ $('list').innerHTML = '<div class="empty">' + (S.show === 'notes' ? 'No feedback here yet. Write under an asset and it saves itself.' : 'Nothing here.') + '</div>'; return; }
    $('list').innerHTML = sections(rows).map(function(s){
      return '<h2>' + esc(s.name) + '<span class="sub">' + s.rows.length + '</span></h2><div class="grid">' + s.rows.map(card).join('') + '</div>';
    }).join('');
    watch();
  }
  function preview(a){
    if (a.kind === 'sound') return '<div class="pic sound"><button class="btn" data-act="listen" data-id="' + esc(a.id) + '">&#9654; Listen</button><audio controls hidden data-audio="' + esc(a.id) + '"></audio></div>';
    if (a.source === 'drawn'){
      var col = a.colours.length ? (S.col[a.id] || a.colours[0]) : '';
      var dots = a.colours.length ? '<div class="dots">' + a.colours.map(function(c){ var d = DOTS[c] || [c, '#ccc']; return '<button class="dot" data-act="colour" data-id="' + esc(a.id) + '" data-c="' + esc(c) + '" style="--dot:' + d[1] + '" title="' + d[0] + '" aria-label="' + d[0] + '" aria-pressed="' + (c === col) + '"></button>'; }).join('') + '</div>' : '';
      return '<div class="pic"><img data-src="' + esc('/api/admin/assets/' + enc(a.id) + '.png' + (col ? '?colour=' + enc(col.slice(col.indexOf('.') + 1)) : '')) + '" alt="' + esc(a.name) + '"></div>' + dots;
    }
    if (a.kind === 'model') return '<div class="pic"><img data-src="/api/admin/media/' + enc(a.keys[0]) + '" alt="' + esc(a.name) + '"></div>';
    /* an art slot (the Art picker's row): today's code art and every version side by side; the one in use is ringed; click one to pick it */
    var on = current(a), o = optionOf(a, on) || a.options[1];
    var big = o.key ? '<img data-src="/api/admin/media/' + enc(o.key) + '" alt="' + esc(a.name + ', ' + o.label) + '">' : o.scene ? '<img class="frame" data-src="/api/admin/scenes/' + enc(o.scene) + '" alt="' + esc(a.name) + ' in a game, code art">' : '<span class="sub">Code art (no picture of it alone)</span>';
    var vers = '<div class="vers" role="group" aria-label="Versions of ' + esc(a.name) + '">' + a.options.map(function(x){
      var img = x.key ? '<img data-src="/api/admin/media/' + enc(x.key) + '" alt="">' : '<span class="codeart">code<br>art</span>';
      return '<button class="ver" data-act="pick" data-id="' + esc(a.id) + '" data-v="' + esc(x.name) + '" aria-pressed="' + (x.name === on) + '" title="' + esc(x.label) + (x.name === on ? ' (picked)' : '') + '">' + img + '<span>' + esc(x.name === 'code' ? 'code' : x.label === 'in use' ? 'now' : x.label) + '</span></button>';
    }).join('') + '</div>';
    return '<div class="pic">' + big + '</div>' + vers;
  }
  function picked(a){ return !!(a.version && a.options[1] && a.version !== a.options[1].name); }
  /* the version an art slot shows: the owner's pick, or the slot's own file */
  function current(a){ return a.version || (a.options[1] && a.options[1].name); }
  function optionOf(a, name){ for (var i = 0; i < a.options.length; i++) if (a.options[i].name === name) return a.options[i]; return null; }
  function hasScenes(a){ return a.options.some(function(x){ return x.scene; }) || a.scenes.length; }
  /* "see it in a game": every version in the same moment of a game, side by side (click one to pick it), or a frame of each game that uses the piece */
  function seeInGame(a){
    var tiles = a.options.length ? a.options.filter(function(x){ return x.scene; }).map(function(x){
      var on = x.name === current(a);
      return '<button class="scene' + (on ? ' on' : '') + '" data-act="pick" data-id="' + esc(a.id) + '" data-v="' + esc(x.name) + '" aria-pressed="' + on + '"><img data-src="/api/admin/scenes/' + enc(x.scene) + '" alt="' + esc(x.label) + '"><span>' + esc(x.name === 'code' ? "Today's code art" : x.label === 'in use' ? 'In use now' : x.label) + (on ? ' · picked' : '') + '</span></button>';
    }) : a.scenes.map(function(x){ return '<figure class="scene"><img data-src="/api/admin/scenes/' + enc(x.scene) + '" alt="' + esc(x.name) + '"><span>' + esc(x.name) + '</span></figure>'; });
    $('stitle').textContent = a.name + (a.options.length ? ': every version in the game' : ' in its games');
    $('ssub').textContent = a.options.length ? 'The same moment of the game, with only this piece changed. Click one to pick it.' : 'A moment of each game that uses it.';
    $('sgrid').innerHTML = tiles.join(''); $('sgrid').dataset.id = a.id;
    watch($('sgrid')); if (!$('sdlg').open) $('sdlg').showModal();
  }
  function card(a){
    var st = a.status;
    var games = a.games.length ? a.games.map(function(g){ return '<span class="g">' + esc(g.name) + '</span>'; }).join('') : '<span class="g none">Not used by any game</span>';
    var ver = a.keys.length > 1 ? ' · ' + a.keys.length + ' versions' : '';
    var size = a.size ? ' · ' + (a.size < 1e6 ? Math.max(1, Math.round(a.size / 1000)) + ' KB' : (a.size / 1e6).toFixed(1) + ' MB') : '';
    var see = hasScenes(a) ? '<button class="btn see" data-act="see" data-id="' + esc(a.id) + '">See it in a game</button>' : '';
    return '<article class="card' + (st === 'keep' ? ' kept' : st === 'not-now' ? ' no' : '') + (a.note || picked(a) ? ' has' : '') + '" data-aid="' + esc(a.id) + '">' + preview(a) +
      '<h3>' + esc(a.name) + '</h3><div class="meta">' + (a.kind === 'model' ? '3D model' : (a.kind === 'sound' ? 'Sound' : 'Picture') + ' · ' + esc(a.category)) + (a.source === 'drawn' ? ' · drawn in code' : size) + ver + '</div>' +
      (a.desc ? '<div class="desc">' + esc(a.desc) + '</div>' : '') +
      '<div class="games">' + games + '</div><div class="file" title="Where it lives">' + esc(a.file) + (a.source === 'drawn' ? ' · ' + esc(a.id) : '') + '</div>' + see +
      '<div class="btns"><button class="btn keep" data-act="keep" data-id="' + esc(a.id) + '" aria-pressed="' + (st === 'keep') + '">' + (st === 'keep' ? '&#9829;' : '&#9825;') + ' Keep</button>' +
      '<button class="btn no" data-act="no" data-id="' + esc(a.id) + '" aria-pressed="' + (st === 'not-now') + '">Not now</button></div>' +
      '<textarea class="fb" data-fb="' + esc(a.id) + '" maxlength="2000" placeholder="Feedback for Claude: what to change, or why it should go" aria-label="Feedback on ' + esc(a.name) + '">' + esc(a.note) + '</textarea>' +
      '<div class="saved" data-saved="' + esc(a.id) + '">' + (a.updatedAt && (a.note || a.status || a.version) ? 'Saved' : '') + '</div></article>';
  }
  /* pictures and sounds need the sign-in: fetched, kept as data, and only when their card comes near the screen */
  function data(url){
    if (DATA[url]) return DATA[url];
    DATA[url] = fetch(url, { headers: auth() }).then(function(r){ if (!r.ok) throw new Error('not there'); return r.blob(); })
      .then(function(b){ return new Promise(function(ok, no){ var f = new FileReader(); f.onload = function(){ ok(f.result); }; f.onerror = no; f.readAsDataURL(b); }); });
    DATA[url].then(null, function(){ delete DATA[url]; });
    return DATA[url];
  }
  var seen = 'IntersectionObserver' in window ? new IntersectionObserver(function(es){ es.forEach(function(e){ if (e.isIntersecting){ seen.unobserve(e.target); fill(e.target); } }); }, { rootMargin: '400px' }) : null;
  function fill(im){ data(im.dataset.src).then(function(u){ im.src = u; }, function(){ im.alt = 'Picture not available'; }); }
  function watch(root){ [].forEach.call((root || document).querySelectorAll('img[data-src]'), function(im){ if (seen) seen.observe(im); else fill(im); }); }
  function row(id){ for (var i = 0; i < S.rows.length; i++) if (S.rows[i].id === id) return S.rows[i]; return null; }
  function redraw(id){
    var a = row(id), el = document.querySelector('.card[data-aid="' + id + '"]'); if (!a || !el) return;
    var t = document.createElement('div'); t.innerHTML = card(a); var fresh = t.firstChild;
    var had = el.querySelector('textarea.fb'), now = fresh.querySelector('textarea.fb');
    now.value = had.value; el.replaceWith(fresh); watch(fresh);
    var aud = el.querySelector('audio'); if (aud && aud.src){ var n = fresh.querySelector('audio'); n.src = aud.src; n.hidden = false; fresh.querySelector('[data-act=listen]').hidden = true; }
  }
  function save(id, body, quiet){
    var s = document.querySelector('[data-saved="' + id + '"]'); if (s){ s.textContent = 'Saving…'; s.className = 'saved'; }
    return call('POST', '/api/admin/assets/' + enc(id), body).then(function(r){
      var a = row(id); if (a){ a.status = r.status; a.note = r.note; a.version = r.version; a.updatedAt = r.updatedAt; }
      var s2 = document.querySelector('[data-saved="' + id + '"]'); if (s2) s2.textContent = r.note || r.status || r.version ? 'Saved' : '';
      var el = document.querySelector('.card[data-aid="' + id + '"]'); if (el) el.classList.toggle('has', !!r.note);
      chips(); if (!quiet) redraw(id);
    }, function(e){ var s3 = document.querySelector('[data-saved="' + id + '"]'); if (s3){ s3.textContent = e.message; s3.className = 'saved bad'; } else toast(e.message, true); });
  }
  /* feedback saves itself a moment after you stop typing, and when you leave the box */
  var timers = {};
  document.addEventListener('input', function(e){
    var id = e.target.dataset && e.target.dataset.fb; if (!id) return;
    var s = document.querySelector('[data-saved="' + id + '"]'); if (s){ s.textContent = 'Not saved yet'; s.className = 'saved'; }
    clearTimeout(timers[id]); timers[id] = setTimeout(function(){ save(id, { note: e.target.value }, true); }, 900);
  });
  document.addEventListener('change', function(e){
    var id = e.target.dataset && e.target.dataset.fb; if (!id) return;
    clearTimeout(timers[id]); var a = row(id); if (a && a.note === e.target.value.trim()) return;
    save(id, { note: e.target.value }, true);
  });
  document.addEventListener('click', function(e){
    var c = e.target.closest('[data-game]'); if (c){ S.game = c.dataset.game; draw(); return; }
    c = e.target.closest('[data-kind]'); if (c){ S.kind = c.dataset.kind; draw(); return; }
    c = e.target.closest('[data-show]'); if (c){ S.show = c.dataset.show; draw(); return; }
    var b = e.target.closest('[data-act]'); if (!b) return;
    var id = b.dataset.id, a = row(id);
    if (b.dataset.act === 'keep' || b.dataset.act === 'no'){ var want = b.dataset.act === 'keep' ? 'keep' : 'not-now'; save(id, { status: a.status === want ? null : want }); }
    else if (b.dataset.act === 'colour'){ S.col[id] = b.dataset.c; redraw(id); }
    else if (b.dataset.act === 'pick'){ save(id, { version: b.dataset.v }).then(function(){ if ($('sdlg').open && $('sgrid').dataset.id === id) seeInGame(row(id)); }); }
    else if (b.dataset.act === 'see'){ seeInGame(a); }
    else if (b.dataset.act === 'listen'){
      b.textContent = 'Loading…';
      var au = document.querySelector('[data-audio="' + id + '"]');
      data('/api/admin/media/' + enc(a.keys[0])).then(function(u){ au.src = u; au.hidden = false; b.hidden = true; au.play().catch(function(){}); }, function(){ b.textContent = 'Sound not available'; });
    }
  });
  function copyText(t){
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t);
    return new Promise(function(ok, no){ var x = document.createElement('textarea'); x.value = t; x.style.position = 'fixed'; x.style.opacity = '0'; document.body.appendChild(x); x.select(); var done = false; try { done = document.execCommand('copy'); } catch (e) {} x.remove(); done ? ok() : no(new Error('no copy')); });
  }
  $('copy').addEventListener('click', function(){
    var pending = Object.keys(timers).map(function(id){ clearTimeout(timers[id]); var f = document.querySelector('[data-fb="' + id + '"]'); return f ? save(id, { note: f.value }, true) : null; });
    timers = {};
    Promise.all(pending).then(function(){ return fetch('/api/admin/assets/feedback.txt', { headers: auth() }); })
      .then(function(r){ if (!r.ok) throw new Error('That didn’t work.'); return r.text(); })
      .then(function(t){
        if (!t.trim()){ toast('No feedback yet. Write under an asset, or mark it Not now.'); return; }
        return copyText(t).then(function(){ toast('Copied. Paste it to Claude in the project chat.'); }, function(){
          /* (no clipboard here, as on a plain http address from another computer: show it to copy by hand) */
          $('ptext').value = t; $('pdlg').showModal(); $('ptext').select();
        });
      }).then(null, function(e){ toast(e.message, true); });
  });
  $('pclose').addEventListener('click', function(){ $('pdlg').close(); });
  $('sclose').addEventListener('click', function(){ $('sdlg').close(); });

  if (key || token) start(); else showSignin('');
})();
`;

export function assetReviewPage(){
  const fonts = `@font-face{ font-family:"Outfit"; font-weight:300 500; font-style:normal; font-display:swap; src:url(data:font/woff2;base64,${OUTFIT_REGULAR}) format("woff2") }
@font-face{ font-family:"Outfit"; font-weight:600 800; font-style:normal; font-display:swap; src:url(data:font/woff2;base64,${OUTFIT_BOLD}) format("woff2") }`;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Orlis assets</title>
<style>${fonts}${CSS}</style></head>
<body>
<form class="signin" id="signin" hidden autocomplete="on">
  <h1>Orlis assets</h1>
  <div class="sub">Sign in with the owner's account to look through every asset and leave feedback.</div>
  <input id="semail" type="email" autocomplete="username" placeholder="Email" aria-label="Email" required>
  <input id="spass" type="password" autocomplete="current-password" placeholder="Password" aria-label="Password" required>
  <div class="err" id="serr" role="alert"></div>
  <button class="btn go" id="sgo" type="submit">Sign in</button>
</form>
<div id="app" hidden>
<header class="top">
  <div class="row1"><h1>Assets</h1><span class="sub" id="count"></span>
    <div class="right"><a class="btn" id="back" href="/manage" hidden>&larr; Management</a><button class="btn go" id="copy">Copy for Claude</button><button class="btn" id="signout">Sign out</button></div></div>
  <div class="bar"><span class="sub">Game</span><span id="cgame"></span></div>
  <div class="bar"><span class="sub">Kind</span><span id="ckind"></span><span class="sub" style="margin-left:12px">Show</span><span id="cshow"></span></div>
</header>
<main id="list"></main>
</div>
<dialog id="pdlg"><p class="sub">This browser won't copy by itself here. Select all, copy, and paste it to Claude.</p><textarea id="ptext" readonly></textarea><p><button class="btn" id="pclose">Close</button></p></dialog>
<dialog id="sdlg" aria-labelledby="stitle"><header><h2 id="stitle"></h2><span class="sub" id="ssub"></span><button class="btn" id="sclose" style="margin-left:auto">Close</button></header><div class="sgrid" id="sgrid"></div></dialog>
<div class="toast" id="toast" role="status" hidden></div>
<script>${SCRIPT}</script>
</body></html>`;
}
