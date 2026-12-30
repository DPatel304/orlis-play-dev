/* Shared bits every game leans on: score storage, timers, and the little
   flourishes that make a hit feel like a hit. */

import { color as palColor, alpha as palAlpha } from './assets/palette.js';

const KEY = (id, n) => `orlis_best_${id}_${n}p`;

export const scores = {
  best(id, n){ try { return +(localStorage.getItem(KEY(id, n)) || 0); } catch (e){ return 0; } },
  record(id, n, value){
    const prev = this.best(id, n);
    if (value > prev){ try { localStorage.setItem(KEY(id, n), String(value)); } catch (e){} return true; }
    return false;
  },
  reset(){
    try {
      Object.keys(localStorage).filter(k => k.startsWith('orlis_best_'))
        .forEach(k => localStorage.removeItem(k));
    } catch (e){}
  }
};

/* Particles, score pops and screen shake. Juice is the difference between a
   tech demo and something a four-year-old shrieks at, so it lives in the
   shared layer rather than being reinvented per game. */
/* While the pause card is up the game's own state stays as it is, but its bursts, sparks and "+1" pop-ups (frozen mid-air) are not
   drawn: main.js sets hidden each frame, and every effects layer (Juice here, Bursts and the sparks in ui/) checks it. */
export const fxState = { hidden: false, hidePlayers: false, noHands: false };
/* noHands (0110): the game being played says `noHands: true` (a whole-body game: nothing is touched) and the shell sets this each frame; toolbox/avatars.js then draws no hand orbs
   (drawMitts). The shell's own cursor (the pause card, the menus) is not affected: a child still points at Resume. */
/* hidePlayers (0088): the results stage is up and the live game is only its blurred backdrop - the children stand on the stands, so the game draws no player
   (no hand orbs or bodies from toolbox/avatars.js, which honours this; a game that draws a figure of its own, like Rocket Race's rockets, honours it too, or says so
   with the optional hook `resultsView(on)` the shell calls). */

/* The scoring pop-up (0092): one look for every game. */
export const POP_FONT = 'Outfit, ui-rounded, "Segoe UI", system-ui, sans-serif';
export const POP = { life: 0.9, max: 24, speed: 330, size: 0.056, grow: 0.16, levelBoost: 0.28, top: 0.13 };
/* top: a pop-up never goes above this share of H (with half its size to spare), the bottom of the top row's chips: it rises from where the
   point was scored and fades there, so with four playing the pops no longer stack up between the chips (0088; the owner, 2026-12-14) */
/* "+9 x3", 9, "+3  x2" -> "+9", "+9", "+3": the number gained, never maths (a number of points is all a 3-year-old can be asked to read) */
export function popText(v){
  if (typeof v === 'number') return '+' + Math.round(v);
  const t = String(v == null ? '' : v), m = /^\s*\+?\s*(\d+)/.exec(t);
  return m ? '+' + m[1] : t.replace(/\s*[x\u00d7]\s*\d+/gi, '').trim();
}
/* the size and the opacity of a pop-up at its age (what drawScorePop draws; games made in Create draw through the asset library with the same numbers) */
export function popLook(H, p){
  const u = Math.min(1, Math.max(0, p.age / (p.life || POP.life))), lv = p.level || 1, e = Math.min(1, p.age / POP.grow), over = 1 + 1.7 * Math.pow(e - 1, 3) + 0.7 * Math.pow(e - 1, 2);
  return { size: H * POP.size * (p.k || 1) * (1 + POP.levelBoost * (lv - 1)) * Math.max(0.2, over), alpha: u < 0.55 ? 1 : Math.max(0, (1 - u) / 0.45) };
}
/* one pop-up, drawn at its own place: pops in over `grow` seconds with an overshoot, holds, fades over the last 45 %; level 2 and 3 are bigger and throw sparkles */
export function drawScorePop(c, H, p){
  const u = Math.min(1, Math.max(0, p.age / p.life)), lv = p.level || 1;
  const e = Math.min(1, p.age / POP.grow), over = 1 + 1.7 * Math.pow(e - 1, 3) + 0.7 * Math.pow(e - 1, 2);   /* (easeOutBack: 0 at the start, a bump past 1, then 1) */
  const size = H * POP.size * (p.k || 1) * (1 + POP.levelBoost * (lv - 1)) * Math.max(0.2, over);
  const a = u < 0.55 ? 1 : Math.max(0, (1 - u) / 0.45);
  const floor = H * POP.top + size * 0.6; if (p.y < floor) p.y = floor;      /* (under the top row's chips: it stops rising there) */
  c.save(); c.globalAlpha = a; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  if (lv > 1){ /* sparkles: a ring of little four-point stars that fly out and fade, in the player's colour */
    const n = 4 + 2 * lv, out = size * (0.9 + 1.1 * Math.min(1, p.age / 0.45)), k = size * 0.16 * (1 - Math.min(1, p.age / 0.6));
    c.fillStyle = p.color;
    for (let i = 0; i < n; i++){
      const t = i / n * 6.2832 + 0.4, sx = p.x + Math.cos(t) * out * 1.25, sy = p.y + Math.sin(t) * out * 0.8;
      c.beginPath(); for (let q = 0; q < 8; q++){ const ang = q * Math.PI / 4, r = q % 2 ? k * 0.35 : k; c.lineTo(sx + Math.cos(ang) * r, sy + Math.sin(ang) * r); } c.closePath(); c.fill();
    }
  }
  c.font = `900 ${Math.round(size)}px ${POP_FONT}`;
  c.shadowColor = palAlpha('shade.ink', 0.3); c.shadowBlur = size * 0.1; c.shadowOffsetY = size * 0.04;
  c.lineWidth = size * 0.26; c.strokeStyle = palColor('earth.snow'); c.strokeText(p.text, p.x, p.y);
  c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetY = 0;
  c.lineWidth = size * 0.13; c.strokeStyle = palColor('shade.ink'); c.strokeText(p.text, p.x, p.y);
  c.fillStyle = p.color; c.fillText(p.text, p.x, p.y);
  c.restore();
}

export class Juice {
  constructor(){ this.bits = []; this.pops = []; this.shake = 0; }
  burst(x, y, color, n = 14, power = 1){
    for (let i = 0; i < n; i++){
      const a = Math.random() * Math.PI * 2, s = (60 + Math.random() * 260) * power;
      this.bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60,
                       life: 0.5 + Math.random() * 0.5, age: 0, color,
                       r: 3 + Math.random() * 6 });
    }
  }
  /* The one scoring pop-up of every game (0092): the points actually gained, as ONE number ("+9"), in the player's colour, in the lettering's font with its cream and
     ink edge; it pops in, rises quickly and fades. A combo is told by size and sparkle (level 2, 3), never by words: a small child cannot read "x3".
       j.score(x, y, points, { color, level })    color: the player's colour (PLAYER_COLORS[who]); a team's points have none (gold)
       j.pop(x, y, text, color, level)            the same pop-up for a text a game already has: only its number is shown, never maths */
  score(x, y, points, { color = null, level = 1 } = {}){ this.pop(x, y, popText(points), color, level); }
  pop(x, y, text, color, level = 1){
    this.pops.push({ x, y, text: popText(text), color: color || palColor('ui.gold'), level: Math.max(1, Math.min(3, level | 0 || 1)), age: 0, life: POP.life });
    if (this.pops.length > POP.max) this.pops.shift();
  }
  kick(amount = 8){ this.shake = Math.max(this.shake, amount); }
  step(dt){
    this.shake *= Math.pow(0.0015, dt);
    for (const b of this.bits){ b.age += dt; b.vy += 900 * dt; b.x += b.vx * dt; b.y += b.vy * dt; }
    this.bits = this.bits.filter(b => b.age < b.life);
    for (const p of this.pops){ p.age += dt; p.y -= POP.speed * Math.pow(Math.max(0, 1 - p.age / p.life), 2) * dt; }
    this.pops = this.pops.filter(p => p.age < p.life);
  }
  draw(c, H){
    if (fxState.hidden) return;
    for (const b of this.bits){
      c.globalAlpha = Math.max(0, 1 - b.age / b.life);
      c.fillStyle = b.color;
      c.beginPath(); c.arc(b.x, b.y, b.r, 0, 6.2832); c.fill();
    }
    c.globalAlpha = 1;
    for (const p of this.pops) drawScorePop(c, H, p);
    c.globalAlpha = 1; c.textAlign = 'start'; c.textBaseline = 'alphabetic';
  }
  applyShake(c){
    if (this.shake < 0.2) return false;
    c.save();
    c.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    return true;
  }
}

export { clamp, lerp, spreadOut } from '../math.js';

/* (0298) for the loading screen's lessons: play game g on by itself with one child, perfectly, until there() */
export function skipTo(g, there){ g.players = 1; g.auto = true; for (let k = 0; k < 2400 && !g.over && !there(); k++) g.step(1 / 30, 1920, 1080); g.auto = false; }
