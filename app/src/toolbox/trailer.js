/* A picture of a real game playing itself, silent (quietly), with pretend players: the real players in front of the TV don't reach into it. The preview (preview.js) uses the same pretend players. */
import { pose, MAX_PLAYERS, PLAYER_COLORS } from '../tracking/pose.js';
import { quietly } from '../audio/sound.js';

export const fakePlayers = () => Array.from({ length: MAX_PLAYERS }, (_, i) => ({
  id: i, color: PLAYER_COLORS[i], present: false, lostFor: 99, watching: 0, at: null, lm: null, raw: null,
  hands: { left: { x: 0.5, y: 0.5, vx: 0, vy: 0, speed: 0 }, right: { x: 0.5, y: 0.5, vx: 0, vy: 0, speed: 0 } },
  centre: { x: 0.5, y: 0.6 }, scale: 0.3
}));

/* Run fn with only the pretend players there, and no sound. */
export function sandbox(fake, fn){
  const players = pose.players, mouse = pose.mouse;
  pose.players = fake.players; pose.mouse = fake.mouse;
  try { return quietly(fn); }
  finally { pose.players = players; pose.mouse = mouse; }
}

/* ---------- a still, for a game's tile ----------
   One picture of the game itself: its own world after a few seconds, two pretend
   players reaching about. A canvas (16:10), or null if it can't (a downloaded game draws in its sandbox). */
export function still(game, w = 1152, h = 720){
  if (!game || game.sandboxed || typeof document === 'undefined') return null;
  const film = document.createElement('canvas'); film.width = 1440; film.height = 810;
  const fc = film.getContext && film.getContext('2d'); if (!fc) return null;
  try {
    const fake = { players: fakePlayers(), mouse: { active: true, x: 0.5, y: 0.5 } };
    fake.players[0].present = fake.players[1].present = true;
    const inst = sandbox(fake, () => game.create(2));
    inst.stillMode = true;      /* (a game can leave its captions out of a still: the cover has its own title) */
    /* (long enough for something to happen: a sky half painted, a pile begun) */
    for (let k = 0; k < 360; k++){
      const t = k / 30;
      fake.players.slice(0, 2).forEach((p, i) => {
        const x = 0.3 + i * 0.4 + Math.sin(t * 1.1 + i) * 0.22, y = 0.42 + Math.sin(t * 1.7 + i * 2) * 0.28;
        p.hands.right = { x: x + 0.05, y, vx: 0, vy: 0, speed: 0.5 }; p.hands.left = { x: x - 0.05, y: y + 0.05, vx: 0, vy: 0, speed: 0.4 };
        p.centre = { x, y: 0.6 };
      });
      sandbox(fake, () => inst.step(1 / 30, 1440, 810));
    }
    sandbox(fake, () => inst.draw(fc, 1440, 810));
  } catch (e){ return null; }
  const out = document.createElement('canvas'); out.width = w; out.height = h;
  const oc = out.getContext('2d');
  const sw = 810 * w / h;
  oc.drawImage(film, (1440 - sw) / 2, 0, sw, 810, 0, 0, w, h);
  return out;
}
