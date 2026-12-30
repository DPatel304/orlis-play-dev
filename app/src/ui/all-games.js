/* The All games page (decision 0098; the approved mock-up is docs/home/all-games-mock/): every game the family can play, by mood, on one page of tiles.

   Opened by Home's All games tile. "All games" top left, a Back pill and Cubo's face (the profile sheet, as on Home) top right, and under the title the mood buttons (one per section, the one in view
   lit; OK jumps to its section). The sections follow: Get moving, Play as a team, Head to head, Wind down, Made by us (a heading, a count and the tiles, PER_LINE across; an empty one is left out).
   At the bottom a caption bar names the focused game with its one line. The ground is Home's dark ink with the focused game's art blurred behind. The focused tile lifts with its ring; its heading has a
   band of its own, so the lift never covers it. A tile starts its game with the tile zoom (0095) from that very tile; Back is Home with its All games tile focused.
   Calmer motion (0095): nothing lifts or travels; the ring shows, and the page jumps.

   The sections and the focus rules are in all-games-model.js (tested). */
import { GAMES, LABS } from '../games/index.js';
import { testGamesOn } from '../services/testing.js';
import { button, onPick } from '../toolbox/cursor.js';
import { screen, h, clearUI } from '../toolbox/page.js';
import { sfx, ambience } from '../audio/sound.js';
import { remote } from '../toolbox/remote.js';
import { account } from '../services/account.js';
import { faceOf } from '../toolbox/faces.js';
import { appMode } from '../services/mode.js';
import { notHereGames, getFirst } from '../services/one-list.js';
import { toast } from '../toolbox/toast.js';
import { makeShots } from '../toolbox/shots.js';
import { squareOf, makeSquare, makeSquares } from './squares.js';
import { hasArt } from '../toolbox/covers.js';
import { icon } from '../toolbox/brand.js';
import { iconEl } from '../toolbox/icons.js';
import { blurbOf, iconOf } from '../toolbox/game-icon.js';
import { onShow } from '../services/shown-games.js';
import { doors } from '../services/doors.js';
import { calmerMotion } from '../toolbox/motion.js';
import { reduced } from '../toolbox/reduced.js';
import { color } from '../games/assets/palette.js';
import { creations } from '../create/creations.js';
import { madeGame } from '../create/made-game.js';
import { makerFace } from '../create/maker.js';
import { needsTablet, howYouPlay } from './home-model.js';
import { SECTION_DOT } from './section-colours.js';
import { sectionsOf, gridStep, PER_LINE } from './all-games-model.js';
import { homeTheme } from '../toolbox/home-theme.js';
import { seasonGames, SEASON_TITLES, worldSections } from './season-games.js';
import { worldOf, remember, remembered, playedMap, hooks as homeHooks } from './home.js';

const LAUNCH = 0.2;    /* seconds of going in (the loading screen fading in) */
/* each section's colour: its dot on the mood button and the bar before its heading (shared with Home's rows below the box: section-colours.js) */
const DOT = SECTION_DOT;
const BACK_KEYS = ['Escape', 'Backspace', 'BrowserBack', 'GoBack', 'Back'];

export function allGamesPage({ only = null, below = false, onPlay, onRecalibrate, onWho, onBack = () => {}, onFresh = null } = {}){
  clearUI();
  const s = screen('allgames' + (calmerMotion() ? ' calm' : ''));
  const showHidden = typeof location !== 'undefined' && /[?&]debug\b/.test(location.search) && /[?&]hidden=1/.test(location.search);
  const labs = showHidden || (account.isOwner && testGamesOn()) ? LABS : [];
  const here = GAMES.concat(labs).filter(g => (showHidden || onShow(g)));
  /* one list (one-list.js): the family's server games not on this PC yet are here too, with a download mark; picked, one downloads first */
  const pool = account.waiting || appMode.creator() ? here : here.concat(notHereGames({ pool: here, show: (g) => showHidden || onShow(g) }));
  const made = account.waiting || appMode.creator() ? [] : creations.items.map(madeGame);
  const season = homeTheme();       /* (0150: the season's games first, while one is on; Home's season tile opens here) */
  const every = sectionsOf({ pool, made, played: playedMap(), last: remembered(), season: season ? { title: SEASON_TITLES[season], games: seasonGames(season, pool) } : null, worlds: worldSections(pool) });
  /* opened from a Home world door (2026-12-15): only that door's group, its name the page's title, no mood buttons */
  const keyOf = (sec) => sec.id === 'world' ? 'world:' + sec.world : sec.id;
  const sections = only ? every.filter(sec => keyOf(sec) === only) : every;
  if (only && sections.length) s.classList.add('one');

  /* ---------- the page ---------- */
  const bg = h('div', 'agbg'), layers = [h('div', 'agl'), h('div', 'agl')];
  bg.append(...layers);
  const tint = h('div', 'agtint'), scrim = h('div', 'agscrim');
  const view = h('div', 'agview'), inner = h('div', 'aginner'); view.appendChild(inner);
  const head = h('div', 'aghead');
  const title = h('div', 'agtitle'); title.textContent = only && sections.length ? sections[0].title : 'All games';
  /* the way back: the same big frosted "Home" pill, top left, as the closet and Discover (consistency audit, 2026-12-15) */
  const backBtn = button('', 'homebtn frost agback'); backBtn.querySelector('.lbl').innerHTML = `${icon('back')}<span>Home</span>`; backBtn.setAttribute('aria-label', 'Home');
  /* below Home (scrolled down to, 2026-12-15): the way back is an up arrow above the rows, top middle */
  if (below){ s.classList.add('below'); backBtn.classList.add('agup'); backBtn.setAttribute('aria-label', 'Up to Home'); }
  const who = account.current;
  const me = button('', 'hme agme');
  me.querySelector('.lbl').replaceWith(h('span', 'hface'));
  me.querySelector('.hface').appendChild(faceOf(who || {}, 160, { tile: false, bare: true }));
  me.setAttribute('aria-label', who ? `${who.name}: profile, settings` : 'Menu');
  const chipBar = h('div', 'agchips');
  head.append(title, chipBar, backBtn, me);
  /* the caption bar: the focused game's name, its line, and how many play (the players are here, not on the tiles: the owner, 2026-12-15) */
  const cap = h('div', 'agcap'), capBar = h('i', 'agacc'), capName = h('b'), capLine = h('span'), capWho = h('span', 'agwho'), capNote = h('em');
  cap.append(capBar, capName, capLine, capWho, capNote);
  s.append(bg, tint, scrim, view, head, cap);
  if (!sections.length){
    const none = h('div', 'agnone'); none.textContent = 'No games yet.'; view.appendChild(none);
  }

  /* ---------- the tiles ---------- */
  const tiles = [];          /* tiles[sec][idx] = { el, item, sec, idx } */
  const chips = [];
  /* the same square covers as Home's (0100, ui/squares.js): the title lettering is in the art, so the tile has no label of its own once it is painted */
  const paintTile = (t) => { const e = t.item.g && squareOf(t.item.g); if (e && e.cover){ t.el.style.backgroundImage = `url(${e.cover})`; t.el.classList.add('covered'); t.el.classList.remove('bare'); } };
  const makeTile = (item) => {
    const g = item.g, el = button('', 'htile game sq');
    el.setAttribute('aria-label', `Play ${g.name}`);
    el.querySelector('.lbl').replaceWith(h('span', 'hname'));
    const ic = iconOf(g);
    el.style.setProperty('--c1', ic.cols[0]); el.style.setProperty('--c2', ic.cols[1] || ic.cols[0]);
    el.querySelector('.hname').textContent = g.name;
    if (g.name.length > 15) el.classList.add('hlong');
    const t = { el, item };
    paintTile(t);
    if (!el.classList.contains('covered')) el.classList.add('bare');
    if (item.made){ const by = h('span', 'mkby'); by.setAttribute('aria-label', 'Made by us'); by.appendChild(makerFace(g.made.makerId, 96)); el.appendChild(by); }
    if (needsTablet(g)){ const b = h('span', 'tabmark'); b.setAttribute('role', 'img'); b.setAttribute('aria-label', 'Needs an Orlis PlayPad'); b.appendChild(iconEl('tabletgrip', 96, color('shade.ink'))); el.appendChild(b); }
    if (g.discover) el.insertAdjacentHTML('beforeend', `<span class="getpill dl" aria-label="Downloads when played">${icon('get')}</span><span class="gotbar"><i></i></span>`);
    return t;
  };
  sections.forEach((sec, si) => {
    const el = h('section', 'agsec'), hd = h('h2'), grid = h('div', 'aggrid');
    el.style.setProperty('--m', color(DOT[sec.id]));
    hd.innerHTML = '<i></i>'; hd.append(sec.title); const n = h('small'); n.textContent = String(sec.items.length); hd.appendChild(n);
    el.append(hd, grid); inner.appendChild(el);
    tiles[si] = sec.items.map((item, idx) => {
      const t = makeTile(item); t.sec = si; t.idx = idx; t.secEl = el; t.grid = grid;
      onPick(t.el, () => activate(t));
      t.el.addEventListener('mousemove', () => { if (!going && !sheet && (pos.sec !== si || pos.idx !== idx)) focusAt({ sec: si, idx }, { pointer: true }); });
      t.el.addEventListener('remotefocus', () => focusAt({ sec: si, idx }, { remote: true }));
      grid.appendChild(t.el);
      return t;
    });
    const chip = button('', 'agchip'); { const word = h('span'); word.textContent = sec.title; chip.querySelector('.lbl').append(h('i'), word); } chip.style.setProperty('--m', color(DOT[sec.id]));
    chip.setAttribute('aria-label', `${sec.title}: jump to it`);
    onPick(chip, () => { sfx.select(); jump(si); });
    chip.addEventListener('remotefocus', () => { pos = { chip: si }; litChip(si); });
    chipBar.appendChild(chip); chips.push(chip);
  });
  const items = tiles.flat();
  const at = (p) => tiles[p.sec][p.idx];

  /* ---------- focus ---------- */
  let sheet = null, going = null, pos = sections.length ? { sec: 0, idx: 0 } : { top: 'back' }, col = null, now = 0;
  let bgIdx = 0, lastWorld = null, litEl = null, settle = null;
  const openMe = () => {
    if (sheet || going) return;
    sheet = doors.profileSheet({ onRecalibrate, onWho, onChanged: () => { if (onFresh) onFresh(); }, onClosed: () => { sheet = null; markPos(); } });
  };
  onPick(me, () => { sfx.select(); openMe(); });
  onPick(backBtn, () => { if (going || sheet) return; sfx.back?.(); onBack(); });
  const litChip = (k) => chips.forEach((c, i) => c.classList.toggle('now', i === k));
  const setGround = (g) => {
    const url = g ? worldOf(g) : null;
    s.style.setProperty('--accent', g ? iconOf(g).cols[0] : 'var(--violet)');
    if (url === lastWorld) return;
    lastWorld = url; bgIdx ^= 1;
    const on = layers[bgIdx], off = layers[bgIdx ^ 1];
    on.style.backgroundImage = url ? `url(${url})` : '';
    on.classList.add('on'); on.classList.remove('was'); off.classList.remove('on'); off.classList.add('was');
    if (settle) clearTimeout(settle);
    settle = setTimeout(() => { settle = null; layers.forEach(l => { if (!l.classList.contains('on')) l.classList.remove('was'); }); }, 600);
  };
  const paintCaption = (t) => {
    const g = t.item.g, line = blurbOf(g);
    capName.textContent = g.name; capLine.textContent = line; capNote.textContent = t.item.made ? 'Made by us' : '';
    capWho.textContent = '';
    for (const x of howYouPlay(g).filter(x => x.id === 'players')){ capWho.appendChild(iconEl(x.icon, 96, color('earth.snow'))); capWho.append(x.text); capWho.setAttribute('aria-label', x.label); }
  };
  /* where the page rests for a tile: the first line of a section keeps its heading in view; a later line sits near the top; always clear of the header and the caption bar */
  const restFor = (t) => {
    const vh = view.clientHeight || 0;
    if (!vh) return 0;
    let pad = 0; try { pad = parseFloat(getComputedStyle(inner).paddingTop) || 0; } catch { pad = 0; }
    const u = (view.clientWidth || 0) / 177.78;
    const first = t.idx < PER_LINE;
    const y = first ? t.secEl.offsetTop - pad : t.el.offsetTop - pad - 3 * u;
    return Math.max(0, Math.min(inner.offsetHeight - vh, y));
  };
  let top = 0;
  const scrollTo = (y) => { top = y; inner.style.transform = y ? `translateY(${-y}px)` : ''; };
  const markPos = () => {
    if (pos.sec !== undefined) remote.mark(at(pos).el);
    else if (pos.chip !== undefined) remote.mark(chips[pos.chip]);
    else remote.mark(pos.top === 'face' ? me : backBtn);
  };
  function focusAt(p, { pointer = false, remote: fromRemote = false, quiet = false } = {}){
    const was = pos; pos = p;
    items.forEach(t => t.el.classList.toggle('on', p.sec !== undefined && t.sec === p.sec && t.idx === p.idx));
    if (p.sec !== undefined){
      const t = at(p);
      setGround(t.item.g); paintCaption(t); litChip(p.sec); if (!pointer) scrollTo(restFor(t));     /* (the mouse only lights a tile; its wheel scrolls) */
      if (litEl && litEl !== t.el) litEl.style.translate = '';
      litEl = reduced() || calmerMotion() ? null : t.el; litAt = now + 0.3;
    } else if (p.chip !== undefined) litChip(p.chip);
    else if (p.top) litChip(p.from !== undefined ? p.from : (was.sec !== undefined ? was.sec : was.chip || 0));
    if (!quiet) markPos();
    if (!quiet && JSON.stringify(was) !== JSON.stringify(p)){ if (!pointer) sfx.nav?.(); }
  }
  let litAt = 0;
  /* a mood button: the page jumps to its section and its first tile is lit */
  function jump(k){ col = null; focusAt({ sec: k, idx: 0 }, { remote: true }); }
  if (sections.length) focusAt(pos, { quiet: true });

  /* ---------- picking ---------- */
  let getting = false;
  async function activate(t){
    if (going || sheet || getting) return;
    let g = t.item.g;
    focusAt({ sec: t.sec, idx: t.idx }, { quiet: true, pointer: true });
    sfx.select();
    /* a game not on this PC yet downloads first, its progress on the tile (one-list.js) */
    if (g.discover){
      getting = true;
      try { g = await getFirst(g, t.el); }
      catch (e){ toast(e.message || 'That didn’t download. Try again.', { bad: true }); return; }
      finally { getting = false; }
      if (!s.isConnected || !g) return;
    }
    going = { t: 0, g };
    remember(g.id, !!g.made);
    homeHooks.pick(g.id);
    /* the standard way into a game (0117): the Orlis backdrop fades in over the page */
    doors.into({ g, from: t.el });
  }

  /* ---------- the remote and the keyboard ---------- */
  const ARROWS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
  const keys = (e) => {
    if (!s.isConnected || sheet || going || document.querySelector('.dim:not(.lost)')) return;
    const stop = () => { e.preventDefault && e.preventDefault(); e.stopImmediatePropagation && e.stopImmediatePropagation(); document.body.classList.add('remote'); };
    if (BACK_KEYS.includes(e.key)){ stop(); sfx.back?.(); onBack(); return; }
    if (e.key === 'GamepadSelect'){ stop(); sfx.select?.(); openMe(); return; }
    if (e.key === 'PageUp' || e.key === 'PageDown'){      /* a controller's L and R (0101): the section above or below, its first tile */
      stop();
      const k = pos.sec !== undefined ? pos.sec : pos.chip;
      if (k === undefined) return;
      const to = k + (e.key === 'PageUp' ? -1 : 1);
      if (to >= 0 && to < sections.length) jump(to);
      return;
    }
    const dir = ARROWS[e.key];
    if (!dir) return;
    stop();
    let to = gridStep(sections, pos, dir, col);
    /* (a door's page has no mood buttons: up from the first line is the Back pill, down from it the first tile) */
    if (only && to && to.chip !== undefined) to = dir === 'up' ? { top: 'back', from: 0 } : { sec: 0, idx: 0 };
    /* up past the top of the page: back up to Home, which sits right above it (the owner, 2026-12-15: "when I scroll down, I should see the 'all games' page too") */
    if (!to && dir === 'up' && pos.top){ sfx.back?.(); onBack(); return; }
    if (!to) return;
    col = (dir === 'up' || dir === 'down') && pos.sec !== undefined && to.sec !== undefined ? (col == null ? pos.idx % PER_LINE : col) : null;
    focusAt(to, { remote: true });
  };
  addEventListener('keydown', keys, true);
  view.addEventListener('wheel', (e) => { if (!going && !sheet) scrollTo(Math.max(0, Math.min(inner.offsetHeight - view.clientHeight, top + e.deltaY))); }, { passive: true });

  ambience.start();
  /* the pictures still to make (one at a time, between frames) */
  const gamesHere = [...new Map(items.filter(t => !t.item.g.made).map(t => [t.item.g.id, t.item.g])).values()];
  const repaint = (g) => items.forEach(t => { if (t.item.g.id === g.id) paintTile(t); });
  const stopShots = makeShots(gamesHere.filter(g => !hasArt(g.id)), (g) => { makeSquare(g); repaint(g); });
  const sqq = makeSquares(gamesHere, repaint);
  const beta = typeof window === 'undefined' || !window.ORLIS_LABEL || window.ORLIS_LABEL.beta;
  if (beta) s.appendChild(h('div', 'buildstamp', typeof __BUILD__ === 'string' ? __BUILD__ : 'dev'));
  markPos();

  return {
    leave(){ clearTimeout(settle); stopShots(); sqq.stop(); removeEventListener('keydown', keys, true); },
    get pos(){ return pos; },
    get focus(){ return pos.sec !== undefined ? items.indexOf(at(pos)) : -1; },
    /* (for the tests and the pictures) */
    sections, items, chips, focusAt, jump, backBtn, me, caption: () => ({ name: capName.textContent, line: capLine.textContent, note: capNote.textContent }),
    players: () => capWho.textContent,
    tileOf(id){ return (items.find(t => t.item.g.id === id) || { el: null }).el; },
    tick(dt){
      now += dt;
      if (litEl){ const k = Math.max(0, Math.min(1, (now - litAt) / 0.4)), v = -0.4 * k * (0.5 - 0.5 * Math.cos((now - litAt) / 2.4 * Math.PI * 2)); litEl.style.translate = `0 calc(var(--u)*${v.toFixed(3)})`; }
      if (going){
        going.t += dt;
        if (going.t >= LAUNCH){ ambience.stop(); const g = going.g; going = null; onPlay(g); }
      }
    },
    draw(){}
  };
}
