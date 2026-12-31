/* The wall: one group of games (or all of them, A to Z) as a grid, PER_LINE across. Only the lines near the screen are on the page, so 500 games cost the same as 30.
   Holding Up or Down goes faster the longer it is held; A to Z shows the letter it is passing. */
import { button, onPick } from '../../toolbox/cursor.js';
import { screen, h, clearUI } from '../../toolbox/page.js';
import { sfx, ambience } from '../../audio/sound.js';
import { remote } from '../../toolbox/remote.js';
import { doors } from '../../services/doors.js';
import { getFirst } from '../../services/one-list.js';
import { toast } from '../../toolbox/toast.js';
import { squareOf, makeSquare } from './squares.js';
import { dressTile } from './game-tile.js';
import { calmerMotion } from '../../toolbox/motion.js';
import { homeTheme } from '../../toolbox/home-theme.js';
import { homeButton } from '../../toolbox/brand.js';
import { loadSeason, softSeason } from '../../toolbox/home-season.js';
import { remember, hooks as homeHooks } from './home.js';

export const PER_LINE = 6;
const LAUNCH = 0.2, AROUND = 3, KEEP = 9, STEP = 28.2;      /* AROUND: lines made above and below the lit one; KEEP: lines away at which one is dropped (the slide may still be passing it); STEP: a line's height (units; ui/menu/home.css .wall) */
const WAY = { ArrowUp: -1, ArrowDown: 1 }, SIDE = { ArrowLeft: -1, ArrowRight: 1 }, PAGE = { PageUp: -1, PageDown: 1 }, BACK = ['Escape', 'Backspace', 'BrowserBack', 'GoBack', 'Back'];
/* (PAGE: a controller's L and R, four lines at once)  Lines a press moves, after `held` repeats of the key */
export const stride = (held) => (held < 5 ? 1 : held < 12 ? 2 : 4);

/* groups: [{ key, title, games, letters }] (home-model.js allGroups); key: the one shown */
export function gameWall({ groups, key, onPlay, onBack = () => {} }){
  clearUI();
  const s = screen('wall' + (calmerMotion() ? ' calm' : '')), ground = h('div', 'wbg'), view = h('div', 'wview'), grid = h('div', 'wgrid'), title = h('div', 'wtitle'), back = homeButton(() => going || onBack()), letter = h('div', 'wletter');
  const season = homeTheme(), land = () => { const soft = softSeason(season); if (soft) ground.style.backgroundImage = `url(${soft})`; return soft; };
  if (!land() && season) loadSeason(season).then(land);      /* (opened before its pictures were there) */
  view.appendChild(grid); s.append(ground, view, title, back, letter);
  const group = groups.find(x => x.key === key) || groups.at(-1), tiles = new Map(), n = group.games.length, last = Math.floor((n - 1) / PER_LINE);
  title.textContent = group.title; grid.style.setProperty('--lines', last + 1);
  let pos = 0, held = 0, going = null, getting = false, letterT = null;

  const makeTile = (i) => {
    const g = group.games[i], el = button('', 'htile game sq');
    el.setAttribute('aria-label', `Play ${g.name}`); el.querySelector('.lbl').replaceWith(h('span', 'hname'));
    dressTile(el, { kind: 'game', g, made: !!g.made }, () => going || getting);
    const e = squareOf(g) || makeSquare(g); if (e && e.cover){ el.style.backgroundImage = `url(${e.cover})`; el.classList.add('covered'); }
    el.style.gridArea = `${Math.floor(i / PER_LINE) + 1} / ${i % PER_LINE + 1}`;
    onPick(el, () => activate(i)); el.addEventListener('mousemove', () => { if (i !== pos) focus(i, false); });
    return el;
  };
  /* the lines near the lit one are on the page, the others are not */
  function windowed(){
    const line = Math.floor(pos / PER_LINE), a = Math.max(0, line - AROUND) * PER_LINE, b = Math.min(n, (line + AROUND + 1) * PER_LINE);
    for (const [i, el] of tiles) if (Math.abs(Math.floor(i / PER_LINE) - line) > KEEP){ el.remove(); tiles.delete(i); }
    for (let i = a; i < b; i++) if (!tiles.has(i)){ const el = makeTile(i); tiles.set(i, el); grid.appendChild(el); }
  }
  function focus(i, scroll = true){
    tiles.get(pos)?.classList.remove('on'); pos = i; windowed();
    const el = tiles.get(pos); el.classList.add('on'); remote.mark(el);
    if (scroll) grid.style.transform = `translateY(calc(var(--u)*${-STEP * Math.max(0, Math.floor(pos / PER_LINE) - 1)}))`;
  }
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
    going = { t: 0, g }; remember(g.id, !!g.made); homeHooks.pick(g.id); doors.into({ g, from: tiles.get(i) });
  }
  /* up or down d lines, in the same column (the last line may be shorter) */
  const lines = (d) => Math.min(n - 1, Math.max(0, Math.min(last, Math.floor(pos / PER_LINE) + d)) * PER_LINE + pos % PER_LINE);
  const keys = (e) => {
    if (!s.isConnected || going || document.querySelector('.dim:not(.lost)')) return;
    const back = BACK.includes(e.key), page = PAGE[e.key] || 0, dy = WAY[e.key] || 0, dx = SIDE[e.key] || 0;
    if (!back && !page && !dy && !dx) return;
    e.preventDefault(); e.stopImmediatePropagation(); document.body.classList.add('remote');
    held = e.repeat ? held + 1 : 0;
    if (back) { sfx.back?.(); onBack(); return; }
    if (dy < 0 && pos < PER_LINE){ if (!e.repeat){ sfx.back?.(); onBack(); } return; }
    const to = dx ? pos + dx : lines(page * 4 || dy * stride(held));
    if (to < 0 || to >= n || to === pos) return;
    s.classList.toggle('fast', held >= 5); focus(to); passing(); if (held % 3 === 0) sfx.nav();
  };
  addEventListener('keydown', keys, true);
  view.addEventListener('wheel', (e) => { const to = lines(Math.sign(e.deltaY)); if (!going && to !== pos) focus(to); }, { passive: true });
  focus(0); ambience.start();
  return {
    leave(){ clearTimeout(letterT); removeEventListener('keydown', keys, true); },
    focus, group, get pos(){ return pos; }, tiles: () => tiles,
    tileOf: (id) => [...tiles].find(([i]) => group.games[i].id === id)?.[1] || null,
    tick(dt){ if (going && (going.t += dt) >= LAUNCH){ ambience.stop(); const g = going.g; going = null; onPlay(g); } },
    draw(){}
  };
}
