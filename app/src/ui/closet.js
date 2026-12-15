/* Cubo's closet (decision 0173): Home's Cubo, picked, turns the bento box into this page. Cubo stands big on the left (where he was, only bigger), and a
   frosted card on the right holds a list of groups down its side (like a closet) and the chosen group's things in a grid. Phase 1 has one group, Colour:
   the five player colours (0108). More groups (hats, glasses, shoes...) are more entries in GROUPS; the page is laid out for about fifty things.

   The lit tile is Cubo's colour live; OK picks it (a tick moves onto it) and it is saved on the child's profile at once (gifts.js setColour, as the
   wardrobe does). Done, the Home pill or the remote's Back go home. Remote, keyboard and the mouse: every tile and tab is a real button (remote.js).

   The way in (the owner's "the bento screen turns into this closet screen", 2026-12-15): Home's tiles fade and sink back, the bento's frosted box grows
   into the closet card, Cubo walks out of his corner and grows, then the groups slide in and the things pop in, one after another; the way out is the
   same backwards. With reduced motion it is a plain crossfade.

     openCloset({ profile, home, cuboEl, boxRect, onClosed })   home: Home's screen; cuboEl: Home's Cubo (his spot); boxRect: the bento's bounds
       -> the layer, with __closet for the tests */
import { screen, h } from './screens.js';
import { button, onPick } from './cursor.js';
import { remote } from './remote.js';
import { sfx } from '../audio/sound.js';
import { cuboFigure } from './avatar-art.js';
import { colourOf, setColour } from './gifts.js';
import { PARTS } from './look.js';
import { color } from '../games/assets/palette.js';
import { reduced } from './reduced.js';
import { account } from './account.js';

/* how long the way in and out take (s): the card and Cubo move in MOVE; the groups and things come in after IN_ITEMS */
export const MOVE = 0.6, TOTAL = 1.0;
const NAMES = { sky: 'blue' };
const TICK = '<span class="cltick" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';

/* the closet's groups, in the order of the list: each has its things. Phase 1: Colour only. */
export const GROUPS = [
  { id: 'colour', name: 'Colour', items: () => PARTS.colour.map(name => ({ id: name, kind: 'colour', label: NAMES[name] || name })) }
];

/* a rect as plain numbers */
const box = (el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };

export function openCloset({ profile = null, home = null, cuboEl = null, boxRect = null, onClosed = () => {} } = {}){
  const still = reduced();
  const s = screen('dim closet'); s.style.zIndex = 6;
  let colour = profile && profile.id ? colourOf(profile.id) : PARTS.colour[0], litColour = null, group = GROUPS[0], closed = false, timer = 0;

  const card = h('div', 'clcard');
  const rail = h('div', 'clrail'); rail.setAttribute('role', 'tablist');
  const grid = h('div', 'clgrid'); grid.setAttribute('role', 'group');
  card.append(rail, grid);
  const cubo = h('canvas', 'clcubo'); cubo.setAttribute('role', 'img'); cubo.setAttribute('aria-label', 'Cubo');
  const back = onPick(button('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Home</span>', 'close clback'), () => close());
  const done = onPick(button(`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Done</span>`, 'cldone'), () => close());
  s.append(card, cubo, back, done);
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
      who.addEventListener('remotefocus', () => { if (litColour){ litColour = null; mark(); drawCubo(); } });   /* (one light at a time: the colour tile lets go) */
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
  const drawCubo = () => {
    if (!cubo.isConnected){ clearInterval(tick); return; }
    const r = cubo.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.max(2, Math.round(r.width * dpr)), hh = Math.max(2, Math.round(r.height * dpr));
    if (cubo.width !== w || cubo.height !== hh){ cubo.width = w; cubo.height = hh; }
    const c = cubo.getContext && cubo.getContext('2d'); if (!c) return;
    c.clearRect(0, 0, w, hh);
    try { cuboFigure(c, w / 2, hh * 0.95, Math.min(w, hh) * 0.86, 'wave', still ? 0 : (performance.now() - t0) / 1000, null, { colour: shown() }); } catch { /* (nothing to draw) */ }
  };

  /* the list of groups */
  const tabs = GROUPS.map((g, i) => {
    const el = button(`<span class="clticon clticon-${g.id}" aria-hidden="true"></span><span>${g.name}</span>`, 'cltab');
    el.setAttribute('role', 'tab'); el.style.setProperty('--i', i);
    onPick(el, () => showGroup(g));
    el.addEventListener('remotefocus', () => showGroup(g, { quiet: true }));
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
      const el = button(`<span class="clsw" aria-hidden="true"></span>${TICK}`, 'cltile');
      el.setAttribute('aria-label', it.label); el.style.setProperty('--i', i);
      if (it.kind === 'colour'){ el.style.setProperty('--sw', color('fav.' + it.id)); el.style.setProperty('--swd', color('fav.' + it.id, 'shade')); }
      onPick(el, () => pick(it));
      el.addEventListener('remotefocus', () => light(it));
      el.addEventListener('mouseenter', () => light(it, { quiet: true }));
      el.addEventListener('mouseleave', () => { if (litColour === it.id){ litColour = null; mark(); drawCubo(); } });
      grid.appendChild(el);
      return { el, it };
    });
    mark();
    if (!quiet) sfx.nav && sfx.nav();
  }
  const mark = () => tiles.forEach(t => { t.el.classList.toggle('cllit', t.it.id === litColour); t.el.classList.toggle('clworn', t.it.kind === 'colour' && t.it.id === colour); });
  function light(it, { quiet = false } = {}){
    if (it.kind !== 'colour' || litColour === it.id) return;
    litColour = it.id; mark(); drawCubo();
    if (!quiet) sfx.nav && sfx.nav();
  }
  function pick(it){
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

  /* another player: they are the one playing now (as picking them in Who's playing? is), and the closet is theirs: their colour, their name */
  let lastCard = null;
  function switchTo(step){
    const list = family();
    if (closed || list.length < 2 || !profile) return;
    const i = Math.max(0, list.findIndex(p => p.id === profile.id)), next = list[(i + step + list.length) % list.length];
    profile = next; account.set({ current: next.id });
    colour = colourOf(next.id); litColour = null;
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
    litColour = null; drawCubo();
    if (home){ home.classList.remove('closeting'); home.classList.add('unclosing'); }
    s.classList.remove('in'); s.classList.add('leaving');
    if (!still) place(flip());
    const end = () => { s.remove(); if (home) home.classList.remove('unclosing'); onClosed(colour); };
    timer = setTimeout(end, still ? 220 : MOVE * 1000 + 40);
  }
  s.__closet = { get colour(){ return colour; }, get lit(){ return litColour; }, get shown(){ return shown(); }, get tiles(){ return tiles; }, tabs, light, pick, close, get closed(){ return closed; }, get timer(){ return timer; }, get who(){ return who; }, get profile(){ return profile; }, switchTo };
  return s;
}
