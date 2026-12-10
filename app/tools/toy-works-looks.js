/* Toy Works: three more factory looks (mock-up only; nothing here is in the app). The owner, 2026-12-10: "I want it to look more like a factory and there should
   be things in the background and/or sides that make it look like a factory and add something that we are moving forward."
   The kid, the tester, the arm and the tray are the game's real drawing (strike-a-pose-art.js); every colour is a palette name; player colours only on the
   players. The page animates (?look=c|d|e&lanes=1|2|4); ?t=seconds&still=1 draws one frame for a still.
     C  The assembly hall: a long hall seen down the line, machine bays on both sides (stamping presses, parts shelves, paint tanks, idle arms) between steel
        pillars, crates riding hook rails overhead; the bays and pillars stream past toward you, so the line is plainly moving.
     D  Station gates: the line runs under a row of big gateways, one per part (paint, antenna, buttons, ears, stars), each with its picture on a round sign;
        they come toward you and pass overhead one after another. Catwalks and paint vats along the sides.
     E  The toy machine: a giant cheerful machine fills the back wall (hoppers, chimneys puffing, tubes of coloured balls, a top conveyor of boxed toys going
        across), tall shelves of finished toys line the sides and stream past, and runway lights along each belt chase toward you. */
import { color, alpha, tone } from '../src/games/assets/palette.js';
import { kidBody, anglesOf, STAND } from '../src/games/labs/strike-a-pose-poses.js';
import { drawToy, laneSizes, laneX, bakeWall, drawWall, approachAt, buildTray, robotArm, doneStamp, star, HORIZON, FLOOR, FEET, S_FAR } from '../src/games/labs/strike-a-pose-art.js';
import { rr, FONT } from './gifts-mock-art.js';

const W = 1920, H = 1080, cv = document.getElementById('c'), c = cv.getContext('2d');
const Q = new URLSearchParams(location.search);
let LOOK = Q.get('look') || 'c4', LANES = +(Q.get('lanes') || 1);
const HZ = H * HORIZON, FL = H * FLOOR, TAU = Math.PI * 2;
let SOFT = false;                                     /* (C2: the hall's lines are soft, so it sits back) */
const ink = () => SOFT ? color('shade.mid') : color('shade.ink');
const SEATS = ['sky', 'green', 'yellow', 'pink'], fav = (s) => color('fav.' + s);
const OBJ = ['thing.orange', 'thing.teal', 'thing.scarlet', 'ui.gold'];
const lerp = (a, b, k) => a + (b - a) * k, clamp = (v) => Math.max(0, Math.min(1, v));
const LW = () => Math.max(2, H * 0.0028);

/* ---------------------------------------------------------------- the line's depth: e 0 at the far end (the horizon), 1 at the children; past 1 it is behind you */
const depth = (e) => ({ y: lerp(HZ, FL, e), s: S_FAR + (1 - S_FAR) * e });
/* the back wall's edges at the horizon: the side walls run from there out to past the screen's edges. With more children the floor needs the width, so the
   hall is wider and the sides are narrower. */
const backEdges = (lanes) => lanes === 1 ? [W * 0.33, W * 0.67] : lanes === 2 ? [W * 0.17, W * 0.83] : [W * 0.06, W * 0.94];
/* a point on a side wall: side -1 left, 1 right; e depth (can be > 1); h height above the floor in pixels at full size */
function sidePt(side, e, h, lanes){
  const [bl, br] = backEdges(lanes), x0 = side < 0 ? bl : br, x1 = side < 0 ? -W * 0.42 : W * 1.42;
  const d = depth(e), k = Math.pow(e, 1.25);
  return { x: lerp(x0, x1, k), y: d.y - h * d.s, s: d.s };
}

/* ---------------------------------------------------------------- the belts (as the game's, with a tint per look) */
function belt(x, wallW, run, look){
  const far = wallW * 0.07, near = wallW * 0.6, lw = LW(), tw = wallW * 0.26, th = wallW * 0.24, tr = tw * 0.25;
  const mouth = { c: 'thing.teal', c2: 'thing.teal', d: 'fur.charcoal', e: 'thing.orange' }[look];
  c.fillStyle = color(mouth); c.beginPath(); c.roundRect(x - tw / 2 - tw * 0.08, HZ - th - tw * 0.08, tw * 1.16, th + tw * 0.1, tr * 1.2); c.fill(); c.strokeStyle = ink(); c.lineWidth = lw; c.stroke();
  c.fillStyle = color('room.under'); c.beginPath(); c.roundRect(x - tw / 2, HZ - th, tw, th + 2, tr); c.fill();
  c.fillStyle = alpha('toy.steel', 0.5); for (let q = 0; q < 6; q++) c.fillRect(x - tw / 2 + tw * (0.06 + q * 0.15), HZ - th + tw * 0.14, tw * 0.12, th - tw * 0.12);
  c.fillStyle = color('toy.steel');
  c.beginPath(); c.moveTo(x - far * 1.25, HZ); c.lineTo(x + far * 1.25, HZ); c.lineTo(x + near * 1.18, H); c.lineTo(x - near * 1.18, H); c.closePath(); c.fill(); c.strokeStyle = ink(); c.lineWidth = lw; c.stroke();
  c.fillStyle = color('fur.charcoal');
  c.beginPath(); c.moveTo(x - far, HZ); c.lineTo(x + far, HZ); c.lineTo(x + near, H); c.lineTo(x - near, H); c.closePath(); c.fill();
  c.strokeStyle = alpha('earth.snow', 0.16);
  for (let q = 0; q < 16; q++){
    const z = ((q + run * 2.3) % 16) / 16, s = 0.04 + 0.96 * z * z, y = HZ + (H - HZ) * s, hw = far + (near - far) * s;
    c.lineWidth = Math.max(1, H * (0.002 + 0.006 * s)); c.beginPath(); c.moveTo(x - hw, y); c.lineTo(x + hw, y); c.stroke();
  }
  /* the rollers along the rails; in look E they are runway lights that chase toward you */
  for (let q = 1; q < 13; q++){
    const s = Math.pow(q / 13, 2), y = HZ + (H - HZ) * s, hw = (far + (near - far) * s) * 1.09, r = H * (0.003 + 0.011 * s);
    const lit = look === 'e' ? ((q - Math.floor(run * 6)) % 4 + 4) % 4 === 0 : false;
    for (const sd of [-1, 1]){
      if (lit){ const g = c.createRadialGradient(x + sd * hw, y, r * 0.2, x + sd * hw, y, r * 4); g.addColorStop(0, alpha('ui.gold', 0.8)); g.addColorStop(1, alpha('ui.gold', 0)); c.fillStyle = g; c.beginPath(); c.arc(x + sd * hw, y, r * 4, 0, TAU); c.fill(); }
      c.beginPath(); c.arc(x + sd * hw, y, r, 0, TAU); c.fillStyle = color(look === 'e' ? (lit ? 'room.fairy' : 'shade.mid') : 'ui.gold'); c.fill(); c.strokeStyle = ink(); c.lineWidth = Math.max(1, r * 0.25); c.stroke();
    }
  }
}

/* ---------------------------------------------------------------- the room box: back wall, side walls, ceiling, floor */
function roomBox(lanes, look){
  const [bl, br] = backEdges(lanes), top = H * 0.035;
  const pal = {
    c: { back: ['toy.steel', 'shade.light'], side: 'shade.light', floor: ['shade.light', 'toy.steel'], ceil: 'shade.mid' },
    d: { back: ['room.wallLight', 'room.wall'], side: 'room.wallShade', floor: ['shade.line', 'room.wall'], ceil: 'shade.light' },
    e: { back: ['zone.rugWall', 'zone.rugWallLow'], side: 'zone.rugTealLight', floor: ['zone.cream', 'zone.rugWoodFar'], ceil: 'zone.rugSky' }
  }[look];
  /* the floor */
  const fg = c.createLinearGradient(0, HZ, 0, H); fg.addColorStop(0, color(pal.floor[0])); fg.addColorStop(1, color(pal.floor[1]));
  c.fillStyle = fg; c.fillRect(0, HZ, W, H - HZ);
  /* floor lines: the joints between slabs stream toward you too */
  c.strokeStyle = alpha('shade.mid', 0.28); c.lineWidth = 2;
  for (let i = -14; i <= 14; i++){ c.beginPath(); c.moveTo(W / 2 + i * (br - bl) / 28, HZ); c.lineTo(W / 2 + i * W * 0.15, H); c.stroke(); }
  /* the back wall */
  const bg = c.createLinearGradient(0, 0, 0, HZ); bg.addColorStop(0, color(pal.back[0])); bg.addColorStop(1, color(pal.back[1]));
  c.fillStyle = bg; c.fillRect(bl, 0, br - bl, HZ);
  /* the side walls (darker), from the back wall's edges out past the screen */
  for (const side of [-1, 1]){
    const a = sidePt(side, 0, 0, lanes), b = sidePt(side, 1.6, 0, lanes);
    c.beginPath(); c.moveTo(a.x, -10); c.lineTo(a.x, a.y); c.lineTo(b.x, b.y); c.lineTo(b.x, -10); c.closePath();
    c.fillStyle = color(pal.side); c.fill();
    c.strokeStyle = ink(); c.lineWidth = LW(); c.beginPath(); c.moveTo(a.x, 0); c.lineTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
  }
  c.fillStyle = color(pal.ceil); c.fillRect(0, 0, W, top); c.strokeStyle = ink(); c.lineWidth = LW(); c.beginPath(); c.moveTo(0, top); c.lineTo(W, top); c.stroke();
  return { bl, br, top };
}
function floorLine(bl, br){ c.strokeStyle = ink(); c.lineWidth = LW(); c.beginPath(); c.moveTo(bl, HZ); c.lineTo(br, HZ); c.stroke(); }

/* stream: items along a side, spaced `gap` apart in depth, moving at `speed` (depths a second); calls fn(e, index) far ones first */
function stream(t, n, speed, fn){
  const items = [];
  for (let i = 0; i < n; i++){
    const raw = i / n * 1.6 + t * speed, e = raw % 1.6, id = i - n * Math.floor(raw / 1.6);
    items.push({ e, id });
  }
  items.sort((a, b) => a.e - b.e).forEach(it => fn(it.e, it.id));
}
const fadeFar = (e) => clamp(e / 0.12);

/* ---------------------------------------------------------------- side machines (look C) */
function pillar(side, e, lanes, hgt){
  const a = sidePt(side, e, 0, lanes), b = sidePt(side, e, hgt, lanes), w = W * 0.022 * a.s * 2.2;
  c.save(); c.globalAlpha = fadeFar(e);
  c.fillStyle = color('thing.teal'); c.fillRect(a.x - w / 2, b.y, w, a.y - b.y); c.strokeStyle = ink(); c.lineWidth = LW() * Math.max(0.4, a.s); c.strokeRect(a.x - w / 2, b.y, w, a.y - b.y);
  /* hazard stripes at its foot */
  c.save(); c.beginPath(); c.rect(a.x - w / 2, a.y - w * 1.4, w, w * 1.4); c.clip();
  c.fillStyle = color('ui.gold'); c.fillRect(a.x - w / 2, a.y - w * 1.4, w, w * 1.4); c.fillStyle = ink();
  for (let k = -3; k < 4; k++){ c.beginPath(); c.moveTo(a.x - w / 2 + k * w * 0.5, a.y); c.lineTo(a.x - w / 2 + k * w * 0.5 + w * 0.25, a.y); c.lineTo(a.x - w / 2 + k * w * 0.5 + w * 0.25 + w * 1.4, a.y - w * 1.4); c.lineTo(a.x - w / 2 + k * w * 0.5 + w * 1.4, a.y - w * 1.4); c.closePath(); c.fill(); }
  c.restore(); c.restore();
}
function bayThing(side, e, id, lanes, t){
  const kind = ((id % 4) + 4) % 4, p = sidePt(side, e, 0, lanes), s = p.s * 1.25, U = H * 0.15 * s;
  if (p.x < -U * 4 || p.x > W + U * 4) return;
  c.save(); c.globalAlpha = fadeFar(e); c.translate(p.x - side * U * 0.6, p.y); c.lineWidth = Math.max(1, LW() * s); c.strokeStyle = ink(); c.lineJoin = 'round';
  if (kind === 0){
    /* a stamping press: a frame, a piston that thumps down, a toy part under it */
    const down = Math.pow(Math.max(0, Math.sin(t * 3 + id)), 6);
    c.fillStyle = color('thing.orange'); rr(c, -U * 1.1, -U * 3.2, U * 2.2, U * 0.6, U * 0.15); c.fill(); c.stroke();
    for (const sx of [-1, 1]){ c.fillStyle = color('thing.orange'); c.fillRect(sx * U * 0.9 - U * 0.15, -U * 2.6, U * 0.3, U * 2.4); c.strokeRect(sx * U * 0.9 - U * 0.15, -U * 2.6, U * 0.3, U * 2.4); }
    c.fillStyle = color('toy.steel'); c.fillRect(-U * 0.12, -U * 2.6, U * 0.24, U * (0.6 + down * 0.9)); c.strokeRect(-U * 0.12, -U * 2.6, U * 0.24, U * (0.6 + down * 0.9));
    rr(c, -U * 0.5, -U * 2.0 + down * U * 0.9, U, U * 0.35, U * 0.08); c.fillStyle = color('toy.steel'); c.fill(); c.stroke();
    rr(c, -U * 1.1, -U * 0.5, U * 2.2, U * 0.5, U * 0.1); c.fillStyle = color('fur.charcoal'); c.fill(); c.stroke();
    c.fillStyle = color('ui.gold'); star(c, 0, -U * 0.75, U * 0.25); c.stroke();
  } else if (kind === 1){
    /* a parts shelf: three shelves of boxes in the object colours */
    c.fillStyle = color('room.woodDark'); for (const sx of [-1, 1]){ c.fillRect(sx * U * 1.1 - U * 0.08, -U * 3.3, U * 0.16, U * 3.3); }
    for (let r = 0; r < 3; r++){
      const y = -U * (0.9 + r * 1.1); c.fillStyle = color('room.wood'); c.fillRect(-U * 1.2, y, U * 2.4, U * 0.14); c.strokeRect(-U * 1.2, y, U * 2.4, U * 0.14);
      for (let b = 0; b < 3; b++){ c.fillStyle = color(OBJ[(b + r + id) % 4]); rr(c, -U * 1.05 + b * U * 0.72, y - U * 0.62, U * 0.62, U * 0.62, U * 0.08); c.fill(); c.stroke(); }
    }
  } else if (kind === 2){
    /* a paint tank: a round vat with a gauge whose needle swings, a pipe up to the ceiling */
    c.fillStyle = color(OBJ[(id >> 2) % 4 < 0 ? 0 : ((id >> 2) % 4 + 4) % 4]); rr(c, -U * 1, -U * 2.6, U * 2, U * 2.6, U * 0.9); c.fill(); c.stroke();
    c.fillStyle = alpha('earth.snow', 0.35); rr(c, -U * 0.75, -U * 2.3, U * 0.3, U * 1.8, U * 0.15); c.fill();
    c.beginPath(); c.arc(U * 0.3, -U * 1.5, U * 0.42, 0, TAU); c.fillStyle = color('shade.card'); c.fill(); c.stroke();
    const a = -Math.PI * 0.8 + (Math.sin(t * 2 + id) * 0.5 + 0.5) * Math.PI * 0.6; c.beginPath(); c.moveTo(U * 0.3, -U * 1.5); c.lineTo(U * 0.3 + Math.cos(a) * U * 0.34, -U * 1.5 + Math.sin(a) * U * 0.34); c.stroke();
    c.fillStyle = color('toy.steel'); c.fillRect(-U * 0.15, -U * 6, U * 0.3, U * 3.4); c.strokeRect(-U * 0.15, -U * 6, U * 0.3, U * 3.4);
  } else {
    /* a spare robot arm, waving its claw */
    robotArm(c, 0, -U * 0.2, side * -U * 1.2, -U * 2.4 + Math.sin(t * 2.4 + id) * U * 0.3, 0.5 + Math.sin(t * 1.7 + id) * 0.3, U * 1.1, -side, null, color('thing.teal'));
  }
  c.restore();
}
/* crates riding a hook rail high on each side wall */
function hookRail(side, lanes, t){
  const h = H * 0.62, a = sidePt(side, 0, h, lanes), b = sidePt(side, 1.6, h, lanes);
  c.strokeStyle = ink(); c.lineWidth = LW() * 1.5; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
  stream(t, 7, 0.22, (e, id) => {
    const p = sidePt(side, e, h, lanes), U = H * 0.08 * p.s * 1.25;
    if (p.x < -U * 3 || p.x > W + U * 3) return;
    c.save(); c.globalAlpha = fadeFar(e); c.lineWidth = Math.max(1, LW() * p.s);
    c.strokeStyle = ink(); c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x, p.y + U * 0.8); c.stroke();
    c.fillStyle = color(OBJ[((id % 4) + 4) % 4]); rr(c, p.x - U, p.y + U * 0.8, U * 2, U * 1.4, U * 0.15); c.fill(); c.stroke();
    c.strokeStyle = alpha('shade.ink', 0.4); c.beginPath(); c.moveTo(p.x - U, p.y + U * 1.2); c.lineTo(p.x + U, p.y + U * 1.2); c.stroke();
    c.restore();
  });
}
function lookC(lanes, t){
  const { bl, br } = roomBox(lanes, 'c');
  /* the back wall: a big round door with daylight and a moving gear on each side of it (not in the middle of the play) */
  const g = c.createLinearGradient(0, H * 0.06, 0, HZ); g.addColorStop(0, color('room.daylight')); g.addColorStop(1, color('room.glow'));
  c.fillStyle = g; rr(c, W / 2 - (br - bl) * 0.22, H * 0.08, (br - bl) * 0.44, HZ - H * 0.08, (br - bl) * 0.1); c.fill(); c.strokeStyle = ink(); c.lineWidth = LW(); c.stroke();
  for (const sx of [-1, 1]) gear(W / 2 + sx * (br - bl) * 0.36, HZ * 0.45, Math.min(HZ * 0.18, (br - bl) * 0.07), sx < 0 ? 'thing.orange' : 'thing.teal', t * 0.6 * sx);
  for (const side of [-1, 1]) hookRail(side, lanes, t);
  /* the bays: pillars and machines, streaming past */
  for (const side of [-1, 1]) stream(t, 8, 0.22, (e, id) => { pillar(side, e, lanes, H * 0.7); bayThing(side, e + 0.1, id, lanes, t); });
  backMachines(lanes, t, 'c');
  floorLine(bl, br);
}

/* ---------------------------------------------------------------- look D: station gates */
function gate(e, id, lanes, t){
  const d = depth(e), [bl, br] = backEdges(lanes), k = Math.pow(e, 1.25);
  const xl = lerp(bl + W * 0.01, W * 0.025, Math.min(1, k)), xr = lerp(br - W * 0.01, W * 0.975, Math.min(1, k)), gh = H * 0.78 * d.s, pw = Math.max(4, W * 0.03 * d.s), bh = Math.max(4, H * 0.07 * d.s);
  const y = d.y, top = y - gh, part = ((id % 5) + 5) % 5, col = OBJ[part % 4];
  if (top + bh < -10 && e > 1) return;
  if (e > 1.12) return;
  c.save(); c.globalAlpha = fadeFar(e) * (e > 1 ? clamp((1.12 - e) / 0.12) : 1); c.lineWidth = Math.max(1, LW() * d.s); c.strokeStyle = ink();
  for (const x of [xl, xr]){ c.fillStyle = color('toy.steel'); c.fillRect(x - pw / 2, top, pw, gh); c.strokeRect(x - pw / 2, top, pw, gh);
    c.save(); c.beginPath(); c.rect(x - pw / 2, y - pw * 2, pw, pw * 2); c.clip(); c.fillStyle = color('ui.gold'); c.fillRect(x - pw / 2, y - pw * 2, pw, pw * 2); c.fillStyle = ink();
    for (let q = -4; q < 4; q++){ c.beginPath(); c.moveTo(x - pw / 2, y - pw * 2 + q * pw * 0.6); c.lineTo(x + pw / 2, y - pw * 2 + q * pw * 0.6 + pw * 0.5); c.lineTo(x + pw / 2, y - pw * 2 + q * pw * 0.6 + pw * 0.8); c.lineTo(x - pw / 2, y - pw * 2 + q * pw * 0.6 + pw * 0.3); c.closePath(); c.fill(); }
    c.restore(); }
  /* the beam, in the station's colour, with nozzles and lamps under it */
  c.fillStyle = color(col); rr(c, xl - pw, top - bh, xr - xl + pw * 2, bh, bh * 0.3); c.fill(); c.stroke();
  /* chevrons along the beam, pointing the way the line goes */
  c.save(); rr(c, xl - pw, top - bh, xr - xl + pw * 2, bh, bh * 0.3); c.clip(); c.fillStyle = alpha('earth.snow', 0.35);
  for (let x = xl; x < xr; x += bh * 1.6){ c.beginPath(); c.moveTo(x, top - bh * 0.8); c.lineTo(x + bh * 0.5, top - bh * 0.5); c.lineTo(x, top - bh * 0.2); c.lineTo(x + bh * 0.25, top - bh * 0.5); c.closePath(); c.fill(); }
  c.restore();
  const n = 6;
  for (let i = 1; i < n; i++){ const x = lerp(xl, xr, i / n); c.fillStyle = color('toy.steel'); c.beginPath(); c.moveTo(x - bh * 0.3, top); c.lineTo(x + bh * 0.3, top); c.lineTo(x + bh * 0.15, top + bh * 0.5); c.lineTo(x - bh * 0.15, top + bh * 0.5); c.closePath(); c.fill(); c.stroke();
    }
  /* the station's sign: a round plate with its part's picture */
  const r = bh * 1.05, sx = W / 2, sy = top - bh - r * 0.75;
  c.beginPath(); c.arc(sx, sy, r, 0, TAU); c.fillStyle = color('shade.card'); c.fill(); c.lineWidth = Math.max(1, LW() * d.s * 1.4); c.stroke();
  partPic(sx, sy, r * 0.62, part, col);
  c.restore();
}
function partPic(x, y, r, part, col){
  c.save(); c.translate(x, y); c.fillStyle = color(col); c.strokeStyle = ink(); c.lineWidth = r * 0.12; c.lineCap = 'round';
  if (part === 0){ c.beginPath(); c.moveTo(0, -r); c.quadraticCurveTo(r * 0.9, r * 0.1, 0, r * 0.9); c.quadraticCurveTo(-r * 0.9, r * 0.1, 0, -r); c.fill(); c.stroke(); }
  else if (part === 1){ c.beginPath(); c.moveTo(0, r); c.lineTo(0, -r * 0.3); c.stroke(); c.beginPath(); c.arc(0, -r * 0.55, r * 0.38, 0, TAU); c.fill(); c.stroke(); }
  else if (part === 2){ for (const dx of [-0.62, 0, 0.62]){ c.beginPath(); c.arc(dx * r, 0, r * 0.3, 0, TAU); c.fill(); c.stroke(); } }
  else if (part === 3){ rr(c, -r, -r * 0.5, r * 0.45, r, r * 0.12); c.fill(); c.stroke(); rr(c, r * 0.55, -r * 0.5, r * 0.45, r, r * 0.12); c.fill(); c.stroke(); rr(c, -r * 0.45, -r * 0.65, r * 0.9, r * 1.3, r * 0.2); c.fillStyle = color('toy.steel'); c.fill(); c.stroke(); }
  else { star(c, 0, 0, r); c.stroke(); }
  c.restore();
}
function catwalk(side, lanes){
  const h = H * 0.42, a = sidePt(side, 0, h, lanes), b = sidePt(side, 1.6, h, lanes), a2 = sidePt(side, 0, h + H * 0.1, lanes), b2 = sidePt(side, 1.6, h + H * 0.1, lanes);
  c.fillStyle = color('fur.charcoal'); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.lineTo(b.x, b.y + H * 0.03); c.lineTo(a.x, a.y + H * 0.003); c.closePath(); c.fill();
  c.strokeStyle = color('thing.orange'); c.lineWidth = LW() * 1.6; c.beginPath(); c.moveTo(a2.x, a2.y); c.lineTo(b2.x, b2.y); c.stroke();
  for (let i = 0; i < 12; i++){ const e = i / 8, p = sidePt(side, e, h, lanes), q = sidePt(side, e, h + H * 0.1, lanes); c.lineWidth = Math.max(1, LW() * p.s); c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y); c.stroke(); }
}
function vat(side, e, id, lanes, t){
  const p = sidePt(side, e, 0, lanes), U = H * 0.14 * p.s * 1.25, col = OBJ[((id % 4) + 4) % 4];
  if (p.x < -U * 3 || p.x > W + U * 3) return;
  c.save(); c.globalAlpha = fadeFar(e); c.translate(p.x - side * U * 0.9, p.y); c.lineWidth = Math.max(1, LW() * p.s); c.strokeStyle = ink();
  c.fillStyle = color(col); c.beginPath(); c.ellipse(0, -U * 1.2, U, U * 1.2, 0, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = color(col, 'light'); c.beginPath(); c.ellipse(0, -U * 2.3, U * 0.8, U * 0.22, 0, 0, TAU); c.fill(); c.stroke();
  /* a drip of its paint */
  const dy = ((t * 1.3 + id * 0.37) % 1) * U * 0.6; c.fillStyle = color(col); c.beginPath(); c.arc(U * 0.5, -U * 0.25 + dy, U * 0.12, 0, TAU); c.fill();
  c.restore();
}
function lookD(lanes, t){
  const { bl, br } = roomBox(lanes, 'd');
  /* tall windows on the back wall with sky; a row of hanging lamps */
  const n = lanes === 1 ? 3 : 6;
  for (let i = 0; i < n; i++){ const x = lerp(bl, br, (i + 0.5) / n), w = (br - bl) / n * 0.55, y0 = H * 0.07, h = HZ * 0.62;
    const sg = c.createLinearGradient(0, y0, 0, y0 + h); sg.addColorStop(0, color('sky.high')); sg.addColorStop(1, color('sky.low'));
    rr(c, x - w / 2, y0, w, h, w * 0.5); c.fillStyle = sg; c.fill(); c.strokeStyle = ink(); c.lineWidth = LW(); c.stroke();
    c.strokeStyle = color('room.wallShade'); c.lineWidth = LW() * 2; c.beginPath(); c.moveTo(x, y0 + w * 0.2); c.lineTo(x, y0 + h); c.moveTo(x - w / 2, y0 + h * 0.6); c.lineTo(x + w / 2, y0 + h * 0.6); c.stroke(); }
  for (const side of [-1, 1]){ catwalk(side, lanes); stream(t, 6, 0.24, (e, id) => vat(side, e, id + (side > 0 ? 2 : 0), lanes, t)); }
  backMachines(lanes, t, 'd');
  floorLine(bl, br);
}
function gatesOver(lanes, t){ stream(t, 3, 0.26, (e, id) => gate(e, id, lanes, t)); }

/* ---------------------------------------------------------------- look E: the toy machine */
function lookE(lanes, t){
  const { bl, br } = roomBox(lanes, 'e'), bw = br - bl;
  /* the machine: a long cabinet along the back wall with hoppers, chimneys puffing clouds, a window of churning gears */
  const my = HZ * 0.55, mh = HZ - my;
  c.fillStyle = color('zone.rugSlate'); rr(c, bl + bw * 0.04, my, bw * 0.92, mh, bw * 0.02); c.fill(); c.strokeStyle = ink(); c.lineWidth = LW(); c.stroke();
  const ch = lanes === 1 ? 2 : 4;
  for (let i = 0; i < ch; i++){
    const x = lerp(bl + bw * 0.12, br - bw * 0.12, ch === 1 ? 0.5 : i / (ch - 1)), cw = bw * 0.05;
    c.fillStyle = color('zone.rugRoof'); c.fillRect(x - cw / 2, my - HZ * 0.3, cw, HZ * 0.3); c.strokeRect(x - cw / 2, my - HZ * 0.3, cw, HZ * 0.3);
    c.fillStyle = color('zone.rugGold'); c.fillRect(x - cw * 0.65, my - HZ * 0.33, cw * 1.3, HZ * 0.05); c.strokeRect(x - cw * 0.65, my - HZ * 0.33, cw * 1.3, HZ * 0.05);
    for (let p = 0; p < 3; p++){ const k = ((t * 0.5 + p / 3 + i * 0.13) % 1), r = cw * (0.4 + k * 0.9); c.globalAlpha = 1 - k; c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(x + Math.sin(k * 5 + i) * cw * 0.4, my - HZ * 0.36 - k * HZ * 0.4, r, 0, TAU); c.fill(); c.globalAlpha = 1; }
  }
  /* a tube of coloured balls running along the top of the machine */
  const ty = my + mh * 0.22; c.fillStyle = alpha('earth.snow', 0.6); rr(c, bl + bw * 0.06, ty - mh * 0.1, bw * 0.88, mh * 0.2, mh * 0.1); c.fill(); c.stroke();
  for (let b = 0; b < 30; b++){ const x = bl + bw * 0.07 + ((b / 30 + t * 0.12) % 1) * bw * 0.86; c.beginPath(); c.arc(x, ty, mh * 0.07, 0, TAU); c.fillStyle = color(OBJ[b % 4]); c.fill(); c.lineWidth = 1.5; c.stroke(); }
  /* round portholes showing gears turning */
  const np = lanes === 1 ? 2 : 5;
  for (let i = 0; i < np; i++){ const x = lerp(bl + bw * 0.2, br - bw * 0.2, np === 1 ? 0.5 : i / (np - 1)), y = my + mh * 0.62, r = Math.min(mh * 0.26, bw * 0.04);
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = color('zone.rugWallLow'); c.fill(); c.lineWidth = LW(); c.stroke();
    c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); gear(x - r * 0.3, y, r * 0.6, 'zone.rugGold', t * (i % 2 ? 1 : -1)); gear(x + r * 0.45, y - r * 0.3, r * 0.42, 'zone.curtain', -t * 1.4); c.restore();
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.lineWidth = LW() * 2; c.strokeStyle = color('toy.steel'); c.stroke(); c.lineWidth = LW(); c.strokeStyle = ink(); c.stroke(); }
  /* a conveyor of boxed finished toys going across the back wall, above the machine */
  const cy = my - H * 0.012, U = Math.min(H * 0.032, bw * 0.03); c.fillStyle = color('toy.steel'); c.fillRect(bl, cy, bw, H * 0.01); c.strokeRect(bl - 2, cy, bw + 4, H * 0.01);
  c.save(); c.beginPath(); c.rect(bl, 0, bw, HZ); c.clip();
  for (let b = 0; b < 12; b++){ const x = bl + ((b / 12 + t * 0.05) % 1) * (bw + U * 4) - U * 2, by = cy - U * 1.7;
    c.fillStyle = color('zone.cream'); rr(c, x - U * 0.7, by, U * 1.4, U * 1.7, U * 0.15); c.fill(); c.strokeStyle = ink(); c.lineWidth = 2; c.stroke();
    c.fillStyle = fav(['sky', 'green', 'yellow', 'pink', 'purple', 'orange'][b % 6]); rr(c, x - U * 0.32, by + U * 0.3, U * 0.64, U * 0.64, U * 0.12); c.fill(); c.stroke();
    c.fillStyle = color('ui.gold'); star(c, x, by + U * 1.3, U * 0.2); c.stroke(); }
  c.restore();
  /* the side shelves of finished toys, streaming past */
  for (const side of [-1, 1]) stream(t, 7, 0.22, (e, id) => shelf(side, e, id, lanes));
  floorLine(bl, br);
}
function shelf(side, e, id, lanes){
  const p = sidePt(side, e, 0, lanes), U = H * 0.13 * p.s * 1.25;
  if (p.x < -U * 4 || p.x > W + U * 4) return;
  c.save(); c.globalAlpha = fadeFar(e); c.translate(p.x - side * U * 0.8, p.y); c.lineWidth = Math.max(1, LW() * p.s); c.strokeStyle = ink();
  c.fillStyle = color('zone.rugBoard'); for (const sx of [-1, 1]){ c.fillRect(sx * U * 1.25 - U * 0.09, -U * 4.6, U * 0.18, U * 4.6); c.strokeRect(sx * U * 1.25 - U * 0.09, -U * 4.6, U * 0.18, U * 4.6); }
  for (let r = 0; r < 4; r++){
    const y = -U * (0.4 + r * 1.1); c.fillStyle = color('zone.rugWood'); c.fillRect(-U * 1.35, y, U * 2.7, U * 0.14); c.strokeRect(-U * 1.35, y, U * 2.7, U * 0.14);
    for (let b = 0; b < 2; b++){ const bx = -U * 0.6 + b * U * 1.2, T = U * 0.24, seat = ['sky', 'green', 'yellow', 'pink', 'purple'][(b + r + ((id % 5) + 5)) % 5];
      drawToy(c, kidBody(STAND, T, bx, y - T * FEET), fav(seat), 5); }
  }
  c.restore();
}

/* with two or more children the side walls are thin, so the factory also stands on the back wall between the belts' tunnels: presses and pipes (C), paint vats (D) */
function backMachines(lanes, t, look){
  if (lanes < 2) return;
  for (let k = 0; k <= lanes; k++){
    const x = k === 0 ? laneX(W, lanes, 0) - W / lanes * 0.5 : k === lanes ? laneX(W, lanes, lanes - 1) + W / lanes * 0.5 : (laneX(W, lanes, k - 1) + laneX(W, lanes, k)) / 2;
    if (x < W * 0.08 || x > W * 0.92) continue;
    const U = H * 0.045; c.save(); c.translate(x, HZ); c.lineWidth = LW(); c.strokeStyle = ink();
    if (look === 'c'){
      const down = Math.pow(Math.max(0, Math.sin(t * 3 + k)), 6);
      c.fillStyle = color('thing.orange'); rr(c, -U * 1.1, -U * 3.2, U * 2.2, U * 0.6, U * 0.15); c.fill(); c.stroke();
      for (const sx of [-1, 1]){ c.fillRect(sx * U * 0.9 - U * 0.15, -U * 2.6, U * 0.3, U * 2.6); c.strokeRect(sx * U * 0.9 - U * 0.15, -U * 2.6, U * 0.3, U * 2.6); }
      rr(c, -U * 0.5, -U * 2.0 + down * U * 0.9, U, U * 0.35, U * 0.08); c.fillStyle = color('toy.steel'); c.fill(); c.stroke();
      rr(c, -U * 1.1, -U * 0.5, U * 2.2, U * 0.5, U * 0.1); c.fillStyle = color('fur.charcoal'); c.fill(); c.stroke();
      c.fillStyle = color('toy.steel'); c.fillRect(-U * 0.12, -U * 6.5, U * 0.24, U * 3.3); c.strokeRect(-U * 0.12, -U * 6.5, U * 0.24, U * 3.3);
    } else {
      const col = OBJ[k % 4];
      c.fillStyle = color(col); c.beginPath(); c.ellipse(0, -U * 1.3, U * 1.1, U * 1.3, 0, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = color(col, 'light'); c.beginPath(); c.ellipse(0, -U * 2.5, U * 0.85, U * 0.22, 0, 0, TAU); c.fill(); c.stroke();
    }
    c.restore();
  }
}
function gear(x, y, r, n, a){
  c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = color(n); c.strokeStyle = ink(); c.lineWidth = Math.max(1.5, r * 0.06);
  c.beginPath(); for (let i = 0; i < 20; i++){ const ang = i / 20 * TAU, q = i % 2 ? r * 0.82 : r; c.lineTo(Math.cos(ang) * q, Math.sin(ang) * q); } c.closePath(); c.fill(); c.stroke();
  c.beginPath(); c.arc(0, 0, r * 0.3, 0, TAU); c.fillStyle = tone(color(n), 'shade'); c.fill(); c.stroke();
  c.restore();
}

/* ---------------------------------------------------------------- the play: one tester every 3.4 s, the toy gets into its shape, passes, gets a part */
const SHAPES = ['y', 't', 'star', 'lean-left', 'goal', 'kick-right'], P = 3.4, baked = new Map();
function play(lanes, t, look){
  const L = laneSizes(W, H, lanes), cyc = Math.floor(t / P), u = (t % P) / P, id = SHAPES[cyc % SHAPES.length], colour = cyc % 4;
  for (let k = 0; k < lanes; k++) belt(laneX(W, lanes, k), L.wallW, t, look);
  const key = id + colour + lanes; if (!baked.has(key)) baked.set(key, bakeWall({ id, colour }, L.wallW, L.wallH, L.torso));
  const a = approachAt(Math.min(1, u / 0.9), HZ, FL), here = u >= 0.9;
  if (!here) for (let k = 0; k < lanes; k++) drawWall(c, { id, colour }, baked.get(key), laneX(W, lanes, k), a.foot, L.wallW, L.wallH, a.s, { lights: u > 0.6 ? 'cue' : 'off' });
  const into = clamp((u - 0.45) / 0.3), from = anglesOf(id), stage = (cyc + (here ? 1 : 0)) % 6;
  for (let k = 0; k < lanes; k++){
    const x = laneX(W, lanes, k), ang = {}; for (const kk of ['armL', 'armR', 'legL', 'legR']) ang[kk] = STAND[kk].map((v, i) => lerp(v, from[kk][i], into)); ang.lean = lerp(0, from.lean || 0, into);
    c.fillStyle = alpha('shade.shadow', 0.22); c.beginPath(); c.ellipse(x, FL - L.torso * 0.05, L.torso * 0.9, L.torso * 0.13, 0, 0, TAU); c.fill();
    const seat = SEATS[k], st = (stage + k * 2) % 6;
    drawToy(c, kidBody(ang, L.torso, x, FL - L.torso * FEET), fav(seat), st);
    if (st === 5) doneStamp(c, x + L.torso * (lanes === 1 ? 1.5 : 0.9), FL - L.torso * (lanes === 1 ? 2.9 : 3.3), L.torso * (lanes === 1 ? 0.55 : 0.38), 1);
  }
  if (here) for (let k = 0; k < lanes; k++) drawWall(c, { id, colour }, baked.get(key), laneX(W, lanes, k), FL, L.wallW, L.wallH, 1, { glow: 1, lights: 'pass' });
  if (lanes === 1){ const T = L.torso, x = laneX(W, 1, 0); robotArm(c, x + Math.min(L.laneW * 0.4, T * 3.2), FL - T * 0.3, x + T * 0.5, FL - T * 2.4, 0, T, 1, null, fav('sky')); }
  for (let k = 0; k < lanes; k++) buildTray(c, laneX(W, lanes, k), H * 0.972, Math.min(H * 0.03, L.laneW * 0.045), fav(SEATS[k]), (stage + k * 2) % 6 === 5 ? 5 : (stage + k * 2) % 6);
}
function hud(n, clock, count){
  c.save(); c.font = `800 46px ${FONT}`; c.textBaseline = 'middle';
  if (n === 1){ rr(c, 150, 62, 170, 70, 35); c.fillStyle = color('shade.card'); c.fill(); c.strokeStyle = ink(); c.lineWidth = 4; c.stroke(); face(190, 97, 0); c.fillStyle = ink(); c.textAlign = 'right'; c.fillText(String(count), 292, 99); }
  else for (let i = 0; i < n; i++) face(190 + i * 64, 97, i);
  c.textAlign = 'left'; c.fillStyle = ink(); c.beginPath(); c.arc(W - 200, 97, 20, 0, TAU); c.strokeStyle = color('ui.gold'); c.lineWidth = 8; c.stroke(); c.fillText(clock, W - 165, 99);
  c.restore();
}
function face(x, y, i){ rr(c, x - 24, y - 24, 48, 48, 12); c.fillStyle = fav(SEATS[i]); c.fill(); c.strokeStyle = ink(); c.lineWidth = 3; c.stroke(); c.fillStyle = ink(); for (const d of [-8, 8]){ c.beginPath(); c.ellipse(x + d, y - 2, 3.5, 6, 0, 0, TAU); c.fill(); } }

/* ---------------------------------------------------------------- look C2: the assembly hall, calmer (owner, 2026-12-10: "tone down the background a little bit
   more ... it should still feel more 'background' and the movement should line up with the conveyor belt").
   Fewer, paler things with soft lines, a haze over the hall, no waving arms; and every bay rides the belt's own perspective at the belt's own speed: the belt's
   ribs are at s = 0.04 + 0.96 z^2 down the screen (y = HZ + (H - HZ) s) and run at BELT_RUN z a second, and so are the pillars, bays and crates. */
const BELT_RUN = 2.3 / 16;
const beltS = (z) => 0.04 + 0.96 * z * z;
function wallAt(side, z, h, lanes){
  const [bl, br] = backEdges(lanes), s = beltS(z), k = (s - 0.04) / 0.96;
  const x0 = side < 0 ? bl : br, x1 = side < 0 ? -W * 0.25 : W * 1.25;
  return { x: lerp(x0, x1, k), y: HZ + (H - HZ) * s - h * s, s };
}
function rideBelt(t, n, fn){
  const items = [];
  for (let i = 0; i < n; i++){ const raw = i / n + t * BELT_RUN; items.push({ z: (raw % 1) * 1.15, id: i - n * Math.floor(raw) }); }
  items.sort((a, b) => a.z - b.z).forEach(it => fn(it.z, it.id));
}
function lookC2(lanes, t){
  SOFT = true;
  const { bl, br } = roomBox(lanes, 'c');
  const g = c.createLinearGradient(0, H * 0.06, 0, HZ); g.addColorStop(0, color('room.daylight')); g.addColorStop(1, color('room.glow'));
  c.fillStyle = g; rr(c, W / 2 - (br - bl) * 0.2, H * 0.1, (br - bl) * 0.4, HZ - H * 0.1, (br - bl) * 0.1); c.fill(); c.strokeStyle = ink(); c.lineWidth = LW(); c.stroke();
  /* crates on the high rails, and the bays: a pillar, then a press, a shelf or a tank, all riding with the belt */
  for (const side of [-1, 1]){
    const h = H * 0.6, a = wallAt(side, 0, h, lanes), b = wallAt(side, 1.15, h, lanes);
    c.strokeStyle = ink(); c.lineWidth = LW(); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
    rideBelt(t, 8, (z, id) => { const p = wallAt(side, z, h, lanes), U = H * 0.07 * p.s; c.save(); c.globalAlpha = clamp(z / 0.25);
      c.lineWidth = Math.max(1, LW() * p.s); c.strokeStyle = ink(); c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x, p.y + U * 0.7); c.stroke();
      c.fillStyle = color(OBJ[((id % 2) + 2) % 2]); rr(c, p.x - U, p.y + U * 0.7, U * 2, U * 1.3, U * 0.15); c.fill(); c.stroke(); c.restore(); });
    rideBelt(t, 7, (z, id) => {
      const a0 = wallAt(side, z, 0, lanes), a1 = wallAt(side, z, H * 0.7, lanes), w = W * 0.04 * a0.s;
      c.save(); c.globalAlpha = clamp(z / 0.25); c.lineWidth = Math.max(1, LW() * a0.s); c.strokeStyle = ink();
      c.fillStyle = color('thing.teal'); c.fillRect(a0.x - w / 2, a1.y, w, a0.y - a1.y); c.strokeRect(a0.x - w / 2, a1.y, w, a0.y - a1.y);
      c.restore();
      const zb = z + 0.5 / 7 * 1.15, p = wallAt(side, zb, 0, lanes), U = H * 0.19 * p.s, kind = ((id % 3) + 3) % 3;
      if (p.x < -U * 3 || p.x > W + U * 3) return;
      c.save(); c.globalAlpha = clamp(zb / 0.25); c.translate(p.x - side * U * 0.5, p.y); c.lineWidth = Math.max(1, LW() * p.s); c.strokeStyle = ink(); c.lineJoin = 'round';
      if (kind === 0){
        const down = Math.pow(Math.max(0, Math.sin(t * 2 + id)), 6);
        c.fillStyle = color('thing.orange'); rr(c, -U * 1.1, -U * 3.2, U * 2.2, U * 0.6, U * 0.15); c.fill(); c.stroke();
        for (const sx of [-1, 1]){ c.fillRect(sx * U * 0.9 - U * 0.15, -U * 2.6, U * 0.3, U * 2.4); c.strokeRect(sx * U * 0.9 - U * 0.15, -U * 2.6, U * 0.3, U * 2.4); }
        rr(c, -U * 0.5, -U * 2.0 + down * U * 0.9, U, U * 0.35, U * 0.08); c.fillStyle = color('toy.steel'); c.fill(); c.stroke();
        rr(c, -U * 1.1, -U * 0.5, U * 2.2, U * 0.5, U * 0.1); c.fillStyle = color('shade.mid'); c.fill(); c.stroke();
      } else if (kind === 1){
        c.fillStyle = color('room.woodLight'); for (const sx of [-1, 1]) c.fillRect(sx * U * 1.1 - U * 0.08, -U * 3.3, U * 0.16, U * 3.3);
        for (let r = 0; r < 3; r++){ const y = -U * (0.9 + r * 1.1); c.fillStyle = color('room.woodLight'); c.fillRect(-U * 1.2, y, U * 2.4, U * 0.14);
          for (let b = 0; b < 3; b++){ c.fillStyle = color(OBJ[(b + r) % 2]); rr(c, -U * 1.05 + b * U * 0.72, y - U * 0.62, U * 0.62, U * 0.62, U * 0.08); c.fill(); c.stroke(); } }
      } else {
        c.fillStyle = color('thing.teal'); rr(c, -U * 1, -U * 2.6, U * 2, U * 2.6, U * 0.9); c.fill(); c.stroke();
        c.beginPath(); c.arc(U * 0.3, -U * 1.5, U * 0.42, 0, TAU); c.fillStyle = color('shade.card'); c.fill(); c.stroke();
      }
      c.restore();
    });
  }
  /* the haze: the hall sits back behind the belts and the toys */
  backMachines(lanes, t, 'c');
  c.fillStyle = alpha('shade.paper', 0.22); c.fillRect(0, 0, W, H);
  floorLine(bl, br);
  SOFT = false;
}
/* ---------------------------------------------------------------- look C3: the assembly hall as one long map, seen by one camera (owner, 2026-12-10: "Is there a reason
   the movement doesn't align with the conveyor belt? Does it make sense to build the actual level as a long map, and things are put in a specific place so you can
   tell we are really moving past it?").
   The level is a list of things at fixed distances along the line (pillars, presses, shelves, tanks, lamps, the testers). The camera rides the line at one steady
   speed, and everything (the belt's ribs and rollers, the testers, the walls and what stands by them, the lamps overhead) is drawn by the same perspective: at
   distance z (1 = where the toy stands) a thing is 1/z of its size and stands at y = YV + (FL - YV) / z. Nothing loops or is faked: a pillar you pass is gone.
   With more children the side walls move out of view, so the lamps and girders overhead (which span every lane) carry the passing.
   Colours: greys and steel with one quiet teal, under a haze that thickens with distance, so the hall sits behind the toys and the testers. */
const YV = H * 0.215, SPEED = 2.2, ZFOG = 12, ZNEAR = 0.9;
const yAt = (z) => YV + (FL - YV) / z;
const C3 = { wall: 'space.dust', floor: 'toy.steel', thing: 'shade.card', dark: 'shade.mid', accent: 'thing.teal', haze: 'shade.paper' };
const fog = (z) => clamp(1 - (z - ZFOG * 0.55) / (ZFOG * 0.45));
/* the map: what stands where along the line (distance from the start, in toy-heights); one fixed list, the same every round */
const MAP = (() => {
  const m = [];
  for (let d = 2; d < 260; d += 3.2){
    m.push({ d, kind: 'pillar' });
    m.push({ d, kind: 'girder' });
    const n = Math.round(d / 3.2);
    m.push({ d: d + 1.6, kind: ['press', 'shelf', 'tank', 'shelf', 'press', 'crates'][n % 6], side: n % 2 ? 1 : -1 });
    m.push({ d: d + 1.6, kind: ['tank', 'press', 'shelf', 'crates', 'shelf', 'press'][n % 6], side: n % 2 ? -1 : 1 });
  }
  return m;
})();
function wallX(lanes){ return lanes === 1 ? 1500 : lanes === 2 ? 2600 : 5200; }
function hallC3(lanes, cam, XwOver){
  const Xw = XwOver || wallX(lanes), cx = W / 2, yv = YV;
  /* the ceiling and walls behind everything, then the floor and the far haze */
  c.fillStyle = color(C3.wall); c.fillRect(0, 0, W, H);
  const fg = c.createLinearGradient(0, yv, 0, H); fg.addColorStop(0, color(C3.haze)); fg.addColorStop(0.25, color(C3.floor, 'light')); fg.addColorStop(1, color(C3.floor));
  c.fillStyle = fg; c.fillRect(0, yv, W, H - yv);
  /* the walls: everything above the line where each wall meets the floor */
  for (const side of [-1, 1]){
    const xf = cx + side * Xw / 60, xn = cx + side * Xw / ZNEAR;
    c.beginPath(); c.moveTo(xf, yAt(60)); c.lineTo(xn, yAt(ZNEAR)); c.lineTo(side < 0 ? -10 : W + 10, yAt(ZNEAR)); c.lineTo(side < 0 ? -10 : W + 10, -10); c.lineTo(xf, -10); c.closePath();
    c.fillStyle = color(C3.wall); c.fill();
    /* a darker skirting where the wall meets the floor, so the hall reads */
    c.beginPath(); c.moveTo(xf, yAt(60)); c.lineTo(xn, yAt(ZNEAR)); c.lineTo(xn, yAt(ZNEAR) - 160 / ZNEAR); c.lineTo(xf, yAt(60) - 160 / 60); c.closePath(); c.fillStyle = color(C3.dark, 'light'); c.fill();
  }
  /* the far end: a soft glow, the hall going on */
  const hz = c.createRadialGradient(cx, yv, 10, cx, yv, W * 0.35); hz.addColorStop(0, alpha(C3.haze, 1)); hz.addColorStop(1, alpha(C3.haze, 0));
  c.fillStyle = hz; c.fillRect(0, 0, W, H * 0.6);
  /* the floor joints across the hall, fixed on the floor (so they pass at the camera's speed) */
  c.strokeStyle = alpha('shade.mid', 0.25); c.lineWidth = 2;
  for (let d = Math.ceil(cam); d < cam + 40; d += 1){ const z = d - cam; if (z < ZNEAR) continue; const y = yAt(z); c.globalAlpha = fog(z); c.beginPath(); c.moveTo(cx - Xw / z, y); c.lineTo(cx + Xw / z, y); c.stroke(); }
  c.globalAlpha = 1;
  /* the map's things, far ones first */
  const vis = MAP.map(it => ({ ...it, z: it.d - cam })).filter(it => it.z > ZNEAR * 0.6 && it.z < ZFOG).sort((a, b) => b.z - a.z);
  for (const it of vis) drawMapThing(it, lanes, Xw);
}
function drawMapThing(it, lanes, Xw){
  const z = it.z, s = 1 / z, y = yAt(z), cx = W / 2, T = H * 0.1 * s;
  c.save(); c.globalAlpha = fog(z); c.lineJoin = 'round'; c.strokeStyle = color('shade.mid'); c.lineWidth = Math.max(1, 3 * s);
  if (it.kind === 'pillar'){
    for (const side of [-1, 1]){
      const x = cx + side * Xw * s, w = 120 * s, top = yAt(z) - 1300 * s;
      if (x + w < 0 || x - w > W) continue;
      c.fillStyle = color('toy.steel'); c.fillRect(x - w / 2, top, w, y - top); c.strokeRect(x - w / 2, top, w, y - top);
      c.fillStyle = alpha(C3.accent, 0.55); c.fillRect(x - w / 2, y - 90 * s, w, 30 * s);
    }
  } else if (it.kind === 'girder'){
    /* a girder across the ceiling, with a lamp over each lane */
    const yc = yAt(z) - 1300 * s, bh = 40 * s;
    if (yc + bh > 0){
      c.fillStyle = color(C3.dark); c.fillRect(cx - Xw * s, yc - bh, Xw * s * 2, bh); c.strokeRect(cx - Xw * s, yc - bh, Xw * s * 2, bh);
      const n = Math.max(2, lanes);
      for (let i = 0; i < n; i++){
        const lx = lanes === 1 ? cx + (i ? 1 : -1) * 420 * s : laneX(W, lanes, i) + (cx - laneX(W, lanes, i)) * (1 - s * 0) * 0, ly = yc + 160 * s, r = 46 * s;
        c.beginPath(); c.moveTo(lx, yc); c.lineTo(lx, ly - r * 0.5); c.stroke();
        c.beginPath(); c.moveTo(lx - r * 1.3, ly + r * 0.6); c.quadraticCurveTo(lx, ly - r * 1.3, lx + r * 1.3, ly + r * 0.6); c.closePath(); c.fillStyle = color(C3.dark, 'light'); c.fill(); c.stroke();
        c.beginPath(); c.arc(lx, ly + r * 0.62, r * 0.42, 0, Math.PI); c.fillStyle = color('room.glow'); c.fill();
      }
    }
  } else {
    const x = cx + it.side * (Xw - 300) * s, U = 130 * s;
    if (x + U * 2 < 0 || x - U * 2 > W){ c.restore(); return; }
    c.translate(x, y);
    if (it.kind === 'press'){
      c.fillStyle = color(C3.thing); rr(c, -U * 1.1, -U * 3.2, U * 2.2, U * 0.6, U * 0.15); c.fill(); c.stroke();
      for (const sx of [-1, 1]){ c.fillRect(sx * U * 0.9 - U * 0.15, -U * 2.6, U * 0.3, U * 2.4); c.strokeRect(sx * U * 0.9 - U * 0.15, -U * 2.6, U * 0.3, U * 2.4); }
      rr(c, -U * 0.5, -U * 2.0, U, U * 0.35, U * 0.08); c.fillStyle = color('toy.steel'); c.fill(); c.stroke();
      rr(c, -U * 1.1, -U * 0.5, U * 2.2, U * 0.5, U * 0.1); c.fillStyle = color(C3.dark); c.fill(); c.stroke();
    } else if (it.kind === 'shelf'){
      c.fillStyle = color(C3.dark); for (const sx of [-1, 1]) c.fillRect(sx * U * 1.1 - U * 0.08, -U * 3.3, U * 0.16, U * 3.3);
      for (let r = 0; r < 3; r++){ const yy = -U * (0.9 + r * 1.1); c.fillStyle = color(C3.dark); c.fillRect(-U * 1.2, yy, U * 2.4, U * 0.12);
        for (let b = 0; b < 3; b++){ c.fillStyle = color((b + r) % 3 ? C3.thing : 'toy.steel'); rr(c, -U * 1.05 + b * U * 0.72, yy - U * 0.6, U * 0.6, U * 0.6, U * 0.08); c.fill(); c.stroke(); } }
    } else if (it.kind === 'tank'){
      c.fillStyle = color(C3.thing); rr(c, -U, -U * 2.6, U * 2, U * 2.6, U * 0.9); c.fill(); c.stroke();
      c.beginPath(); c.arc(U * 0.3, -U * 1.5, U * 0.4, 0, TAU); c.fillStyle = color('shade.card'); c.fill(); c.stroke();
      c.fillStyle = alpha(C3.accent, 0.55); c.fillRect(-U, -U * 0.7, U * 2, U * 0.2);
    } else {
      for (const [bx, by] of [[-0.6, 0], [0.55, 0], [0, -1]]){ c.fillStyle = color(by ? 'toy.steel' : C3.thing); rr(c, (bx - 0.5) * U, (by - 1) * U, U, U, U * 0.08); c.fill(); c.stroke(); }
    }
  }
  c.restore();
}
/* the belt in the same camera: its ribs and rollers are fixed to the belt, and the belt moves with the hall (we ride the line) */
function beltC3(x, hw1, cam){
  const ink = color('shade.ink'), zf = 40;
  c.fillStyle = color('toy.steel');
  c.beginPath(); c.moveTo(x - hw1 * 1.18 / zf, yAt(zf)); c.lineTo(x + hw1 * 1.18 / zf, yAt(zf)); c.lineTo(x + hw1 * 1.18 / ZNEAR, yAt(ZNEAR)); c.lineTo(x - hw1 * 1.18 / ZNEAR, yAt(ZNEAR)); c.closePath(); c.fill();
  c.strokeStyle = ink; c.lineWidth = LW(); c.stroke();
  c.fillStyle = color('fur.charcoal');
  c.beginPath(); c.moveTo(x - hw1 / zf, yAt(zf)); c.lineTo(x + hw1 / zf, yAt(zf)); c.lineTo(x + hw1 / ZNEAR, yAt(ZNEAR)); c.lineTo(x - hw1 / ZNEAR, yAt(ZNEAR)); c.closePath(); c.fill();
  for (let d = Math.ceil(cam / 0.5) * 0.5; d < cam + zf; d += 0.5){
    const z = d - cam; if (z < ZNEAR) continue; const y = yAt(z), hw = hw1 / z;
    c.strokeStyle = alpha('earth.snow', 0.16 * fog(z * 0.7)); c.lineWidth = Math.max(1, 8 / z); c.beginPath(); c.moveTo(x - hw, y); c.lineTo(x + hw, y); c.stroke();
  }
  for (let d = Math.ceil(cam); d < cam + 20; d += 1){
    const z = d - cam; if (z < ZNEAR) continue; const y = yAt(z), hw = hw1 * 1.09 / z, r = 14 / z;
    for (const sd of [-1, 1]){ c.globalAlpha = fog(z * 0.7); c.beginPath(); c.arc(x + sd * hw, y, r, 0, TAU); c.fillStyle = color('ui.gold'); c.fill(); c.strokeStyle = ink; c.lineWidth = Math.max(1, r * 0.25); c.stroke(); }
  }
  c.globalAlpha = 1;
  /* the fog over the belt's far end */
  const g = c.createLinearGradient(0, yAt(zf), 0, yAt(ZFOG * 0.6)); g.addColorStop(0, alpha(C3.haze, 1)); g.addColorStop(1, alpha(C3.haze, 0));
  c.fillStyle = g; c.fillRect(x - hw1 * 1.2 / (ZFOG * 0.6), yAt(zf) - 2, hw1 * 2.4 / (ZFOG * 0.6), yAt(ZFOG * 0.6) - yAt(zf) + 2);
}
/* ---------------------------------------------------------------- look C4: everyone on one wide belt (owner, 2026-12-10: "is there a way all four players can share one lane
   and still be visible?"). One belt down the middle of the hall, wide enough for the toys side by side (each as big as in the four-lane view), and one wide
   tester gantry with a hole for each child, which rides the line in the same camera. With one belt the hall's walls can come in close again, so the machines
   along the sides show with four children too. */
function playC4(lanes, t){
  const L = laneSizes(W, H, lanes), cam = SPEED * t, hw1 = lanes === 1 ? L.wallW * 0.6 : W * (lanes === 2 ? 0.43 : 0.47);
  const Xw = lanes === 1 ? wallX(1) : hw1 * 1.18 + W * 0.16;
  hallC3(lanes, cam, Xw);
  beltC3(W / 2, hw1, cam);
  const cyc = Math.floor(t / P), u = (t % P) / P;
  const gantry = (zT, cycle, o) => {
    const s = 1 / zT, y = yAt(zT), ids = [], keys = [];
    for (let k = 0; k < lanes; k++){
      const id = SHAPES[(cycle + k * 0) % SHAPES.length], colour = cycle % 4, key = id + colour + lanes;
      if (!baked.has(key)) baked.set(key, bakeWall({ id, colour }, L.wallW, L.wallH, L.torso));
      ids.push(id); keys.push(key);
    }
    c.save(); c.globalAlpha = (o.alpha ?? 1) * fog(zT);
    /* one long beam over all the holes, in steel, with a light over each */
    const x0 = W / 2 + (laneX(W, lanes, 0) - L.wallW * 0.56 - W / 2) * s, x1 = W / 2 + (laneX(W, lanes, lanes - 1) + L.wallW * 0.56 - W / 2) * s;
    const top = y - L.wallH * s * 1.2, bh = L.wallH * s * 0.09;
    c.fillStyle = color('toy.steel'); c.strokeStyle = ink(); c.lineWidth = Math.max(1, LW() * s);
    for (const x of [x0, x1]){ c.fillRect(x - bh * 0.4, top, bh * 0.8, y - top); c.strokeRect(x - bh * 0.4, top, bh * 0.8, y - top); }
    rr(c, x0 - bh * 0.6, top - bh, x1 - x0 + bh * 1.2, bh * 1.3, bh * 0.4); c.fill(); c.stroke();
    for (let k = 0; k < lanes; k++){
      const x = W / 2 + (laneX(W, lanes, k) - W / 2) * s;
      drawWall(c, { id: ids[k], colour: cycle % 4 }, baked.get(keys[k]), x, y, L.wallW, L.wallH, s, o.wall);
    }
    c.restore();
  };
  const zT = (P * (cyc + 1) - t) * SPEED + 1, here = zT <= 1.06, zT2 = zT + P * SPEED;
  if (zT2 < ZFOG) gantry(zT2, cyc + 1, { wall: { lights: 'off' } });
  if (!here) gantry(zT, cyc, { wall: { lights: zT < 4 ? 'cue' : 'off' } });
  const into = clamp((u - 0.45) / 0.3), from = anglesOf(SHAPES[cyc % SHAPES.length]), stage = (cyc + (here ? 1 : 0)) % 6;
  for (let k = 0; k < lanes; k++){
    const x = laneX(W, lanes, k), ang = {}; for (const kk of ['armL', 'armR', 'legL', 'legR']) ang[kk] = STAND[kk].map((v, i) => lerp(v, from[kk][i], into)); ang.lean = lerp(0, from.lean || 0, into);
    c.fillStyle = alpha('shade.shadow', 0.22); c.beginPath(); c.ellipse(x, FL - L.torso * 0.05, L.torso * 0.9, L.torso * 0.13, 0, 0, TAU); c.fill();
    const st = (stage + k * 2) % 6;
    drawToy(c, kidBody(ang, L.torso, x, FL - L.torso * FEET), fav(SEATS[k]), st);
    if (st === 5) doneStamp(c, x + L.torso * 0.9, FL - L.torso * 3.3, L.torso * 0.38, 1);
  }
  if (zT > 0.6 && zT < 1.06) gantry(zT, cyc, { alpha: clamp((zT - 0.6) / 0.4), wall: { glow: 1, lights: 'pass' } });
  for (let k = 0; k < lanes; k++){ const st = (stage + k * 2) % 6; buildTray(c, laneX(W, lanes, k), H * 0.972, Math.min(H * 0.03, L.laneW * 0.045), fav(SEATS[k]), st); }
}
function playC3(lanes, t){
  const L = laneSizes(W, H, lanes), cam = SPEED * t;
  hallC3(lanes, cam);
  for (let k = 0; k < lanes; k++) beltC3(laneX(W, lanes, k), L.wallW * 0.6, cam);
  /* the testers stand on the map: tester k at distance SPEED * P * (k + 1); we reach it at t = P * (k + 1) */
  const cyc = Math.floor(t / P), u = (t % P) / P, id = SHAPES[cyc % SHAPES.length], colour = cyc % 4;
  const key = id + colour + lanes; if (!baked.has(key)) baked.set(key, bakeWall({ id, colour }, L.wallW, L.wallH, L.torso));
  const zT = (P * (cyc + 1) - t) * SPEED + 1, here = zT <= 1.06;
  /* the next one, far behind it, in the fog */
  const id2 = SHAPES[(cyc + 1) % SHAPES.length], col2 = (cyc + 1) % 4, key2 = id2 + col2 + lanes, zT2 = zT + P * SPEED;
  if (!baked.has(key2)) baked.set(key2, bakeWall({ id: id2, colour: col2 }, L.wallW, L.wallH, L.torso));
  for (let k = 0; k < lanes; k++){
    const x = laneX(W, lanes, k);
    if (zT2 < ZFOG){ c.save(); c.globalAlpha = fog(zT2); drawWall(c, { id: id2, colour: col2 }, baked.get(key2), x, yAt(zT2), L.wallW, L.wallH, 1 / zT2, { lights: 'off' }); c.restore(); }
    if (!here){ c.save(); c.globalAlpha = fog(zT); drawWall(c, { id, colour }, baked.get(key), x, yAt(zT), L.wallW, L.wallH, 1 / zT, { lights: zT < 4 ? 'cue' : 'off' }); c.restore(); }
  }
  const into = clamp((u - 0.45) / 0.3), from = anglesOf(id), stage = (cyc + (here ? 1 : 0)) % 6;
  for (let k = 0; k < lanes; k++){
    const x = laneX(W, lanes, k), ang = {}; for (const kk of ['armL', 'armR', 'legL', 'legR']) ang[kk] = STAND[kk].map((v, i) => lerp(v, from[kk][i], into)); ang.lean = lerp(0, from.lean || 0, into);
    c.fillStyle = alpha('shade.shadow', 0.22); c.beginPath(); c.ellipse(x, FL - L.torso * 0.05, L.torso * 0.9, L.torso * 0.13, 0, 0, TAU); c.fill();
    const st = (stage + k * 2) % 6;
    drawToy(c, kidBody(ang, L.torso, x, FL - L.torso * FEET), fav(SEATS[k]), st);
    if (st === 5) doneStamp(c, x + L.torso * (lanes === 1 ? 1.5 : 0.9), FL - L.torso * (lanes === 1 ? 2.9 : 3.3), L.torso * (lanes === 1 ? 0.55 : 0.38), 1);
  }
  /* a tester the toy has just passed slides on past it toward you (it is fixed to the map) */
  if (zT > 0.6 && zT < 1.06) for (let k = 0; k < lanes; k++){ c.save(); c.globalAlpha = clamp((zT - 0.6) / 0.4); drawWall(c, { id, colour }, baked.get(key), laneX(W, lanes, k), yAt(zT), L.wallW, L.wallH, 1 / zT, { glow: 1, lights: 'pass' }); c.restore(); }
  if (lanes === 1){ const T = L.torso, x = laneX(W, 1, 0); robotArm(c, x + Math.min(L.laneW * 0.4, T * 3.2), FL - T * 0.3, x + T * 0.5, FL - T * 2.4, 0, T, 1, null, fav('sky')); }
  for (let k = 0; k < lanes; k++){ const st = (stage + k * 2) % 6; buildTray(c, laneX(W, lanes, k), H * 0.972, Math.min(H * 0.03, L.laneW * 0.045), fav(SEATS[k]), st); }
}
export function frame(look, lanes, t){
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);
  if (look === 'c4'){ playC4(lanes, t); hud(lanes, '1:' + String(20 - Math.floor(t) % 20).padStart(2, '0'), 3 + Math.floor(t / P)); return; }
  if (look === 'c3'){ playC3(lanes, t); hud(lanes, '1:' + String(20 - Math.floor(t) % 20).padStart(2, '0'), 3 + Math.floor(t / P)); return; }
  if (look === 'c') lookC(lanes, t); else if (look === 'c2') lookC2(lanes, t); else if (look === 'd') lookD(lanes, t); else lookE(lanes, t);
  play(lanes, t, look);
  if (look === 'd') gatesOver(lanes, t);
  hud(lanes, '1:' + String(20 - Math.floor(t) % 20).padStart(2, '0'), 3 + Math.floor(t / P));
}
await document.fonts.load(`800 40px ${FONT}`); await document.fonts.ready;
window.__set = (look, lanes) => { LOOK = look; LANES = lanes; };
if (Q.get('still')){ frame(LOOK, LANES, +(Q.get('t') || 2)); window.__ready = true; }
else { let t0 = null; const go = (ms) => { if (t0 == null) t0 = ms; frame(LOOK, LANES, (ms - t0) / 1000 + 1); requestAnimationFrame(go); }; requestAnimationFrame(go); window.__ready = true; }
