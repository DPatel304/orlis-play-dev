/* Customise Cubo, the wardrobe (decisions 0106, 0107; the look is the approved mock-up's g6, docs/gifts-mock/): opened from Cubo's face in the profile sheet. The dark Home look, picture only (the child's
   name is the one word), Cubo big in the middle wearing what is lit, a row of five colour swatches under him (0108: blue, green, yellow, pink, purple; the lit swatch is Cubo's colour live, OK picks it), and one
   row of square tiles that runs on past the edge as Home's rows do: the family's unlocked items by spot (head, eyes, neck, back), then a few wrapped boxes for what is still to come (a wrapped box, never a
   silhouette: it only says "more is coming").

   The lit tile is previewed on Cubo live; OK wears it, or takes it off if it is already worn there; one for each spot (a new hat takes the old one off). It is saved on the child's profile at once
   (services/gifts.js: here at once, on the server when it can be reached). A child does it all by themselves: remote, keyboard, controller (0101) and the mouse; no grown-up, nothing to read.

     openWardrobe({ profile, onClosed })  -> the layer
   The swatches and the tiles are real buttons, so the remote's arrows, OK and Back work as on every page (remote.js; the Back button is `.btn.close`). */
import { screen, h } from '../../toolbox/page.js';
import { fadeOutLayer } from '../../toolbox/transition.js';
import { button, onPick } from '../../toolbox/cursor.js';
import { sfx } from '../../audio/sound.js';
import { remote } from '../../toolbox/remote.js';
import { body } from '../../toolbox/avatar-art.js';
import { ACCESSORIES, icon as drawIcon } from '../../toolbox/accessories.js';
import { present, nightBackdrop, PAPERS } from '../../toolbox/gift-art.js';
import { wardrobe, wear as saveWear, wearOf, colourOf, setColour } from '../../services/gifts.js';
import { toggled, SPOTS, normWear } from '../../services/gift-rules.js';
import { normalizeLook, PARTS } from '../../toolbox/look.js';
import { color } from '../../games/assets/palette.js';
import { reduced } from '../../toolbox/reduced.js';
import { FLAGS } from '../../flags.js';

/* the owned items, by spot (head, eyes, neck, back), each spot in the library's order */
export function tilesOf(owned){
  const have = new Set(owned);
  return SPOTS.flatMap(sp => ACCESSORIES.filter(a => a.slot === sp && have.has(a.id)).map(a => a.id));
}
/* how many wrapped boxes follow the items: what is still to come, at most three (a family with everything has none) */
export const comingCount = (owned) => Math.min(3, Math.max(0, ACCESSORIES.length - new Set(owned).size));

/* a small canvas drawn by fn(c, size) */
function pic(size, cls, fn){
  const cv = h('canvas', cls); const k = Math.min(2, (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1);
  cv.width = cv.height = Math.round(size * k); cv.setAttribute('aria-hidden', 'true');
  const c = cv.getContext && cv.getContext('2d');
  if (c){ c.scale(k, k); try { fn(c, size); } catch { /* (a tile that cannot be drawn is an empty tile) */ } }
  return cv;
}

export function openWardrobe({ profile, onClosed = () => {} } = {}){
  const s = screen('dim wardrobe'); s.style.zIndex = 6;
  const owned = FLAGS.GIFTS ? wardrobe() : [], items = FLAGS.GIFTS ? tilesOf(owned) : [], coming = FLAGS.GIFTS ? comingCount(owned) : 0;
  const base = { ...normalizeLook(profile && profile.look), top: 'none', outfit: 'plain', extra: 'none' };
  let worn = wearOf(profile && profile.id) || normWear(profile && profile.wear);
  /* Cubo's colour (0108): the saved one, and the swatch the light is on (what Cubo shows while it is on a swatch) */
  let colour = profile && profile.id ? colourOf(profile.id) : base.colour, litColour = null;
  let lit = null, justPressed = null, closed = false, raf = 0, t0 = 0;

  /* the dark Home look: the night meadow, drawn once */
  const bg = h('canvas', 'wdbg'); bg.width = 1280; bg.height = 720;
  try { const bc = bg.getContext && bg.getContext('2d'); if (bc) nightBackdrop(bc, 1280, 720, { glow: { x: 640, y: 260, r: 560 } }); } catch { /* (a plain dark page) */ }
  s.appendChild(bg);
  const name = h('div', 'wdname'); name.textContent = (profile && profile.name) || ''; s.appendChild(name);
  const cubo = h('canvas', 'wdcubo'); cubo.width = 640; cubo.height = 720; cubo.setAttribute('role', 'img'); cubo.setAttribute('aria-label', (profile && profile.name) || 'Cubo'); s.appendChild(cubo);
  const cc = cubo.getContext && cubo.getContext('2d');
  /* a small caret over the lit tile: what is on it is what Cubo wears */
  const caret = h('i', 'wdcaret');
  const row = h('div', 'wdrow'), strip = h('div', 'wdstrip'); strip.appendChild(row); s.appendChild(strip); row.appendChild(caret);
  /* the colour row: five round swatches under Cubo, picture only (a tick on the one that is his) */
  const swrow = h('div', 'wdcolours'); swrow.setAttribute('role', 'group'); s.appendChild(swrow);

  /* what Cubo wears now: the child's wear, with the lit item tried on (unless it was only just pressed, or the light is on a colour swatch) */
  const preview = () => (lit && justPressed !== lit ? { ...worn, ...Object.fromEntries([[ACCESSORIES.find(a => a.id === lit).slot, lit]]) } : worn);
  /* the colour Cubo shows: the lit swatch while the light is on the swatches, else the saved colour */
  const shownColour = () => (litColour || colour);
  const drawCubo = (time = 0) => {
    if (!cc) return;
    cc.setTransform(1, 0, 0, 1, 0, 0); cc.clearRect(0, 0, cubo.width, cubo.height);
    try { body(cc, cubo.width / 2, cubo.height * 0.95, cubo.height * 0.86, { ...base, colour: shownColour(), wear: preview() }, reduced() ? 0 : time, 'stand', { still: reduced() }); } catch { /* (nothing to draw) */ }
  };

  const tiles = [], swatches = [];
  const markColours = () => swatches.forEach(w => { w.el.classList.toggle('wdlit', w.name === litColour); w.el.classList.toggle('wdworn', w.name === colour); });
  /* the light moves onto a swatch: Cubo shows that colour, and nothing is tried on while it is there */
  function setLitColour(name, { quiet = false } = {}){
    if (litColour === name && lit === null) return;
    litColour = name; lit = null; justPressed = null;
    markColours(); mark(); drawCubo(performance.now() / 1000 - t0);
    if (!quiet) sfx.nav && sfx.nav();
  }
  function pressColour(name){
    colour = name; litColour = name; lit = null; justPressed = null;
    sfx.pop ? sfx.pop(0.5, 0) : sfx.select && sfx.select();
    markColours(); mark(); drawCubo(performance.now() / 1000 - t0);
    if (profile && profile.id) setColour(profile.id, name).then(c => { if (c && PARTS.colour.includes(c) && !closed){ colour = c; markColours(); } });
    return name;
  }
  const mark = () => tiles.forEach(t => { t.el.classList.toggle('wdlit', t.id === lit); t.el.classList.toggle('wdworn', worn[ACCESSORIES.find(a => a.id === t.id).slot] === t.id); });
  function setLit(id, { quiet = false } = {}){
    if (lit === id) return;
    lit = id; justPressed = null; litColour = null;
    markColours(); mark(); drawCubo(performance.now() / 1000 - t0);
    const t = tiles.find(x => x.id === id);
    if (t){
      /* the row slides so the lit tile is always in view, with room to see what is next */
      const view = s.clientWidth || 1920, right = t.el.offsetLeft + t.el.offsetWidth * 1.3 + (strip.offsetLeft || 0);
      row.style.transform = `translateX(${-Math.max(0, right - view)}px)`;
      caret.style.left = `${t.el.offsetLeft + t.el.offsetWidth / 2}px`;
      caret.setAttribute('data-on', '1');
    }
    if (!quiet) sfx.nav && sfx.nav();
  }
  function press(id){
    const slot = ACCESSORIES.find(a => a.id === id).slot;
    worn = toggled(worn, id);
    justPressed = id; lit = id;
    sfx.pop ? sfx.pop(0.5, 0) : sfx.select && sfx.select();
    mark(); drawCubo(performance.now() / 1000 - t0);
    saveWear(profile.id, worn).then(w => { worn = w; mark(); });
    return slot;
  }

  PARTS.colour.forEach(name => {
    const el = button('', 'wdsw'); el.setAttribute('aria-label', name === 'sky' ? 'blue' : name); el.style.setProperty('--sw', color('fav.' + name)); el.style.setProperty('--swd', color('fav.' + name, 'shade'));
    el.insertAdjacentHTML('beforeend', '<span class="wdtick" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>');
    onPick(el, () => pressColour(name));
    el.addEventListener('remotefocus', () => setLitColour(name));
    el.addEventListener('mouseenter', () => setLitColour(name, { quiet: true }));
    swrow.appendChild(el); swatches.push({ el, name });
  });
  markColours();

  items.forEach(id => {
    const el = button('', 'wdtile'); el.setAttribute('aria-label', id.replace(/-/g, ' '));
    el.querySelector('.lbl').appendChild(pic(160, 'wdpic', (c, sz) => drawIcon(c, id, sz / 2, sz / 2, sz * 0.68)));
    el.insertAdjacentHTML('beforeend', '<span class="wdtick" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>');
    onPick(el, () => press(id));
    el.addEventListener('remotefocus', () => setLit(id));
    el.addEventListener('mouseenter', () => setLit(id, { quiet: true }));
    row.appendChild(el); tiles.push({ el, id });
  });
  for (let i = 0; i < coming; i++){
    const box = h('div', 'wdtile wdbox'); box.setAttribute('aria-hidden', 'true');
    box.appendChild(pic(160, 'wdpic', (c, sz) => present(c, sz / 2, sz * 0.84, sz * 0.52, { paper: PAPERS[i % PAPERS.length], tag: false, shadow: false })));
    row.appendChild(box);
  }

  /* the way back: a small round button, top right (the remote's Back presses it) */
  const back = onPick(button('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/></svg>', 'close wdclose'), () => close());
  back.setAttribute('aria-label', 'Back'); s.appendChild(back);

  const esc = (e) => { if (e.key === 'Escape' || e.key === 'Backspace'){ e.preventDefault(); e.stopPropagation(); close(); } };
  function close(){
    if (closed) return; closed = true;
    sfx.back && sfx.back();
    if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(raf);
    removeEventListener('keydown', esc, true);
    fadeOutLayer(s); onClosed();            /* (it fades out as it faded in, 0.2 s, transition.js) */
  }
  addEventListener('keydown', esc, true);
  t0 = (typeof performance !== 'undefined' ? performance.now() : 0) / 1000;
  /* Cubo breathes (a still when motion is reduced) */
  const loop = (now) => { if (closed) return; drawCubo(now / 1000 - t0); raf = requestAnimationFrame(loop); };
  /* the light starts on something worn, else the first item; with no items yet, on Cubo's own colour */
  if (items.length) setLit(tiles.find(t => Object.values(worn).includes(t.id))?.id || items[0], { quiet: true }); else setLitColour(colour, { quiet: true });
  remote.mark(items.length ? tiles.find(t => t.id === lit).el : swatches.find(w => w.name === colour).el);
  if (typeof requestAnimationFrame === 'function' && !reduced()) raf = requestAnimationFrame(loop);
  s.__wardrobe = { get worn(){ return worn; }, get lit(){ return lit; }, get colour(){ return colour; }, get litColour(){ return litColour; }, get shown(){ return shownColour(); }, tiles, swatches, setLit, setLitColour, press, pressColour, close, preview, drawCubo };
  return s;
}
