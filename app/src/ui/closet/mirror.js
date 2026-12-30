/* The mix-and-match mirror (decision 0183; the owner picked it from four ways for a child to choose Cubo's outfits, 2026-12-17). Opened from the closet's Outfits
   group (its first tile). Cubo stands in a big wooden mirror in the middle, waving, in what he wears; round him a card for each spot (hat and eyes on the left, neck
   and back on the right) shows what is on that spot, with arrows either side: Left and Right (or the arrows, or OK) go through the spot's things and he wears each
   one at once. Along the bottom the outfits (ui/closet/outfits.js), a pack at a time (arrows at the row's ends turn to the next pack), dress him in a whole look in one pick, and the dice in the middle is a surprise: a random outfit or a
   random mix. Everything is kept on the child's profile as it changes (gifts.js wear). Back (the pill top left, or the remote's Back) goes back to the closet; Done goes home.

   A spot's things: nothing, then what every family has from the start (the closet's hats, every outfit's pieces), then what the family has opened (the wardrobe), so a
   gift is in the mirror too. The server lets a child wear the same things (server/src/gifts.js CLOSET_FREE and the wardrobe).

     openMirror({ profile, colour, hats, names, onBack, onDone })   hats: the closet's hats, in its order; names: id -> a name to read out
       -> the layer, with __mirror for the tests */
import { screen, h } from '../../toolbox/page.js';
import { button, onPick } from '../../toolbox/cursor.js';
import { remote } from '../../toolbox/remote.js';
import { sfx } from '../../audio/sound.js';
import { cuboFigure, body } from '../../toolbox/avatar-art.js';
import { OUTFITS, PACKS, outfitOf, wearingOutfit, outfitItems } from './outfits.js';
import { wear, wardrobe } from '../../services/gifts.js';
import { ACCESSORIES, icon, hatHeight } from '../../toolbox/accessories.js';
import { CUBO } from '../../toolbox/look.js';
import { color } from '../../games/assets/palette.js';
import { reduced } from '../../toolbox/reduced.js';

/* the four spots, as the cards stand: [spot, column, row] (column 0 left of the mirror, 1 right) */
export const MIRROR_SPOTS = [['hat', 0, 0], ['face', 0, 1], ['neck', 1, 0], ['back', 1, 1]];
const SPOT_NAMES = { hat: 'hat', face: 'eyes', neck: 'neck', back: 'back' };
const TICK = '<span class="mrtick" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
const CHEV = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const DICE = () => `<svg viewBox="0 0 40 40" aria-hidden="true"><g transform="rotate(-8 20 20)"><rect x="5" y="5" width="30" height="30" rx="7" fill="${color('thing.orange')}" stroke="${color('shade.ink')}" stroke-width="2.6"/>`
  + [[13, 13], [27, 27], [20, 20], [27, 13], [13, 27]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.9" fill="${color('earth.snow')}"/>`).join('') + '</g></svg>';

/* what a spot can hold: nothing, the things every family has (for hats in the closet's order), then the family's own (a gift) */
export function spotOptions(spot, { hats = [], have = [], worn = null } = {}){
  const free = new Set([...hats, ...outfitItems()]), own = new Set(have);
  const inSpot = ACCESSORIES.filter(a => a.slot === spot).map(a => a.id);
  const first = spot === 'hat' ? hats.filter(id => inSpot.includes(id)) : [];
  const rest = inSpot.filter(id => !first.includes(id) && (free.has(id) || own.has(id) || id === worn));
  return ['none', ...first, ...rest];
}

/* a canvas drawn to its on-screen size */
function fit(cv){
  const r = cv.getBoundingClientRect ? cv.getBoundingClientRect() : { width: 0, height: 0 };
  const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1), w = Math.max(2, Math.round(r.width * dpr)), hh = Math.max(2, Math.round(r.height * dpr));
  if (cv.width !== w || cv.height !== hh){ cv.width = w; cv.height = hh; }
  const c = cv.getContext && cv.getContext('2d'); if (c) c.clearRect(0, 0, w, hh);
  return { c, w, hh };
}
/* nothing on a spot: an empty circle with a line through it (as the closet's "no hat") */
function none(c, cx, cy, R){
  c.save(); c.lineWidth = R * 0.22; c.lineCap = 'round'; c.strokeStyle = color('shade.ink'); c.globalAlpha = 0.4;
  c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.moveTo(cx - R * 0.7, cy + R * 0.7); c.lineTo(cx + R * 0.7, cy - R * 0.7); c.stroke(); c.restore();
}
/* the mirror itself: a wooden oval with the glass's shine; f(c) draws what is in it (clipped to the glass) */
export function drawMirror(c, w, hh, f){
  const mx = w / 2, my = hh / 2, rx = w / 2 - w * 0.02, ry = hh / 2 - hh * 0.02, rim = Math.min(w, hh) * 0.045, ink = Math.max(1.5, Math.min(w, hh) * 0.008);
  c.save();
  c.beginPath(); c.ellipse(mx, my, rx, ry, 0, 0, Math.PI * 2); c.fillStyle = color('earth.bark'); c.fill(); c.lineWidth = ink; c.strokeStyle = color('shade.ink'); c.stroke();
  c.beginPath(); c.ellipse(mx, my, rx - rim, ry - rim, 0, 0, Math.PI * 2); c.save(); c.clip();
  const g = c.createLinearGradient(0, my - ry, 0, my + ry); g.addColorStop(0, color('beach.skyLow')); g.addColorStop(1, color('beach.sky')); c.fillStyle = g; c.fillRect(0, 0, w, hh);
  c.fillStyle = color('earth.snow'); c.globalAlpha = 0.5; c.beginPath(); c.moveTo(mx - rx * 0.78, my - ry * 0.86); c.lineTo(mx - rx * 0.53, my - ry * 0.86); c.lineTo(mx - rx * 0.93, my + ry * 0.11); c.lineTo(mx - rx * 1.07, my + ry * 0.11); c.fill(); c.globalAlpha = 1;
  try { f(c, { mx, my, rx: rx - rim, ry: ry - rim }); } catch { /* (nothing to draw) */ }
  c.restore();
  c.beginPath(); c.ellipse(mx, my, rx - rim, ry - rim, 0, 0, Math.PI * 2); c.lineWidth = ink; c.strokeStyle = color('shade.ink'); c.stroke();
  c.restore();
}

export function openMirror({ profile = null, colour = 'sky', worn: start = {}, hats = [], names = {}, onBack = () => {}, onDone = () => {} } = {}){
  const still = reduced();
  const s = screen('dim mirror'); s.style.zIndex = 7;
  let worn = { ...start }, closed = false, saveTimer = 0, rolls = 0;
  const have = wardrobe();
  const nameOf = (id) => (id === 'none' ? 'nothing' : names[id] || id.replace(/-/g, ' '));

  const glass = h('canvas', 'mrglass'); glass.setAttribute('role', 'img'); glass.setAttribute('aria-label', 'Cubo in the mirror');
  const back = onPick(button(`${CHEV(-1)}<span>Closet</span>`, 'close mrback'), () => close(onBack));
  const done = onPick(button(`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Done</span>`, 'mrdone'), () => close(onDone));
  s.append(glass, back, done);

  /* ---------- a card for each spot ---------- */
  const cards = MIRROR_SPOTS.map(([spot, col, row]) => {
    const el = button('', `mrspot mrcol${col} mrrow${row}`), cv = h('canvas', 'mricon'); cv.setAttribute('aria-hidden', 'true'); (el.querySelector('.lbl') || el).appendChild(cv);
    el.setAttribute('data-spot', spot);
    const l = h('span', 'mrarrow left', CHEV(-1)), r = h('span', 'mrarrow right', CHEV(1)), cap = h('span', 'mrcap', SPOT_NAMES[spot]);
    l.setAttribute('aria-hidden', 'true'); r.setAttribute('aria-hidden', 'true'); cap.setAttribute('aria-hidden', 'true');
    el.append(l, r, cap);
    l.addEventListener('click', (e) => { e.stopPropagation(); turn(spot, -1); remote.mark(el); });
    r.addEventListener('click', (e) => { e.stopPropagation(); turn(spot, 1); remote.mark(el); });
    onPick(el, () => turn(spot, 1));
    s.appendChild(el);
    return { el, spot, col, row, cv };
  });
  const options = (spot) => spotOptions(spot, { hats, have, worn: worn[spot] });
  function turn(spot, step){
    if (closed) return;
    const list = options(spot), i = Math.max(0, list.indexOf(worn[spot] || 'none')), id = list[(i + step + list.length) % list.length];
    set({ ...worn, [spot]: id === 'none' ? undefined : id });
    const card = cards.find(c => c.spot === spot);
    if (card && !still){ card.el.classList.remove('spin', 'spinl'); void card.el.offsetWidth; card.el.classList.add(step < 0 ? 'spinl' : 'spin'); }
    sfx.pop ? sfx.pop(0.45, step < 0 ? -0.3 : 0.3) : sfx.nav && sfx.nav();
  }

  /* ---------- the outfits along the bottom, the dice in the middle ---------- */
  /* one pack at a time (the row holds about ten); with more than one pack, an arrow at each end of the row turns to the next pack (round and round), and dots under it say which */
  const row = h('div', 'mrrow'); s.appendChild(row);
  const dice = onPick(button(DICE(), 'mrdice'), () => surprise()); dice.setAttribute('aria-label', 'surprise me');
  const paged = PACKS.length > 1;
  const pageBtn = (d) => { const b = onPick(button(CHEV(d), `mrpage mrpage${d < 0 ? 'prev' : 'next'}`), () => showPack(pack + d)); b.setAttribute('aria-label', d < 0 ? 'the pack before' : 'the next pack'); return b; };
  const prev = paged ? pageBtn(-1) : null, next = paged ? pageBtn(1) : null;
  const dots = h('div', 'mrdots'); dots.setAttribute('aria-hidden', 'true');
  if (paged){ PACKS.forEach(() => dots.appendChild(h('span', 'mrdot'))); s.appendChild(dots); }
  let tiles = [], pack = -1;
  function showPack(i, { quiet = false } = {}){
    const n = PACKS.length, to = ((i % n) + n) % n;
    if (to === pack && tiles.length) return;
    pack = to; row.textContent = '';
    const list = PACKS[pack].outfits.map(outfitOf).filter(Boolean), half = Math.ceil(list.length / 2);
    tiles = list.map((o, k) => {
      const el = button(TICK, 'mroutfit'), cv = h('canvas', 'mricon'); cv.setAttribute('aria-hidden', 'true'); (el.querySelector('.lbl') || el).appendChild(cv);
      el.setAttribute('aria-label', o.name); el.setAttribute('data-outfit', o.id); el.style.setProperty('--i', k);
      onPick(el, () => dress(o.id));
      return { el, o, cv };
    });
    if (prev) row.appendChild(prev);
    tiles.forEach((t, k) => { if (k === half) row.appendChild(dice); row.appendChild(t.el); });
    if (!tiles.length || half >= tiles.length) row.appendChild(dice);
    if (next) row.appendChild(next);
    [...dots.children].forEach((d, k) => d.classList.toggle('on', k === pack));
    if (!still && !quiet){ row.classList.remove('flip'); void row.offsetWidth; row.classList.add('flip'); }
    mark();
    requestAnimationFrame(drawTiles);
    if (!quiet) sfx.nav && sfx.nav();
  }
  /* the row, left to right, as the remote goes along it (the page arrows at its ends) */
  const line = () => [...row.children];

  function dress(id){
    if (closed) return;
    const o = outfitOf(id); if (!o) return;
    set({ ...o.wear });
    sfx.pop ? sfx.pop(0.5, 0) : sfx.select && sfx.select();
  }
  /* the dice: half the time a whole outfit (not the one he wears), half the time a mix, a thing on each spot (now and then nothing on one) */
  function surprise(rand = Math.random){
    if (closed) return;
    rolls++;
    const now = wearingOutfit(worn);
    let next;
    if (rand() < 0.5){ const pool = OUTFITS.filter(o => o !== now); next = { ...pool[Math.floor(rand() * pool.length)].wear }; }
    else {
      next = {};
      for (const [spot] of MIRROR_SPOTS){ const list = options(spot).slice(1); if (list.length && rand() > 0.15) next[spot] = list[Math.floor(rand() * list.length)]; }
      if (!Object.keys(next).length) next.hat = options('hat')[1];
    }
    set(next);
    /* an outfit from the other pack: the row turns to it, so its tick shows */
    const o = wearingOutfit(worn), pi = o ? PACKS.findIndex(p => p.outfits.includes(o.id)) : -1;
    if (pi >= 0 && pi !== pack) showPack(pi, { quiet: true });
    if (!still){ dice.classList.remove('roll'); void dice.offsetWidth; dice.classList.add('roll'); }
    sfx.pop ? sfx.pop(0.6, 0) : sfx.select && sfx.select();
  }

  /* a new look: on Cubo at once, kept on the profile a moment later (a child spinning through the hats sends one save, not ten) */
  function set(next){
    const w = {};
    for (const [spot] of MIRROR_SPOTS) if (next[spot] && next[spot] !== 'none') w[spot] = next[spot];
    worn = w;
    paint();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(save, 400);
  }
  const save = () => { saveTimer = 0; if (profile && profile.id) wear(profile.id, { ...worn }); };

  /* ---------- drawing ---------- */
  const t0 = performance.now();
  const drawGlass = () => {
    if (!glass.isConnected){ clearInterval(tick); return; }
    const { c, w, hh } = fit(glass); if (!c) return;
    drawMirror(c, w, hh, (c, { mx, my, ry }) => {
      const S = ry * 1.62 / (1.06 + hatHeight(worn));
      cuboFigure(c, mx, my + ry * 0.9, S, 'wave', still ? 0 : (performance.now() - t0) / 1000, null, { colour, wear: { ...worn } });
    });
  };
  const drawCards = () => cards.forEach(k => {
    const { c, w, hh } = fit(k.cv); const id = worn[k.spot];
    if (c){ if (id) { try { icon(c, id, w / 2, hh / 2, Math.min(w, hh) * 0.86); } catch { /* (nothing to draw) */ } } else none(c, w / 2, hh / 2, Math.min(w, hh) * 0.26); }
    k.el.setAttribute('aria-label', `${SPOT_NAMES[k.spot]}: ${nameOf(id || 'none')}. Left or Right for another`);
  });
  const drawTiles = () => tiles.forEach(t => {
    const { c, w, hh } = fit(t.cv);
    if (c){ const S = hh * 0.86 / (1.06 + hatHeight(t.o.wear)); try { body(c, w / 2, hh * 0.95, S, { ...CUBO, colour, wear: { ...t.o.wear } }, 0, 'stand', { still: true }); } catch { /* (nothing to draw) */ } }
  });
  const mark = () => { const o = wearingOutfit(worn); tiles.forEach(t => t.el.classList.toggle('mrworn', t.o === o)); };
  function paint(){ drawGlass(); drawCards(); mark(); }
  const tick = setInterval(drawGlass, 125);
  /* the pack he wears an outfit from, or the first */
  showPack(Math.max(0, PACKS.findIndex(p => { const o = wearingOutfit(worn); return o && p.outfits.includes(o.id); })), { quiet: true });
  paint();
  requestAnimationFrame(() => { drawGlass(); drawCards(); drawTiles(); });

  /* ---------- the remote ---------- */
  const keys = (e) => {
    if (closed || !s.isConnected || remote.layer() !== s) return;
    const k = e.key, cur = remote.cur;
    const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); document.body.classList.add('remote'); remote.lastKey++; };
    const go = (el) => { stop(); remote.mark(el); sfx.nav && sfx.nav(); el.dispatchEvent(new CustomEvent('remotefocus')); };
    const card = cards.find(c => c.el === cur), at = (col, r) => cards.find(c => c.col === col && c.row === r);
    const L = line(), li = L.indexOf(cur), di = L.indexOf(dice);
    /* a spot's card: Left and Right go through its things; Up and Down go along its side, from the top to Closet or Done, from the bottom to the outfits */
    if (card){
      if (k === 'ArrowLeft' || k === 'ArrowRight'){ stop(); turn(card.spot, k === 'ArrowLeft' ? -1 : 1); return; }
      if (k === 'ArrowUp'){ go(card.row ? at(card.col, 0).el : card.col ? done : back); return; }
      if (k === 'ArrowDown'){ go(card.row ? L[card.col ? Math.min(L.length - 1, di + 1) : Math.max(0, di - 1)] : at(card.col, 1).el); return; }
    }
    /* the row: Left and Right along it (it stops at its ends); Up to the card on that side (the dice goes to the left one: where Down from it came) */
    if (li >= 0){
      if (k === 'ArrowLeft' || k === 'ArrowRight'){ const to = L[li + (k === 'ArrowLeft' ? -1 : 1)]; if (to) go(to); else stop(); return; }
      if (k === 'ArrowUp'){ go(at(li > di ? 1 : 0, 1).el); return; }
      if (k === 'ArrowDown'){ stop(); return; }
    }
    if (cur === back && k === 'ArrowDown'){ go(at(0, 0).el); return; }
    if (cur === done && k === 'ArrowDown'){ go(at(1, 0).el); return; }
  };
  addEventListener('keydown', keys, true);

  /* in: the closet steps back and the mirror comes up */
  if (still) s.classList.add('still', 'in');
  else { s.classList.add('go'); void s.offsetWidth; requestAnimationFrame(() => s.classList.add('in')); }
  remote.mark(cards[0].el);

  function close(then){
    if (closed) return; closed = true;
    clearInterval(tick); removeEventListener('keydown', keys, true);
    if (saveTimer){ clearTimeout(saveTimer); save(); }
    sfx.back && sfx.back();
    s.classList.remove('in'); s.classList.add('leaving');
    setTimeout(() => s.remove(), still ? 200 : 320);
    then({ ...worn });
  }
  s.__mirror = { get worn(){ return { ...worn }; }, cards, get tiles(){ return tiles; }, dice, prev, next, showPack, get pack(){ return pack; }, line, turn, dress, surprise, options, close: () => close(onBack), done: () => close(onDone), get closed(){ return closed; }, get rolls(){ return rolls; } };
  return s;
}
