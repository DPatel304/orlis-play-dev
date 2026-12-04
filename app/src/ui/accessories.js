/* Cubo's accessories (decision 0106: weekly gifts). One drawer per item, drawn with the same chunky ink-edged look as the cube character
   (avatar-art.js): the ink edge is the kit's (0.016 of the character's height), every colour is a palette name (0040, 0078), and none is a
   player's band colour (0075, 0106): objects use the thing colours, the earths, furs, autumn and meadow leaves, shade and snow.
   No network, no dependencies beyond the palette; it only needs a canvas 2D context (and, for icon(), a way to make a scratch canvas).

   Where things go. The character is drawn standing with its feet at (0, 0) and height S (avatar-art.js body: head 0.46 S wide and 0.42 S tall,
   torso 0.37 S wide and 0.28 S tall). anchors(S) says where its head top and torso top are; every drawer takes (c, g, layer) with the canvas
   already translated to the character's feet (x, base):

     ACCESSORIES                      [{ id, slot }]  slot: 'hat' | 'face' | 'neck' | 'back'
     anchors(S, rig)                  where the head and torso are for a character S tall (rig: { headDrop, yo, k } of a pose; a stand is all zero)
     drawAccessory(c, id, g, layer)   layer 'back' (behind the body: draw before it) or 'front' (over it, the default)
     layersOf(id)                     which layers an item has: ['front'] or ['back', 'front']
     halo(c, id, g)                   the thin cream paper edge round an item that sticks out past the head (draw it BEFORE the body, so the head covers it)
     icon(c, id, cx, cy, size, o)     the item alone, centred in a square of side `size` (tiles, presents); o.silhouette = a palette name draws only its shape
     dress(c, ids, x, base, S, drawBody, rig)   the order of it all: halos and back layers, drawBody(), then front layers
   Since the build (0106, 0107) avatar-art.js draws what a child wears: look.wear is { hat, face, neck, back } (an item id each, one per spot, "eyes" being `face` here), and the character's
   own drawing (body, figure, head, portrait) calls the three layer functions below INSIDE its paper cut, so the cream edge, the lean and the cache key are the figure's:

     wornOf(look)                      the look's worn items, checked: { hat?, face?, neck?, back? } (null when it wears nothing)
     drawBackLayer(c, wear, S)         what hangs behind the body (the cape); the canvas is in the TORSO frame (origin: the middle of the torso's top edge)
     drawTorsoFront(c, wear, S, back)  neck pieces and the cape's collar; the canvas in the torso frame (back: seen from behind: only the cape)
     drawHeadFront(c, wear, S, back)   hats and glasses; the canvas is in the HEAD frame (origin: the middle of the head's top edge), so they tip with the head
     hatRoom(wear)                     does anything stand up over the head (a hat), so a drawing leaves room for it
   Glasses sit LOWER than the eye line (EYE_DROP, a fraction of the character's height) and their lenses are see-through, so Cubo's eyes and every face the kit draws still show. */
import { color } from '../games/assets/palette.js';

export const ACCESSORIES = [
  { id: 'party-hat', slot: 'hat' },
  { id: 'sun-hat', slot: 'hat' },
  { id: 'leaf-crown', slot: 'hat' },
  { id: 'beanie', slot: 'hat' },
  { id: 'cowboy-hat', slot: 'hat' },
  { id: 'chef-hat', slot: 'hat' },
  { id: 'round-glasses', slot: 'face' },
  { id: 'star-glasses', slot: 'face' },
  { id: 'heart-glasses', slot: 'face' },
  { id: 'bow-tie', slot: 'neck' },
  { id: 'scarf', slot: 'neck' },
  { id: 'cape', slot: 'back' }
];

/* ---------- where the character's parts are (the numbers of avatar-art.js, as fractions of S) ---------- */
export function anchors(S, { headDrop = 0, yo = 0, k = 1 } = {}){
  const hipY = -S * 0.19 * k + yo * S, torsoTop = hipY - S * 0.28;
  return { S, u: S / 100, hw: S * 0.46, hh: S * 0.42, bw: S * 0.37, bh: S * 0.28, torsoTop, headTop: torsoTop + S * 0.015 - S * 0.42 + headDrop * S };
}

/* ---------- small helpers ---------- */
const INK = () => color('shade.ink');
const rgp = (c, a, b, w, h, q) => { c.beginPath(); c.moveTo(a + q, b); c.arcTo(a + w, b, a + w, b + h, q); c.arcTo(a + w, b + h, a, b + h, q); c.arcTo(a, b + h, a, b, q); c.arcTo(a, b, a + w, b, q); c.closePath(); };
const line = (g, k = 1) => g.S * 0.016 * k;
/* fill the current path with a palette colour (and tone), then the ink edge */
function paint(c, g, name, tone, edge = true){
  c.fillStyle = color(name, tone); c.fill();
  if (edge){ c.strokeStyle = INK(); c.lineWidth = line(g); c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }
}
/* several shapes that read as ONE piece (a chef's puffs): every outline first, then every fill, so there is no line where they join */
function merged(c, g, shapes, name, tone){
  c.lineJoin = 'round';
  c.strokeStyle = INK(); c.lineWidth = line(g, 2);
  for (const s of shapes){ s(); c.stroke(); }
  c.fillStyle = color(name, tone);
  for (const s of shapes){ s(); c.fill(); }
}
const ell = (c, x, y, rx, ry, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); };
const star = (c, cx, cy, R, r, rot = -Math.PI / 2) => { c.beginPath(); for (let k = 0; k < 10; k++){ const an = rot + k * Math.PI / 5, q = k % 2 ? r : R; c.lineTo(cx + Math.cos(an) * q, cy + Math.sin(an) * q); } c.closePath(); };
const heart = (c, cx, cy, s) => {
  c.beginPath(); c.moveTo(cx, cy + s * 0.9);
  c.bezierCurveTo(cx - s * 1.5, cy - s * 0.05, cx - s * 0.95, cy - s * 1.0, cx, cy - s * 0.35);
  c.bezierCurveTo(cx + s * 0.95, cy - s * 1.0, cx + s * 1.5, cy - s * 0.05, cx, cy + s * 0.9); c.closePath();
};
/* where the character's eyes are (avatar-art drawHead): a little left of the middle, a little over half way down the head */
/* Glasses sit a bit lower than the eyes (owner, 2026-12-04): Cubo's eyes (a tall oval centred half way down the head, avatar-art drawHead) and the brows of a gasp or a wink stay above the frames,
   and the smaller expressions show through the see-through lenses. EYE_DROP is how far lower the glasses' centre is than the eye line, as a fraction of the character's height. */
export const EYE_DROP = 0.07;
const eyes = (g) => { const ex = g.hw * 0.2, off = -g.hw * 0.04; return { xs: [-ex + off, ex + off], y: g.headTop + g.hh * 0.5 + g.S * EYE_DROP }; };
export const eyeSpot = eyes;

/* ---------- the drawers: (c, g, layer), the canvas at the character's feet ---------- */
const DRAW = {
  /* a tall cone, purple with orange rings and a little cream pom, tipped a little */
  'party-hat'(c, g){
    const u = g.u; c.save(); c.translate(-3 * u, g.headTop + 1.5 * u); c.rotate(0.13);
    const cone = () => { c.beginPath(); c.moveTo(-14 * u, 0); c.lineTo(0, -31 * u); c.lineTo(14 * u, 0); c.quadraticCurveTo(0, 3.5 * u, -14 * u, 0); c.closePath(); };
    cone(); c.save(); c.clip(); c.fillStyle = color('thing.purple'); c.fillRect(-20 * u, -40 * u, 40 * u, 46 * u);
    c.fillStyle = color('thing.orange'); [-8, -16, -24].forEach(y => c.fillRect(-20 * u, y * u, 40 * u, 4.4 * u)); c.restore();
    cone(); c.strokeStyle = INK(); c.lineWidth = line(g); c.lineJoin = 'round'; c.stroke();
    ell(c, 0, -32 * u, 5 * u, 5 * u); paint(c, g, 'shade.card');
    c.restore();
  },
  /* a wide straw brim, a round crown and a teal band */
  'sun-hat'(c, g){
    const u = g.u, y = g.headTop; c.save();
    ell(c, 0, y + 0.5 * u, 36 * u, 8.5 * u); paint(c, g, 'earth.path');
    c.strokeStyle = color('earth.sand'); c.lineWidth = line(g, 0.8); [-22, -9, 4, 17].forEach(x => { c.beginPath(); c.moveTo(x * u, y + 3.5 * u); c.lineTo((x + 4) * u, y + 7.8 * u); c.stroke(); });
    const crown = () => { c.beginPath(); c.moveTo(-17 * u, y + 0.5 * u); c.bezierCurveTo(-18 * u, y - 19 * u, 18 * u, y - 19 * u, 17 * u, y + 0.5 * u); c.closePath(); };
    crown(); paint(c, g, 'earth.path');
    c.save(); crown(); c.clip(); c.fillStyle = color('thing.teal'); c.fillRect(-20 * u, y - 8 * u, 40 * u, 8.5 * u); c.restore();
    c.strokeStyle = INK(); c.lineWidth = line(g); c.beginPath(); c.moveTo(-17.4 * u, y - 7.5 * u); c.lineTo(17.4 * u, y - 7.5 * u); c.stroke();
    crown(); c.stroke();
    c.save(); c.translate(11 * u, y - 3.8 * u); for (let k = 0; k < 5; k++){ const an = k / 5 * 6.283; ell(c, Math.cos(an) * 3.4 * u, Math.sin(an) * 3.4 * u, 2.7 * u, 2.7 * u); paint(c, g, 'shade.card', null, false); }
    ell(c, 0, 0, 2.4 * u, 2.4 * u); paint(c, g, 'autumn.amber', null, false); c.restore();
    c.restore();
  },
  /* a ring of leaves on a twig, with three berries */
  'leaf-crown'(c, g){
    const u = g.u, y = g.headTop + 1.5 * u; c.save();
    const leaf = (x, ang, len, wid, name) => { c.save(); c.translate(x * u, y + (Math.abs(x) > 14 ? 1.5 : 0) * u); c.rotate(ang);
      c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(wid * u, -len * 0.45 * u, 0, -len * u); c.quadraticCurveTo(-wid * u, -len * 0.45 * u, 0, 0); c.closePath(); paint(c, g, name);
      c.strokeStyle = color(name, 'light'); c.lineWidth = line(g, 0.7); c.beginPath(); c.moveTo(0, -len * 0.12 * u); c.lineTo(0, -len * 0.75 * u); c.stroke(); c.restore(); };
    [[-21, -0.95, 15, 7.5, 'meadow.deep'], [21, 0.95, 15, 7.5, 'meadow.deep'], [-14, -0.55, 18, 8, 'autumn.amber'], [14, 0.55, 18, 8, 'autumn.amber'], [-6.5, -0.2, 19, 8, 'meadow.deep'], [6.5, 0.2, 19, 8, 'meadow.deep'], [0, 0, 21, 8.5, 'autumn.amber']].forEach(l => leaf(...l));
    c.beginPath(); c.moveTo(-24 * u, y + 2 * u); c.quadraticCurveTo(0, y - 4 * u + 0 * u, 24 * u, y + 2 * u);
    c.strokeStyle = INK(); c.lineWidth = line(g) + 3.4 * u; c.lineCap = 'round'; c.stroke();
    c.strokeStyle = color('earth.bark'); c.lineWidth = 3.4 * u; c.stroke();
    [[-10, 1.1], [3, -1.2], [14, 0.2]].forEach(([x, dy]) => { ell(c, x * u, y + dy * u + 1.6 * u, 3.1 * u, 3.1 * u); paint(c, g, 'thing.purple'); });
    c.restore();
  },
  /* a knitted cap with a cream cuff and a big pom-pom */
  beanie(c, g){
    const u = g.u, y = g.headTop; c.save();
    const dome = () => { c.beginPath(); c.moveTo(-24 * u, y + 5 * u); c.bezierCurveTo(-26 * u, y - 18 * u, 26 * u, y - 18 * u, 24 * u, y + 5 * u); c.closePath(); };
    dome(); paint(c, g, 'thing.orange');
    c.save(); dome(); c.clip(); c.strokeStyle = color('thing.orange', 'shade'); c.lineWidth = line(g, 0.8); [-14, -6, 2, 10, 18].forEach(x => { c.beginPath(); c.moveTo(x * u * 0.8, y - 14 * u); c.lineTo(x * u * 1.5, y + 4 * u); c.stroke(); }); c.restore();
    const cuff = () => rgp(c, -26 * u, y - 0.5 * u, 52 * u, 10.5 * u, 4.5 * u);
    cuff(); paint(c, g, 'shade.card');
    c.save(); cuff(); c.clip(); c.strokeStyle = color('shade.light'); c.lineWidth = line(g, 0.8); for (let x = -22; x <= 22; x += 5.5){ c.beginPath(); c.moveTo(x * u, y); c.lineTo(x * u, y + 10 * u); c.stroke(); } c.restore();
    c.strokeStyle = INK(); c.lineWidth = line(g); cuff(); c.stroke();
    ell(c, 0, y - 15.5 * u, 7 * u, 7 * u); paint(c, g, 'shade.card');
    c.strokeStyle = color('shade.light'); c.lineWidth = line(g, 0.8); [[-3, -17], [2, -18], [0, -13], [-2, -13.5]].forEach(([a, b]) => { c.beginPath(); c.arc(a * u, y + b * u, 2.2 * u, 0.3, 2.6); c.stroke(); });
    c.restore();
  },
  /* a brown hat with a dented crown and a brim that curls up at the ends */
  'cowboy-hat'(c, g){
    const u = g.u, y = g.headTop; c.save();
    c.beginPath(); c.moveTo(-15 * u, y + 1 * u); c.lineTo(-13 * u, y - 15 * u); c.quadraticCurveTo(-9 * u, y - 21 * u, -4.5 * u, y - 17 * u); c.quadraticCurveTo(0, y - 13 * u, 4.5 * u, y - 17 * u); c.quadraticCurveTo(9 * u, y - 21 * u, 13 * u, y - 15 * u); c.lineTo(15 * u, y + 1 * u); c.closePath(); paint(c, g, 'fur.brown');
    c.beginPath(); c.moveTo(-37 * u, y - 9 * u); c.bezierCurveTo(-36 * u, y + 1 * u, -22 * u, y + 5 * u, 0, y + 5 * u); c.bezierCurveTo(22 * u, y + 5 * u, 36 * u, y + 1 * u, 37 * u, y - 9 * u);
    c.bezierCurveTo(30 * u, y - 3 * u, 18 * u, y - 4.5 * u, 0, y - 4.5 * u); c.bezierCurveTo(-18 * u, y - 4.5 * u, -30 * u, y - 3 * u, -37 * u, y - 9 * u); c.closePath(); paint(c, g, 'fur.brown');
    rgp(c, -14.5 * u, y - 7.5 * u, 29 * u, 4.6 * u, 1.5 * u); paint(c, g, 'earth.sand');
    c.beginPath(); c.moveTo(-6 * u, y - 16 * u); c.quadraticCurveTo(0, y - 12 * u, 6 * u, y - 16 * u); c.strokeStyle = color('fur.brown', 'shade'); c.lineWidth = line(g, 0.8); c.stroke();
    c.restore();
  },
  /* a tall white hat with three puffs */
  'chef-hat'(c, g){
    const u = g.u, y = g.headTop; c.save();
    merged(c, g, [() => ell(c, -12 * u, y - 15 * u, 10 * u, 9.5 * u), () => ell(c, 0, y - 21 * u, 12 * u, 11 * u), () => ell(c, 12 * u, y - 15 * u, 10 * u, 9.5 * u), () => rgp(c, -17 * u, y - 14 * u, 34 * u, 15 * u, 3 * u), () => rgp(c, -18 * u, y - 4 * u, 36 * u, 9 * u, 3.5 * u)], 'shade.card');
    c.strokeStyle = color('shade.light'); c.lineWidth = line(g, 0.9); c.lineCap = 'round';
    [-8, 0, 8].forEach(x => { c.beginPath(); c.moveTo(x * u, y - 11 * u); c.lineTo(x * u, y - 4.5 * u); c.stroke(); });
    c.beginPath(); c.moveTo(-16 * u, y - 0.2 * u); c.lineTo(16 * u, y - 0.2 * u); c.stroke();
    c.restore();
  },
  /* big round orange frames and light lenses */
  'round-glasses'(c, g){
    const u = g.u, e = eyes(g), R = 7.6 * u; c.save(); c.lineCap = 'round';
    c.beginPath(); c.moveTo(e.xs[0] - R, e.y - 0.5 * u); c.lineTo(-g.hw / 2 - 0.5 * u, e.y - 3 * u); c.moveTo(e.xs[1] + R, e.y - 0.5 * u); c.lineTo(g.hw / 2 + 0.5 * u, e.y - 3 * u);
    c.strokeStyle = INK(); c.lineWidth = 2.6 * u; c.stroke(); c.strokeStyle = color('earth.bark'); c.lineWidth = 1.2 * u; c.stroke();
    c.beginPath(); c.arc((e.xs[0] + e.xs[1]) / 2, e.y - 4.4 * u, (e.xs[1] - e.xs[0]) / 2 - R + 3.8 * u, Math.PI * 1.1, Math.PI * 1.9);
    c.strokeStyle = INK(); c.lineWidth = 2.6 * u; c.stroke(); c.strokeStyle = color('earth.bark'); c.lineWidth = 1.2 * u; c.stroke();
    e.xs.forEach(x => { ell(c, x, e.y, R, R); c.save(); c.globalAlpha = 0.42; c.fillStyle = color('sea.sunlit'); c.fill(); c.restore();
      c.strokeStyle = INK(); c.lineWidth = 4.4 * u; c.stroke(); c.strokeStyle = color('earth.bark'); c.lineWidth = 2.4 * u; c.stroke();
      c.strokeStyle = color('earth.snow'); c.lineWidth = 1.5 * u; c.beginPath(); c.arc(x, e.y, R * 0.62, Math.PI * 1.1, Math.PI * 1.42); c.stroke(); });
    c.restore();
  },
  /* sunglasses with a star-shaped dark lens */
  'star-glasses'(c, g){
    const u = g.u, e = eyes(g), R = 8.6 * u, cx = [e.xs[0] - 0.4 * u, e.xs[1] + 0.4 * u]; c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(cx[0] - R * 0.9, e.y - 2 * u); c.lineTo(-g.hw / 2 - 0.5 * u, e.y - 3.5 * u); c.moveTo(cx[1] + R * 0.9, e.y - 2 * u); c.lineTo(g.hw / 2 + 0.5 * u, e.y - 3.5 * u);
    c.moveTo(cx[0] + R * 0.5, e.y - 1 * u); c.lineTo(cx[1] - R * 0.5, e.y - 1 * u); c.strokeStyle = INK(); c.lineWidth = 2.4 * u; c.stroke();
    cx.forEach(x => { star(c, x, e.y - 0.6 * u, R, R * 0.5); c.save(); c.globalAlpha = 0.5; c.fillStyle = color('fur.charcoal'); c.fill(); c.restore();     /* (see-through: Cubo's eyes show through, 0107) */
      c.strokeStyle = INK(); c.lineWidth = line(g); c.lineJoin = 'round'; c.stroke();
      star(c, x, e.y - 0.6 * u, R * 0.6, R * 0.3); c.fillStyle = color('fur.charcoal', 'light'); c.globalAlpha = 0.3; c.fill(); c.globalAlpha = 1;
      c.strokeStyle = color('earth.snow'); c.lineWidth = 1.7 * u; c.beginPath(); c.moveTo(x - R * 0.3, e.y - R * 0.16); c.lineTo(x - R * 0.12, e.y - R * 0.46); c.stroke(); });
    c.restore();
  },
  /* heart-shaped glasses in purple */
  'heart-glasses'(c, g){
    const u = g.u, e0 = eyes(g), e = { xs: e0.xs, y: e0.y - 1.8 * u }, s = 8.3 * u, cx = [e.xs[0] - 1.6 * u, e.xs[1] + 1.6 * u]; c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(cx[0] - s * 1.3, e.y - 1 * u); c.lineTo(-g.hw / 2 - 0.5 * u, e.y - 3 * u); c.moveTo(cx[1] + s * 1.3, e.y - 1 * u); c.lineTo(g.hw / 2 + 0.5 * u, e.y - 3 * u);
    c.moveTo(cx[0] + s * 0.9, e.y - 1.5 * u); c.lineTo(cx[1] - s * 0.9, e.y - 1.5 * u);
    c.strokeStyle = INK(); c.lineWidth = 2.6 * u; c.stroke(); c.strokeStyle = color('thing.purple'); c.lineWidth = 1.2 * u; c.stroke();
    cx.forEach(x => { heart(c, x, e.y, s); c.save(); c.globalAlpha = 0.5; c.fillStyle = color('thing.purple', 'light'); c.fill(); c.restore();
      c.strokeStyle = INK(); c.lineWidth = 4.4 * u; c.stroke(); c.strokeStyle = color('thing.purple'); c.lineWidth = 2.4 * u; c.stroke();
      c.strokeStyle = color('earth.snow'); c.lineWidth = 1.5 * u; c.beginPath(); c.arc(x - s * 0.62, e.y - s * 0.28, s * 0.42, Math.PI * 1.05, Math.PI * 1.45); c.stroke(); });
    c.restore();
  },
  /* an orange bow tie with cream dots, under the chin */
  'bow-tie'(c, g){
    const u = g.u * 1.25, y = g.torsoTop + 6 * g.u; c.save(); c.translate(0, y);
    [-1, 1].forEach(d => {
      const wing = () => { c.beginPath(); c.moveTo(d * 1.5 * u, 0); c.lineTo(d * 15.5 * u, -7.5 * u); c.quadraticCurveTo(d * 12 * u, 0, d * 15.5 * u, 7.5 * u); c.closePath(); };
      wing(); paint(c, g, 'thing.teal');
      c.save(); wing(); c.clip(); c.fillStyle = color('shade.card'); [[6, -2.6], [10.5, 2.6], [12.8, -3]].forEach(([x, yy]) => { ell(c, d * x * u, yy * u, 1.45 * u, 1.45 * u); c.fill(); }); c.restore(); });
    rgp(c, -3.6 * u, -4.6 * u, 7.2 * u, 9.2 * u, 2.4 * u); paint(c, g, 'thing.teal', 'shade');
    c.restore();
  },
  /* a cosy striped scarf round the neck with a tail hanging down */
  scarf(c, g){
    const u = g.u, y = g.torsoTop; c.save();
    const wrap = () => rgp(c, -22 * u, y - 1.5 * u, 44 * u, 10.5 * u, 5 * u), tail = () => rgp(c, 5 * u, y + 4 * u, 11.5 * u, 25 * u, 3 * u);
    c.save(); c.translate(11 * u, y + 4 * u); c.rotate(0.09); c.translate(-11 * u, -(y + 4 * u));
    tail(); paint(c, g, 'thing.orange');
    c.save(); tail(); c.clip(); c.fillStyle = color('shade.card'); [8, 17].forEach(oy => c.fillRect(0, y + (4 + oy) * u, 30 * u, 4 * u)); c.restore();
    c.strokeStyle = INK(); c.lineWidth = line(g); tail(); c.stroke();
    c.strokeStyle = color('thing.orange', 'shade'); c.lineWidth = line(g, 0.9); c.lineCap = 'round'; [7.5, 10.5, 13.5].forEach(x => { c.beginPath(); c.moveTo(x * u, y + 29 * u); c.lineTo(x * u, y + 32 * u); c.stroke(); }); c.restore();
    wrap(); paint(c, g, 'thing.orange');
    c.save(); wrap(); c.clip(); c.fillStyle = color('shade.card'); [-15, -3, 9, 21].forEach(x => { c.beginPath(); c.moveTo(x * u, y - 3 * u); c.lineTo((x + 4) * u, y - 3 * u); c.lineTo((x + 2) * u, y + 10 * u); c.lineTo((x - 2) * u, y + 10 * u); c.closePath(); c.fill(); }); c.restore();
    c.strokeStyle = INK(); c.lineWidth = line(g); wrap(); c.stroke();
    c.restore();
  },
  /* a hero's cape: it hangs from the shoulders and flares out behind the arms (the back layer), with a collar and a round clasp at the neck (the front layer) */
  cape(c, g, layer){
    const u = g.u, y = g.torsoTop; c.save();
    if (layer === 'back'){
      const shape = () => { c.beginPath(); c.moveTo(-19 * u, y + 0.5 * u); c.bezierCurveTo(-34 * u, y + 8 * u, -50 * u, y + 30 * u, -53 * u, y + 41 * u);
        c.quadraticCurveTo(-40 * u, y + 47 * u, -26 * u, y + 41 * u); c.quadraticCurveTo(-13 * u, y + 47 * u, 0, y + 41 * u); c.quadraticCurveTo(13 * u, y + 47 * u, 26 * u, y + 41 * u); c.quadraticCurveTo(40 * u, y + 47 * u, 53 * u, y + 41 * u);
        c.bezierCurveTo(50 * u, y + 30 * u, 34 * u, y + 8 * u, 19 * u, y + 0.5 * u); c.closePath(); };
      shape(); paint(c, g, 'thing.purple');
      c.save(); shape(); c.clip(); c.fillStyle = color('thing.purple', 'shade'); c.fillRect(-60 * u, y, 33 * u, 60 * u); c.fillRect(27 * u, y, 33 * u, 60 * u);
      c.fillStyle = color('thing.orange'); c.fillRect(-60 * u, y + 37.5 * u, 120 * u, 3 * u); c.restore();
      c.strokeStyle = INK(); c.lineWidth = line(g); shape(); c.stroke();
    } else if (layer === 'icon'){
      c.beginPath(); c.ellipse(0, y + 2 * u, 15 * u, 8.5 * u, 0, 0, Math.PI * 2); c.fillStyle = color('night.shade'); c.fill(); c.strokeStyle = INK(); c.lineWidth = line(g); c.stroke();
      c.beginPath(); c.ellipse(0, y + 2 * u, 15 * u, 8.5 * u, 0, 0.1, Math.PI - 0.1); c.lineWidth = 5.5 * u + line(g) * 2; c.strokeStyle = INK(); c.stroke(); c.lineWidth = 5.5 * u; c.strokeStyle = color('thing.purple', 'shade'); c.stroke();
      ell(c, 0, y + 10.7 * u, 4 * u, 4 * u); paint(c, g, 'shade.card'); ell(c, 0, y + 10.7 * u, 1.5 * u, 1.5 * u); c.fillStyle = color('thing.orange'); c.fill();
    } else {
      rgp(c, -17 * u, y - 1.2 * u, 34 * u, 6.4 * u, 3 * u); paint(c, g, 'thing.purple', 'shade');
      ell(c, 0, y + 3.2 * u, 4 * u, 4 * u); paint(c, g, 'shade.card');
      ell(c, 0, y + 3.2 * u, 1.5 * u, 1.5 * u); c.fillStyle = color('thing.orange'); c.fill();
    }
    c.restore();
  }
};

/* which layers an item has */
export const layersOf = (id) => (id === 'cape' ? ['back', 'front'] : ['front']);
export function drawAccessory(c, id, g, layer = 'front'){
  const f = DRAW[id]; if (f) f(c, g, layer);
}

/* ---------- the thin cream paper edge round an item that sticks out past the head (the character's own is made by paper-cut.js) ---------- */
export function halo(c, id, g, { colour = 'shade.paper' } = {}){
  const slot = ACCESSORIES.find(a => a.id === id);
  if (!slot || slot.slot === 'face') return;
  const sc = (c.getTransform && c.getTransform().a) || 1, off = 6000, e = g.S * 0.013;
  for (const layer of layersOf(id)){
    if (slot.slot === 'back' && layer === 'front') continue;
    for (let i = 0; i < 12; i++){
      const an = i / 12 * Math.PI * 2;
      c.save(); c.translate(-off / sc, 0);
      c.shadowColor = color(colour); c.shadowBlur = 0; c.shadowOffsetX = off + Math.cos(an) * e * sc; c.shadowOffsetY = Math.sin(an) * e * sc;
      drawAccessory(c, id, g, layer); c.restore();
    }
  }
}

/* ---------- the whole order: edges, back layers, the body, front layers ---------- */
export function dress(c, ids, x, base, S, drawBody, rig){
  const g = anchors(S, rig), list = [].concat(ids || []).filter(Boolean);
  c.save(); c.translate(x, base);
  for (const id of list) halo(c, id, g);
  for (const id of list) if (layersOf(id).includes('back')) drawAccessory(c, id, g, 'back');
  c.restore();
  drawBody();
  c.save(); c.translate(x, base);
  for (const id of list) drawAccessory(c, id, g, 'front');
  c.restore();
}

/* ---------- an item alone: measured once, then drawn centred and scaled to fit a square (a tile, a present's sticker) ---------- */
const cache = new Map();
const mk = (w, h) => { if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h); const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv; };
function sprite(id){
  if (cache.has(id)) return cache.get(id);
  const S = 220, W = 520, H = 660, cv = mk(W, H), c = cv.getContext && cv.getContext('2d', { willReadFrequently: true });
  if (!c || !c.getImageData){ cache.set(id, null); return null; }          /* (no canvas to measure with: no picture, never an error) */
  const g = anchors(S); c.translate(W / 2, H - 70);
  for (const layer of (id === 'cape' ? ['back', 'icon'] : layersOf(id))) drawAccessory(c, id, g, layer);
  const d = c.getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 12){ if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const s = { cv, x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  cache.set(id, s); return s;
}
export function icon(c, id, cx, cy, size, { silhouette = null, alpha = 1 } = {}){
  if (!DRAW[id]) return;
  const s = sprite(id); if (!s) return;
  const k = size / Math.max(s.w, s.h);
  let src = s.cv, sx = s.x0, sy = s.y0;
  if (silhouette){
    const t = mk(s.w, s.h), tc = t.getContext('2d'); tc.drawImage(s.cv, s.x0, s.y0, s.w, s.h, 0, 0, s.w, s.h);
    tc.globalCompositeOperation = 'source-in'; tc.fillStyle = color(silhouette); tc.fillRect(0, 0, s.w, s.h); src = t; sx = 0; sy = 0;
  }
  c.save(); c.globalAlpha *= alpha; c.imageSmoothingQuality = 'high'; c.drawImage(src, sx, sy, s.w, s.h, cx - s.w * k / 2, cy - s.h * k / 2, s.w * k, s.h * k); c.restore();
}

/* ---------- what a look wears, drawn by the character (avatar-art.js) ---------- */
export const SPOTS = ['hat', 'face', 'neck', 'back'];
const slotOf = (id) => { const a = ACCESSORIES.find(x => x.id === id); return a ? a.slot : null; };
const worn = new WeakMap();
/* { hat?, face?, neck?, back? } of the items a look wears (each of its own spot, one for each); null when none. A look is cached by its wear object. */
export function wornOf(look){
  const w = look && typeof look === 'object' ? look.wear : null;
  if (!w || typeof w !== 'object') return null;
  const hit = worn.get(w); if (hit !== undefined) return hit;
  const out = {}; let n = 0;
  for (const k of SPOTS) if (typeof w[k] === 'string' && slotOf(w[k]) === k){ out[k] = w[k]; n++; }
  const r = n ? out : null;
  worn.set(w, r); return r;
}
export const hatRoom = (wear) => !!(wear && wear.hat);
/* how far each hat stands up over the head, as a fraction of the character's height (a crown that lands on a winner's head sits on top of it, results-stage.js) */
const HAT_UP = { 'party-hat': 0.32, 'sun-hat': 0.2, 'leaf-crown': 0.22, beanie: 0.21, 'cowboy-hat': 0.21, 'chef-hat': 0.32 };
export const hatHeight = (wear) => (wear && wear.hat && HAT_UP[wear.hat]) || 0;
/* the anchors in a frame whose origin is the head's top edge (headTop 0) or the torso's top edge (torsoTop 0) */
const inHead = (S) => ({ ...anchors(S), headTop: 0 });
const inTorso = (S) => ({ ...anchors(S), torsoTop: 0 });
export function drawBackLayer(c, wear, S){
  if (!wear || !wear.back) return;
  if (layersOf(wear.back).includes('back')) drawAccessory(c, wear.back, inTorso(S), 'back');
}
export function drawTorsoFront(c, wear, S, back = false){
  if (!wear) return;
  const g = inTorso(S);
  if (wear.back) drawAccessory(c, wear.back, g, 'front');                      /* (the cape's collar first: a bow tie or a scarf sits over it) */
  if (!back && wear.neck) drawAccessory(c, wear.neck, g, 'front');
}
export function drawHeadFront(c, wear, S, back = false){
  if (!wear) return;
  const g = inHead(S);
  if (!back && wear.face) drawAccessory(c, wear.face, g, 'front');
  if (wear.hat) drawAccessory(c, wear.hat, g, 'front');
}
