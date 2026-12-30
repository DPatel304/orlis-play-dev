/* Cubo's Create (decisions 0060, 0242): the family's game is already playing, full screen, with Cubo in the middle of it, and everything they touch changes
   it in front of them.

   What is on the screen and what each hold does are create/cubo-flow.js (a state machine, tested); the gesture is create/gestures.js; the places round
   Cubo are create/comfort.js; the game that plays by itself is create/preview.js. This file reads the first player's body, turns it into events, and draws:
   the live game and Cubo on the main canvas (draw), the big things to hold a hand on as buttons over it. Only the first player builds.

     cuboCreate({ creation, full, first, opens, onPlay(saved), onExit(), onStep(step), onFull(), onStart(), say(text, bad) }) -> the element, with
       tick(dt), draw(c, W, H), dispose(), event(ev), state, step, zone, clock

   One gesture: a hand held on a target (a ring fills round the hand, a tone climbs, the target grows and glows as the hand nears and says its name, and the
   hand's marker is pulled toward its centre; HOLD seconds picks it, with a pop). Targets sit within the first player's reach, from the head to the hips.
   Back is in the same corner always. The mouse clicks the same targets. The remote works everywhere (arrows, OK, Back), with one visible focus. */
import { button, onPick } from '../../toolbox/cursor.js';
import { h, orlisWord, setWord } from '../../toolbox/page.js';
import { sfx } from '../../audio/sound.js';
import { voice } from '../../audio/voice.js';
import { icon } from '../../toolbox/brand.js';
import { iconHTML } from '../../toolbox/icons.js';
import { cuboFigure } from '../../toolbox/avatar-art.js';
import { reduced } from '../../toolbox/reduced.js';
import { magnet } from '../../toolbox/magnet.js';
import { assets } from '../../games/assets/index.js';
import { alpha as al } from '../../games/assets/palette.js';
import { pose } from '../../tracking/pose.js';
import { kindsOf } from '../../create/recipe.js';
import { PICTURES } from '../../create/pictures.js';
import { livePreview } from '../../create/preview.js';
import { creations } from '../../create/creations.js';
import { currentMaker } from '../../create/maker.js';
import { BodyReader, Dwell, HOLD } from '../../create/gestures.js';
import { Comfort, arch, rowOf, cardsBand, near as nearK } from '../../create/comfort.js';
import * as F from '../../create/cubo-flow.js';

const col = (n) => assets.color(n);
const REMOTE_KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
const OK_KEYS = new Set(['Enter', 'NumpadEnter', ' ', 'Select', 'Accept']);
export const BACK_KEYS = ['Escape', 'Backspace', 'BrowserBack', 'GoBack', 'Back'];
const GROUP_COLOUR = { food: 'touch.tangerine', animals: 'touch.mint', sky: 'touch.skyBlue', toys: 'touch.bubblegum', nature: 'touch.lagoon' };
const LOCK = { step: 0.9, fan: 0.35 };      /* seconds after a step, or a fan of choices, opens before a hand can touch anything (it is probably still where the last pick was) */
const COUNT_EVERY = 0.75;          /* seconds a number of the 3-2-1 stays */
const TITLE_ROW = { minW: 0.17, maxW: 0.21, gap: 0.02 };
const FADE = 0.2;                  /* seconds things fade in or out (0113: --t-overlay) */
const RISE_EVERY = 0.12;           /* seconds between the notes of the rising tone while a hand holds */
const STAND = { base: 0.8, h: 0.36 };      /* Cubo in his game: his feet and his height (shares of the picture) */
const glyph = (d, more) => `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" ${more || ''}/></svg>`;
const GLYPH = { play: glyph('M38 27 L74 50 L38 73 Z', 'style="fill:currentColor"'), done: glyph('M27 53 L44 69 L74 34'), more: glyph('M42 28 L64 50 L42 72') };

/* the little picture on a game card: Cubo doing it (standing, till a hand comes near) */
function jobArt(c, W, H, job, t, piece){
  const m = H, x = W / 2 - m * 0.06, base = H * 0.99, hh = m * { collect: 0.86, keepup: 0.74, stack: 0.68 }[job], top = base - hh, bob = t ? Math.sin(t * 3) : 0;
  cuboFigure(c, x, base, hh, t ? { collect: 'reach', keepup: 'jump', stack: 'stand' }[job] : 'stand', t, null);
  if (job === 'collect') assets.draw(c, piece, x + m * 0.36, top + m * (0.12 + 0.03 * bob), m * 0.3);
  if (job === 'keepup') assets.draw(c, piece, x, top - m * (0.11 + 0.04 * Math.abs(bob)), m * 0.22, { rotate: t * 2 });
  if (job === 'stack') for (let i = 0; i < 2; i++) assets.draw(c, piece, x + m * 0.012 * bob * (i + 1), top - m * (0.08 + i * 0.15), m * 0.17);
}
/* two kinds mixed: side by side */
function jobsArt(c, W, H, jobs, t){
  c.clearRect(0, 0, W, H);
  jobs.slice(0, 2).forEach((job, i, all) => {
    c.save(); if (all.length > 1) c.translate(W * (i - 0.5) * 0.46, 0);
    jobArt(c, W, H, job, t, { keepup: 'beachball', stack: 'block' }[job] || 'apple'); c.restore();
  });
}
const sceneArt = (c, W, H, id) => { const w = Math.max(W, H * 16 / 9); c.save(); c.translate((W - w) / 2, 0); assets.scene(c, w, H, id, { t: 0.4, p: 0.3 }); c.restore(); };

export function cuboCreate({ creation = null, full = false, first = false, opens, onPlay = () => {}, onExit = () => {}, onStep = () => {}, onFull = () => {}, onStart = null, say = () => {} } = {}){
  const root = h('div', 'cc');
  const still = reduced();
  let st = F.newFlow({ creation, full, first, opens }), clock = 0, gone = false, lock = 0, busy = false;
  const reader = new BodyReader(), dwell = new Dwell(HOLD), comfort = new Comfort(), live = livePreview();
  let items = [], layer = null, view = null, go = null, pops = [];      /* items: what can be held now, itemsOf(state) with its button (el) */
  let zone = comfort.z, holding = null, riseAt = 0, count = null, handsNow = [], talkUntil = 0, jumpUntil = 0;
  let holdWorld = 0;                       /* (the clock until which the game is still drawn after the flow goes back to the start: the landing fades in over it) */

  const back = { ev: { t: 'back' }, el: null, label: '' };
  back.el = onPick(button(`${icon('back')}<span>Back</span>`, 'ccback'), () => fire(back));
  back.el.setAttribute('aria-label', 'Back'); back.el.setAttribute('data-t', 'back');
  /* the one look of every screen (0102): a big white word with an ink outline, and one plain line of hint under it */
  const heading = h('div', 'cchead'), title = orlisWord(''), hint = h('div', 'cchint');
  title.classList.add('cctitle'); heading.append(title, hint);
  root.append(heading, back.el);

  function speak(line){
    try { voice.say(line, 'cubo'); } catch {}
    talkUntil = clock + 2.4 + line.length * 0.05;
  }

  /* ---------- the flow ---------- */
  const fire = (it) => { if (it === back) sfx.back?.(); dispatch(it.ev); };
  function dispatch(ev){
    if (gone) return;
    /* leaving the start screen is the page's to allow first (the camera check): it sends the event back with `force` */
    if (st.step === 'start' && onStart && !ev.force && ev.t === 'ok'){ onStart(); return; }
    const was = st.step, r = F.reduce(st, ev);
    st = r.state;
    for (const f of r.fx) run(f);
    if ([st.step, st.open, st.kind, st.thing, st.turning, st.group, st.page].join() !== view) opened(was);
    else paint();
  }
  function run(f){
    if (f.say) speak(f.say);
    else if (f.cheer) sfx.select();
    else if (f.full) onFull();
    else if (f.msg) say(f.msg);
    else if (f.play) save(f.play);
    else if (f.exit) onExit();
  }
  async function save(play){
    if (busy) return;
    busy = true;
    const who = currentMaker();
    count = { n: 3, t: 0, saved: null, failed: false };
    try {
      const saved = await creations.save({ id: play.id, name: play.name, picks: play.picks, makerId: who ? who.id : null });
      busy = false;
      if (count) count.saved = saved;
      finishCount();
    } catch (e){ busy = false; count = null; say(e.message || 'That didn’t save. Try again.', true); dispatch({ t: 'saved-failed' }); }
  }
  /* "3, 2, 1" with Cubo, then the game (both the numbers and the save must be done) */
  function finishCount(){ if (count && count.saved && count.n <= 0 && !gone){ const s = count.saved; count = null; onPlay(s); } }

  /* ---------- what is on the screen: a step, or a fan of choices, opens ---------- */
  function opened(was){
    if (layer){
      /* 0113: the last things fade out as the next fade in (0.2 s): they are handed to a ghost beside the screen, so nothing of them is left to touch or to find */
      const old = layer, ghost = root.parentNode ? h('div', 'cc ccghost') : null;
      old.remove();
      if (ghost){ ghost.appendChild(old); old.classList.add('out'); root.parentNode.appendChild(ghost); setTimeout(() => ghost.remove(), FADE * 1000 + 30); }
    }
    view = [st.step, st.open, st.kind, st.thing, st.turning, st.group, st.page].join();
    const step = st.step !== was || was == null;
    dwell.reset(); dwell.block(); holding = null; lock = step ? LOCK.step : LOCK.fan;
    root.setAttribute('data-locked', ''); root.setAttribute('data-step', st.step); root.setAttribute('data-open', st.open || '');
    if (step) onStep(st.step, was);
    root.classList.toggle('hide', st.step === 'start');
    if (st.step === 'start') holdWorld = clock + FADE + 0.1;
    layer = h('div', 'cclayer'); root.appendChild(layer);
    items = F.itemsOf(st).map((it) => {
      const round = !!GLYPH[it.id];
      const el = onPick(button('', round ? 'ccround cc' + it.id : it.ev.t === 'title' ? 'cccard cctitlecard' : 'cccard'), () => fire(it));
      const lbl = el.querySelector('.lbl'); lbl.className = 'lbl cccardin';
      el.setAttribute('aria-label', it.label); el.setAttribute('data-t', it.id);
      const o = { ...it, el, round, pic: h('span', 'ccpic') };
      lbl.append(o.pic);
      if (round) o.pic.innerHTML = GLYPH[it.id];
      else { const word = h('b', 'ccword'); word.textContent = it.label; el.style.setProperty('--len', Math.max(...it.label.split(' ').map(x => x.length))); lbl.append(word); }
      if (it.ev.t === 'group') el.style.setProperty('--chip', col(GROUP_COLOUR[it.id]));
      layer.appendChild(el);
      return o;
    });
    if (st.step === 'play'){ go = h('div', 'ccgo', ''); layer.appendChild(go); }
    if (st.step === 'name') jumpUntil = clock + 1.6;
    paint();
  }
  /* what changes with the picks, not the screen */
  function paint(){
    live.set(st.picks);
    const word = F.titleFor(st);
    heading.classList.toggle('hide', !word); if (word){ setWord(title, word); hint.textContent = F.hintFor(st); }
    back.el.classList.toggle('hide', st.step === 'play' || st.step === 'start');
    F.itemsOf(st).forEach((it, i) => {
      const o = items[i];
      o.el.classList.toggle('on', !!it.on); o.el.classList.toggle('sel', i === st.ix);      /* (.sel: the remote's focus, shown under body.remote) */
      picture(o, it);
    });
  }
  /* a card's picture: drawn again only when what it shows has changed */
  function picture(o, it){
    const p = st.picks, ids = p.things.map(t => t.id), kinds = kindsOf(p);
    const [kind, what] = it.piece ? ['pieces', [it.piece]] : it.pic ? ['svg', it.pic] : it.ev.t === 'title' ? ['pieces', [ids[it.ev.ix % ids.length]]]
      : it.ev.t === 'place' ? ['scene', it.id] : ['job', 'mix', 'kind'].includes(it.ev.t) ? ['job', [it.id]]
      : { place: ['scene', p.where], things: ['pieces', ids.slice(0, 3)], game: ['job', kinds], speed: ['svg', p.speed < 3 ? 'snail' : 'rocket'] }[it.id] || [];
    const key = kind + what + ids[0];
    if (!kind || o.key === key) return;
    o.key = key; o.art = null; o.pic.className = 'ccpic cc' + kind;
    if (kind === 'pieces') o.pic.innerHTML = what.map(id => iconHTML(id, 160)).join('');
    else if (kind === 'svg') o.pic.innerHTML = PICTURES[what];
    else {
      const cv = document.createElement('canvas'), g = cv.getContext && cv.getContext('2d');
      cv.width = 360; cv.height = 210; o.pic.innerHTML = ''; o.pic.appendChild(cv);
      if (!g) return;
      if (kind === 'scene') sceneArt(g, cv.width, cv.height, what);
      else { o.art = (t) => jobsArt(g, cv.width, cv.height, what, t); o.art(0); }
    }
  }

  /* ---------- the box this lives in, in screen pixels ---------- */
  function box(){
    const r = root.getBoundingClientRect ? root.getBoundingClientRect() : null;
    if (r && r.width > 0) return { x: r.left, y: r.top, w: r.width, h: r.height };
    const W = typeof innerWidth === 'number' ? innerWidth : 1920, H = typeof innerHeight === 'number' ? innerHeight : 1080;
    return { x: 0, y: 0, w: W, h: H };
  }
  const VW = () => (typeof innerWidth === 'number' ? innerWidth : 1920), VH = () => (typeof innerHeight === 'number' ? innerHeight : 1080);
  /* an element placed at x, y, w, h (pixels in the box); only written when it moved */
  function place(el, x, y, w, hh){
    const k = `${Math.round(x)},${Math.round(y)},${Math.round(w)},${Math.round(hh)}`;
    if (el._k === k) return;
    el._k = k;
    const s = el.style;
    s.left = `${Math.round(x)}px`; s.top = `${Math.round(y)}px`; s.width = `${Math.round(w)}px`; s.height = `${Math.round(hh)}px`;
    s.setProperty('--s', `${Math.round(Math.min(w, hh))}px`); s.setProperty('--w', `${Math.round(w)}px`);
  }


  /* where the things go: round Cubo, in the first player's reach; the three titles are a row of tall cards */
  const spots = () => arch(zone);
  function layout(b){
    const sw = VW(), sh = VH();
    if (st.step === 'name'){
      const row = rowOf(zone, items.length, TITLE_ROW), band = cardsBand(zone, 'cards', { maxBottom: 0.625 });      /* (above Cubo, who stands at the side) */
      items.forEach((o, i) => place(o.el, row[i].x * sw - b.x, band.y * sh - b.y, row[i].w * sw, band.h * sh));
    } else {
      const at = spots().spots;
      for (const o of items){ const r = at[o.at]; let { x, y, w, h: hh } = { x: r.x * sw, y: r.y * sh, w: r.w * sw, h: r.h * sh };
        if (o.round){ const d = Math.min(w, hh); x += (w - d) / 2; y += (hh - d) / 2; w = hh = d; }      /* (Play, Done and More are circles in the middle of their place) */
        place(o.el, x - b.x, y - b.y, w, hh); }
    }
  }

  /* ---------- every frame ---------- */
  function tick(dt){
    if (gone) return;
    dt = Math.min(dt, 0.25);
    clock += dt; lock = Math.max(0, lock - dt);
    if (st.step === 'start'){ readStart(dt); return; }
    /* (a mouse standing in for the camera is clicks only: hovering over a target must not touch it) */
    const seen = pose.mouse.active ? [] : pose.players;
    if (lock <= 0) root.removeAttribute?.('data-locked');
    const body = reader.step(dt, seen), player = body.index != null ? seen[body.index] : null, sw = VW(), sh = VH();
    zone = comfort.step(dt, player, !player);
    handsNow = body.hands.filter(p => p.active).map(p => ({ x: p.x * sw, y: p.y * sh, sx: p.x, sy: p.y, ...(p.cx !== undefined ? { cx: p.cx, cy: p.cy } : null) }));
    layout(box());
    if (st.step === 'make') live.step(dt, sw, sh, { x: spots().x, ...STAND });
    touching(dt);
    for (const p of pops) p.t += dt;
    pops = pops.filter(p => p.t < 0.7);
    runCount(dt);
    /* a game card's Cubo does the move while a hand is near it, or the remote is on it */
    const remote = document.body.classList.contains('remote');
    items.forEach((o, i) => { if (o.art && !still){ const on = o.near > 0.45 || (remote && i === st.ix); if (on || o.moving) o.art(on ? clock : 0); o.moving = on; } });
  }

  /* touching: a hand held on a big target (each target also grows and glows as a hand comes near, says its name once, and pulls the marker in) */
  function touching(dt){
    const sw = VW(), sh = VH(), mags = [];
    let hit = null, hitHand = null, hitD = Infinity;
    const all = st.step === 'play' ? [] : [...items, back];
    for (const t of all){
      const r = t.el.getBoundingClientRect();
      if (r.width <= 0) continue;
      const small = Math.min(r.width, r.height), pad = small * 0.1;
      let best = Infinity, bestHand = null;
      for (const p of handsNow){
        const dx = Math.max(r.left - p.x, 0, p.x - r.right), dy = Math.max(r.top - p.y, 0, p.y - r.bottom), d = Math.hypot(dx, dy);
        if (d < best){ best = d; bestHand = p; }
      }
      const k = lock > 0 ? 0 : nearK(best, small);
      if (Math.abs((t.near || 0) - k) > 0.02){ t.near = k; t.el.style.setProperty('--near', k.toFixed(2)); }
      if (k > 0.8 && !t.named && t.label){ t.named = true; try { voice.say(t.label, 'cubo'); } catch {} }
      if (best <= pad && lock <= 0){
        const cd = Math.hypot(bestHand.x - (r.left + r.right) / 2, bestHand.y - (r.top + r.bottom) / 2);
        if (cd < hitD){ hit = t; hitD = cd; hitHand = bestHand; }
      }
      if (handsNow.length) mags.push({ x: (r.left + r.width / 2) / sw, y: (r.top + r.height / 2) / sh, r: (small / 2 + sh * 0.02) / sh });
    }
    magnet.set(pose.mouse.active ? [] : mags);
    if (lock > 0 || !all.length){ holding = null; return; }          /* (a hand resting where the last pick was is waited out: the dwell stays blocked) */
    const d = dwell.step(dt, hit);
    all.forEach(t => t.el.style.setProperty('--dw', t === hit ? `${Math.round(d.progress * 100)}%` : '0%'));
    holding = hit && d.progress > 0 && !d.fired ? { x: hitHand.cx ?? hitHand.sx, y: hitHand.cy ?? hitHand.sy, k: d.progress } : null;      /* (drawn at Calm hands' point when it is on) */
    if (holding && clock >= riseAt){ riseAt = clock + RISE_EVERY; sfx.rise?.(d.progress); }
    if (d.fired && hit){
      holding = null;
      const r = hit.el.getBoundingClientRect();
      pops.push({ x: r.left + r.width / 2, y: r.top + r.height / 2, t: 0 }); sfx.pop?.();
      if (hit.again) dwell.reset();                                  /* (Faster, held on: faster and faster) */
      fire(hit);
    }
  }
  /* the 3-2-1 before the game */
  function runCount(dt){
    if (!count || st.step !== 'play') return;
    count.t += dt;
    const n = 3 - Math.floor(count.t / COUNT_EVERY);
    if (n !== count.shown){
      count.shown = n;
      if (n >= 1){ if (go) go.textContent = String(n); sfx.count?.(n === 1); jumpUntil = clock + COUNT_EVERY; }
    }
    if (n <= 0 && count.n > 0){ count.n = 0; finishCount(); }
  }

  /* the start screen: the page shows the home; this reads a hand held on Cubo on the banner and fills the ring round him */
  const startDwell = new Dwell(HOLD);
  let startHome = null;
  function readStart(dt){
    const body = reader.step(dt, pose.mouse.active ? [] : pose.players), r = startHome && startHome.cuboRect();
    if (!r || r.width <= 0) return;
    const sw = VW(), sh = VH(), pad = Math.min(r.width, r.height) * 0.1;
    const on = body.hands.some(p => p.active && p.x * sw >= r.left - pad && p.x * sw <= r.right + pad && p.y * sh >= r.top - pad && p.y * sh <= r.bottom + pad);
    const d = startDwell.step(dt, on ? 'cubo' : null), start = d.fired && lock <= 0;
    startHome.hold(start ? 0 : d.progress);
    if (start) dispatch({ t: 'ok' });
  }

  /* ---------- drawing on the main canvas: the live game and Cubo ---------- */
  function draw(c, W, H){
    if (gone || (st.step === 'start' && clock >= holdWorld)) return;
    const b = box(), u = b.w / 177.78;
    if (st.step === 'start' || st.step === 'make') live.draw(c, W, H, clock);      /* (on the way back to the start the game is held while the landing fades in over it) */
    else {
      assets.scene(c, W, H, st.picks.where, { t: clock, p: 0.3 });
      const jump = clock < jumpUntil && !still;
      cuboFigure(c, b.x + b.w * (st.step === 'play' ? 0.5 : 0.105), b.y + b.h * 0.975, 36 * u, jump ? 'jump' : 'stand', still ? 0 : clock, jump ? 'joy' : null, { talk: clock < talkUntil && !still });
    }
    for (const p of pops) drawPop(c, b, u, p);
    if (holding) drawHold(c, b);
  }
  /* the ring that fills round the hand while it holds */
  function drawHold(c, b){
    const m = magnet.targets.length ? magnet.pull(holding.x, holding.y, VW() / VH()) : holding;
    const x = m.x * VW() , y = m.y * VH(), rad = Math.max(24, VH() * 0.058);
    c.save();
    c.lineWidth = Math.max(5, VH() * 0.012); c.lineCap = 'round';
    c.strokeStyle = al('earth.snow', 0.55); c.beginPath(); c.arc(x, y, rad, 0, 6.2832); c.stroke();
    c.strokeStyle = col('ui.gold'); c.beginPath(); c.arc(x, y, rad, -Math.PI / 2, -Math.PI / 2 + holding.k * 6.2832); c.stroke();
    c.restore();
  }
  function drawPop(c, b, u, p){
    const k = p.t / 0.7;
    c.save(); c.globalAlpha = 1 - k;
    const r = u * 6;
    c.strokeStyle = col('ui.gold'); c.lineWidth = u * 1.2 * (1 - k);
    c.beginPath(); c.arc(p.x, p.y, r * (0.8 + k * 1.4), 0, 7); c.stroke();
    for (let i = 0; i < 8; i++){ const a = i * Math.PI / 4 + 0.3; c.fillStyle = col(i % 2 ? 'touch.sunflower' : 'touch.bubblegum'); c.beginPath(); c.arc(p.x + Math.cos(a) * r * (0.8 + k * 1.8), p.y + Math.sin(a) * r * (0.8 + k * 1.8), u * 1.1 * (1 - k * 0.6), 0, 7); c.fill(); }
    c.restore();
  }

  /* ---------- the remote: arrows, OK, Back ---------- */
  function keys(e){
    if (gone || !root.isConnected || st.step === 'start') return;
    if (document.querySelector('.dim:not(.lost)')) return;
    const k = REMOTE_KEYS[e.key];
    if (!k && !OK_KEYS.has(e.key)) return;
    e.preventDefault && e.preventDefault(); e.stopImmediatePropagation && e.stopImmediatePropagation();
    if (st.step === 'play') return;                 /* (saving: more presses must not reach the page behind - the tab bar, the profile) */
    document.body.classList.add('remote');
    if (k) dispatch({ t: 'key', key: k }); else { sfx.select(); dispatch({ t: 'ok' }); }
  }
  addEventListener('keydown', keys, true);

  Object.defineProperties(root, { state: { get: () => st }, step: { get: () => st.step }, active: { get: () => st.step !== 'start' }, zone: { get: () => ({ ...zone }) }, clock: { get: () => clock },
    holding: { get: () => (holding ? { ...holding } : null) }, live: { get: () => live.round } });
  return Object.assign(root, {
    tick, draw, event: dispatch,
    /* the page gives the start screen it shows, so a held hand can fill its ring */
    useHome(home){ startHome = home; },
    /* the page starts the flow on the start screen (home); a game being changed opens with that game playing */
    start({ quiet = false } = {}){ opened(null); if (!quiet) speak(st.say); },
    /* the family's slots filled or freed while the start screen waits (a game removed from the row below) */
    setFull(full){ dispatch({ t: 'full', full }); },
    dispose(){ gone = true; magnet.clear(); removeEventListener('keydown', keys, true); try { voice.hush(); } catch {} root.remove(); }
  });
}
