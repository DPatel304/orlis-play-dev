/* Cubo's closet (decision 0173): Home's Cubo, picked, turns the bento box into this page. Cubo stands big on the left (where he was, only bigger), and a
   frosted card on the right holds a list of groups down its side (like a closet) and the chosen group's things in a grid. Colour, the five player colours (0108),
   and Hats (0175): no hat and the fourteen hats, each drawn for every Cubo (0172). More groups (glasses, shoes...) are more entries in GROUPS; the page is laid out for about fifty things.

   The lit tile is Cubo's colour live; OK picks it (a tick moves onto it) and it is saved on the child's profile at once (gifts.js setColour, as the
   wardrobe does). Done, the Home pill or the remote's Back go home. Remote, keyboard and the mouse: every tile and tab is a real button (remote.js).

   The way in (the owner's "the bento screen turns into this closet screen", 2026-12-15): Home's tiles fade and sink back, the bento's frosted box grows
   into the closet card, Cubo walks out of his corner and grows, then the groups slide in and the things pop in, one after another; the way out is the
   same backwards. With reduced motion it is a plain crossfade.

     openCloset({ profile, home, cuboEl, boxRect, onClosed })   home: Home's screen; cuboEl: Home's Cubo (his spot); boxRect: the bento's bounds
       -> the layer, with __closet for the tests */
import { screen, h } from '../../toolbox/page.js';
import { button, onPick } from '../../toolbox/cursor.js';
import { remote } from '../../toolbox/remote.js';
import { sfx } from '../../audio/sound.js';
import { cuboFigure, body } from '../../toolbox/avatar-art.js';
import { OUTFITS, outfitOf, wearingOutfit } from './outfits.js';
import { openMirror, drawMirror } from './mirror.js';
import { colourOf, setColour, wearOf, wear } from '../../services/gifts.js';
import { icon, hatHeight } from '../../toolbox/accessories.js';
import { PARTS, CUBO } from '../../toolbox/look.js';
import { color } from '../../games/assets/palette.js';
import { reduced } from '../../toolbox/reduced.js';
import { account } from '../../services/account.js';

/* how long the way in and out take (s): the card and Cubo move in MOVE; the groups and things come in after IN_ITEMS */
export const MOVE = 0.6, TOTAL = 1.0;
const NAMES = { sky: 'blue' };
const TICK = '<span class="cltick" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';

/* the closet's hats (0175): all fourteen, and the space antennae of the first outfit pack, every family's from the start (gifts or not), all drawn for every Cubo: 2D, 3D and Ninja Course (0172).
   The server keeps the same list (server/src/gifts.js CLOSET_HATS): it lets a child wear these without the gift. */
export const CLOSET_HATS = ['party-hat', 'pirate-hat', 'wizard-hat', 'propeller-cap', 'dino-hood', 'sun-hat', 'leaf-crown', 'beanie', 'cowboy-hat', 'chef-hat', 'bunny-ears', 'viking-helmet', 'top-hat', 'headphones', 'antenna-boppers'];
const HAT_NAMES = { 'party-hat': 'party hat', 'pirate-hat': 'pirate hat', 'wizard-hat': 'wizard hat', 'propeller-cap': 'propeller cap', 'dino-hood': 'dino hood', 'sun-hat': 'sun hat',
  'leaf-crown': 'leaf crown', 'beanie': 'beanie', 'cowboy-hat': 'cowboy hat', 'chef-hat': 'chef hat', 'bunny-ears': 'bunny ears', 'viking-helmet': 'viking helmet', 'top-hat': 'top hat', 'headphones': 'headphones', 'antenna-boppers': 'space antennae' };

/* the closet's groups, in the order of the list: each has its things. Colour (0173), Hats (0175), then Outfits (the first outfit pack: a whole look in one pick,
   ui/closet/outfits.js); the first tile of Hats takes it off. Outfits starts with the mix-and-match mirror (0183, ui/closet/mirror.js: a spinner for each spot, the outfits, a dice),
   then no outfit and the outfits themselves. */
export const GROUPS = [
  { id: 'colour', name: 'Color', items: () => PARTS.colour.map(name => ({ id: name, kind: 'colour', label: NAMES[name] || name })) },
  { id: 'hat', name: 'Hats', items: () => [{ id: 'none', kind: 'hat', label: 'no hat' }, ...CLOSET_HATS.map(id => ({ id, kind: 'hat', label: HAT_NAMES[id] || id }))] },
  { id: 'outfit', name: 'Outfits', items: () => [{ id: 'mirror', kind: 'mirror', label: 'mix and match' }, { id: 'none', kind: 'outfit', label: 'no outfit' }, ...OUTFITS.map(o => ({ id: o.id, kind: 'outfit', label: o.name }))] }
];
/* an item drawn into its tile's canvas (a hat; 'none' is an empty circle with a line through it) */
function drawItem(cv, it, colour = 'sky'){
  /* (its size on the page, not on the screen: the card may still be growing out of the bento box; twice as fine, as an icon may be drawn larger than its box) */
  const w = Math.max(2, (cv.offsetWidth || 0) * 2), hh = Math.max(2, (cv.offsetHeight || 0) * 2);
  if (cv.width !== w || cv.height !== hh){ cv.width = w; cv.height = hh; }
  const c = cv.getContext && cv.getContext('2d'); if (!c) return;
  c.clearRect(0, 0, w, hh);
  if (it.kind === 'mirror'){
    /* the mirror's tile: a little wooden mirror with Cubo in it, in what he wears */
    const wearing = it.wear || {};
    drawMirror(c, w, hh, (c, { mx, my, ry }) => body(c, mx, my + ry * 0.92, ry * 1.62 / (1.06 + hatHeight(wearing)), { ...CUBO, colour, wear: { ...wearing } }, 0, 'stand', { still: true }));
  } else if (it.kind === 'outfit' && it.id !== 'none'){
    /* a small Cubo in the child's colour, dressed in the outfit, as big as the tile lets him be (a hat stands up over him, so he is drawn smaller to leave it room) */
    const o = outfitOf(it.id), S = hh * 0.86 / (1.06 + hatHeight(o && o.wear));
    try { body(c, w / 2, hh * 0.95, S, { ...CUBO, colour, wear: { ...o.wear } }, 0, 'stand', { still: true }); } catch { /* (nothing to draw) */ }
  } else if (it.id === 'none'){
    const R = Math.min(w, hh) * 0.3;
    c.lineWidth = R * 0.22; c.lineCap = 'round'; c.strokeStyle = color('shade.ink'); c.globalAlpha = 0.45;
    c.beginPath(); c.arc(w / 2, hh / 2, R, 0, Math.PI * 2); c.moveTo(w / 2 - R * 0.7, hh / 2 + R * 0.7); c.lineTo(w / 2 + R * 0.7, hh / 2 - R * 0.7); c.stroke();
    c.globalAlpha = 1;
  } else { try { icon(c, it.id, w / 2, hh / 2, Math.min(w, hh) * 0.84); } catch { /* (nothing to draw) */ } }
}

/* a rect as plain numbers */
const box = (el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };

export function openCloset({ profile = null, home = null, cuboEl = null, boxRect = null, onClosed = () => {} } = {}){
  const still = reduced();
  const s = screen('dim closet'); s.style.zIndex = 6;
  let colour = profile && profile.id ? colourOf(profile.id) : PARTS.colour[0], litColour = null, group = GROUPS[0], closed = false, timer = 0;
  /* the hat he wears (null: none) and the one lit (undefined: no hat tile is lit; 'none': lit, no hat) */
  let hat = profile && profile.id ? wearOf(profile.id).hat || null : null, litHat;
  /* everything he wears ({ hat?, face?, neck?, back? }) and the outfit lit (undefined: no outfit tile is lit; 'none': lit, no outfit) */
  let worn = profile && profile.id ? { ...wearOf(profile.id) } : {}, litOutfit, litMirror = false, mirrorEl = null;

  const card = h('div', 'clcard');
  const rail = h('div', 'clrail'); rail.setAttribute('role', 'tablist');
  const grid = h('div', 'clgrid'); grid.setAttribute('role', 'group');
  card.append(rail, grid);
  const cubo = h('canvas', 'clcubo'); cubo.setAttribute('role', 'img'); cubo.setAttribute('aria-label', 'Cubo');
  const back = onPick(button('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Home</span>', 'close clback'), () => close());
  const done = onPick(button(`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Done</span>`, 'cldone'), () => close());
  s.append(card, cubo, back, done);
  for (const b of [back, done]) b.addEventListener('remotefocus', () => unlight());
  /* the child's name under him, as on Home. With more than one profile it is a button (the owner, 2026-12-15: switching lives here, not on Home):
     Left from the card lights it, Up and Down (or its arrows, or OK) go through the family, and Done goes home as the one now playing. */
  const family = () => ((account.state && account.state.profiles) || []).filter(p => p && p.id);
  let who = null, whoName = null;
  if (profile && profile.name){
    if (family().length > 1 && profile.id){
      who = button('', 'clwho'); whoName = h('span', 'clwhoname');
      const up = h('span', 'clarrow up'), down = h('span', 'clarrow down');
      up.setAttribute('aria-hidden', 'true'); down.setAttribute('aria-hidden', 'true');
      (who.querySelector('.lbl') || who).append(up, whoName, down);
      onPick(who, () => switchTo(1));
      who.addEventListener('remotefocus', () => unlight());   /* (one light at a time: the colour tile lets go) */
      up.addEventListener('click', (e) => { e.stopPropagation(); switchTo(-1); });
      down.addEventListener('click', (e) => { e.stopPropagation(); switchTo(1); });
    } else who = whoName = h('div', 'clname');
    whoName.textContent = profile.name;
    if (who !== whoName) who.setAttribute('aria-label', `${profile.name}: Up or Down for another player`);
    s.appendChild(who);
  }

  /* Cubo: waving, stop-motion as on Home (8 drawings a second), in the lit colour */
  const t0 = performance.now();
  let tick = 0;
  const shown = () => litColour || colour;
  const shownHat = () => (litHat === undefined ? (litOutfit === undefined ? hat : shownWear().hat || null) : litHat === 'none' ? null : litHat);
  /* what he shows he wears: what he wears, with the lit hat on, or the lit outfit instead of it all */
  const shownWear = () => {
    if (litOutfit !== undefined){ const o = outfitOf(litOutfit); return o ? { ...o.wear } : {}; }
    const w = { ...worn };
    if (litHat !== undefined){ if (litHat === 'none') delete w.hat; else w.hat = litHat; }
    return w;
  };
  const drawCubo = () => {
    if (!cubo.isConnected){ clearInterval(tick); return; }
    const r = cubo.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.max(2, Math.round(r.width * dpr)), hh = Math.max(2, Math.round(r.height * dpr));
    if (cubo.width !== w || cubo.height !== hh){ cubo.width = w; cubo.height = hh; }
    const c = cubo.getContext && cubo.getContext('2d'); if (!c) return;
    c.clearRect(0, 0, w, hh);
    try { cuboFigure(c, w / 2, hh * 0.95, Math.min(w, hh) * 0.86, 'wave', still ? 0 : (performance.now() - t0) / 1000, null, { colour: shown(), wear: shownWear() }); } catch { /* (nothing to draw) */ }
  };

  /* the list of groups */
  const tabs = GROUPS.map((g, i) => {
    const el = button(`<span class="clticon clticon-${g.id}" aria-hidden="true"></span><span>${g.name}</span>`, 'cltab');
    el.setAttribute('role', 'tab'); el.style.setProperty('--i', i);
    /* the Hats tab shows a party hat, the Outfits tab a little Cubo dressed as a pirate */
    const ic = el.querySelector && el.querySelector('.clticon-hat, .clticon-outfit');
    if (ic){ const cv = h('canvas', `clticon clticon-${g.id}`); cv.setAttribute('aria-hidden', 'true'); ic.replaceWith(cv); requestAnimationFrame(() => drawItem(cv, g.id === 'hat' ? { id: 'party-hat' } : { id: 'pirate', kind: 'outfit' }, colour)); }
    onPick(el, () => showGroup(g));
    el.addEventListener('remotefocus', () => { unlight(); showGroup(g, { quiet: true }); });
    rail.appendChild(el);
    return { el, g };
  });
  /* the grid: the group's things */
  let tiles = [];
  function showGroup(g, { quiet = false } = {}){
    tabs.forEach(t => { t.el.classList.toggle('on', t.g === g); t.el.setAttribute('aria-selected', String(t.g === g)); });
    if (group === g && tiles.length) return;
    group = g; grid.textContent = '';
    tiles = g.items().map((it, i) => {
      const el = button(it.kind === 'colour' ? `<span class="clsw" aria-hidden="true"></span>${TICK}` : TICK, 'cltile');
      el.setAttribute('aria-label', it.label); el.style.setProperty('--i', i);
      if (it.kind === 'colour'){ el.style.setProperty('--sw', color('fav.' + it.id)); el.style.setProperty('--swd', color('fav.' + it.id, 'shade')); }
      else { el.classList.add('clitem'); if (it.kind === 'outfit') el.classList.add('cloutfit'); if (it.kind === 'mirror'){ el.classList.add('clmirror'); it.wear = worn; } const cv = h('canvas', 'clicon'); cv.setAttribute('aria-hidden', 'true'); (el.querySelector('.lbl') || el).appendChild(cv); requestAnimationFrame(() => drawItem(cv, it, colour)); }
      onPick(el, () => pick(it));
      el.addEventListener('remotefocus', () => light(it));
      el.addEventListener('mouseenter', () => light(it, { quiet: true }));
      el.addEventListener('mouseleave', () => { if (litId(it) === it.id) unlight(); });
      grid.appendChild(el);
      return { el, it };
    });
    mark();
    if (!quiet) sfx.nav && sfx.nav();
  }
  /* how many things a row of the grid holds (its CSS columns; 5) */
  const cols = () => { const t = typeof getComputedStyle === 'function' ? String(getComputedStyle(grid).gridTemplateColumns || '') : ''; const n = t && t !== 'none' ? t.trim().split(/\s+/).length : 0; return n > 0 ? n : 5; };
  /* the remote's light leaving the grid (a tab, Home, Done): the lit thing lets go, so only one thing on the page is ever lit */
  const unlight = () => { if (litColour || litHat !== undefined || litOutfit !== undefined || litMirror){ litColour = null; litHat = undefined; litOutfit = undefined; litMirror = false; mark(); drawCubo(); } };
  /* the outfit tile that is ticked: the outfit he is dressed in exactly, 'none' when he wears nothing at all (a hat picked after an outfit unticks it) */
  const wornOutfit = () => { const o = wearingOutfit(worn); return o ? o.id : Object.keys(worn).length ? null : 'none'; };
  const wornId = (it) => (it.kind === 'colour' ? colour : it.kind === 'outfit' ? wornOutfit() : it.kind === 'mirror' ? null : hat || 'none');
  const litId = (it) => (it.kind === 'colour' ? litColour : it.kind === 'outfit' ? litOutfit : it.kind === 'mirror' ? (litMirror ? 'mirror' : null) : litHat);
  const mark = () => tiles.forEach(t => { t.el.classList.toggle('cllit', t.it.id === litId(t.it)); t.el.classList.toggle('clworn', t.it.id === wornId(t.it)); });
  function light(it, { quiet = false } = {}){
    if (litId(it) === it.id) return;
    /* one thing lit at a time: Cubo tries it on (the rest as he wears them) */
    litColour = it.kind === 'colour' ? it.id : null; litHat = it.kind === 'hat' ? it.id : undefined; litOutfit = it.kind === 'outfit' ? it.id : undefined; litMirror = it.kind === 'mirror';
    mark(); drawCubo();
    if (!quiet) sfx.nav && sfx.nav();
  }
  function pick(it){
    if (it.kind === 'mirror'){ mirror(); return; }
    if (it.kind === 'hat'){
      hat = it.id === 'none' ? null : it.id; litHat = it.id;
      worn = { ...worn }; if (hat) worn.hat = hat; else delete worn.hat;
      mark(); drawCubo();
      sfx.pop ? sfx.pop(0.5, 0) : sfx.select && sfx.select();
      if (profile && profile.id) wear(profile.id, { ...worn });
      return;
    }
    if (it.kind === 'outfit'){
      /* the whole outfit at once: its pieces on, and nothing else (so he looks just as the tile showed him); 'none' takes everything off */
      const o = outfitOf(it.id);
      worn = o ? { ...o.wear } : {}; hat = worn.hat || null; litOutfit = it.id; mark(); drawCubo();
      sfx.pop ? sfx.pop(0.5, 0) : sfx.select && sfx.select();
      if (profile && profile.id) wear(profile.id, { ...worn });
      return;
    }
    if (it.kind !== 'colour') return;
    colour = it.id; litColour = it.id; mark(); drawCubo();
    sfx.pop ? sfx.pop(0.5, 0) : sfx.select && sfx.select();
    if (profile && profile.id){ const id = profile.id; setColour(id, it.id).then(c => { if (c && PARTS.colour.includes(c) && !closed && profile.id === id){ colour = c; mark(); } }); }
  }
  showGroup(group, { quiet: true });
  /* the light starts on Cubo's own colour */
  light({ kind: 'colour', id: colour }, { quiet: true });
  const first = tiles.find(t => t.it.id === colour) || tiles[0];
  if (first) remote.mark(first.el);

  /* the mix-and-match mirror (0183): over the closet, which steps back; Closet (or Back) comes back here, on its tile, with what he now wears; Done goes home */
  function mirror(){
    if (closed || mirrorEl) return;
    sfx.select && sfx.select();
    s.classList.add('mirroring');
    const back = (w) => {
      mirrorEl = null; s.classList.remove('mirroring');
      worn = { ...w }; hat = worn.hat || null; litHat = undefined; litOutfit = undefined;
      const t = tiles.find(x => x.it.kind === 'mirror');
      if (t){ t.it.wear = worn; const cv = t.el.querySelector('canvas'); if (cv) drawItem(cv, t.it, colour); remote.mark(t.el); litMirror = true; }
      mark(); drawCubo();
    };
    mirrorEl = openMirror({ profile, colour, worn, hats: CLOSET_HATS, names: HAT_NAMES, onBack: back, onDone: (w) => { back(w); close(); } });
  }

  /* another player: they are the one playing now (as picking them in Who's playing? is), and the closet is theirs: their colour, their name */
  let lastCard = null;
  function switchTo(step){
    const list = family();
    if (closed || list.length < 2 || !profile) return;
    const i = Math.max(0, list.findIndex(p => p.id === profile.id)), next = list[(i + step + list.length) % list.length];
    profile = next; account.set({ current: next.id });
    colour = colourOf(next.id); worn = { ...wearOf(next.id) }; hat = worn.hat || null; litColour = null; litHat = undefined; litOutfit = undefined;
    whoName.textContent = next.name; who.setAttribute('aria-label', `${next.name}: Up or Down for another player`);
    who.classList.remove('hop'); void who.offsetWidth; who.classList.add('hop');
    cubo.classList.remove('hop'); void cubo.offsetWidth; cubo.classList.add('hop');
    mark(); drawCubo();
    sfx.nav && sfx.nav();
  }
  const keys = (e) => {
    if (closed || !s.isConnected || remote.layer() !== s) return;
    const k = e.key, cur = remote.cur;
    const go = (el) => { e.preventDefault(); e.stopImmediatePropagation(); document.body.classList.add('remote'); remote.lastKey++; remote.mark(el); sfx.nav && sfx.nav(); el.dispatchEvent(new CustomEvent('remotefocus')); };
    /* the list of groups: Up and Down go along it, Right goes into the group's things (on the one worn) */
    const ti = tabs.findIndex(t => t.el === cur);
    if (ti >= 0 && (k === 'ArrowUp' || k === 'ArrowDown')){ const to = tabs[ti + (k === 'ArrowDown' ? 1 : -1)]; if (to) go(to.el); else { e.preventDefault(); e.stopImmediatePropagation(); } return; }
    /* (in Outfits, on the mirror: the way to dress him, 0183) */
    if (ti >= 0 && k === 'ArrowRight'){ const t = tiles.find(x => x.it.kind === 'mirror') || tiles.find(x => x.it.id === wornId(x.it)) || tiles[0]; if (t) go(t.el); return; }
    /* the grid of things: Up and Down go straight up and down its columns (the remote's nearest-button picked the list's tab beside the first row,
       so Down from a hat went off the grid while the hat stayed lit: "the arrows don't register", the owner 2026-12-16); Down from a short last row's
       column lands on its last thing; Left from the first column goes to the group's own tab; Up from the top row goes to Done (not the Colour tab, which would swap the group). */
    const gi = tiles.findIndex(t => t.el === cur);
    if (gi >= 0){
      const n = cols(), row = Math.floor(gi / n), last = Math.floor((tiles.length - 1) / n);
      if (k === 'ArrowDown'){ if (row < last) go(tiles[Math.min(tiles.length - 1, gi + n)].el); else { e.preventDefault(); e.stopImmediatePropagation(); } return; }
      if (k === 'ArrowUp'){ go(row > 0 ? tiles[gi - n].el : done); return; }
      if (k === 'ArrowRight' && (gi % n === n - 1 || gi === tiles.length - 1)){ e.preventDefault(); e.stopImmediatePropagation(); return; }
      if (k === 'ArrowLeft' && gi % n === 0 ){ const t = tabs.find(x => x.g === group); if (t){ go(t.el); return; } }
    }
    if (who && who.classList.contains('clwho')){
      if (cur === who && (k === 'ArrowUp' || k === 'ArrowDown')){ e.preventDefault(); e.stopImmediatePropagation(); document.body.classList.add('remote'); remote.lastKey++; switchTo(k === 'ArrowDown' ? 1 : -1); return; }
      if (cur === who && k === 'ArrowRight'){ const back = lastCard && lastCard.isConnected ? lastCard : (tiles.find(t => t.it.id === colour) || tiles[0] || {}).el; if (back) go(back); return; }
      /* Left off the card's left side (the list, or the grid's first column with nothing further left): the name */
      if (k === 'ArrowLeft' && cur && cur.closest && cur.closest('.clcard') === card && !remote.nearest(cur, remote.buttons(s), [-1, 0])){ lastCard = cur; go(who); return; }
    }
  };
  addEventListener('keydown', keys, true);

  /* ---------- the way in ---------- */
  /* where things are at the start: the card on the bento box, Cubo on his spot on Home (the same drawing, so only a move and a scale) */
  const flip = () => {
    const out = {};
    const cr = box(card);
    if (boxRect && boxRect.w > 0) out.card = `translate(${boxRect.x - cr.x}px, ${boxRect.y - cr.y}px) scale(${boxRect.w / cr.w}, ${boxRect.h / cr.h})`;
    if (cuboEl && cuboEl.isConnected){
      const a = box(cuboEl), b = box(cubo), sa = Math.min(a.w, a.h), sb = Math.min(b.w, b.h);
      if (sa > 0 && sb > 0){
        const k = sa / sb, ax = a.x + a.w / 2, ay = a.y + a.h * 0.95, bx = b.x + b.w / 2, by = b.y + b.h * 0.95;
        out.cubo = `translate(${ax - bx}px, ${ay - by}px) scale(${k})`;
      }
    }
    return out;
  };
  const place = (f) => { card.style.transform = f.card || ''; cubo.style.transform = f.cubo || ''; };
  drawCubo();
  tick = setInterval(drawCubo, 125);
  if (home) home.classList.add('closeting');          /* (Home's tiles fade and sink back; its Cubo hides, this one takes his place) */
  if (still){
    s.classList.add('still', 'in');
  } else {
    s.classList.add('go');
    /* the start, put in place without a transition (with one, they would glide to the start first), then the move */
    card.style.transition = cubo.style.transition = 'none';
    place(flip());
    void s.offsetWidth;
    card.style.transition = cubo.style.transition = '';
    requestAnimationFrame(() => { place({}); s.classList.add('in'); });
  }

  function close(){
    if (closed) return; closed = true;
    sfx.back && sfx.back();
    clearInterval(tick); removeEventListener('keydown', keys, true);
    litColour = null; litHat = undefined; litOutfit = undefined; drawCubo();
    if (home){ home.classList.remove('closeting'); home.classList.add('unclosing'); }
    s.classList.remove('in'); s.classList.add('leaving');
    if (!still) place(flip());
    const end = () => { s.remove(); if (home) home.classList.remove('unclosing'); onClosed(colour, hat); };
    timer = setTimeout(end, still ? 220 : MOVE * 1000 + 40);
  }
  s.__closet = { get colour(){ return colour; }, get lit(){ return litColour; }, get shown(){ return shown(); }, get hat(){ return hat; }, get shownHat(){ return shownHat(); }, get worn(){ return { ...worn }; }, get shownWear(){ return shownWear(); }, get group(){ return group; }, showGroup, get tiles(){ return tiles; }, tabs, light, pick, close, get closed(){ return closed; }, mirror, get mirrorEl(){ return mirrorEl; }, get timer(){ return timer; }, get who(){ return who; }, get profile(){ return profile; }, switchTo };
  return s;
}
