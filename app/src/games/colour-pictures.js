/* Colour It In's pictures: big colouring-book scenes that fill the whole screen, each a list of REGIONS (the spaces between the lines) and a few
   detail LINES (an eye, a smile, window bars). Everything is in a 1920 x 1080 design space and scaled to the screen.

   A region is { id, col, shapes, fixed?, group? }:
     col     its colour, by palette name (0040). The subject uses the object colours (0111: thing.*), the scenery the scenery colours; never a player colour.
     shapes  one or more shapes that together make the region: ['rect', x, y, w, h], ['circle', x, y, r], ['ellipse', x, y, rx, ry, rot], ['poly', [[x, y], ...]]
     fixed   already coloured in (a cloud, the stars): not painted, not counted
     group   which part comes alive together when the picture is finished (alive(t) moves it)
   Regions are listed back to front: a later one covers an earlier one, and what is under a point is the last region that holds it (regionAt).
   Pure data and pure maths (no canvas): the tests use it as it is. */

export const DW = 1920, DH = 1080;

const R = (id, col, shapes, more = {}) => ({ id, col, shapes, ...more });
/* a wavy band from y0 (a hill's top edge) down to the bottom of the picture: amp, waves across, phase */
function hill(y0, amp, waves, ph = 0, bottom = DH + 4){
  const pts = [[-4, bottom]];
  for (let i = 0; i <= 48; i++){ const x = -4 + (DW + 8) * i / 48; pts.push([x, y0 - amp * Math.sin(i / 48 * Math.PI * 2 * waves + ph)]); }
  pts.push([DW + 4, bottom]);
  return ['poly', pts];
}
/* a seaweed ribbon: from the bottom at x up to height top, swaying */
function weed(x, top, w = 46, bottom = 1000){
  const left = [], right = [];
  for (let i = 0; i <= 14; i++){
    const y = bottom - (bottom - top) * i / 14, s = Math.sin(i * 0.75) * 34, k = 1 - i / 18;
    left.push([x + s - w * k, y]); right.push([x + s + w * k, y]);
  }
  return ['poly', [...left, ...right.reverse()]];
}
/* a star: n points */
function star(x, y, r1, r2, n = 5, rot = -Math.PI / 2){
  const pts = [];
  for (let i = 0; i < n * 2; i++){ const a = rot + i * Math.PI / n, r = i % 2 ? r2 : r1; pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); }
  return ['poly', pts];
}
/* a flower's petals: five circles round a middle */
const petals = (x, y, r, d) => Array.from({ length: 5 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI * 2 / 5; return ['circle', x + Math.cos(a) * d, y + Math.sin(a) * d, r]; });

/* ---------------------------------------------------------------- the pictures ---------------------------------------------------------------- */
export const PICTURES = [
  {
    id: 'fish', say: 'a fish', icon: 'fish',
    regions: [
      R('sea', 'sea.sunlit', [['rect', 0, 0, DW, DH]]),
      R('sand', 'sea.sand', [hill(930, 26, 1.5, 0.6)]),
      R('rock', 'space.rock', [['ellipse', 1540, 948, 210, 120, 0]]),
      R('weed-l', 'meadow.fresh', [weed(300, 470)]),
      R('weed-r', 'meadow.leaf', [weed(1740, 560, 40)]),
      R('starfish', 'earth.peach', [star(620, 990, 74, 32, 5, -1.3)]),
      R('tail', 'thing.scarlet', [['poly', [[690, 560], [470, 380], [520, 560], [470, 740]]]], { group: 'fish' }),
      R('fin-top', 'thing.scarlet', [['poly', [[820, 420], [960, 290], [1090, 410]]]], { group: 'fish' }),
      R('body', 'thing.orange', [['ellipse', 940, 560, 300, 190, 0]], { group: 'fish' }),
      R('stripe', 'thing.teal', [['poly', [[840, 384], [920, 374], [930, 746], [850, 738]]]], { group: 'fish' }),
      R('fin-side', 'thing.scarlet', [['ellipse', 780, 640, 74, 38, -0.6]], { group: 'fish' }),
      R('eye', 'earth.snow', [['circle', 1120, 510, 44]], { fixed: true, group: 'fish' }),
      R('bubble-1', 'sky.low', [['circle', 1330, 360, 40]], { group: 'bubbles' }),
      R('bubble-2', 'sky.low', [['circle', 1400, 250, 32]], { group: 'bubbles' }),
      R('bubble-3', 'sky.low', [['circle', 1355, 150, 27]], { group: 'bubbles' })
    ],
    lines: [
      { group: 'fish', arcs: [[1124, 516, 18, 0, Math.PI * 2, 'fill']] },                    /* the pupil */
      { group: 'fish', arcs: [[1150, 600, 50, 0.25, 1.35]] },                                   /* the smile */
      { group: 'fish', arcs: [[740, 560, 70, -0.9, 0.9], [1060, 470, 30, 3.6, 5.2]] },        /* the gill, a scale */
      { group: 'fish', arcs: [[1000, 700, 28, 3.6, 5.4], [760, 470, 24, 0.8, 2.4]] }
    ],
    alive: (t, g) => g === 'fish' ? { dx: Math.sin(t * 2.4) * 40, dy: Math.sin(t * 4.8) * 14, rot: Math.sin(t * 4.8) * 0.05, about: [940, 560] }
      : g === 'bubbles' ? { dy: -((t * 160) % 260), dx: Math.sin(t * 3) * 10 } : null
  },
  {
    id: 'house', say: 'a house', icon: 'house',
    regions: [
      R('sky', 'sky.high', [['rect', 0, 0, DW, DH]]),
      R('sun', 'sky.sunGlow', [['circle', 250, 200, 112]], { group: 'sun' }),
      R('cloud', 'earth.snow', [['circle', 1400, 200, 70], ['circle', 1480, 170, 90], ['circle', 1570, 205, 64], ['ellipse', 1485, 240, 160, 40, 0]], { fixed: true, group: 'cloud' }),
      R('hill-far', 'meadow.lawn', [hill(690, 40, 1.2, 2.2)]),
      R('hill', 'meadow.fresh', [hill(830, 30, 1.6, 0.3)]),
      R('path', 'earth.path', [['poly', [[960, 800], [1060, 800], [1180, DH + 4], [840, DH + 4]]]]),
      R('chimney', 'earth.bark', [['rect', 1120, 300, 64, 140]]),
      R('wall', 'earth.peach', [['rect', 740, 470, 520, 330]]),
      R('roof', 'earth.brick', [['poly', [[700, 490], [1000, 250], [1300, 490]]]]),
      R('door', 'thing.cocoa', [['rect', 955, 625, 110, 175]]),
      R('window-l', 'sea.sunlit', [['rect', 795, 540, 120, 104]]),
      R('window-r', 'sea.sunlit', [['rect', 1105, 540, 120, 104]]),
      R('trunk', 'earth.bark', [['rect', 1500, 560, 74, 280]]),
      R('tree', 'meadow.deep', [['circle', 1537, 470, 150], ['circle', 1430, 540, 100], ['circle', 1645, 540, 100]], { group: 'tree' }),
      R('flower-1', 'dusk.rose', petals(330, 930, 26, 30), { group: 'flowers' }),
      R('flower-2', 'autumn.amber', petals(500, 980, 24, 28), { group: 'flowers' }),
      R('flower-3', 'dusk.rose', petals(1420, 960, 26, 30), { group: 'flowers' })
    ],
    lines: [
      { segs: [[855, 540, 855, 644], [795, 592, 915, 592], [1165, 540, 1165, 644], [1105, 592, 1225, 592]] },   /* window bars */
      { arcs: [[1040, 715, 9, 0, Math.PI * 2, 'fill']] },                                      /* the door knob */
      { segs: [[860, 380, 1140, 380], [790, 440, 1210, 440]] },                                 /* roof tiles */
      { group: 'sun', arcs: [[250, 215, 48, 0.3, 2.85], [215, 180, 10, 0, Math.PI * 2, 'fill'], [285, 180, 10, 0, Math.PI * 2, 'fill']] },
      { group: 'flowers', arcs: [[330, 930, 16, 0, Math.PI * 2, 'fill'], [500, 980, 14, 0, Math.PI * 2, 'fill'], [1420, 960, 16, 0, Math.PI * 2, 'fill']] }
    ],
    alive: (t, g) => g === 'sun' ? { rot: t * 0.6, sx: 1 + Math.sin(t * 5) * 0.06, about: [250, 200] }
      : g === 'cloud' ? { dx: t * 50 } : g === 'tree' ? { rot: Math.sin(t * 3) * 0.035, about: [1537, 840] }
      : g === 'flowers' ? { dy: -Math.abs(Math.sin(t * 5)) * 16 } : null
  },
  {
    id: 'rocket', say: 'a rocket', icon: 'rocket',
    regions: [
      R('space', 'space.glow', [['rect', 0, 0, DW, DH]]),
      R('star-1', 'sky.sunGlow', [star(240, 180, 40, 17)], { fixed: true, group: 'stars' }),
      R('star-2', 'sky.sunGlow', [star(620, 120, 30, 13)], { fixed: true, group: 'stars' }),
      R('star-3', 'sky.sunGlow', [star(1250, 150, 34, 15)], { fixed: true, group: 'stars' }),
      R('star-4', 'sky.sunGlow', [star(1780, 620, 34, 15)], { fixed: true, group: 'stars' }),
      R('ring', 'space.nebula', [['ellipse', 1520, 330, 290, 64, -0.25]]),
      R('planet', 'space.planet', [['circle', 1520, 330, 170]]),
      R('moon', 'meadow.fresh', [['circle', 330, 800, 130]]),
      R('flame', 'autumn.amber', [['poly', [[890, 840], [985, 1060], [1080, 840]]]], { group: 'rocket' }),
      R('fin-l', 'thing.teal', [['poly', [[870, 620], [730, 880], [890, 830]]]], { group: 'rocket' }),
      R('fin-r', 'thing.teal', [['poly', [[1100, 620], [1240, 880], [1080, 830]]]], { group: 'rocket' }),
      R('body', 'shade.light', [['ellipse', 985, 580, 140, 300, 0]], { group: 'rocket' }),
      R('nose', 'thing.scarlet', [['poly', [[870, 420], [905, 345], [945, 300], [985, 280], [1025, 300], [1065, 345], [1100, 420]]]], { group: 'rocket' }),
      R('window', 'sea.sunlit', [['circle', 985, 560, 72]], { group: 'rocket' }),
      R('belt', 'thing.scarlet', [['poly', [[850, 735], [1120, 735], [1112, 790], [858, 790]]]], { group: 'rocket' })
    ],
    lines: [
      { group: 'rocket', arcs: [[985, 560, 52, 3.5, 4.6]] },                                    /* the window's shine */
      { arcs: [[1470, 290, 30, 0, Math.PI * 2], [1580, 380, 20, 0, Math.PI * 2], [300, 760, 26, 0, Math.PI * 2], [380, 850, 18, 0, Math.PI * 2]] }   /* craters */
    ],
    alive: (t, g) => g === 'rocket' ? { dy: -Math.min(1, t / 3) * 60 + Math.sin(t * 14) * 5, sx: 1, about: [985, 600] }
      : g === 'stars' ? { sx: 1 + Math.sin(t * 6) * 0.18, sy: 1 + Math.sin(t * 6) * 0.18, each: true } : null
  },
  {
    id: 'butterfly', say: 'a butterfly', icon: 'butterfly',
    regions: [
      R('sky', 'sky.mid', [['rect', 0, 0, DW, DH]]),
      R('sun', 'sky.sunGlow', [['circle', 1700, 170, 104]], { group: 'sun' }),
      R('grass', 'meadow.grass', [hill(850, 24, 2, 1.1)]),
      R('stem-l', 'meadow.deep', [['rect', 318, 740, 22, 200]], { fixed: true }),
      R('stem-r', 'meadow.deep', [['rect', 1592, 780, 22, 180]], { fixed: true }),
      R('petals-l', 'dusk.rose', petals(330, 700, 52, 60), { group: 'flower-l' }),
      R('middle-l', 'autumn.amber', [['circle', 330, 700, 44]], { group: 'flower-l' }),
      R('petals-r', 'earth.brick', petals(1600, 740, 46, 54), { group: 'flower-r' }),
      R('middle-r', 'sky.sunGlow', [['circle', 1600, 740, 40]], { group: 'flower-r' }),
      R('wing-ul', 'thing.orange', [['ellipse', 790, 430, 200, 150, -0.5]], { group: 'wing-l' }),
      R('wing-ur', 'thing.orange', [['ellipse', 1130, 430, 200, 150, 0.5]], { group: 'wing-r' }),
      R('wing-ll', 'thing.teal', [['ellipse', 830, 650, 140, 112, 0.45]], { group: 'wing-l' }),
      R('wing-lr', 'thing.teal', [['ellipse', 1090, 650, 140, 112, -0.45]], { group: 'wing-r' }),
      R('spot-l', 'sky.sunGlow', [['circle', 760, 420, 52]], { group: 'wing-l' }),
      R('spot-r', 'sky.sunGlow', [['circle', 1160, 420, 52]], { group: 'wing-r' }),
      R('body', 'thing.cocoa', [['ellipse', 960, 560, 36, 200, 0], ['circle', 960, 345, 50]], { group: 'body' })
    ],
    lines: [
      { group: 'body', segs: [[945, 300, 890, 220], [975, 300, 1030, 220]], arcs: [[886, 214, 12, 0, Math.PI * 2, 'fill'], [1034, 214, 12, 0, Math.PI * 2, 'fill']] },   /* the feelers */
      { group: 'body', arcs: [[960, 352, 22, 0.3, 2.85], [944, 336, 7, 0, Math.PI * 2, 'fill'], [976, 336, 7, 0, Math.PI * 2, 'fill']] },
      { group: 'sun', arcs: [[1700, 185, 44, 0.3, 2.85], [1668, 150, 9, 0, Math.PI * 2, 'fill'], [1732, 150, 9, 0, Math.PI * 2, 'fill']] }
    ],
    alive: (t, g) => {
      const flap = Math.abs(Math.sin(t * 7));
      if (g === 'wing-l') return { sx: 1 - flap * 0.45, about: [960, 540], dy: Math.sin(t * 2) * 30 };
      if (g === 'wing-r') return { sx: 1 - flap * 0.45, about: [960, 540], dy: Math.sin(t * 2) * 30 };
      if (g === 'body') return { dy: Math.sin(t * 2) * 30 };
      if (g === 'sun') return { rot: t * 0.6, about: [1700, 170] };
      if (g === 'flower-l' || g === 'flower-r') return { rot: Math.sin(t * 3 + (g === 'flower-r' ? 1 : 0)) * 0.08, about: g === 'flower-l' ? [330, 700] : [1600, 740] };
      return null;
    }
  }
];
export const PICTURE_IDS = PICTURES.map(p => p.id);
export const pictureOf = (id) => PICTURES.find(p => p.id === id) || PICTURES[0];

/* ---------------------------------------------------------------- the maths ---------------------------------------------------------------- */
function inPoly(pts, x, y){
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++){
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
/* is (x, y) (design pixels) inside one shape? */
export function inShape(s, x, y){
  switch (s[0]){
    case 'rect': return x >= s[1] && x <= s[1] + s[3] && y >= s[2] && y <= s[2] + s[4];
    case 'circle': return (x - s[1]) ** 2 + (y - s[2]) ** 2 <= s[3] * s[3];
    case 'ellipse': {
      const c = Math.cos(-(s[5] || 0)), n = Math.sin(-(s[5] || 0)), dx = x - s[1], dy = y - s[2];
      const u = dx * c - dy * n, v = dx * n + dy * c;
      return (u / s[3]) ** 2 + (v / s[4]) ** 2 <= 1;
    }
    case 'poly': return inPoly(s[1], x, y);
    default: return false;
  }
}
export const inRegion = (r, x, y) => r.shapes.some(s => inShape(s, x, y));
/* the index of the region under (x, y), the frontmost; -1 for none */
export function regionAt(pic, x, y){
  for (let i = pic.regions.length - 1; i >= 0; i--) if (inRegion(pic.regions[i], x, y)) return i;
  return -1;
}
/* a shape's box, [x0, y0, x1, y1] */
export function shapeBox(s){
  switch (s[0]){
    case 'rect': return [s[1], s[2], s[1] + s[3], s[2] + s[4]];
    case 'circle': return [s[1] - s[3], s[2] - s[3], s[1] + s[3], s[2] + s[3]];
    case 'ellipse': { const r = Math.max(s[3], s[4]); return [s[1] - r, s[2] - r, s[1] + r, s[2] + r]; }
    case 'poly': { const xs = s[1].map(p => p[0]), ys = s[1].map(p => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; }
    default: return [0, 0, 0, 0];
  }
}
export function regionBox(r){
  const b = r.shapes.map(shapeBox);
  return [Math.max(0, Math.min(...b.map(q => q[0]))), Math.max(0, Math.min(...b.map(q => q[1]))), Math.min(DW, Math.max(...b.map(q => q[2]))), Math.min(DH, Math.max(...b.map(q => q[3])))];
}
/* the region map: which region each cell's middle is in (a GX x GY grid over the picture) */
export function regionMap(pic, GX, GY){
  const map = new Int16Array(GX * GY);
  for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) map[j * GX + i] = regionAt(pic, (i + 0.5) * DW / GX, (j + 0.5) * DH / GY);
  return map;
}

/* ---------------------------------------------------------------- drawing ---------------------------------------------------------------- */
/* a shape's path, in design pixels (the caller has scaled the canvas) */
export function shapePath(c, s){
  switch (s[0]){
    case 'rect': c.rect(s[1], s[2], s[3], s[4]); break;
    case 'circle': c.moveTo(s[1] + s[3], s[2]); c.arc(s[1], s[2], s[3], 0, Math.PI * 2); break;
    case 'ellipse': c.moveTo(s[1] + Math.cos(s[5] || 0) * s[3], s[2] + Math.sin(s[5] || 0) * s[3]); c.ellipse(s[1], s[2], s[3], s[4], s[5] || 0, 0, Math.PI * 2); break;
    case 'poly': s[1].forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); break;
  }
}
/* a region's path: its shapes as one path (they are drawn and clipped with the nonzero rule, so overlapping shapes are one region) */
export function regionPath(c, r){ c.beginPath(); for (const s of r.shapes) shapePath(c, s); }
/* the outline of a region: each shape's own edge, minus where it is inside another shape of the same region (an inked union, roughly: the
   overlapping edges are covered by the fill of the shapes drawn after them, see drawLines) */
export function strokeRegion(c, r){ for (const s of r.shapes){ c.beginPath(); shapePath(c, s); c.stroke(); } }
/* a detail line set: segs [x0, y0, x1, y1] and arcs [x, y, r, a0, a1, 'fill'?] */
export function detailPath(c, d, fillStyle){
  if (d.segs){ c.beginPath(); for (const [x0, y0, x1, y1] of d.segs){ c.moveTo(x0, y0); c.lineTo(x1, y1); } c.stroke(); }
  for (const a of d.arcs || []){
    c.beginPath();
    if (a[5] === 'fill'){ c.arc(a[0], a[1], a[2], a[3], a[4]); const f = c.fillStyle; c.fillStyle = fillStyle; c.fill(); c.fillStyle = f; }
    else { c.arc(a[0], a[1], a[2], a[3], a[4]); c.stroke(); }
  }
}
/* a group's transform at time t of coming alive: translate, rotate and scale about a point (each: about its own box, for small stars) */
export function groupTransform(c, tf, box){
  if (!tf) return;
  const [ax, ay] = tf.about || (box ? [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2] : [DW / 2, DH / 2]);
  c.translate(ax + (tf.dx || 0), ay + (tf.dy || 0));
  if (tf.rot) c.rotate(tf.rot);
  if (tf.sx != null || tf.sy != null) c.scale(tf.sx ?? 1, tf.sy ?? tf.sx ?? 1);
  c.translate(-ax, -ay);
}
