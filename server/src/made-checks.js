/* The automatic checks on a game made in Create, before a person plays it for Discover (decisions 0238, 0239, 0249). The server has already
   built the game itself from the family's picks, so only Orlis pieces, words and sounds are in it; these make sure of it, and that it plays.

     checkMade({ name, picks, desc }) -> what is wrong with it, in plain words ([]: nothing) */
import { bankTitle, build, choices, clean, isGoodName, ROUND_SECS } from '../../app/src/create/recipe.js';
import { validate } from '../../app/src/games/play/validate.js';
import { makePlay } from '../../app/src/games/play/engine.js';

/* all a made game may show: Create's own pieces and places, and the bomb */
const PIECES = new Set(['bomb', ...choices.what.flatMap(c => c.pieces.map(p => p.id))]);
const ENV = { has: (id) => PIECES.has(id), scenes: choices.where.map(w => w.id), poses: ['reach', 'lean'], pieceNames: [...PIECES] };
/* what a round may be: the most things at once, and the longest the screen may be empty (seconds) */
export const PLAY_LIMITS = { most: 80, empty: 45 };

export function checkMade({ name, picks, desc }){
  const out = [];
  if (!isGoodName(name) || !bankTitle(name)) out.push('its title is not one Orlis offers');
  if (JSON.stringify(build(clean(picks))) !== JSON.stringify(desc)) out.push('it is not the game its picks make');
  out.push(...validate(desc, ENV));
  if (out.length) return out;
  const r = playtest(desc);
  if (r.broke) out.push(`it broke while it was played (${r.broke})`);
  else {
    if (!r.touched) out.push('nothing in it can be touched');
    if (r.most > PLAY_LIMITS.most) out.push(`too many things at once (${r.most})`);
    if (r.empty > PLAY_LIMITS.empty) out.push(`nothing happens for ${Math.round(r.empty)} seconds`);
  }
  return out;
}

/* A child and a grown-up play a whole round: each hand goes to the nearest thing. (The real engine, with nothing drawn and nothing heard; the same round every time.) */
const DT = 1 / 30, W = 1920, H = 1080, HAND_SPEED = 1.2;
export function playtest(desc){
  let seed = 7;
  const hand = (x) => ({ x, y: 0.6, vx: 0, vy: 0, speed: 0 });
  const player = (x, y, scale) => ({ present: true, centre: { x, y }, scale, hands: { left: hand(x - 0.05), right: hand(x + 0.05) } });
  const away = () => ({ present: false, hands: { left: hand(0), right: hand(0) } });
  const pose = { players: [player(0.3, 0.66, 0.3), player(0.7, 0.5, 0.55), away(), away()], mouse: { active: false } };
  const out = { touched: 0, most: 0, empty: 0, broke: null };
  try {
    const round = makePlay(desc, {
      pose, sfx: new Proxy({}, { get: () => () => { out.touched++; } }), assets: { color: () => '#ffffff' }, ui: {}, colors: ['#1', '#2', '#3', '#4'], max: 4,
      random: () => (seed = (seed * 16807) % 2147483647) / 2147483647
    }).create(2);
    let quiet = 0;
    for (let t = 0; t < ROUND_SECS && !round.over; t += DT){
      const things = round.things.filter(th => !th.dead);
      for (const p of pose.players.slice(0, 2)) for (const h of Object.values(p.hands)){
        const near = things.reduce((best, th) => { const d = Math.hypot(th.x - h.x, th.y - h.y); return !best || d < best.d ? { d, th } : best; }, null);
        const k = near && near.d > 0 ? Math.min(1, HAND_SPEED * DT / near.d) : 0, x = h.x, y = h.y;
        if (near){ h.x += (near.th.x - x) * k; h.y += (near.th.y - y) * k; }
        h.vx = (h.x - x) / DT; h.vy = (h.y - y) / DT; h.speed = Math.hypot(h.vx, h.vy);
      }
      round.step(DT, W, H);
      if (things.some(th => !Number.isFinite(th.x + th.y + th.sz)) || !Number.isFinite(round.total)) throw new Error('numbers that are not numbers');
      quiet = things.length ? 0 : quiet + DT;
      out.empty = Math.max(out.empty, quiet); out.most = Math.max(out.most, things.length);
    }
    out.total = round.total; out.score = round.score.slice(0, 2);
  } catch (e){ out.broke = String(e.message || e).slice(0, 120); }
  return out;
}
