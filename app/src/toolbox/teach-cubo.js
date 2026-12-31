/* Cubo showing a move to copy, on the move cards and the loading screen (0292; the owner, 2026-12-30: "make sure they actually match what they are trying to convey"). Each is four drawings of
   what the player's body really does, big enough to read at a glance, with an arrow that says which way.
   Most are the 2D Cubo. The moves whose arms come out in front of him cannot be read from the front, so there he is the 3D Cubo, turned and made 2D again: rounded blocks in the 3D Cubo's own
   proportions, projected, with the 2D Cubo's ink line, paper edge and hat.

     showMove(c, x, base, h, move, t, opts)    opts: cuboFigure's, and side: -1 or 1, the only way to lean; hold: true, arms that are out or up stay there (while a game teaches, 0298); a move with no drawing here is cuboFigure's own, with its arrows
     cardFit(move)                             how it sits on a move card, [x, y, size], or null (the loading screen keeps to the same side, clear of the game's window) */
import { color, alpha } from '../games/assets/palette.js';
import { cuboFigure, mixHex, paper } from './avatar-art.js';
import { drawHeadFront } from './accessories.js';

const PI = Math.PI, FPS = 4, FLAT = 0.875;      /* drawings a second; the 2D Cubo's real height, as a share of the h he is asked for */

/* ---------- the turned Cubo ---------- */
/* width, height, depth (and the gap beside a limb), in shares of his height: kit3d/character.js PROPORTIONS (test/teach-cubo.test.mjs keeps the two the same) */
export const BLOCKS = { head: [0.5257, 0.48, 0.5], body: [0.4229, 0.32, 0.3], leg: [0.1943, 0.2171, 0.2, 0.0343], arm: [0.1257, 0.2914, 0.15] };
const { head: HEAD, body: BODY, leg: LEG, arm: ARM } = BLOCKS, HIP = LEG[1], BODY_Y = HIP + BODY[1] / 2 - 0.012, HEAD_Y = BODY_Y + (BODY[1] + HEAD[1]) / 2 - 0.017, SHOULDER = BODY_Y + BODY[1] / 2 - 0.05;
const ARM_X = (BODY[0] + ARM[0]) / 2, LEG_X = (LEG[0] + LEG[3]) / 2, UPRIGHT = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];

const add = (p, v, k = 1) => p.map((n, i) => n + v[i] * k), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (v) => { const n = Math.hypot(...v) || 1; return v.map(k => k / n); };
/* the outline round some points */
function hull(points){
  const s = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]), left = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const half = (list) => { const h = []; for (const p of list){ while (h.length > 1 && left(h.at(-2), h.at(-1), p) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
  return [...half(s), ...half(s.reverse())];
}
/* a block seen from where we stand. at: its middle; axes: its own right, up and ahead; r: how round; end: [how much of its lower end, its colour] (a hand, a foot) */
function block(view, at, axes, [w, h, d], r, col, end = null){
  const spot = (a, b, e) => [a * (w / 2 - r), b * (h / 2 - r), e * (d / 2 - r)].reduce((p, k, i) => add(p, axes[i], k), at), both = [-1, 1];
  const corners = both.flatMap(a => both.flatMap(b => both.map(e => view(spot(a, b, e)))));
  const faces = [0, 1, 2].flatMap(i => both.map(s => ({ i, away: view(axes[i].map(v => v * s))[2] - view([0, 0, 0])[2], up: axes[i][1] * s,
    points: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => { const k = []; k[i] = s; k[(i + 1) % 3] = p; k[(i + 2) % 3] = q; return view(spot(...k)); }) }))).filter(f => f.away < -0.02);
  const lower = end && hull(both.flatMap(a => both.flatMap(e => [r, end[0]].map(k => view(add(spot(a, 0, e), axes[1], k - h / 2))))));
  return { far: view(at)[2], outline: hull(corners), r, faces, col, lower, lowerCol: end && end[1] };
}
/* pose: { arms: [left, right], each the way it points [right, up, ahead]; reach: how long they are, 1 as they hang; roll: a lean to the side, bending at the hips }
   turn: which way he faces (0: away from us, PI: at us); prop(c, hands, view): what he holds */
function turned(c, h, { arms, reach = 1.12, roll = 0 }, { turn = 2.2, colour = 'sky', wear = null, prop = null } = {}){
  const col = color('fav.' + (colour || 'sky')), shade = color('fav.' + (colour || 'sky'), 'shade'), light = color('fav.' + (colour || 'sky'), 'light'), ink = color('shade.ink');
  const [ct, st, cp, sp, cr, sr, cl, sl] = [turn, 0.14, roll, roll * 0.45].flatMap(a => [Math.cos(a), Math.sin(a)]);
  const view = ([X, Y, Z]) => {
    const across = X * ct + Z * st, deep = -X * st + Z * ct, over = Y - HIP;
    const [x, y] = over < 0 ? [across * cl + Y * sl, Y * cl - across * sl * 0.3] : [HIP * sl + across * cr + over * sr, HIP * cl - across * sr + over * cr];
    return [x * h, -(y * cp + deep * sp) * h, deep * cp - y * sp];
  };
  const body = [block(view, [0, BODY_Y, 0], UPRIGHT, BODY, 0.075, col), block(view, [0, HEAD_Y, 0], UPRIGHT, HEAD, 0.1, col)];
  const legs = [-1, 1].map(s => block(view, [s * LEG_X, HIP / 2 + 0.02, 0], UPRIGHT, [LEG[0], HIP + 0.04, LEG[2]], 0.045, shade, [0.055, ink]));
  legs.forEach(l => { l.far += 0.3; });                      /* (always behind the body) */
  const long = ARM[1] * reach, hands = [];
  const limbs = [-1, 1].map((s, i) => {
    const way = norm(arms[i]), up = way.map(v => -v), side = norm(cross(up, cross([1, 0, 0], up))), from = [s * ARM_X, SHOULDER, 0]; hands.push(add(from, way, long));
    return block(view, add(from, way, (long - ARM[0]) / 2), [side, up, cross(side, up)], [ARM[0], long, ARM[0]], 0.05, col, [0.1, light]);
  });
  paper(c, [-h, -h * 1.7, h * 2, h * 1.9], h, (cc) => {
    cc.lineJoin = cc.lineCap = 'round';
    const fill = (points, tone, w) => { cc.beginPath(); points.forEach((p, i) => cc[i ? 'lineTo' : 'moveTo'](p[0], p[1])); cc.closePath(); cc.fillStyle = cc.strokeStyle = tone; cc.lineWidth = w * h; cc.stroke(); cc.fill(); };
    for (const b of [...legs, ...body, ...limbs].sort((p, q) => q.far - p.far)){
      fill(b.outline, ink, 2 * b.r + 0.024); fill(b.outline, b.col, 2 * b.r);
      for (const f of b.faces) if (f.up > 0.5) fill(f.points, mixHex(b.col, light, 0.5), b.r * 1.2); else if (f.i !== 2 && f.up > -0.5) fill(f.points, mixHex(b.col, shade, 0.6), b.r * 1.2);
      if (b.lower) fill(b.lower, b.lowerCol, 1.96 * b.r);
      if (b === body[1]){ if (turn > PI / 2) face(cc, view, ink); if (wear?.hat){ const [x, y] = view([0, HEAD_Y + HEAD[1] / 2, 0]); cc.save(); cc.translate(x, y); cc.rotate(roll); cc.scale(1.2, 1.2); drawHeadFront(cc, { hat: wear.hat }, h / FLAT); cc.restore(); } }
    }
    cc.save(); prop?.(cc, hands, view); cc.restore();
  });
}
/* his eyes and open smile, lying on the front of the turned head */
function face(c, view, ink){
  const at = [0, HEAD_Y, HEAD[2] / 2], [o, x, y] = [at, add(at, [-1, 0, 0]), add(at, [0, -1, 0])].map(view), w = HEAD[0], oval = (a, b, rx, ry, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(a * w, b * w, rx * w, ry * w, 0, 0, PI * 2); c.fill(); };
  c.save(); c.transform(x[0] - o[0], x[1] - o[1], y[0] - o[0], y[1] - o[1], o[0], o[1]);
  for (const s of [-0.2, 0.2]){ oval(s, 0, 0.075, 0.105, ink); oval(s - 0.022, -0.04, 0.028, 0.028, color('earth.snow')); }
  c.fillStyle = ink; c.beginPath(); c.arc(0, w * 0.13, w * 0.1, 0, PI); c.fill(); c.restore();
}

/* ---------- the arrows, in shares of h from the middle of his feet ---------- */
function tip(c, h, x, y, way){
  const s = h * 0.075; c.save(); c.translate(x * h, y * h); c.rotate(way); c.beginPath(); c.moveTo(s * 0.75, 0); c.lineTo(-s * 0.45, -s * 0.62); c.lineTo(-s * 0.45, s * 0.62); c.closePath();
  c.lineWidth = s * 0.25; c.stroke(); c.fill(); c.restore();
}
/* all of them in one paper cut. Each is [x, y, x, y] (straight) or [x, y, radius, from, to, squash] (round, from one angle to the other) */
function arrows(c, h, ...list){
  paper(c, [-h, -h * 1.85, h * 2, h * 2.1], h, (cc) => {
    cc.lineCap = cc.lineJoin = 'round'; cc.strokeStyle = cc.fillStyle = color('shade.ink');
    for (const [x, y, ...a] of list){
      cc.lineWidth = h * 0.045; cc.beginPath();
      if (a.length === 2){ const way = Math.atan2(a[1] - y, a[0] - x); cc.moveTo(x * h, y * h); cc.lineTo((a[0] - Math.cos(way) * 0.03) * h, (a[1] - Math.sin(way) * 0.03) * h); cc.stroke(); tip(cc, h, a[0], a[1], way); continue; }
      const [r, from, to, squash = 1] = a, s = Math.sign(to - from); cc.ellipse(x * h, y * h, r * h, r * h * squash, 0, from, to, s < 0); cc.stroke();
      tip(cc, h, x + r * Math.cos(to), y + r * squash * Math.sin(to), Math.atan2(squash * Math.cos(to) * s, -Math.sin(to) * s));
    }
  });
}
const over = (o) => (o.wear?.hat ? 0.4 : 0);      /* (clear of his hat) */
const tilt = (d, o) => [d * 0.02, -0.51 - over(o), 0.69, -PI / 2 - d * 0.1, -PI / 2 + d * 0.72];      /* over his head, the way he leans */

/* ---------- what he holds ---------- */
const between = ([a, b]) => a.map((v, i) => (v + b[i]) / 2);
function stroked(c, h, w, col, path){ for (const [tone, k] of [[color('shade.ink'), 0.035], [col, 0]]){ c.lineCap = c.lineJoin = 'round'; c.strokeStyle = tone; c.lineWidth = h * (w + k); c.beginPath(); path(); c.stroke(); } }
const ball = (h, up, at = between) => (c, hands, view) => {
  const [x, y] = view(at(hands)), r = 0.14 * h; c.translate(x, y - up * h); c.fillStyle = color('touch.tangerine'); c.strokeStyle = color('shade.ink'); c.lineWidth = h * 0.02;
  c.beginPath(); c.arc(0, 0, r, 0, PI * 2); c.fill(); c.stroke(); c.lineWidth = h * 0.012; c.beginPath(); c.moveTo(-r, 0); c.lineTo(r, 0); c.moveTo(0, -r); c.lineTo(0, r); c.stroke();
};
const bat = (h, way) => (c, hands, view) => { const at = between(hands), a = view(at), b = view(add(at, norm(way), 0.55)); stroked(c, h, 0.07, color('toy.yellow'), () => { c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); }); };
const putter = (h, s) => (c, hands, view) => {
  const at = between(hands), a = view(at), b = view(add(at, [-s * 0.4, -0.9, 0.15], 0.41)); stroked(c, h, 0.03, color('toy.steel'), () => { c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); });
  stroked(c, h, 0.06, color('toy.steel'), () => { c.moveTo(b[0], b[1]); c.lineTo(b[0] + 0.09 * h, b[1] + 0.01 * h); });
};
const racket = (h, way) => (c, [, at], view) => {
  const a = view(at), b = view(add(at, norm(way), 0.24)), e = view(add(at, norm(way), 0.46)), turn = Math.atan2(e[1] - a[1], e[0] - a[0]); stroked(c, h, 0.04, color('toy.yellow'), () => { c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); });
  c.beginPath(); c.ellipse(e[0], e[1], h * 0.2, h * 0.155, turn, 0, PI * 2); c.fillStyle = alpha('earth.snow', 0.7); c.fill(); for (const [col, w] of [[color('shade.ink'), 0.07], [color('toy.yellow'), 0.04]]){ c.strokeStyle = col; c.lineWidth = h * w; c.stroke(); }
};
const broom = (h, s) => (c, hands, view) => {
  const at = between(hands), a = view(at), b = view(add(at, [-s * 0.45, -0.85, 0.2], 0.42)); stroked(c, h, 0.045, color('toy.yellow'), () => { c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); });
  c.translate(b[0], b[1]); c.rotate(-s * 0.35); c.fillStyle = color('touch.tangerine'); c.strokeStyle = color('shade.ink'); c.lineWidth = h * 0.025;
  c.beginPath(); [[-0.06, -0.03], [0.06, -0.03], [0.12, 0.12], [-0.12, 0.12]].forEach(([x, y]) => c.lineTo(x * h, y * h)); c.closePath(); c.stroke(); c.fill();
};

/* ---------- the moves: (c, h, i: which of the four drawings, o: his colour and hat) ---------- */
const DOWN = [[-0.12, -1, 0], [0.12, -1, 0]], AHEAD = [[-0.1, 0.02, 1], [0.1, 0.02, 1]], flat = (c, h, pose, look, o) => cuboFigure(c, 0, 0, h, { of: 'stand', ...pose }, 0, look, o);
const raised = (d, k = 1) => [[-166 + d, -172 + d, 1 + 2.9 * k], [166 + d, 172 + d, 1 + 2.9 * k]];
const wide = (k) => [[-88 * k - 2, -90 * k, 1 + k * 0.45], [88 * k + 2, 90 * k, 1 + k * 0.45]];      /* straight out at the sides */
const SHOW = {
  lean(c, h, i, o){ const d = o.side || (i < 2 ? -1 : 1), k = i % 2 ? 1 : 0.86; flat(c, h, { rot: d * 0.36 * k, dx: d * 0.05, legs: [[-d * 9 * k], [-d * 9 * k]], arms: [[-34], [34]] }, i % 2 ? 'grin' : 'smile', o); arrows(c, h, tilt(d, o)); },
  steer(c, h, i, o){ const d = o.side || (i < 2 ? -1 : 1); turned(c, h, { arms: AHEAD, roll: d * (i % 2 ? 0.36 : 0.31), reach: 1.7 }, o); arrows(c, h, tilt(d, o)); },
  armsout(c, h, i, o){ turned(c, h, i ? { arms: AHEAD.map(([x]) => [x, i > 1 ? 0.02 : -0.4, 1]), reach: 1.75 } : { arms: DOWN }, o); if (i > 1) arrows(c, h, [0.5, -0.34, 0.64 + i * 0.02, -0.34]); },
  armsup(c, h, i, o){ flat(c, h, { arms: i ? raised(0, [0, 0.6, 1, 0.94][i]) : [[-8], [8]] }, ['smile', 'grin', 'joy', 'joy'][i], o); if (i > 1) arrows(c, h, ...[-0.53, 0.53].map(x => [x, -0.72, x, -1.02 - i * 0.01])); },
  wiggle(c, h, i, o){ const d = [-1, 0, 1, 0][i]; flat(c, h, { rot: d * 0.2, arms: raised(d * 12) }, 'joy', o); const y = -1.24 - over(o); arrows(c, h, ...(d ? [[-d * 0.13, y, d * 0.16, y]] : [[0, y, 0.18, y], [0, y, -0.18, y]])); },
  wings(c, h, i, o){ flat(c, h, { arms: wide([0, 0.6, 1, 0.96][i]) }, ['smile', 'grin', 'joy', 'joy'][i], o); if (i > 1) arrows(c, h, ...[-1, 1].map(d => [d * 0.5, -0.14, d * 0.6, -0.3 - i * 0.01])); },
  tip(c, h, i, o){ const d = o.side || (i < 2 ? -1 : 1), k = i % 2 ? 1 : 0.8; flat(c, h, { rot: d * 0.38 * k, arms: wide(1) }, 'grin', o); arrows(c, h, tilt(d, o)); },
  squat(c, h, i, o){ const p = [0, 0.7, 1, 1][i]; flat(c, h, { k: 1 - 0.48 * p, armsFront: true, legs: [[-16 * p], [16 * p]], arms: [[26 * p], [-26 * p]] }, ['smile', 'smirk', 'grin', 'grin'][i], o); if (i) arrows(c, h, ...[-0.44, 0.44].map(x => [x, -0.72, x, -0.4 - 0.02 * i])); },
  roll(c, h, i, o){ const a = -i * PI / 2, y = (k) => 0.05 + 0.42 * Math.sin(a + k); turned(c, h, { arms: [[0.42, y(0), 1], [-0.42, y(PI), 1]], reach: 1.55 }, o); arrows(c, h, ...[0, PI].map(k => [0.74, -0.36, 0.13, a + k - 0.3, a + k - 2.5])); },
  shoot(c, h, i, o){ const [y, z, reach, up] = [[-0.25, 1, 1.5, 0], [-0.25, 1, 1.5, 0], [1.1, 0.75, 2.1, 0.04], [1.3, 0.6, 2.1, 0.16]][i]; turned(c, h, { arms: [[0.08, y, z], [-0.08, y, z]], reach }, { ...o, prop: ball(h, up) }); if (i % 3) arrows(c, h, i > 1 ? [0.72, -0.5, 0.72, -0.86] : [0.72, -0.3, 0.72, -0.62]); },
  hold(c, h, i, o){ const y = [-0.5, 0.15, 0.8, 0.15][i], up = [0.66, -0.45, 0.66, -0.73], down = [0.66, -0.45, 0.66, -0.17]; turned(c, h, { arms: [[0.72, y, 1], [-0.72, y, 1]], reach: 1.55 }, o); arrows(c, h, ...[[down], [up, down], [up], [up, down]][i]); },
  punch(c, h, i, o){ const d = i < 2 ? 1 : -1, out = i % 2; turned(c, h, { arms: [-1, 1].map(s => out && s === d ? [0, 0.1, 1] : [-s * 0.35, 0.75, 0.75]), reach: out ? 1.7 : 1.15, roll: d * 0.06 * out }, o); if (out) arrows(c, h, [0.52, -0.42, 0.74, -0.42]); },
  bowl(c, h, i, o){ const way = [[0.1, -0.7, -0.8], [0.05, -1, 0.1], [0, -0.45, 1], [0, 0.35, 1]][i]; turned(c, h, { arms: [DOWN[0], way], reach: i > 1 ? 1.6 : 1.3, roll: 0.05 }, { ...o, prop: ball(h, 0, ([, hand]) => i < 3 ? hand : [ARM_X, 0.13, 0.95]) }); if (i) arrows(c, h, i < 3 ? [0.3, -0.36, 0.42, PI * 0.8, PI * 0.2] : [0.66, -0.04, 0.86, 0.02]); },
  swing(c, h, i, o){ const [a, y] = [[2.3, 0.5], [1.3, 0.1], [0.1, 0.05], [-1, 0.5]][i], way = [Math.sin(a), y, Math.cos(a)]; turned(c, h, { arms: [0.3, -0.3].map(x => add(way, [x, 0, 0])), reach: 1.35 }, { ...o, turn: 2.75, prop: bat(h, i ? way : [0.3, 0.9, -0.2]) }); if (i % 3) arrows(c, h, [0, -0.16, 0.55, ...(i > 1 ? [PI * 0.75, PI * 0.2] : [PI * 0.95, PI * 0.6]), 0.35]); },
  putt(c, h, i, o){ const s = [-1, -0.85, 0.2, 1][i]; turned(c, h, { arms: [0.62, -0.62].map(x => [x - s * 0.5, -0.75, 1]), reach: 1.45, roll: s * 0.06 }, { ...o, turn: 2.95, prop: putter(h, s) }); arrows(c, h, i < 2 ? [0.14, 0.26, -0.26, 0.26] : [-0.14, 0.26, 0.3, 0.26]); },
  racket(c, h, i, o){
    const [x, y, z] = [[1, 0.1, 0.25], [0.75, 0.05, 0.8], [-0.35, 0.3, 1], [-0.8, 0.55, 0.7]][i]; turned(c, h, { arms: [DOWN[0], [x, y, z]], reach: 1.35 }, { ...o, turn: 2.75, prop: racket(h, [x, y + 0.7, z]) });
    if (i % 3) arrows(c, h, [0, -0.16, 0.55, ...(i > 1 ? [PI * 0.75, PI * 0.2] : [PI * 0.95, PI * 0.6]), 0.35]);
  },
  broom(c, h, i, o){
    const s = [-1, -0.2, 0.7, 1][i]; turned(c, h, { arms: [[0.62 - s * 0.6, -0.3, 1], [-0.62 - s * 0.6, -0.65, 1]], reach: 1.3, roll: s * 0.1 }, { ...o, turn: 2.95, prop: broom(h, s) }); if (i % 3 === 0) return;
    arrows(c, h, [-0.1, 0.17, 0.28, 0.17]); c.fillStyle = color('thing.orange'); c.strokeStyle = color('shade.ink'); c.lineWidth = h * 0.012; for (const [x, y, r] of [[0.52, -0.04, 0.025], [0.6, -0.14, 0.02], [0.66, 0.02, 0.028]]){ c.beginPath(); c.arc((x + i * 0.02) * h, y * h, r * h, 0, PI * 2); c.fill(); c.stroke(); }
  },
  back(c, h, i, o){ turned(c, h, { arms: DOWN }, { ...o, turn: [2.6, 1.3, 0.15, 0.15][i] }); if (i < 2) arrows(c, h, [0, -1.12, 0.3, PI * 0.85, PI * 0.15, 0.3]); },
  watch(c, h, i, o){ turned(c, h, { arms: DOWN, roll: 0.05 + (i > 1) * 0.04 }, { ...o, turn: 1.95 }); },
  tag(c, h, i, o){ const up = i > 1; turned(c, h, { arms: [[0.1, 0.05, 1], up ? [0.2, 1, -0.1] : DOWN[1]], reach: 1.75 }, o); arrows(c, h, [0.56, -0.24, 0.74, -0.24], ...(up ? [[-0.4, -0.72, -0.4, -1 - i * 0.01]] : [])); }
};
/* on a move card: how far his feet are from the middle across, and from their usual line down (shares of h), and h (a share of the card) */
const FIT = { lean: [0, 0.03, 0.66], steer: [-0.08, 0.03, 0.72], armsout: [-0.2, 0, 0.74], armsup: [0, 0.03, 0.64], wiggle: [0, 0.05, 0.6], wings: [0, 0, 0.7], tip: [0, 0.03, 0.62], squat: [0, 0, 0.72], roll: [-0.2, 0, 0.72], shoot: [-0.16, 0.02, 0.65], hold: [-0.18, 0, 0.74], punch: [-0.16, 0, 0.74], bowl: [-0.04, 0, 0.62], swing: [0, -0.03, 0.65], putt: [0, -0.17, 0.68], racket: [0, -0.03, 0.65], broom: [0, -0.12, 0.7], tag: [-0.14, 0.05, 0.65], back: [0, 0.03, 0.7], watch: [0, 0, 0.74] };
const FRONT = new Set(['lean', 'armsup', 'wiggle', 'squat', 'wings', 'tip']);      /* (the 2D Cubo, who is FLAT of his h tall; the turned one is made as tall) */
const HELD = new Set(['armsout', 'armsup', 'back', 'wings']);
export const SHOWN = Object.keys(SHOW), cardFit = (move) => FIT[move] || null;

export function showMove(c, x, base, h, move, t = 0, { face: look = null, ...o } = {}){
  if (!SHOW[move]){ c.save(); c.translate(x, base); if (o.side < 0) c.scale(-1, 1); cuboFigure(c, 0, 0, h, move, t, look, { ...o, arrows: true }); return c.restore(); }
  const s = FRONT.has(move) ? h : h * FLAT; c.save(); c.translate(x, base);
  if (s !== h){ c.fillStyle = alpha('shade.shadow', 0.2); c.beginPath(); c.ellipse(0, 0, s * 0.3, s * 0.045, 0, 0, PI * 2); c.fill(); }
  const n = Math.floor(Math.max(0, t) * FPS); SHOW[move](c, s, o.hold && HELD.has(move) && n > 3 ? 2 + (n >> 1) % 2 : n % 4, o); c.restore();
}
