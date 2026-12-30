import { cubo } from '../../toolbox/cubo.js';
import { h, orlisWord } from '../../toolbox/page.js';
import { bigButton, card } from '../../toolbox/game-card.js';

/* ---------- pause ---------- */
/* A card on the left, the paused game visible beside it: "Paused", the game's name, the time left, "Who's who?" (main.js puts it in the
   .pwho slot), and the big Keep playing and Home buttons with the hand ring. Cubo holds still on the right.
   left: seconds left in the round (none for an endless game). */
export function pauseOverlay(game, left, onResume, onQuit, back = 'Home'){
  const line = left == null || !isFinite(left) ? '' : `${Math.floor(left / 60)}:${String(Math.max(0, Math.floor(left % 60))).padStart(2, '0')} left`;
  return pauseCard('Paused', game, line, onResume, onQuit, back);
}

/* "Still there?": the pause card's look, for a game that nobody has moved in for a minute. The game waits (main.js); the card goes
   by itself when someone steps in or moves, and Keep playing / Home are there for a hand or the remote. */
export function stillOverlay(game, onResume, onQuit, back = 'Home'){
  return pauseCard('Still there?', game, 'Wave or step back in to carry on', onResume, onQuit, back, 'still');
}

/* The Esc menu over Home (the owner, 2026-12-15: "When I hit esc, it should bring up a menu asking to quit"; 2026-12-16: "when I press esc, it should
   show 'home' 'settings' and 'quit'"): the pause card's look, Cubo waving. Home comes first and is the one lit - on Home it just closes the card,
   so a child pressing OK by accident stays; Settings opens Settings; Quit (only in the Windows app: onQuit null hides it) closes the app.
   Back again closes the card (main.js). */
export function quitOverlay(onStay, onQuit, onSettings = null){
  const { s, c } = card('dim pause quitcard');
  const hero = h('div', 'gbcubo'); c.appendChild(hero); cubo(hero, { pose: 'wave' });
  c.appendChild(orlisWord('Menu'));
  const row = h('div', 'btnrow'), bar = h('div', 'rbar');
  const stay = bigButton('house', 'Home', 'go focus', onStay);
  row.appendChild(stay);
  if (onSettings) row.appendChild(bigButton('gear', 'Settings', 'ghost', onSettings));
  if (onQuit) row.appendChild(bigButton('close', 'Quit', 'ghost', onQuit));
  bar.appendChild(row); c.appendChild(bar);
  /* a click on the veil, outside the card, stays too */
  s.addEventListener('pointerdown', (e) => { if (e.target === s) onStay(); });
  s.__stay = stay;
  return s;
}

/* (0102) Cubo small above, the big word, the game's name and the line (the time left, or the card's own), then Keep playing (dark) and Home on the results stage's cream bar. */
function pauseCard(word, game, line, onResume, onQuit, back, extra = ''){
  const { s, c } = card('dim pause' + (extra ? ' ' + extra : ''));
  s.style.setProperty('--accent', game.accent);
  const hero = h('div', 'gbcubo'); c.appendChild(hero); cubo(hero, { pose: 'freeze' });      /* Cubo holds still */
  c.appendChild(orlisWord(word));
  const title = h('h3'); title.textContent = game.name; c.appendChild(title);
  if (line){ const p = h('p', 'gleft'); p.textContent = line; c.appendChild(p); }
  c.appendChild(h('div', 'pwho'));
  const row = h('div', 'btnrow'), bar = h('div', 'rbar');
  row.append(bigButton('play', 'Keep playing', 'go', onResume), bigButton('house', back, 'ghost', onQuit));
  bar.appendChild(row); c.appendChild(bar);
  return s;
}
