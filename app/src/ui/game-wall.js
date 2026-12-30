/* The wall: one group of games (or all of them, A to Z) as a grid, PER_LINE across. Only the lines near the screen are on the page, so 500 games cost the same as 30.
   Holding Up or Down goes faster the longer it is held; A to Z shows the letter it is passing. */
import { button, onPick } from './cursor.js';
import { screen, h, clearUI } from './screens.js';
import { sfx, ambience } from '../audio/sound.js';
import { remote } from './remote.js';
import { launch } from './launch.js';
import { getFirst } from './one-list.js';
import { toast } from './toast.js';
import { squareOf, makeSquare } from './squares.js';
import { iconOf } from './menu.js';
import { icon } from './brand.js';
import { color } from '../games/assets/palette.js';
import { calmerMotion } from './motion.js';
import { homeTheme } from './home-theme.js';
import { softSeason } from './home-season.js';
import { remember, hooks as homeHooks } from './home.js';

export const PER_LINE = 6;
const LAUNCH = 0.2, AROUND = 3, KEEP = 9, STEP = 28.2;      /* AROUND: lines made above and below the lit one; KEEP: lines away at which one is dropped (the slide may still be passing it); STEP: a line's height (units; clean-home.css .wall) */
const WAY = { ArrowUp: -1, ArrowDown: 1 }, SIDE = { ArrowLeft: -1, ArrowRight: 1 }, BACK = ['Escape', 'Backspace', 'BrowserBack', 'GoBack', 'Back'];
/* lines a press moves, after `held` repeats of the key */
export const stride = (held) => (held < 5 ? 1 : held < 12 ? 2 : 4);

/* groups: [{ key, title, games, letters }]; key: the one shown; chips: the groups as buttons along the top; at: a game's id to start on */
export function gameWall({ groups, key, chips = false, at = null, onPlay, onBack = () => {} }){
  clearUI();
  const s = screen('wall' + (chips ? ' chips' : '') + (calmerMotion() ? ' calm' : '')), ground = h('div', 'wbg'), view = h('div', 'wview'), grid = h('div', 'wgrid'), title = h('div', 'wtitle'), bar = h('div', 'wchips'), letter = h('div', 'wletter');
  const soft = softSeason(homeTheme()); if (soft) ground.style.backgroundImage = `url(${soft})`;
  view.appendChild(grid); s.append(ground, view, title, bar, letter);
  let group, tiles, pos = 0, chip = -1, held = 0, going = null, getting = false, letterT = null;

  const makeTile = (i) => {
    const g = group.games[i], el = button('', 'htile game sq'), ic = iconOf(g), name = h('span', 'hname');
    el.setAttribute('aria-label', `Play ${g.name}`); name.textContent = g.name; el.querySelector('.lbl').replaceWith(name);
    el.classList.toggle('hlong', g.name.length > 15);
    el.style.setProperty('--c1', ic.cols[0]); el.style.setProperty('--c2', ic.cols[1] || ic.cols[0]);
    const e = squareOf(g) || makeSquare(g); if (e && e.cover){ el.style.backgroundImage = `url(${e.cover})`; el.classList.add('covered'); }
    el.style.gridArea = `${Math.floor(i / PER_LINE) + 1} / ${i % PER_LINE + 1}`;
    onPick(el, () => activate(i)); el.addEventListener('mousemove', () => { if (i !== pos || chip >= 0) focus(i, false); });
    return el;
  };
  /* the lines near the lit one are on the page, the others are not */
  function windowed(){
    const line = Math.floor(pos / PER_LINE), a = Math.max(0, line - AROUND) * PER_LINE, b = Math.min(group.games.length, (line + AROUND + 1) * PER_LINE);
    for (const [i, el] of tiles) if (Math.abs(Math.floor(i / PER_LINE) - line) > KEEP){ el.remove(); tiles.delete(i); }
    for (let i = a; i < b; i++) if (!tiles.has(i)){ const el = makeTile(i); tiles.set(i, el); grid.appendChild(el); }
  }
  function focus(i, scroll = true){
    tiles.get(pos)?.classList.remove('on'); pos = i; chip = -1; windowed();
    const el = tiles.get(pos); el.classList.add('on'); remote.mark(el);
    if (scroll) grid.style.transform = `translateY(calc(var(--u)*${-STEP * Math.max(0, Math.floor(pos / PER_LINE) - 1)}))`;
  }
  function show(k){
    group = groups.find(x => x.key === k) || groups[0]; tiles = new Map(); grid.textContent = ''; pos = 0;
    grid.style.setProperty('--lines', Math.ceil(group.games.length / PER_LINE));
    title.textContent = chips ? 'All games' : group.title;
    [...bar.children].forEach((b, n) => b.classList.toggle('now', groups[n] === group));
  }
  const toChip = (n) => { chip = n; tiles.get(pos)?.classList.remove('on'); remote.mark(bar.children[n]); if (groups[n] !== group){ show(groups[n].key); windowed(); } };
  if (chips) for (const x of groups){ const b = button(x.title, 'agchip'); onPick(b, () => { toChip(groups.indexOf(x)); focus(0); }); bar.appendChild(b); }
  function passing(){
    if (!group.letters || held < 3) return;
    letter.textContent = group.games[pos].name[0].toUpperCase(); letter.classList.add('on');
    clearTimeout(letterT); letterT = setTimeout(() => letter.classList.remove('on'), 500);
  }

  async function activate(i){
    if (going || getting) return;
    let g = group.games[i]; focus(i, false); sfx.select();
    if (g.discover){
      getting = true;
      try { g = await getFirst(g, tiles.get(i)); } catch (e){ toast(e.message || 'That didn’t download. Try again.', { bad: true }); return; } finally { getting = false; }
      if (!s.isConnected || !g) return;
    }
    going = { t: 0, g }; remember(g.id, !!g.made); homeHooks.pick(g.id); launch.begin({ g, from: tiles.get(i) });
  }
  const keys = (e) => {
    if (!s.isConnected || going || document.querySelector('.dim:not(.lost)')) return;
    const back = BACK.includes(e.key), dy = WAY[e.key] || 0, dx = SIDE[e.key] || 0;
    if (!back && !dy && !dx) return;
    e.preventDefault(); e.stopImmediatePropagation(); document.body.classList.add('remote');
    held = e.repeat ? held + 1 : 0;
    if (back) { sfx.back?.(); onBack(); return; }
    const n = group.games.length, line = Math.floor(pos / PER_LINE), last = Math.floor((n - 1) / PER_LINE);
    if (chip >= 0){
      if (dx && bar.children[chip + dx]){ toChip(chip + dx); sfx.nav(); } else if (dy > 0){ focus(0); sfx.nav(); } else if (dy < 0 && !e.repeat){ sfx.back?.(); onBack(); }
      return;
    }
    if (dy < 0 && line === 0){ if (e.repeat) return; if (chips){ toChip(groups.indexOf(group)); sfx.nav(); } else { sfx.back?.(); onBack(); } return; }
    const to = dx ? pos + dx : Math.min(n - 1, Math.max(0, Math.min(last, line + dy * stride(held))) * PER_LINE + pos % PER_LINE);
    if (to < 0 || to >= n || to === pos) return;
    s.classList.toggle('fast', held >= 5); focus(to); passing(); if (held % 3 === 0) sfx.nav();
  };
  addEventListener('keydown', keys, true);
  show(key); focus(Math.max(0, group.games.findIndex(g => g.id === at))); ambience.start();
  return {
    leave(){ clearTimeout(letterT); removeEventListener('keydown', keys, true); },
    focus, show, get pos(){ return pos; }, tiles: () => tiles,
    tileOf: (id) => [...tiles].find(([i]) => group.games[i].id === id)?.[1] || null,
    tick(dt){ if (going && (going.t += dt) >= LAUNCH){ ambience.stop(); const g = going.g; going = null; onPlay(g); } },
    draw(){}
  };
}
