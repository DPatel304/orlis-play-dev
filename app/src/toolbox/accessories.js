/* Cubo's accessories (decision 0106: weekly gifts). One drawer per item, drawn with the same chunky ink-edged look as the cube character
   (avatar-art.js): the ink edge is the kit's (0.016 of the character's height), every colour is a palette name (0040, 0078), and none is a
   player's band colour (0075, 0106): objects use the thing colours, the earths, furs, autumn and meadow leaves, shade and snow.
   No network, no dependencies beyond the palette; it only needs a canvas 2D context (and, for icon(), a way to make a scratch canvas).

   Thirty-six items (the first twelve of the first library, the second library of eighteen added after, then the six pieces of the first outfit pack: head 15, eyes 8, neck 7, back 6); server/src/gifts.js has the same list in the rotation's order.

   Where things go. The character is drawn standing with its feet at (0, 0) and height S (avatar-art.js body: head 0.46 S wide and 0.42 S tall,
   torso 0.37 S wide and 0.28 S tall). anchors(S) says where its head top and torso top are; every drawer takes (c, g, layer) with the canvas
   already translated to the character's feet (x, base):

     ACCESSORIES                      [{ id, slot }]  slot: 'hat' | 'face' | 'neck' | 'back'
     anchors(S, rig)                  where the head and torso are for a character S tall (rig: { headDrop, yo, k } of a pose; a stand is all zero)
     drawAccessory(c, id, g, layer)   layer 'back' (behind the body: draw before it) or 'front' (over it, the default)
     layersOf(id)                     which layers an item has: ['front'] or ['back', 'front']
     halo(c, id, g)                   the thin cream paper edge round an item that sticks out past the head (draw it BEFORE the body, so the head covers it)
     icon(c, id, cx, cy, size, o)     the item alone, centred in a square of side `size` (tiles, presents); o.silhouette = a palette name draws only its shape, with the lines inside it cut out
                                      (a tag: ICON_DRAW below has the items that read better from the front or with their parts shown, once only the shape is left: a wreath, a scarf with two tails, a cape with its clasp)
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
  { id: 'cape', slot: 'back' },
  /* the second library: 18 more (head 8, eyes 4, neck 3, back 3), in the server's rotation order (server/src/gifts.js) */
  { id: 'pirate-hat', slot: 'hat' }, { id: 'snorkel-mask', slot: 'face' }, { id: 'tie', slot: 'neck' },
  { id: 'butterfly-wings', slot: 'back' }, { id: 'wizard-hat', slot: 'hat' }, { id: 'cat-eye-glasses', slot: 'face' },
  { id: 'propeller-cap', slot: 'hat' }, { id: 'medal', slot: 'neck' }, { id: 'bunny-ears', slot: 'hat' },
  { id: 'ski-goggles', slot: 'face' }, { id: 'viking-helmet', slot: 'hat' }, { id: 'jetpack', slot: 'back' },
  { id: 'top-hat', slot: 'hat' }, { id: 'flower-lei', slot: 'neck' }, { id: 'headphones', slot: 'hat' },
  { id: 'dino-hood', slot: 'hat' }, { id: 'square-shades', slot: 'face' }, { id: 'shell-backpack', slot: 'back' },
  /* the first outfit pack's own pieces (outfits.js): six more (head 1, eyes 1, neck 2, back 2) */
  { id: 'antenna-boppers', slot: 'hat' }, { id: 'hero-mask', slot: 'face' }, { id: 'neckerchief', slot: 'neck' },
  { id: 'apron', slot: 'neck' }, { id: 'parrot', slot: 'back' }, { id: 'dino-tail', slot: 'back' }
];

/* ---------- where the character's parts are (the numbers of avatar-art.js, as fractions of S) ---------- */
export function anchors(S, { headDrop = 0, yo = 0, k = 1 } = {}){
  const hipY = -S * 0.19 * k + yo * S, torsoTop = hipY - S * 0.28;
  return { S, u: S / 100, hw: S * 0.46, hh: S * 0.42, bw: S * 0.37, bh: S * 0.28, torsoTop, headTop: torsoTop + S * 0.015 - S * 0.42 + headDrop * S };
}

/* ---------- small helpers ---------- */
const INK = () => color('shade.ink');
const rgp = (c, a, b, w, h, q) => { c.beginPath(); c.moveTo(a + q, b); c.arcTo(a + w, b, a + w, b + h, q); c.arcTo(a + w, b + h, a, b + h, q); c.arcTo(a, b + h, a, b, q); c.arcTo(a, b, a + w, b, q); c.closePath(); };
const line = (g, k = 1) => g.S * 0.016 * k * (g.edge || 1);        /* (g.edge: the tag's silhouette draws the ink lines thicker, so the lines inside an item show as clear cuts in it) */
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
    cone(); c.save(); c.clip(); c.fillStyle = color('thing.teal'); c.fillRect(-20 * u, -40 * u, 40 * u, 46 * u);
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
    [[-10, 1.1], [3, -1.2], [14, 0.2]].forEach(([x, dy]) => { ell(c, x * u, y + dy * u + 1.6 * u, 3.1 * u, 3.1 * u); paint(c, g, 'thing.cocoa'); });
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
    c.strokeStyle = INK(); c.lineWidth = 2.6 * u; c.stroke(); c.strokeStyle = color('thing.cocoa'); c.lineWidth = 1.2 * u; c.stroke();
    cx.forEach(x => { heart(c, x, e.y, s); c.save(); c.globalAlpha = 0.5; c.fillStyle = color('thing.cocoa', 'light'); c.fill(); c.restore();
      c.strokeStyle = INK(); c.lineWidth = 4.4 * u; c.stroke(); c.strokeStyle = color('thing.cocoa'); c.lineWidth = 2.4 * u; c.stroke();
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
      shape(); paint(c, g, 'thing.cocoa');
      c.save(); shape(); c.clip(); c.fillStyle = color('thing.cocoa', 'shade'); c.fillRect(-60 * u, y, 33 * u, 60 * u); c.fillRect(27 * u, y, 33 * u, 60 * u);
      c.fillStyle = color('thing.orange'); c.fillRect(-60 * u, y + 37.5 * u, 120 * u, 3 * u); c.restore();
      c.strokeStyle = INK(); c.lineWidth = line(g); shape(); c.stroke();
    } else {
      rgp(c, -17 * u, y - 1.2 * u, 34 * u, 6.4 * u, 3 * u); paint(c, g, 'thing.cocoa', 'shade');
      ell(c, 0, y + 3.2 * u, 4 * u, 4 * u); paint(c, g, 'shade.card');
      ell(c, 0, y + 3.2 * u, 1.5 * u, 1.5 * u); c.fillStyle = color('thing.orange'); c.fill();
    }
    c.restore();
  },
  /* ---------- the second library (18 more), drawn the same chunky way. Head frame: the head is 46 wide and 42 tall, its top edge at y = g.headTop, the eyes 21 below it ---------- */
  /* a pirate's hat: a black crown over a wide brim that curls up at both ends, a cream trim and a star */
  'pirate-hat'(c, g){
    const u = g.u, y = g.headTop; c.save();
    const brim = () => { c.beginPath(); c.moveTo(-37 * u, y - 5 * u); c.bezierCurveTo(-26 * u, y - 12 * u, 26 * u, y - 12 * u, 37 * u, y - 5 * u); c.bezierCurveTo(27 * u, y + 13 * u, -27 * u, y + 13 * u, -37 * u, y - 5 * u); c.closePath(); };
    brim(); paint(c, g, 'fur.charcoal');
    c.save(); brim(); c.clip(); c.strokeStyle = color('shade.card'); c.lineWidth = 3.4 * u; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-39 * u, y - 5 * u); c.bezierCurveTo(-27 * u, y + 9 * u, 27 * u, y + 9 * u, 39 * u, y - 5 * u); c.stroke(); c.restore();
    c.strokeStyle = INK(); c.lineWidth = line(g); brim(); c.stroke();
    c.beginPath(); c.moveTo(-21 * u, y - 1 * u); c.bezierCurveTo(-23 * u, y - 29 * u, 23 * u, y - 29 * u, 21 * u, y - 1 * u); c.closePath(); paint(c, g, 'fur.charcoal');
    star(c, 0, y - 12.5 * u, 6.2 * u, 2.9 * u); paint(c, g, 'shade.card');
    c.restore();
  },
  /* a tall wizard's hat in teal with a bent tip, an orange band, cream stars and a wide brim */
  'wizard-hat'(c, g){
    const u = g.u, y = g.headTop; c.save();
    ell(c, 0, y + 1.5 * u, 32 * u, 6.8 * u); paint(c, g, 'thing.teal', 'shade');
    const cone = () => { c.beginPath(); c.moveTo(-17 * u, y + 1 * u); c.bezierCurveTo(-14 * u, y - 11 * u, -9 * u, y - 23 * u, -1 * u, y - 30 * u); c.bezierCurveTo(5 * u, y - 36 * u, 14 * u, y - 36 * u, 21 * u, y - 29 * u);
      c.bezierCurveTo(14 * u, y - 29 * u, 9 * u, y - 24 * u, 8 * u, y - 17 * u); c.bezierCurveTo(11 * u, y - 10 * u, 15 * u, y - 4 * u, 17 * u, y + 1 * u); c.quadraticCurveTo(0, y + 5 * u, -17 * u, y + 1 * u); c.closePath(); };
    cone(); paint(c, g, 'thing.teal');
    c.save(); cone(); c.clip(); c.fillStyle = color('thing.orange'); c.fillRect(-20 * u, y - 8 * u, 40 * u, 6.2 * u); c.restore();
    c.strokeStyle = INK(); c.lineWidth = line(g); c.beginPath(); c.moveTo(-17 * u, y - 8 * u); c.lineTo(17 * u, y - 8 * u); c.moveTo(-17 * u, y - 1.8 * u); c.lineTo(17 * u, y - 1.8 * u); c.stroke();
    cone(); c.stroke();
    [[-4.5, -16, 3.6], [5, -22.5, 2.8], [-1, -27, 2]].forEach(([x, yy, r]) => { star(c, x * u, y + yy * u, r * u, r * 0.45 * u); paint(c, g, 'shade.card', null, false); });
    c.restore();
  },
  /* two long cream ears with peach insides, one of them flopped over */
  'bunny-ears'(c, g){
    const u = g.u, y = g.headTop; c.save();
    const ear = (x, rot, len) => { c.save(); c.translate(x * u, y + 4 * u); c.rotate(rot); ell(c, 0, -len * 0.5 * u, 6.6 * u, len * 0.5 * u); paint(c, g, 'shade.card');
      ell(c, 0, -len * 0.47 * u, 3.2 * u, len * 0.36 * u); paint(c, g, 'earth.peach', null, false); c.restore(); };
    ear(-9, -0.14, 36); ear(9.5, 0.42, 32);
    c.restore();
  },
  /* a bright cap in three panels with a button, and a propeller on a little stem */
  'propeller-cap'(c, g){
    const u = g.u, y = g.headTop; c.save();
    const dome = () => { c.beginPath(); c.moveTo(-23 * u, y + 5 * u); c.bezierCurveTo(-25 * u, y - 20 * u, 25 * u, y - 20 * u, 23 * u, y + 5 * u); c.closePath(); };
    rgp(c, -1.9 * u, y - 31 * u, 3.8 * u, 15 * u, 1.4 * u); paint(c, g, 'fur.charcoal');
    dome(); paint(c, g, 'thing.teal');
    c.save(); dome(); c.clip();
    c.fillStyle = color('thing.orange'); c.beginPath(); c.moveTo(0, y - 18 * u); c.quadraticCurveTo(-10.5 * u, y - 8 * u, -9.5 * u, y + 6 * u); c.lineTo(9.5 * u, y + 6 * u); c.quadraticCurveTo(10.5 * u, y - 8 * u, 0, y - 18 * u); c.fill();
    c.fillStyle = color('thing.cocoa'); c.beginPath(); c.moveTo(0, y - 18 * u); c.quadraticCurveTo(10.5 * u, y - 8 * u, 9.5 * u, y + 6 * u); c.lineTo(25 * u, y + 6 * u); c.lineTo(25 * u, y - 20 * u); c.closePath(); c.fill();
    c.strokeStyle = INK(); c.lineWidth = line(g, 0.9); c.beginPath(); c.moveTo(0, y - 18 * u); c.quadraticCurveTo(-10.5 * u, y - 8 * u, -9.5 * u, y + 6 * u); c.moveTo(0, y - 18 * u); c.quadraticCurveTo(10.5 * u, y - 8 * u, 9.5 * u, y + 6 * u); c.stroke(); c.restore();
    dome(); c.strokeStyle = INK(); c.lineWidth = line(g); c.stroke();
    rgp(c, -25 * u, y - 0.5 * u, 50 * u, 8.5 * u, 4 * u); paint(c, g, 'shade.card');
    [[-1, 0.3], [1, -0.3]].forEach(([d, rot]) => { c.save(); c.translate(0, y - 31 * u); c.rotate(rot); ell(c, d * 14.5 * u, -1 * u, 14.5 * u, 4 * u); paint(c, g, 'thing.orange'); c.restore(); });
    ell(c, 0, y - 30.5 * u, 3 * u, 3 * u); paint(c, g, 'shade.card');
    c.restore();
  },
  /* a helmet with a cream band and rivets, and two soft, curved horns */
  'viking-helmet'(c, g){
    const u = g.u, y = g.headTop; c.save();
    [-1, 1].forEach(d => { c.beginPath(); c.moveTo(d * 17 * u, y - 1 * u); c.bezierCurveTo(d * 29 * u, y + 1 * u, d * 37 * u, y - 7 * u, d * 36.5 * u, y - 24 * u);
      c.bezierCurveTo(d * 31 * u, y - 14 * u, d * 26 * u, y - 10.5 * u, d * 17 * u, y - 9 * u); c.closePath(); paint(c, g, 'earth.path');
      c.strokeStyle = color('earth.sand'); c.lineWidth = line(g, 0.8); c.beginPath(); c.moveTo(d * 28 * u, y - 3 * u); c.lineTo(d * 29.5 * u, y - 8.5 * u); c.stroke(); });
    const dome = () => { c.beginPath(); c.moveTo(-22 * u, y + 5 * u); c.bezierCurveTo(-24 * u, y - 20 * u, 24 * u, y - 20 * u, 22 * u, y + 5 * u); c.closePath(); };
    dome(); paint(c, g, 'earth.bark');
    c.save(); dome(); c.clip(); c.fillStyle = color('earth.bark', 'light'); c.globalAlpha = 0.4; c.beginPath(); c.ellipse(-9 * u, y - 9 * u, 4 * u, 7 * u, 0.4, 0, 7); c.fill(); c.restore();
    rgp(c, -23.5 * u, y - 3 * u, 47 * u, 8 * u, 3 * u); paint(c, g, 'earth.path');
    [-15, -5, 5, 15].forEach(x => { ell(c, x * u, y + 1 * u, 1.7 * u, 1.7 * u); paint(c, g, 'thing.orange', null, false); });
    c.restore();
  },
  /* a tall black top hat with a purple band */
  'top-hat'(c, g){
    const u = g.u, y = g.headTop; c.save();
    ell(c, 0, y + 1.5 * u, 25 * u, 6 * u); paint(c, g, 'fur.charcoal');
    const crown = () => { c.beginPath(); c.moveTo(-13.5 * u, y + 1 * u); c.lineTo(-12.5 * u, y - 29 * u); c.quadraticCurveTo(0, y - 32 * u, 12.5 * u, y - 29 * u); c.lineTo(13.5 * u, y + 1 * u); c.quadraticCurveTo(0, y + 4 * u, -13.5 * u, y + 1 * u); c.closePath(); };
    crown(); paint(c, g, 'fur.charcoal');
    c.save(); crown(); c.clip(); c.fillStyle = color('thing.cocoa'); c.fillRect(-16 * u, y - 9.5 * u, 32 * u, 7 * u);
    c.strokeStyle = color('shade.inkSoft'); c.lineWidth = line(g, 1.1); c.lineCap = 'round'; c.beginPath(); c.moveTo(-8 * u, y - 14 * u); c.lineTo(-8.4 * u, y - 25 * u); c.stroke(); c.restore();
    c.strokeStyle = INK(); c.lineWidth = line(g); c.beginPath(); c.moveTo(-14 * u, y - 9.5 * u); c.lineTo(14 * u, y - 9.5 * u); c.moveTo(-14 * u, y - 2.5 * u); c.lineTo(14 * u, y - 2.5 * u); c.stroke(); crown(); c.stroke();
    c.restore();
  },
  /* big headphones: a band over the head and a round cushioned cup on each side */
  headphones(c, g){
    const u = g.u, y = g.headTop; c.save(); c.lineCap = 'round';
    c.beginPath(); c.moveTo(-25 * u, y + 21 * u); c.bezierCurveTo(-27 * u, y - 14 * u, 27 * u, y - 14 * u, 25 * u, y + 21 * u);
    c.strokeStyle = INK(); c.lineWidth = 5.6 * u; c.stroke(); c.strokeStyle = color('fur.charcoal'); c.lineWidth = 3.4 * u; c.stroke();
    [-1, 1].forEach(d => { rgp(c, d < 0 ? -32 * u : 20 * u, y + 11 * u, 12 * u, 21 * u, 5 * u); paint(c, g, 'thing.orange');
      rgp(c, d < 0 ? -26.5 * u : 22.5 * u, y + 14 * u, 6.5 * u, 15 * u, 3 * u); paint(c, g, 'thing.orange', 'shade', false);
      c.strokeStyle = color('thing.orange', 'light'); c.lineWidth = line(g, 0.8); c.beginPath(); c.moveTo((d < 0 ? -29 : 31) * u, y + 15 * u); c.lineTo((d < 0 ? -29 : 31) * u, y + 20 * u); c.stroke(); });
    c.restore();
  },
  /* a teal dino hood with a row of orange plates down the middle */
  'dino-hood'(c, g){
    const u = g.u, y = g.headTop; c.save();
    const dy = (x) => y + 5 * u - 17.25 * u * (1 - (x / 24) * (x / 24));
    [[-15, 6.5], [-7.5, 10], [0, 12.5], [7.5, 10], [15, 6.5]].forEach(([x, h]) => { const b = dy(x); c.beginPath(); c.moveTo((x - 6.2) * u, b + 4 * u); c.lineTo(x * u, b - h * u); c.lineTo((x + 6.2) * u, b + 4 * u); c.closePath(); paint(c, g, 'thing.orange'); });
    const dome = () => { c.beginPath(); c.moveTo(-24 * u, y + 5 * u); c.bezierCurveTo(-26 * u, y - 18 * u, 26 * u, y - 18 * u, 24 * u, y + 5 * u); c.closePath(); };
    dome(); paint(c, g, 'thing.teal');
    c.save(); dome(); c.clip(); c.fillStyle = color('thing.teal', 'light'); c.globalAlpha = 0.45; c.beginPath(); c.ellipse(-12 * u, y - 7 * u, 3.5 * u, 6 * u, 0.5, 0, 7); c.fill(); c.globalAlpha = 1;
    c.fillStyle = color('thing.teal', 'shade'); c.fillRect(-26 * u, y - 1.5 * u, 52 * u, 8 * u); c.restore();
    c.strokeStyle = INK(); c.lineWidth = line(g); c.beginPath(); c.moveTo(-24.8 * u, y - 1.5 * u); c.lineTo(24.8 * u, y - 1.5 * u); c.stroke(); dome(); c.stroke();
    c.restore();
  },
  /* a diving mask: a wide see-through lens in a teal frame with a dark strap, and a snorkel up the side of the head */
  'snorkel-mask'(c, g){
    const u = g.u, e = eyes(g), cx = (e.xs[0] + e.xs[1]) / 2, y = e.y; c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    const sx = g.hw / 2 - 3 * u;
    c.beginPath(); c.moveTo(sx, y - 10 * u); c.lineTo(sx, y - 33 * u); c.quadraticCurveTo(sx, y - 39 * u, sx - 7 * u, y - 39 * u);
    c.strokeStyle = INK(); c.lineWidth = 7.4 * u; c.stroke(); c.strokeStyle = color('thing.orange'); c.lineWidth = 4.8 * u; c.stroke();
    c.beginPath(); c.moveTo(sx, y - 25 * u); c.lineTo(sx, y - 28 * u); c.strokeStyle = color('shade.card'); c.lineWidth = 5 * u; c.stroke();
    c.beginPath(); c.moveTo(cx - 17 * u, y - 3 * u); c.lineTo(-g.hw / 2 - 0.5 * u, y - 4 * u); c.moveTo(cx + 17 * u, y - 3 * u); c.lineTo(g.hw / 2 + 0.5 * u, y - 4 * u);
    c.strokeStyle = INK(); c.lineWidth = 4.2 * u; c.stroke(); c.strokeStyle = color('fur.charcoal'); c.lineWidth = 2.2 * u; c.stroke();
    const lens = () => { const x0 = cx - 17 * u, x1 = cx + 17 * u, t = y - 8.5 * u, b = y + 6.5 * u, q = 6 * u; c.beginPath(); c.moveTo(x0 + q, t); c.lineTo(x1 - q, t); c.arcTo(x1, t, x1, t + q, q); c.lineTo(x1, b - q); c.arcTo(x1, b, x1 - q, b, q);
      c.lineTo(cx + 8 * u, b); c.bezierCurveTo(cx + 6 * u, b - 1 * u, cx + 6.2 * u, b - 10 * u, cx, b - 10 * u); c.bezierCurveTo(cx - 6.2 * u, b - 10 * u, cx - 6 * u, b - 1 * u, cx - 8 * u, b); c.lineTo(x0 + q, b); c.arcTo(x0, b, x0, b - q, q); c.lineTo(x0, t + q); c.arcTo(x0, t, x0 + q, t, q); c.closePath(); };
    lens(); c.save(); c.globalAlpha = 0.4; c.fillStyle = color('sea.sunlit'); c.fill(); c.restore();
    c.strokeStyle = INK(); c.lineWidth = 5.4 * u; c.stroke(); c.strokeStyle = color('thing.teal'); c.lineWidth = 3.2 * u; c.stroke();
    c.strokeStyle = color('earth.snow'); c.lineWidth = 1.5 * u; c.beginPath(); c.moveTo(cx - 13 * u, y - 4.2 * u); c.lineTo(cx - 8.5 * u, y - 4.2 * u); c.stroke();
    c.restore();
  },
  /* ski goggles pushed up on the forehead: two tinted lenses in a purple frame on a dark strap that goes round the head */
  'ski-goggles'(c, g){
    const u = g.u, y = g.headTop, cx = -1.8 * u; c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(-g.hw / 2 - 0.5 * u, y + 8 * u); c.lineTo(g.hw / 2 + 0.5 * u, y + 8 * u); c.strokeStyle = INK(); c.lineWidth = 5.4 * u; c.stroke(); c.strokeStyle = color('fur.charcoal'); c.lineWidth = 3.2 * u; c.stroke();
    [cx - 17.5 * u, cx + 1 * u].forEach(x0 => { rgp(c, x0, y + 2.4 * u, 16.5 * u, 11.2 * u, 5 * u);
      c.save(); c.globalAlpha = 0.58; c.fillStyle = color('thing.teal'); c.fill(); c.restore();
      c.strokeStyle = INK(); c.lineWidth = 4.8 * u; c.stroke(); c.strokeStyle = color('thing.cocoa'); c.lineWidth = 2.8 * u; c.stroke();
      c.strokeStyle = color('earth.snow'); c.lineWidth = 1.4 * u; c.beginPath(); c.moveTo(x0 + 4 * u, y + 6 * u); c.lineTo(x0 + 8.5 * u, y + 6 * u); c.stroke(); });
    c.beginPath(); c.moveTo(cx - 1.5 * u, y + 7 * u); c.lineTo(cx + 1.5 * u, y + 7 * u); c.strokeStyle = color('thing.cocoa'); c.lineWidth = 2.8 * u; c.stroke();
    c.restore();
  },
  /* cat-eye glasses in teal: the outer corners flick up */
  'cat-eye-glasses'(c, g){
    const u = g.u, e = eyes(g); c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(e.xs[0] - 12 * u, e.y - 4 * u); c.lineTo(-g.hw / 2 - 0.5 * u, e.y - 4.5 * u); c.moveTo(e.xs[1] + 12 * u, e.y - 4 * u); c.lineTo(g.hw / 2 + 0.5 * u, e.y - 4.5 * u);
    c.moveTo(e.xs[0] + 4 * u, e.y - 3 * u); c.quadraticCurveTo((e.xs[0] + e.xs[1]) / 2, e.y - 6 * u, e.xs[1] - 4 * u, e.y - 3 * u);
    c.strokeStyle = INK(); c.lineWidth = 2.6 * u; c.stroke(); c.strokeStyle = color('thing.teal'); c.lineWidth = 1.2 * u; c.stroke();
    [1, -1].forEach((d, i) => { const x = e.xs[i], lens = () => { c.beginPath(); c.moveTo(x + d * 4.2 * u, e.y - 5.4 * u); c.quadraticCurveTo(x + d * 1 * u, e.y - 7.4 * u, x - d * 4 * u, e.y - 8.4 * u); c.lineTo(x - d * 11.6 * u, e.y - 9.6 * u);
      c.quadraticCurveTo(x - d * 12.4 * u, e.y - 1 * u, x - d * 7.4 * u, e.y + 4.6 * u); c.quadraticCurveTo(x - d * 2 * u, e.y + 8.6 * u, x + d * 1.6 * u, e.y + 6.4 * u); c.quadraticCurveTo(x + d * 5.6 * u, e.y + 4 * u, x + d * 4.2 * u, e.y - 5.4 * u); c.closePath(); };
      lens(); c.save(); c.globalAlpha = 0.42; c.fillStyle = color('thing.teal', 'light'); c.fill(); c.restore();
      c.strokeStyle = INK(); c.lineWidth = 4.4 * u; c.stroke(); c.strokeStyle = color('thing.teal'); c.lineWidth = 2.4 * u; c.stroke();
      c.strokeStyle = color('earth.snow'); c.lineWidth = 1.4 * u; c.beginPath(); c.moveTo(x - d * 9 * u, e.y - 4 * u); c.lineTo(x - d * 7.4 * u, e.y + 0.4 * u); c.stroke(); });
    c.restore();
  },
  /* chunky square shades: dark frames, amber lenses */
  'square-shades'(c, g){
    const u = g.u, e = eyes(g); c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(e.xs[0] - 10 * u, e.y - 3.5 * u); c.lineTo(-g.hw / 2 - 0.5 * u, e.y - 4 * u); c.moveTo(e.xs[1] + 10 * u, e.y - 3.5 * u); c.lineTo(g.hw / 2 + 0.5 * u, e.y - 4 * u);
    c.strokeStyle = INK(); c.lineWidth = 2.6 * u; c.stroke(); c.strokeStyle = color('fur.charcoal'); c.lineWidth = 1.2 * u; c.stroke();
    const xs = [e.xs[0] - 2.6 * u, e.xs[1] + 2.6 * u];
    c.beginPath(); c.moveTo(xs[0] + 3 * u, e.y - 4.4 * u); c.lineTo(xs[1] - 3 * u, e.y - 4.4 * u); c.strokeStyle = INK(); c.lineWidth = 5.4 * u; c.stroke(); c.strokeStyle = color('fur.charcoal'); c.lineWidth = 3.2 * u; c.stroke();
    xs.forEach(x => { rgp(c, x - 6.1 * u, e.y - 5.8 * u, 12.2 * u, 11.6 * u, 4 * u); c.save(); c.globalAlpha = 0.5; c.fillStyle = color('thing.orange'); c.fill(); c.restore();
      c.strokeStyle = INK(); c.lineWidth = 4.6 * u; c.stroke(); c.strokeStyle = color('fur.charcoal'); c.lineWidth = 2.6 * u; c.stroke();
      c.strokeStyle = color('earth.snow'); c.lineWidth = 1.5 * u; c.beginPath(); c.moveTo(x - 5 * u, e.y - 1.5 * u); c.lineTo(x - 2.6 * u, e.y - 3.4 * u); c.stroke(); });
    c.restore();
  },
  /* a purple tie with orange stripes under a cream collar */
  tie(c, g){
    const u = g.u * 1.1, y = g.torsoTop; c.save(); c.translate(0, y);
    [-1, 1].forEach(d => { c.beginPath(); c.moveTo(d * 1.5 * u, -1 * u); c.lineTo(d * 14 * u, -2.6 * u); c.lineTo(d * 6.5 * u, 8.4 * u); c.lineTo(d * 1.5 * u, 4 * u); c.closePath(); paint(c, g, 'shade.card'); });
    const blade = () => { c.beginPath(); c.moveTo(-2.8 * u, 5.5 * u); c.lineTo(2.8 * u, 5.5 * u); c.lineTo(6.6 * u, 20.5 * u); c.lineTo(0, 25 * u); c.lineTo(-6.6 * u, 20.5 * u); c.closePath(); };
    blade(); paint(c, g, 'thing.cocoa');
    c.save(); blade(); c.clip(); c.fillStyle = color('thing.orange'); [10, 16].forEach(oy => { c.beginPath(); c.moveTo(-9 * u, (oy + 1) * u); c.lineTo(9 * u, (oy - 2) * u); c.lineTo(9 * u, (oy + 1.4) * u); c.lineTo(-9 * u, (oy + 4.4) * u); c.closePath(); c.fill(); }); c.restore();
    c.strokeStyle = INK(); c.lineWidth = line(g); blade(); c.stroke();
    rgp(c, -3.6 * u, -0.5 * u, 7.2 * u, 7 * u, 2.2 * u); paint(c, g, 'thing.cocoa', 'shade');
    c.restore();
  },
  /* a medal on a teal ribbon: a gold-ish disc with a cream star */
  medal(c, g){
    const u = g.u, y = g.torsoTop; c.save(); c.translate(0, y); c.lineJoin = 'round';
    [-1, 1].forEach(d => { const rib = () => { c.beginPath(); c.moveTo(d * 17.5 * u, -1 * u); c.lineTo(d * 9.6 * u, -1 * u); c.lineTo(d * -0.5 * u, 14 * u); c.lineTo(d * 6 * u, 15 * u); c.closePath(); };
      rib(); paint(c, g, 'thing.teal'); c.save(); rib(); c.clip(); c.strokeStyle = color('thing.orange'); c.lineWidth = 2.2 * u; c.beginPath(); c.moveTo(d * 13.6 * u, -2 * u); c.lineTo(d * 3.2 * u, 14.8 * u); c.stroke(); c.restore();
      rib(); c.strokeStyle = INK(); c.lineWidth = line(g); c.stroke(); });
    ell(c, 0, 19.5 * u, 8 * u, 8 * u); paint(c, g, 'autumn.amber'); ell(c, 0, 19.5 * u, 5.6 * u, 5.6 * u); paint(c, g, 'earth.path');
    star(c, 0, 19.5 * u, 4.2 * u, 1.9 * u); paint(c, g, 'autumn.amber', null, false);
    c.restore();
  },
  /* a garland of flowers hanging round the neck */
  'flower-lei'(c, g){
    const u = g.u, y = g.torsoTop; c.save(); c.translate(0, y); c.lineJoin = 'round'; c.lineCap = 'round';
    const at = (x) => (-1.5 + 17 * (1 - (x / 21) * (x / 21))) * u;
    c.beginPath(); for (let x = -21; x <= 21; x += 3) c[x === -21 ? 'moveTo' : 'lineTo'](x * u, at(x));
    c.strokeStyle = INK(); c.lineWidth = line(g) + 2.6 * u; c.stroke(); c.strokeStyle = color('meadow.deep'); c.lineWidth = 2.6 * u; c.stroke();
    const flower = (x, col, r) => { const cy = at(x), pr = r * 0.52; for (let k = 0; k < 5; k++){ const an = k / 5 * 6.283 - 1.57; ell(c, x * u + Math.cos(an) * r * 0.62 * u, cy + Math.sin(an) * r * 0.62 * u, pr * u, pr * u); paint(c, g, col, null, true); }
      ell(c, x * u, cy, r * 0.36 * u, r * 0.36 * u); paint(c, g, col === 'shade.card' ? 'autumn.amber' : 'earth.path', null, false); };
    [[-19.5, 'thing.cocoa'], [-13.5, 'thing.orange'], [-7.5, 'shade.card'], [-2, 'thing.cocoa'], [3.5, 'thing.orange'], [9, 'shade.card'], [14.5, 'thing.cocoa'], [20, 'thing.orange']].forEach(([x, col]) => flower(x, col, 4.6));
    c.restore();
  },
  /* butterfly wings: a big pair above and a small pair below, spotted (the back layer only) */
  'butterfly-wings'(c, g, layer){
    if (layer !== 'back') return;
    const u = g.u, y = g.torsoTop; c.save(); c.lineJoin = 'round';
    [-1, 1].forEach(d => { const X = (v) => d * v * u;
      c.beginPath(); c.moveTo(X(6), y + 10 * u); c.bezierCurveTo(X(28), y + 6 * u, X(48), y + 20 * u, X(41), y + 35 * u); c.bezierCurveTo(X(35), y + 47 * u, X(14), y + 38 * u, X(6), y + 22 * u); c.closePath(); paint(c, g, 'thing.orange');
      ell(c, X(28), y + 27 * u, 3.4 * u, 3.4 * u); paint(c, g, 'shade.card', null, false);
      const up = () => { c.beginPath(); c.moveTo(X(6), y + 3 * u); c.bezierCurveTo(X(22), y - 20 * u, X(52), y - 32 * u, X(55), y - 12 * u); c.bezierCurveTo(X(58), y + 5 * u, X(34), y + 18 * u, X(8), y + 15 * u); c.closePath(); };
      up(); paint(c, g, 'thing.teal');
      c.save(); up(); c.clip(); c.strokeStyle = color('thing.teal', 'light'); c.lineWidth = line(g, 0.9); c.beginPath(); c.moveTo(X(10), y + 8 * u); c.quadraticCurveTo(X(34), y - 6 * u, X(50), y - 18 * u); c.stroke(); c.restore();
      [[42, -14, 3.8], [30, -3, 3], [47, 1, 2.6]].forEach(([x, yy, r]) => { ell(c, X(x), y + yy * u, r * u, r * u); paint(c, g, 'shade.card', null, false); }); });
    c.restore();
  },
  /* a jetpack: two teal tanks with orange caps and flames, and straps over the chest */
  jetpack(c, g, layer){
    const u = g.u, y = g.torsoTop; c.save(); c.lineJoin = 'round';
    if (layer === 'front'){
      [-1, 1].forEach(d => { rgp(c, d * 11 * u - 2.2 * u, y - 1 * u, 4.4 * u, 21 * u, 2 * u); paint(c, g, 'fur.charcoal'); });
    } else {
      [-1, 1].forEach(d => { c.save(); c.translate(d * 29 * u, y - 1 * u); c.rotate(d * 0.1);
        const flame = (w, h, col) => { c.beginPath(); c.moveTo(-w * u, 27 * u); c.quadraticCurveTo(-w * 0.9 * u, (27 + h * 0.6) * u, 0, (27 + h) * u); c.quadraticCurveTo(w * 0.9 * u, (27 + h * 0.6) * u, w * u, 27 * u); c.closePath(); paint(c, g, col, null, col === 'thing.orange'); };
        flame(5.6, 19, 'thing.orange'); flame(3.4, 11, 'earth.peach');
        rgp(c, -4 * u, 21 * u, 8 * u, 7 * u, 2 * u); paint(c, g, 'fur.charcoal');
        const tank = () => rgp(c, -7.5 * u, -17 * u, 15 * u, 40 * u, 7 * u); tank(); paint(c, g, 'thing.teal');
        c.save(); tank(); c.clip(); c.fillStyle = color('thing.teal', 'shade'); c.fillRect(2.2 * u, -20 * u, 8 * u, 46 * u); c.fillStyle = color('shade.card'); c.fillRect(-9 * u, 2 * u, 18 * u, 5.4 * u); c.restore();
        c.strokeStyle = INK(); c.lineWidth = line(g); c.beginPath(); c.moveTo(-7 * u, 2 * u); c.lineTo(7 * u, 2 * u); c.moveTo(-7 * u, 7.4 * u); c.lineTo(7 * u, 7.4 * u); c.stroke(); tank(); c.stroke();
        rgp(c, -4 * u, -21 * u, 8 * u, 6 * u, 2.4 * u); paint(c, g, 'thing.orange'); c.restore(); });
    }
    c.restore();
  },
  /* a big spiral shell worn like a backpack */
  'shell-backpack'(c, g, layer){
    const u = g.u, y = g.torsoTop; c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
    if (layer === 'front'){
      [-1, 1].forEach(d => { rgp(c, d * 11 * u - 2.2 * u, y - 1 * u, 4.4 * u, 21 * u, 2 * u); paint(c, g, 'earth.bark'); });
    } else {
      const cx = 0, cy = y + 3 * u, R = 39 * u;
      ell(c, cx, cy, R, R); paint(c, g, 'earth.clay');
      c.save(); ell(c, cx, cy, R, R); c.clip(); c.fillStyle = color('earth.clay', 'shade'); c.globalAlpha = 0.5; c.beginPath(); c.ellipse(cx + R * 0.55, cy + R * 0.5, R * 0.9, R * 0.9, 0, 0, 7); c.fill(); c.globalAlpha = 1; c.restore();
      c.beginPath(); for (let k = 0; k <= 70; k++){ const t = k / 70, an = t * Math.PI * 5 - 1.2, r = R * (0.12 + 0.76 * t); c[k ? 'lineTo' : 'moveTo'](cx + Math.cos(an) * r, cy + Math.sin(an) * r); }
      c.strokeStyle = INK(); c.lineWidth = 6.2 * u; c.stroke(); c.strokeStyle = color('earth.path'); c.lineWidth = 3.8 * u; c.stroke();
      c.strokeStyle = INK(); c.lineWidth = line(g); ell(c, cx, cy, R, R); c.stroke();
    }
    c.restore();
  },
  /* ---------- the first outfit pack's pieces (outfits.js): the same chunky ink-edged look ---------- */
  /* a space explorer's headband: a dark band over the head and two springy antennae, each with a gold star on the end */
  'antenna-boppers'(c, g){
    const u = g.u, y = g.headTop; c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    [[-1, -0.32], [1, 0.3]].forEach(([d, lean]) => {
      c.save(); c.translate(d * 9 * u, y + 0.5 * u); c.rotate(lean);
      /* the spring: a zigzag up from the band */
      c.beginPath(); c.moveTo(0, 0); for (let k = 1; k <= 7; k++) c.lineTo((k % 2 ? 2.6 : -2.6) * u, -k * 3 * u); c.lineTo(0, -23 * u);
      c.strokeStyle = INK(); c.lineWidth = 3.8 * u; c.stroke(); c.strokeStyle = color('fur.charcoal', 'light'); c.lineWidth = 1.7 * u; c.stroke();
      star(c, 0, -27 * u, 7.4 * u, 3.5 * u, -Math.PI / 2 + d * 0.2); paint(c, g, 'autumn.amber');
      c.strokeStyle = color('earth.snow'); c.lineWidth = 1.4 * u; c.beginPath(); c.moveTo(-2.4 * u, -29.5 * u); c.lineTo(-1 * u, -31.6 * u); c.stroke();
      c.restore(); });
    c.beginPath(); c.moveTo(-23.5 * u, y + 9 * u); c.bezierCurveTo(-23 * u, y - 3.5 * u, 23 * u, y - 3.5 * u, 23.5 * u, y + 9 * u);
    c.strokeStyle = INK(); c.lineWidth = 6.2 * u; c.stroke(); c.strokeStyle = color('thing.teal'); c.lineWidth = 3.6 * u; c.stroke();
    c.restore();
  },
  /* a hero's mask: an orange band over the eyes with two big eye holes (Cubo's own eyes show through) and pointed tips at the sides */
  'hero-mask'(c, g){
    const u = g.u, hw = g.hw, cx = -hw * 0.04, y = g.headTop + g.hh * 0.5, ex = hw * 0.2; c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
    /* the band's outline, about the middle of the eyes; the holes go the other way round, so they are cut out of it */
    const P = (x, yy) => [cx + x * u, y + yy * u];
    const mask = () => { c.beginPath(); c.moveTo(...P(0, -5.5));
      c.bezierCurveTo(...P(-4, -9.5), ...P(-12, -10.5), ...P(-19, -9.5)); c.lineTo(...P(-26, -13.5));
      c.bezierCurveTo(...P(-25, -4), ...P(-23.5, 5.5), ...P(-15, 9)); c.bezierCurveTo(...P(-9, 11), ...P(-4, 7.5), ...P(0, 4.5));
      c.bezierCurveTo(...P(4, 7.5), ...P(9, 11), ...P(15, 9)); c.bezierCurveTo(...P(23.5, 5.5), ...P(25, -4), ...P(26, -13.5));
      c.lineTo(...P(19, -9.5)); c.bezierCurveTo(...P(12, -10.5), ...P(4, -9.5), ...P(0, -5.5)); c.closePath(); };
    const holes = () => { for (const d of [-1, 1]){ const [hx, hy] = [cx + d * ex, y]; c.moveTo(hx + 5.4 * u, hy); c.ellipse(hx, hy, 5.4 * u, 6.9 * u, 0, 0, Math.PI * 2, true); } };
    mask(); holes(); c.fillStyle = color('thing.orange'); c.fill('evenodd');
    c.save(); mask(); holes(); c.clip('evenodd'); c.fillStyle = color('thing.orange', 'light'); c.fillRect(cx - 30 * u, y - 14 * u, 60 * u, 4.6 * u); c.restore();
    c.strokeStyle = INK(); c.lineWidth = line(g); mask(); c.stroke();
    for (const d of [-1, 1]){ c.beginPath(); c.ellipse(cx + d * ex, y, 5.4 * u, 6.9 * u, 0, 0, Math.PI * 2); c.stroke(); }
    c.restore();
  },
  /* a bandana round the neck: an orange triangle with cream dots, knotted at the side */
  neckerchief(c, g){
    const u = g.u, y = g.torsoTop; c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
    rgp(c, -20 * u, y - 1.8 * u, 40 * u, 6.4 * u, 3 * u); paint(c, g, 'thing.orange', 'shade');
    const tri = () => { c.beginPath(); c.moveTo(-17 * u, y + 1.5 * u); c.quadraticCurveTo(0, y + 4.5 * u, 17 * u, y + 1.5 * u); c.lineTo(2.6 * u, y + 21 * u); c.quadraticCurveTo(0, y + 23.5 * u, -2.6 * u, y + 21 * u); c.closePath(); };
    tri(); paint(c, g, 'thing.orange');
    c.save(); tri(); c.clip(); c.fillStyle = color('shade.card'); [[-9, 6], [0, 8], [9, 6], [-4.5, 13], [4.5, 13], [0, 18.5]].forEach(([x, yy]) => { ell(c, x * u, y + yy * u, 1.6 * u, 1.6 * u); c.fill(); }); c.restore();
    c.strokeStyle = INK(); c.lineWidth = line(g); tri(); c.stroke();
    /* the knot, at the side, with two short tails */
    [[0.5, 1], [-0.35, 1]].forEach(([rot, k]) => { c.save(); c.translate(17 * u, y + 2 * u); c.rotate(rot); rgp(c, -1.8 * u, 0, 3.6 * u, 8.5 * k * u, 1.6 * u); paint(c, g, 'thing.orange'); c.restore(); });
    ell(c, 17 * u, y + 1.8 * u, 3.2 * u, 3 * u); paint(c, g, 'thing.orange', 'shade');
    c.restore();
  },
  /* a chef's apron: a cream bib over the tummy on teal straps, with an orange pocket and a teal hem */
  apron(c, g){
    const u = g.u, y = g.torsoTop; c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-10 * u, y + 4 * u); c.lineTo(-7.5 * u, y - 1.5 * u); c.lineTo(7.5 * u, y - 1.5 * u); c.lineTo(10 * u, y + 4 * u);
    c.strokeStyle = INK(); c.lineWidth = 4.6 * u; c.stroke(); c.strokeStyle = color('thing.teal'); c.lineWidth = 2.4 * u; c.stroke();
    [-1, 1].forEach(d => { c.beginPath(); c.moveTo(d * 13 * u, y + 15 * u); c.lineTo(d * 19.5 * u, y + 14 * u); c.strokeStyle = INK(); c.lineWidth = 4.6 * u; c.stroke(); c.strokeStyle = color('thing.teal'); c.lineWidth = 2.4 * u; c.stroke(); });
    const bib = () => { c.beginPath(); c.moveTo(-10.5 * u, y + 2.5 * u); c.lineTo(10.5 * u, y + 2.5 * u); c.quadraticCurveTo(11.5 * u, y + 11 * u, 14 * u, y + 14 * u); c.lineTo(14 * u, y + 30 * u);
      c.quadraticCurveTo(14 * u, y + 33 * u, 11 * u, y + 33 * u); c.lineTo(-11 * u, y + 33 * u); c.quadraticCurveTo(-14 * u, y + 33 * u, -14 * u, y + 30 * u); c.lineTo(-14 * u, y + 14 * u); c.quadraticCurveTo(-11.5 * u, y + 11 * u, -10.5 * u, y + 2.5 * u); c.closePath(); };
    bib(); paint(c, g, 'shade.card');
    c.save(); bib(); c.clip(); c.fillStyle = color('shade.light'); c.fillRect(6 * u, y, 10 * u, 36 * u); c.fillStyle = color('thing.teal'); c.fillRect(-16 * u, y + 29.5 * u, 32 * u, 4 * u); c.restore();
    c.strokeStyle = INK(); c.lineWidth = line(g); bib(); c.stroke(); c.beginPath(); c.moveTo(-14 * u, y + 29.5 * u); c.lineTo(14 * u, y + 29.5 * u); c.stroke();
    rgp(c, -7.5 * u, y + 15 * u, 15 * u, 9.5 * u, 2.6 * u); paint(c, g, 'thing.orange');
    c.strokeStyle = color('shade.card'); c.lineWidth = line(g, 0.6); c.setLineDash([1.6 * u, 1.6 * u]); c.beginPath(); c.moveTo(-5.5 * u, y + 17.4 * u); c.lineTo(5.5 * u, y + 17.4 * u); c.stroke(); c.setLineDash([]);
    c.restore();
  },
  /* a parrot perched beside the head, on the arm: orange with a teal wing and long tail feathers, a hooked beak and a bright eye (it stays on from behind too) */
  parrot(c, g, layer){
    if (layer !== 'front') return;
    const u = g.u, y = g.torsoTop, x = 29 * u; c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
    [[3.5, 'thing.teal', 0.32], [0.5, 'thing.cocoa', 0.12]].forEach(([dx, name, rot]) => { c.save(); c.translate(x + dx * u, y - 4 * u); c.rotate(rot); rgp(c, -2.3 * u, 0, 4.6 * u, 17 * u, 2.3 * u); paint(c, g, name); c.restore(); });
    c.save(); c.translate(x, y - 10 * u); c.rotate(-0.12); ell(c, 0, 0, 6.8 * u, 9.4 * u); paint(c, g, 'thing.orange');
    ell(c, -1.8 * u, 2.6 * u, 3.6 * u, 5.4 * u); paint(c, g, 'earth.path', null, false);
    c.beginPath(); c.moveTo(1 * u, -5 * u); c.quadraticCurveTo(8.5 * u, -2 * u, 6.6 * u, 8 * u); c.quadraticCurveTo(1.5 * u, 5 * u, 1 * u, -5 * u); c.closePath(); paint(c, g, 'thing.teal');
    c.strokeStyle = color('thing.teal', 'light'); c.lineWidth = line(g, 0.7); c.beginPath(); c.moveTo(3 * u, -1.5 * u); c.quadraticCurveTo(5.5 * u, 1 * u, 5.5 * u, 4.5 * u); c.stroke();
    c.restore();
    ell(c, x - 1.2 * u, y - 21 * u, 6 * u, 5.8 * u); paint(c, g, 'thing.orange');
    c.beginPath(); c.moveTo(x - 6.4 * u, y - 23 * u); c.quadraticCurveTo(x - 13 * u, y - 23 * u, x - 11.5 * u, y - 16.5 * u); c.quadraticCurveTo(x - 9.5 * u, y - 19 * u, x - 6 * u, y - 18.5 * u); c.closePath(); paint(c, g, 'fur.charcoal');
    ell(c, x - 2.6 * u, y - 22.4 * u, 2.3 * u, 2.3 * u); paint(c, g, 'shade.card', null, false); ell(c, x - 3.1 * u, y - 22.4 * u, 1.2 * u, 1.3 * u); c.fillStyle = INK(); c.fill();
    c.strokeStyle = INK(); c.lineWidth = 1.7 * u; [-2.5, 1.5].forEach(dx => { c.beginPath(); c.moveTo(x + dx * u, y - 1.5 * u); c.lineTo(x + (dx - 1) * u, y + 1 * u); c.stroke(); });
    c.restore();
  },
  /* a dino's tail: teal, out from behind the body and up at the tip, with orange plates along the top (the back layer only) */
  'dino-tail'(c, g, layer){
    if (layer !== 'back') return;
    const u = g.u, y = g.torsoTop; c.save(); c.lineJoin = 'round';
    const T = [[6, 12], [24, 13], [36, 9], [49, -1]], at = (t) => { const m = 1 - t; return [0, 1].map(k => m * m * m * T[0][k] + 3 * m * m * t * T[1][k] + 3 * m * t * t * T[2][k] + t * t * t * T[3][k]); };
    [0.28, 0.48, 0.66, 0.82].forEach((t, i) => { const [px, py] = at(t), [qx, qy] = at(t + 0.04), an = Math.atan2(qy - py, qx - px), hgt = 7.5 - i * 1.3;
      c.save(); c.translate(px * u, y + py * u); c.rotate(an); c.beginPath(); c.moveTo(-4.6 * u, 1.5 * u); c.lineTo(0.6 * u, -hgt * u); c.lineTo(4.6 * u, 1.5 * u); c.closePath(); paint(c, g, 'thing.orange'); c.restore(); });
    const tail = () => { c.beginPath(); c.moveTo(T[0][0] * u, y + T[0][1] * u); c.bezierCurveTo(T[1][0] * u, y + T[1][1] * u, T[2][0] * u, y + T[2][1] * u, T[3][0] * u, y + T[3][1] * u);
      c.bezierCurveTo(42 * u, y + 15 * u, 26 * u, y + 28 * u, 6 * u, y + 28 * u); c.closePath(); };
    tail(); paint(c, g, 'thing.teal');
    c.save(); tail(); c.clip(); c.fillStyle = color('thing.teal', 'shade'); c.beginPath(); c.moveTo(4 * u, y + 23 * u); c.bezierCurveTo(26 * u, y + 23 * u, 40 * u, y + 13 * u, 50 * u, y + 1 * u); c.lineTo(50 * u, y + 30 * u); c.lineTo(4 * u, y + 30 * u); c.closePath(); c.fill(); c.restore();
    c.strokeStyle = INK(); c.lineWidth = line(g); tail(); c.stroke();
    c.restore();
  }
};

/* which layers an item has */
const BACK_ITEMS = { cape: ['back', 'front'], jetpack: ['back', 'front'], 'shell-backpack': ['back', 'front'], 'butterfly-wings': ['back'], 'dino-tail': ['back'] };
export const layersOf = (id) => BACK_ITEMS[id] || ['front'];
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

/* ---------- the icon art: some items read better from the front, bigger or with their parts shown, once only their silhouette is left (a tag, a tile). These are drawn only by icon(); the worn art above is what a child wears.
   Every cut line inside a silhouette is an ink line here (the tag turns the ink lines inside a shape into cuts: see silSprite), so a line is drawn where a cut should show. Each is drawn about (0, -230) in the sprite's own units. ---------- */
const ICON_DRAW = {
  /* a straw hat with a proper crown: brim and dome */
  'sun-hat'(c, g){
    const u = g.u; c.save(); c.translate(0, -230);
    ell(c, 0, 8 * u, 41 * u, 10 * u); paint(c, g, 'earth.path');
    const crown = () => { c.beginPath(); c.moveTo(-20 * u, 8 * u); c.bezierCurveTo(-22 * u, -30 * u, 22 * u, -30 * u, 20 * u, 8 * u); c.closePath(); };
    crown(); paint(c, g, 'earth.path');
    c.save(); crown(); c.clip(); c.fillStyle = color('thing.teal'); c.fillRect(-24 * u, -4 * u, 48 * u, 9 * u); c.restore();
    c.strokeStyle = INK(); c.lineWidth = line(g); c.beginPath(); c.moveTo(-20 * u, -4 * u); c.lineTo(20 * u, -4 * u); c.moveTo(-20 * u, 5 * u); c.lineTo(20 * u, 5 * u); c.stroke(); crown(); c.stroke();
    c.restore();
  },
  /* a laurel wreath, open at the bottom: leaves lying along a twig, in pairs (a wreath, not a flower) */
  'leaf-crown'(c, g){
    const u = g.u, R = 25 * u; c.save(); c.translate(0, -230); c.lineJoin = 'round'; c.lineCap = 'round';
    c.beginPath(); c.arc(0, 0, R, Math.PI / 2 + 0.5, Math.PI / 2 - 0.5 + Math.PI * 2); c.strokeStyle = INK(); c.lineWidth = line(g) + 3.2 * u; c.stroke(); c.strokeStyle = color('earth.bark'); c.lineWidth = 3.2 * u; c.stroke();
    const leaf = (x, y, ang, len, wid, name) => { c.save(); c.translate(x, y); c.rotate(ang); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * 0.5, -wid, len, 0); c.quadraticCurveTo(len * 0.5, wid, 0, 0); c.closePath(); paint(c, g, name);
      c.strokeStyle = INK(); c.lineWidth = line(g, 0.7); c.beginPath(); c.moveTo(len * 0.16, 0); c.lineTo(len * 0.7, 0); c.stroke(); c.restore(); };
    for (let side = -1; side <= 1; side += 2) for (let k = 0; k < 6; k++){
      const a = side * (13 + k * 26) * Math.PI / 180, out = k % 2 ? -1 : 1, px = Math.sin(a) * (R + out * 4 * u), py = -Math.cos(a) * (R + out * 4 * u);
      const ang = side > 0 ? Math.atan2(-Math.sin(a), -Math.cos(a)) : Math.atan2(Math.sin(a), Math.cos(a));
      leaf(px, py, ang, 17 * u, 6.6 * u, k % 2 ? 'autumn.amber' : 'meadow.deep');
    }
    [[-5, -R - 1], [5, -R - 1]].forEach(([x, y]) => { ell(c, x * u * 0.8, y + 5.5 * u, 3.1 * u, 3.1 * u); paint(c, g, 'thing.cocoa'); });
    c.restore();
  },
  /* a scarf round the neck from the front: a striped band with two tails of different length, fringed */
  scarf(c, g){
    const u = g.u; c.save(); c.translate(0, -230); c.lineJoin = 'round';
    const ribbon = (P, w, n, fringe) => {
      const bez = (t) => { const m = 1 - t; return [m * m * m * P[0][0] + 3 * m * m * t * P[1][0] + 3 * m * t * t * P[2][0] + t * t * t * P[3][0], m * m * m * P[0][1] + 3 * m * m * t * P[1][1] + 3 * m * t * t * P[2][1] + t * t * t * P[3][1]]; };
      const at = (t) => { const p = bez(t), q = bez(Math.min(1, t + 0.01)), r = bez(Math.max(0, t - 0.01)), dx = q[0] - r[0], dy = q[1] - r[1], l = Math.hypot(dx, dy) || 1; return { x: p[0] * u, y: p[1] * u, nx: -dy / l, ny: dx / l, dx: dx / l, dy: dy / l }; };
      const path = () => { c.beginPath(); c.moveTo(P[0][0] * u, P[0][1] * u); c.bezierCurveTo(P[1][0] * u, P[1][1] * u, P[2][0] * u, P[2][1] * u, P[3][0] * u, P[3][1] * u); };
      const W = w * u; c.lineCap = 'butt';
      path(); c.strokeStyle = INK(); c.lineWidth = W + line(g) * 2; c.lineCap = 'round'; c.stroke(); c.lineCap = 'butt'; path(); c.strokeStyle = color('thing.orange'); c.lineWidth = W; c.stroke();
      for (let i = 0; i < n; i += 2){ const a0 = at(i / n), b0 = at((i + 1) / n), h = W / 2 - 0.3 * u; c.beginPath(); c.moveTo(a0.x + a0.nx * h, a0.y + a0.ny * h); c.lineTo(b0.x + b0.nx * h, b0.y + b0.ny * h); c.lineTo(b0.x - b0.nx * h, b0.y - b0.ny * h); c.lineTo(a0.x - a0.nx * h, a0.y - a0.ny * h); c.closePath(); c.fillStyle = color('shade.card'); c.fill(); }
      c.strokeStyle = INK(); c.lineWidth = line(g, 0.9); for (let i = 1; i < n; i++){ const a0 = at(i / n), h = W / 2; c.beginPath(); c.moveTo(a0.x + a0.nx * h, a0.y + a0.ny * h); c.lineTo(a0.x - a0.nx * h, a0.y - a0.ny * h); c.stroke(); }
      if (fringe){ const e = at(0.995); c.lineCap = 'round'; for (let j = -2; j <= 2; j++){ const x = e.x + e.nx * j * 2.7 * u, y = e.y + e.ny * j * 2.7 * u; c.beginPath(); c.moveTo(x, y); c.lineTo(x + e.dx * 7.5 * u, y + e.dy * 7.5 * u); c.strokeStyle = INK(); c.lineWidth = 3.4 * u; c.stroke(); c.strokeStyle = color('thing.orange', 'shade'); c.lineWidth = 1.7 * u; c.stroke(); } }
    };
    ribbon([[-5, -3], [-9, 6], [-3, 13], [-6, 24]], 12, 5, true);
    ribbon([[9, -3], [13, 9], [10, 19], [15, 31]], 13, 6, true);
    ribbon([[-34, -13], [-18, 3], [18, 3], [34, -13]], 13, 10, false);
    c.restore();
  },
  /* a hero's cape from the front: sloping shoulders, a clasp at the neck, a long flare and a scalloped hem (not a skirt: it is narrow at the neck) */
  cape(c, g){
    const u = g.u; c.save(); c.translate(0, -230); c.lineJoin = 'round'; c.lineCap = 'round';
    const shape = () => { c.beginPath(); c.moveTo(-7 * u, -29 * u); c.quadraticCurveTo(0, -25 * u, 7 * u, -29 * u); c.bezierCurveTo(16 * u, -29 * u, 25 * u, -22 * u, 27 * u, -12 * u); c.bezierCurveTo(31 * u, 4 * u, 40 * u, 16 * u, 46 * u, 27 * u);
      c.quadraticCurveTo(34 * u, 34 * u, 23 * u, 27 * u); c.quadraticCurveTo(11.5 * u, 34 * u, 0, 27 * u); c.quadraticCurveTo(-11.5 * u, 34 * u, -23 * u, 27 * u); c.quadraticCurveTo(-34 * u, 34 * u, -46 * u, 27 * u);
      c.bezierCurveTo(-40 * u, 16 * u, -31 * u, 4 * u, -27 * u, -12 * u); c.bezierCurveTo(-25 * u, -22 * u, -16 * u, -29 * u, -7 * u, -29 * u); c.closePath(); };
    shape(); paint(c, g, 'thing.cocoa');
    c.save(); shape(); c.clip(); c.fillStyle = color('thing.cocoa', 'shade'); c.fillRect(-50 * u, -32 * u, 30 * u, 70 * u); c.fillRect(20 * u, -32 * u, 30 * u, 70 * u);
    c.fillStyle = color('thing.orange'); c.fillRect(-50 * u, 21 * u, 100 * u, 3.6 * u);
    c.strokeStyle = INK(); c.lineWidth = line(g, 0.9); c.beginPath(); c.moveTo(-6 * u, -22 * u); c.quadraticCurveTo(-9 * u, 2 * u, -15 * u, 27 * u); c.moveTo(6 * u, -22 * u); c.quadraticCurveTo(9 * u, 2 * u, 15 * u, 27 * u); c.moveTo(-50 * u, 20.8 * u); c.lineTo(50 * u, 20.8 * u); c.stroke(); c.restore();
    shape(); c.strokeStyle = INK(); c.lineWidth = line(g); c.stroke();
    ell(c, 0, -23 * u, 5.4 * u, 5.4 * u); paint(c, g, 'shade.card'); ell(c, 0, -23 * u, 2 * u, 2 * u); c.fillStyle = color('thing.orange'); c.fill();
    c.restore();
  },
  /* a pirate's hat from the front: a crown over a wide, curled brim */
  'pirate-hat'(c, g){
    const u = g.u; c.save(); c.translate(0, -230); c.lineJoin = 'round';
    c.beginPath(); c.moveTo(-40 * u, -2 * u); c.bezierCurveTo(-28 * u, -10 * u, 28 * u, -10 * u, 40 * u, -2 * u); c.bezierCurveTo(28 * u, 20 * u, -28 * u, 20 * u, -40 * u, -2 * u); c.closePath(); paint(c, g, 'fur.charcoal');
    c.beginPath(); c.moveTo(-22 * u, 1 * u); c.bezierCurveTo(-24 * u, -30 * u, 24 * u, -30 * u, 22 * u, 1 * u); c.closePath(); paint(c, g, 'fur.charcoal');
    star(c, 0, -13 * u, 7.6 * u, 3.5 * u); paint(c, g, 'shade.card');
    c.restore();
  },
  /* butterfly wings with a little body and feelers: a butterfly, not a bow */
  'butterfly-wings'(c, g){
    const u = g.u; DRAW['butterfly-wings'](c, { ...g, torsoTop: -250 }, 'back');
    c.save(); c.translate(0, -250); c.lineCap = 'round'; c.lineJoin = 'round';
    [-1, 1].forEach(d => { c.beginPath(); c.moveTo(d * 2 * u, -11 * u); c.quadraticCurveTo(d * 8 * u, -22 * u, d * 14 * u, -24 * u); c.strokeStyle = INK(); c.lineWidth = line(g) + 1.6 * u; c.stroke(); c.strokeStyle = color('fur.charcoal'); c.lineWidth = 1.6 * u; c.stroke();
      ell(c, d * 14.5 * u, -24.5 * u, 2.6 * u, 2.6 * u); paint(c, g, 'thing.orange'); });
    ell(c, 0, 8 * u, 4.6 * u, 19 * u); paint(c, g, 'fur.charcoal'); ell(c, 0, -10 * u, 4.8 * u, 4.8 * u); paint(c, g, 'fur.charcoal');
    c.restore();
  },
  /* tall upright ears and a headband, with a clear inside to each ear */
  'bunny-ears'(c, g){
    const u = g.u; c.save(); c.translate(0, -230);
    c.beginPath(); c.moveTo(-17 * u, 24 * u); c.quadraticCurveTo(0, 33 * u, 17 * u, 24 * u); c.strokeStyle = INK(); c.lineWidth = 6.4 * u; c.lineCap = 'round'; c.stroke(); c.strokeStyle = color('thing.cocoa'); c.lineWidth = 3.4 * u; c.stroke();
    [[-1, -0.2], [1, 0.2]].forEach(([d, rot]) => { c.save(); c.translate(d * 10.5 * u, 22 * u); c.rotate(rot); ell(c, 0, -26 * u, 8.2 * u, 27 * u); paint(c, g, 'shade.card');
      ell(c, 0, -25 * u, 3.9 * u, 19 * u); c.fillStyle = color('earth.peach'); c.fill(); c.strokeStyle = INK(); c.lineWidth = line(g, 0.8); c.stroke(); c.restore(); });
    c.restore();
  },
  /* two upright tanks with caps, bands and flames */
  jetpack(c, g){
    const u = g.u; c.save(); c.translate(0, -230); c.lineJoin = 'round';
    [-1, 1].forEach(d => { const x = d * 14.5 * u;
      const flame = (w, h, col, edge) => { c.beginPath(); c.moveTo(x - w * u, 22 * u); c.quadraticCurveTo(x - w * 0.9 * u, (22 + h * 0.6) * u, x, (22 + h) * u); c.quadraticCurveTo(x + w * 0.9 * u, (22 + h * 0.6) * u, x + w * u, 22 * u); c.closePath(); paint(c, g, col, null, edge); };
      flame(6.4, 21, 'thing.orange', true); flame(3.2, 11, 'earth.peach', false);
      rgp(c, x - 5 * u, 16 * u, 10 * u, 8 * u, 2.4 * u); paint(c, g, 'fur.charcoal');
      const tank = () => rgp(c, x - 9 * u, -28 * u, 18 * u, 46 * u, 8.5 * u); tank(); paint(c, g, 'thing.teal');
      c.save(); tank(); c.clip(); c.fillStyle = color('thing.teal', 'shade'); c.fillRect(x + 2 * u, -34 * u, 12 * u, 60 * u); c.fillStyle = color('shade.card'); c.fillRect(x - 12 * u, -6 * u, 24 * u, 6.4 * u); c.restore();
      c.strokeStyle = INK(); c.lineWidth = line(g); c.beginPath(); c.moveTo(x - 9 * u, -6 * u); c.lineTo(x + 9 * u, -6 * u); c.moveTo(x - 9 * u, 0.4 * u); c.lineTo(x + 9 * u, 0.4 * u); c.stroke(); tank(); c.stroke();
      rgp(c, x - 5 * u, -33 * u, 10 * u, 7 * u, 3 * u); paint(c, g, 'thing.orange'); });
    rgp(c, -15 * u, -16 * u, 30 * u, 7 * u, 2.4 * u); paint(c, g, 'fur.charcoal');
    c.restore();
  },
  /* a garland of big flowers on a string */
  'flower-lei'(c, g){
    const u = g.u; c.save(); c.translate(0, -230); c.lineCap = 'round'; c.lineJoin = 'round';
    const A = [-34, -16], C = [0, 38], B = [34, -16], P = (t) => [(1 - t) * (1 - t) * A[0] + 2 * (1 - t) * t * C[0] + t * t * B[0], (1 - t) * (1 - t) * A[1] + 2 * (1 - t) * t * C[1] + t * t * B[1]];
    c.beginPath(); c.moveTo(A[0] * u, A[1] * u); c.quadraticCurveTo(C[0] * u, C[1] * u, B[0] * u, B[1] * u); c.strokeStyle = INK(); c.lineWidth = line(g) + 3.4 * u; c.stroke(); c.strokeStyle = color('meadow.deep'); c.lineWidth = 3.4 * u; c.stroke();
    [[0.07, 'thing.orange'], [0.285, 'thing.teal'], [0.5, 'shade.card'], [0.715, 'thing.teal'], [0.93, 'thing.orange']].forEach(([t, col]) => { const [fx, fy] = P(t), R = 10.5;
      for (let k = 0; k < 5; k++){ const an = k / 5 * 6.283 - 1.57; ell(c, (fx + Math.cos(an) * R * 0.62) * u, (fy + Math.sin(an) * R * 0.62) * u, R * 0.52 * u, R * 0.52 * u); paint(c, g, col); }
      ell(c, fx * u, fy * u, R * 0.4 * u, R * 0.4 * u); paint(c, g, col === 'shade.card' ? 'autumn.amber' : 'earth.path'); });
    c.restore();
  },
  /* a dino hood from the front: plates, a rim and two eyes */
  'dino-hood'(c, g){
    const u = g.u; c.save(); c.translate(0, -230);
    const dy = (x) => 10 * u - 33 * u * (1 - (x / 28) * (x / 28));
    [[-17, 8], [-8.5, 12.5], [0, 15], [8.5, 12.5], [17, 8]].forEach(([x, h]) => { const b = dy(x); c.beginPath(); c.moveTo((x - 7) * u, b + 5 * u); c.lineTo(x * u, b - h * u); c.lineTo((x + 7) * u, b + 5 * u); c.closePath(); paint(c, g, 'thing.orange'); });
    const dome = () => { c.beginPath(); c.moveTo(-28 * u, 11 * u); c.bezierCurveTo(-30 * u, -22 * u, 30 * u, -22 * u, 28 * u, 11 * u); c.closePath(); };
    dome(); paint(c, g, 'thing.teal');
    c.save(); dome(); c.clip(); c.fillStyle = color('thing.teal', 'shade'); c.fillRect(-32 * u, 3 * u, 64 * u, 10 * u); c.restore();
    c.strokeStyle = INK(); c.lineWidth = line(g); c.beginPath(); c.moveTo(-28.6 * u, 3 * u); c.lineTo(28.6 * u, 3 * u); c.stroke(); dome(); c.stroke();
    [-1, 1].forEach(d => { ell(c, d * 11.5 * u, -7 * u, 6.4 * u, 6.4 * u); paint(c, g, 'shade.card'); ell(c, d * 12.5 * u, -6.4 * u, 2.7 * u, 2.7 * u); c.fillStyle = INK(); c.fill(); });
    c.restore();
  },
  /* a round spiral shell */
  'shell-backpack'(c, g){
    const u = g.u, R = 33 * u; c.save(); c.translate(0, -230); c.lineJoin = 'round'; c.lineCap = 'round';
    [-1, 1].forEach(d => { rgp(c, d * 27 * u - 4 * u, 6 * u, 8 * u, 30 * u, 3.6 * u); paint(c, g, 'earth.bark'); });
    ell(c, 0, 0, R, R); paint(c, g, 'earth.clay');
    c.save(); ell(c, 0, 0, R, R); c.clip(); c.fillStyle = color('earth.clay', 'shade'); c.globalAlpha = 0.5; c.beginPath(); c.arc(R * 0.55, R * 0.5, R * 0.9, 0, 7); c.fill(); c.globalAlpha = 1; c.restore();
    c.beginPath(); for (let k = 0; k <= 80; k++){ const t = k / 80, an = t * Math.PI * 4.6 - 1.2, r = R * (0.1 + 0.78 * t); c[k ? 'lineTo' : 'moveTo'](Math.cos(an) * r, Math.sin(an) * r); }
    c.strokeStyle = INK(); c.lineWidth = 4 * u; c.stroke(); c.strokeStyle = color('earth.path'); c.lineWidth = 1.6 * u; c.stroke();
    c.strokeStyle = INK(); c.lineWidth = line(g); ell(c, 0, 0, R, R); c.stroke();
    c.restore();
  }
};

/* ---------- an item alone: measured once, then drawn centred and scaled to fit a square (a tile, a present's sticker) ---------- */
const cache = new Map(), silCache = new Map(), SMALL = 40;       /* (a tag drawn smaller than SMALL px gets thicker cuts: thin ones would blur away) */
/* the layers an item is drawn with alone when it has no icon art of its own (above): a pack or wings without their straps */
const ICON_LAYERS = { jetpack: ['back'], 'shell-backpack': ['back'] };
const mk = (w, h) => { if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h); const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv; };
const SPR = { S: 220, W: 520, H: 660 };
/* the item drawn alone on a scratch canvas (edge: how much thicker the ink lines are drawn), with its box */
function render(id, edge = 1){
  const { S, W, H } = SPR, cv = mk(W, H), c = cv.getContext && cv.getContext('2d', { willReadFrequently: true });
  if (!c || !c.getImageData) return null;                 /* (no canvas to measure with: no picture, never an error) */
  const g = { ...anchors(S), edge }; c.translate(W / 2, H - 70);
  if (ICON_DRAW[id]) ICON_DRAW[id](c, g); else for (const layer of (ICON_LAYERS[id] || layersOf(id))) drawAccessory(c, id, g, layer);
  return { cv, c };
}
const boxOf = (d, W, H) => { let x0 = W, y0 = H, x1 = 0, y1 = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 12){ if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return { x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1 }; };
function sprite(id){
  if (cache.has(id)) return cache.get(id);
  const r = render(id); if (!r){ cache.set(id, null); return null; }
  const { W, H } = SPR, s = { cv: r.cv, ...boxOf(r.c.getImageData(0, 0, W, H).data, W, H) };
  cache.set(id, s); return s;
}
/* The item as a flat shape for a tag: everything is solid, but the ink lines INSIDE it (the seams, the edges of a brim or a band, the outline of a star or an eye) are cut out, so the parts still show
   as light lines in the dark shape. The outer rim stays solid (the shape's own edge). Only the shape's alpha matters: icon() paints it in the colour asked for. */
function silSprite(id, small = false){
  const key = id + (small ? '/s' : '');
  if (silCache.has(key)) return silCache.get(key);
  const r = render(id, small ? 3 : 1.8); if (!r){ silCache.set(key, null); return null; }
  const { W, H } = SPR, im = r.c.getImageData(0, 0, W, H), d = im.data, n = W * H, inside = new Uint8Array(n), ink = new Uint8Array(n);
  const hex = color('shade.ink'), k = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));          /* the ink of every edge */
  for (let i = 0; i < n; i++){ const o = i * 4; if (d[o + 3] > 140){ inside[i] = 1; if (Math.abs(d[o] - k[0]) + Math.abs(d[o + 1] - k[1]) + Math.abs(d[o + 2] - k[2]) < 26) ink[i] = 1; } }
  /* erode the shape by the rim (a few px): only pixels clear of the outside may be cut */
  const R = small ? 7 : 5, tmp = new Uint8Array(n), core = new Uint8Array(n);
  for (let y = 0; y < H; y++){ let run = 0; for (let x = 0; x < W; x++){ run = inside[y * W + x] ? run + 1 : 0; tmp[y * W + x] = run >= R + 1 ? 1 : 0; } let run2 = 0; for (let x = W - 1; x >= 0; x--){ run2 = inside[y * W + x] ? run2 + 1 : 0; if (run2 < R + 1) tmp[y * W + x] = 0; } }
  for (let x = 0; x < W; x++){ let run = 0; for (let y = 0; y < H; y++){ run = tmp[y * W + x] ? run + 1 : 0; core[y * W + x] = run >= R + 1 ? 1 : 0; } let run2 = 0; for (let y = H - 1; y >= 0; y--){ run2 = tmp[y * W + x] ? run2 + 1 : 0; if (run2 < R + 1) core[y * W + x] = 0; } }
  for (let i = 0; i < n; i++){ const o = i * 4; d[o] = 0; d[o + 1] = 0; d[o + 2] = 0; d[o + 3] = inside[i] && !(core[i] && ink[i]) ? 255 : 0; }
  r.c.putImageData(im, 0, 0);
  const s = { cv: r.cv, ...boxOf(d, W, H) };
  silCache.set(key, s); return s;
}
export function icon(c, id, cx, cy, size, { silhouette = null, alpha = 1 } = {}){
  if (!DRAW[id]) return;
  const s = silhouette ? silSprite(id, size < SMALL) : sprite(id); if (!s) return;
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
const HAT_UP = { 'party-hat': 0.32, 'sun-hat': 0.2, 'leaf-crown': 0.22, beanie: 0.21, 'cowboy-hat': 0.21, 'chef-hat': 0.32,
  'pirate-hat': 0.24, 'wizard-hat': 0.37, 'bunny-ears': 0.37, 'propeller-cap': 0.3, 'viking-helmet': 0.26, 'top-hat': 0.32, headphones: 0.07, 'dino-hood': 0.18, 'antenna-boppers': 0.36 };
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
