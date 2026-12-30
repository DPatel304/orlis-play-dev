/* The layout check: finds pieces that are badly placed on a game's screen (the owner, 2026-12-17: "What I really want to avoid is any bugs
   in the final product (overlapping assets, weird placement of things, etc.)"). Pure: it judges frames the draw log (toolbox/draw-log.js)
   recorded while a round played in the real page. tools/layout-check.mjs plays the rounds and calls checkLayout.

   frames: [{ t, pieces, targets }] in time order (t: seconds into the round), as drawLog left them, a few a second.
   hud:    { name: { x0, y0, x1, y1 } } the shell's areas a touchable must keep out of, shares of the screen; a frame's own f.hud wins
           (the layout check logs what the shell really drew each frame: games/hud.js drawShellHud, and the move card while it shows).
   aspect: the screen's width over its height.

   What counts as a problem (each held for a while, so a thing passing through for a moment is fine):
     off-screen   a piece that stands still is mostly off the screen (some of it shows, but less than half)
     stacked      two pieces that stand still sit mostly on top of each other (the smaller is more than 60% covered), like two trees
                  planted in one spot or a prop dropped on a creature
     under-hud    something to touch sits under the score chips, the clock or the badge for 2 s or more
     out-of-reach something to touch sits at the very edge of the screen (outside the middle 92% across, 90% down) for 2.5 s or more
     piled-up     two things to touch sit on top of each other (centres closer than half the smaller's size) for 1.5 s or more
     hidden       a piece drawn to be touched (drawPop) is more than half covered by a piece drawn over it, for 1 s or more
   The sky, the ground, backdrops, the theme's strips and layers, clouds, the sun and moon and tiled ground are scenery that is meant to fill
   the screen and overlap: they are never judged (BACKDROP), and neither is a piece bigger than a third of the screen.
   A game can let a pair of pieces overlap on purpose (a bear peeking from behind its stump): allow: [['bear-peek', 'stump']]. */

export const BACKDROP = /^(layer-|sea-|sky-|cloud|sun$|moon$|floor-|wall-|stage-floor|paper-sketch|planet-day)|backdrop|strip|-top(@.*)?$|^grass|^sand-top|^ground/;
export const RULES = {
  offScreen: { shows: 0.5, secs: 2 },
  stacked: { covered: 0.6, secs: 2, bigger: 8 },
  underHud: { secs: 2 },
  outOfReach: { x: [0.04, 0.96], y: [0.05, 0.95], secs: 2.5 },
  piledUp: { near: 0.5, secs: 1.5 },
  hidden: { covered: 0.5, secs: 1 }
};

const area = (b) => Math.max(0, b.x1 - b.x0) * Math.max(0, b.y1 - b.y0);
const inter = (a, b) => area({ x0: Math.max(a.x0, b.x0), y0: Math.max(a.y0, b.y0), x1: Math.min(a.x1, b.x1), y1: Math.min(a.y1, b.y1) });
const SCREEN = { x0: 0, y0: 0, x1: 1, y1: 1 };
const r2 = (v) => Math.round(v * 100) / 100;
const where = (b) => `at ${Math.round((b.x0 + b.x1) * 50)}% across, ${Math.round((b.y0 + b.y1) * 50)}% down`;

/* scenery that is meant to fill the screen, a piece laid as a tile (six or more of one picture in a frame), or a huge piece */
function judged(frame){
  const count = new Map();
  for (const p of frame.pieces) count.set(p.id, (count.get(p.id) || 0) + 1);
  return frame.pieces.filter(p => !BACKDROP.test(p.id) && count.get(p.id) < 6 && area(p) < 1 / 3 && area(p) > 0);
}
const allowed = (allow, a, b) => allow.some(([x, y]) => (a.id.startsWith(x) && b.id.startsWith(y)) || (a.id.startsWith(y) && b.id.startsWith(x)));

/* things that stand still: the same picture in the same place (to 1% of the screen), frame after frame. Answers each with the time it
   stood there: [{ key, p, from, to }] */
function stillPieces(frames){
  const open = new Map(), done = [];
  const keyOf = (p) => `${p.id}@${r2(p.x0)},${r2(p.y0)},${r2(p.x1)},${r2(p.y1)}`;
  for (const f of frames){
    const seen = new Set();
    for (const p of judged(f)){
      const k = keyOf(p); if (seen.has(k)) continue; seen.add(k);
      const o = open.get(k); if (o) o.to = f.t; else open.set(k, { key: k, p, from: f.t, to: f.t });
    }
    for (const [k, o] of open) if (!seen.has(k)){ done.push(o); open.delete(k); }
  }
  return [...done, ...open.values()];
}

/* things to touch, followed from frame to frame (the nearest one within `jump` of where it was): [{ id, at: [{ t, x, y, rx, ry }] }] */
function tracks(frames, pick, jump = 0.08){
  const live = [], all = [];
  let next = 0;
  /* (where a track should be now: its last place moved on as it was moving, so a row of things marching past, a parade, is followed
     thing by thing and not taken for one thing standing still at the edge as each comes in where the last one was) */
  const ahead = (tr) => { const l = tr.at[tr.at.length - 1], p = tr.at[tr.at.length - 2]; return p ? { x: 2 * l.x - p.x, y: 2 * l.y - p.y } : l; };
  for (const f of frames){
    const now = pick(f);
    for (const tr of live) tr.hit = false;
    /* (the closest pairs first, so a newcomer never takes the track of a thing that is still there) */
    const pairs = [];
    for (let i = 0; i < now.length; i++) for (const tr of live){ const a = ahead(tr), d = Math.hypot(a.x - now[i].x, a.y - now[i].y); if (d < jump) pairs.push({ i, tr, d }); }
    pairs.sort((a, b) => a.d - b.d);
    const done = new Set();
    for (const { i, tr } of pairs){ if (done.has(i) || tr.hit) continue; done.add(i); tr.at.push({ t: f.t, ...now[i] }); tr.hit = true; }
    for (let i = 0; i < now.length; i++) if (!done.has(i)){ const tr = { id: next++, at: [{ t: f.t, ...now[i] }], hit: true }; live.push(tr); all.push(tr); }
    for (let i = live.length - 1; i >= 0; i--) if (!live[i].hit) live.splice(i, 1);
  }
  return all;
}

/* the longest run of frames (in seconds) for which ok(point) holds, and where it started */
function longest(at, holds){
  let best = { secs: 0, p: null }, from = null;
  for (const p of at){
    if (holds(p)){ if (!from) from = p; const s = p.t - from.t; if (s > best.secs) best = { secs: s, p: from }; }
    else from = null;
  }
  return best;
}

export function checkLayout(frames, { hud = {}, aspect = 16 / 9, allow = [], rules = RULES } = {}){
  const problems = [];
  const add = (rule, what, t) => { if (!problems.some(p => p.rule === rule && p.what === what)) problems.push({ rule, what, t: Math.round(t * 10) / 10 }); };
  if (!frames.length) return { ok: true, problems, judged: { pieces: 0, touchables: 0 } };

  /* pieces that stand still */
  const still = stillPieces(frames).filter(s => s.to - s.from >= Math.min(rules.offScreen.secs, rules.stacked.secs));
  for (const s of still){
    if (s.to - s.from < rules.offScreen.secs) continue;
    const shows = inter(s.p, SCREEN) / area(s.p);
    /* (none of it showing is not a placement anyone sees: a world that scrolls keeps pieces beyond the edges) */
    if (shows > 0.02 && shows < rules.offScreen.shows) add('off-screen', `${s.p.id} is mostly off the screen (${Math.round(shows * 100)}% shows) ${where(s.p)}`, s.from);
  }
  for (let i = 0; i < still.length; i++) for (let k = i + 1; k < still.length; k++){
    const a = still[i], b = still[k];
    const from = Math.max(a.from, b.from), to = Math.min(a.to, b.to);
    if (to - from < rules.stacked.secs) continue;
    if (a.p.kind === 'touch' || b.p.kind === 'touch' || allowed(allow, a.p, b.p)) continue;
    const small = area(a.p) <= area(b.p) ? a.p : b.p, big = small === a.p ? b.p : a.p;
    if (area(big) > area(small) * rules.stacked.bigger) continue;      /* (a small thing on a big one, a flower on a hill: placed, not stacked) */
    const cov = inter(a.p, b.p) / area(small);
    if (cov > rules.stacked.covered) add('stacked', `${small.id} sits on top of ${big.id} (${Math.round(cov * 100)}% covered) ${where(small)}`, from);
  }

  /* things to touch: what the game told the hands it can touch, or else the pieces it drew to be touched */
  const anyTargets = frames.some(f => f.targets && f.targets.length);
  const pick = anyTargets
    ? (f) => (f.targets || []).map(o => ({ x: o.x, y: o.y, rx: o.r / aspect, ry: o.r, hud: f.hud || hud }))
    : (f) => f.pieces.filter(p => p.kind === 'touch').map(p => ({ x: (p.x0 + p.x1) / 2, y: (p.y0 + p.y1) / 2, rx: (p.x1 - p.x0) / 2, ry: (p.y1 - p.y0) / 2, hud: f.hud || hud }));
  /* (a thing wholly beyond the screen's edge is not seen, so not judged: a parade still on its way in) */
  const seen = (o) => o.x + o.rx > 0 && o.x - o.rx < 1 && o.y + o.ry > 0 && o.y - o.ry < 1;
  const touch = tracks(frames, (f) => pick(f).filter(seen));
  /* (a frame may carry its own areas, f.hud: the move card shows only in the first seconds) */
  const names = new Set([...Object.keys(hud), ...frames.flatMap(f => Object.keys(f.hud || {}))]);
  for (const tr of touch){
    for (const name of names){
      const r = longest(tr.at, (p) => { const z = p.hud[name]; return !!z && p.x >= z.x0 && p.x <= z.x1 && p.y >= z.y0 && p.y <= z.y1; });
      if (r.secs >= rules.underHud.secs) add('under-hud', `a thing to touch sits under the ${name} for ${r.secs.toFixed(1)} s, ${Math.round(r.p.x * 100)}% across, ${Math.round(r.p.y * 100)}% down`, r.p.t);
    }
    const R = rules.outOfReach;
    const o = longest(tr.at, (p) => p.x < R.x[0] || p.x > R.x[1] || p.y < R.y[0] || p.y > R.y[1]);
    if (o.secs >= R.secs) add('out-of-reach', `a thing to touch sits at the edge of the screen for ${o.secs.toFixed(1)} s, ${Math.round(o.p.x * 100)}% across, ${Math.round(o.p.y * 100)}% down`, o.p.t);
  }
  /* two things to touch on top of each other: frame by frame, then held */
  const piled = frames.map(f => {
    const now = pick(f).filter(seen);
    for (let i = 0; i < now.length; i++) for (let k = i + 1; k < now.length; k++){
      const a = now[i], b = now[k], s = Math.min(a.ry, b.ry);
      if (Math.hypot((a.x - b.x) * aspect, a.y - b.y) < s * 2 * rules.piledUp.near) return { t: f.t, x: a.x, y: a.y };
    }
    return null;
  });
  {
    let from = null;
    for (let i = 0; i < frames.length; i++){
      if (piled[i]){ if (!from) from = piled[i]; if (frames[i].t - from.t >= rules.piledUp.secs){ add('piled-up', `two things to touch sit on top of each other, ${Math.round(from.x * 100)}% across, ${Math.round(from.y * 100)}% down`, from.t); break; } }
      else from = null;
    }
  }
  /* a piece drawn to be touched, covered by one drawn over it */
  const hiddenNow = frames.map(f => {
    const ps = f.pieces;
    for (const a of ps){
      if (a.kind !== 'touch') continue;
      for (const b of ps){
        if (b.n <= a.n || b.kind === 'touch' || BACKDROP.test(b.id) || allowed(allow, a, b)) continue;
        const cov = inter(a, b) / (area(a) || 1);
        if (cov > rules.hidden.covered) return { t: f.t, what: `${a.id} is covered by ${b.id} drawn over it (${Math.round(cov * 100)}%) ${where(a)}` };
      }
    }
    return null;
  });
  {
    let from = null;
    for (let i = 0; i < frames.length; i++){
      if (hiddenNow[i]){ if (!from) from = hiddenNow[i]; if (frames[i].t - from.t >= rules.hidden.secs){ add('hidden', from.what, from.t); break; } }
      else from = null;
    }
  }
  return { ok: problems.length === 0, problems, judged: { pieces: still.length, touchables: touch.length } };
}

/* the shell's areas a thing to touch must keep out of, as shares of the screen: the score chips, the clock and the badge (always), the move
   card while it shows. From hudZones (pixels) for a W x H screen. */
export function hudShares(zones, W, H, { card = false, only = null } = {}){
  const out = {};
  for (const k of only || ['score', 'clock', 'badge', ...(card ? ['card'] : [])]){
    const z = zones[k]; if (!z) continue;
    /* (the score corner is the game's own below its first rows: only as low as four players' chips reach, as clearOf has it) */
    const y1 = k === 'score' ? Math.min((z.y + z.h) / H, 0.22) : (z.y + z.h) / H;
    out[k === 'score' ? 'score chips' : k === 'card' ? 'move card' : k] = { x0: z.x / W, y0: z.y / H, x1: (z.x + z.w) / W, y1 };
  }
  return out;
}
