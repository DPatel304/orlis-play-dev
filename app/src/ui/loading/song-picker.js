/* The song picker (the owner, 2026-12-17: "When I select glow beats, it should bring me to a menu where I can pick different songs"; he picked look B, "one big song at a time").

   A game that lists `songs` in its metadata ([{ id, name, colour }], Glow Beats) gets this screen on the way in, once the camera is up and before How to play (main.js afterFraming).
   Play again keeps the song and skips it. One big card in the middle (the song, its colour, its name), the songs before and after peeking in small at the sides, an arrow each side and a dot
   for each song. Pointing at a card or an arrow lights it, as every button in Orlis; a WAVE at the big card plays that song; a wave at an arrow or a side card flips to it. With the mouse a click, with
   the keyboard Left, Right and Enter. Each song shown plays a few seconds of its hook (songPlayer.preview). The world behind is the game's own (its `backdrop(c, W, H, t)`, else the night), under a veil.

     songPicker({ game, songs, start, onPick })   a scene: { tick, draw, leave, flip, pick, index }  (start: the song id to open on; onPick(id) once) */
import { button, onPick as onPickEl } from '../../toolbox/cursor.js';
import { screen, h } from '../../toolbox/page.js';
import { sfx } from '../../audio/sound.js';
import { songPlayer } from '../../audio/songs.js';
import { color, alpha } from '../../games/assets/palette.js';

/* the hook starts here in a song with sections (its second section), else 8 s in */
const hookOf = (song) => (song && song.sections && song.sections[1] ? song.sections[1].t0 : 8);
const NOTE = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M40 72V22l34 -8v48" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="30" cy="74" rx="13" ry="10" fill="currentColor"/><ellipse cx="64" cy="64" rx="13" ry="10" fill="currentColor"/></svg>';
const BARS = '<span class="bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>';
const HEX = '<svg class="hex" viewBox="0 0 100 100" aria-hidden="true"><polygon points="50,3 91,26.5 91,73.5 50,97 9,73.5 9,26.5"/></svg>';

export function songPicker({ game, songs, start, onPick, songOf = () => null }){
  const list = songs.slice();
  let at = Math.max(0, list.findIndex(s => s.id === start)), done = false, t = 0;
  const s = screen('songpick');
  const title = h('h1', 'sptitle', 'Pick a song');
  const row = h('div', 'sprow');
  const prev = onPickEl(button('<span class="arrow">‹</span>', 'sparrow left'), () => flip(-1));
  const next = onPickEl(button('<span class="arrow">›</span>', 'sparrow right'), () => flip(1));
  prev.setAttribute('aria-label', 'Last song'); next.setAttribute('aria-label', 'Next song');
  const side = (d) => onPickEl(button('', 'spcard side'), () => flip(d));
  const left = side(-1), right = side(1);
  const big = onPickEl(button('', 'spcard big'), () => pick());
  const dots = h('div', 'spdots');
  row.append(prev, left, big, right, next);
  s.append(title, row, dots);

  function fill(el, song, main){
    el.style.setProperty('--song', color(song.colour));
    el.querySelector('.lbl').innerHTML = `<span class="sphex">${HEX}<span class="spic">${main ? BARS : NOTE}</span></span><span class="spname"></span>${main ? '<span class="spgo">Wave to play</span>' : ''}`;
    el.querySelector('.spname').textContent = song.name;
  }
  function show(){
    const n = list.length, get = (d) => list[(at + d + n) % n];
    fill(big, get(0), true); fill(left, get(-1), false); fill(right, get(1), false);
    big.setAttribute('aria-label', `Play ${get(0).name}`);
    dots.replaceChildren(...list.map((song, i) => { const d = h('i', i === at ? 'on' : ''); if (i === at) d.style.setProperty('--song', color(song.colour)); return d; }));
    songPlayer.preview(get(0).id, hookOf(songOf(get(0).id)));
  }
  function flip(d){
    if (done || list.length < 2) return;
    at = (at + d + list.length) % list.length;
    sfx.select?.(); show();
    big.classList.remove('flip'); void big.offsetWidth; big.classList.add('flip');
  }
  function pick(){
    if (done) return;
    done = true; songPlayer.stopPreview(); sfx.gold?.();
    onPick(list[at].id);
  }
  /* (first, and only here: the remote's own focus moving would flip a second time, and its Enter would press a side card) */
  const keys = (e) => {
    if (done) return;
    const k = e.key, act = k === 'ArrowLeft' ? () => flip(-1) : k === 'ArrowRight' ? () => flip(1) : ['Enter', ' ', 'NumpadEnter', 'Select', 'Accept'].includes(k) ? pick : null;
    if (!act) return;
    e.preventDefault(); e.stopImmediatePropagation(); act();
  };
  addEventListener('keydown', keys, true);
  show();

  return {
    get index(){ return at; },
    get song(){ return list[at].id; },
    flip, pick,
    tick(dt){ t += dt; },
    draw(c, W, H){
      if (game && typeof game.backdrop === 'function'){ try { game.backdrop(c, W, H, t); } catch (e) { c.fillStyle = color('night.sky'); c.fillRect(0, 0, W, H); } }
      else { c.fillStyle = color('night.sky'); c.fillRect(0, 0, W, H); }
      c.fillStyle = alpha('night.shade', 0.42); c.fillRect(0, 0, W, H);       /* (a veil: the cards read over the party) */
    },
    leave(){ removeEventListener('keydown', keys, true); songPlayer.stopPreview(); s.remove(); }
  };
}
