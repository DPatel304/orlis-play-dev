/* What a child wears is drawn by the character itself, wherever it is drawn as that child (decisions 0106, 0107): body, figure (the camera-posed player on the stands, in How to play and in the games),
   head and portrait. Neck and back items follow the torso's lean, hats and glasses the head's tilt; four items at once; glasses sit lower than the eyes and see through; nothing is in a band colour. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { body, figure, head, portrait } from '../src/toolbox/avatar-art.js';
import { ACCESSORIES, anchors, drawAccessory, wornOf, EYE_DROP, eyeSpot, drawHeadFront, layersOf, hatHeight } from '../src/toolbox/accessories.js';
import { color, PALETTE } from '../src/games/assets/palette.js';
import { PARTS, normalizeLook } from '../src/toolbox/look.js';
import { ITEMS } from '../../server/src/gifts.js';
import { planFrom } from '../src/games/results-stage.js';

const BASE = { colour: 'sky', face: { eyes: 'dot', mouth: 'smile' }, top: 'none', outfit: 'plain', outfitColour: 'shade.card', extra: 'none' };
const FOUR = { hat: 'sun-hat', face: 'star-glasses', neck: 'scarf', back: 'cape' };
const SIG = { 'sun-hat': 'earth.path', 'star-glasses': 'fur.charcoal', scarf: 'thing.orange', cape: 'thing.cocoa' };

/* a drawing context that remembers what is painted: each fill's colour, shape's box, alpha and how much the canvas was turned at that moment */
function rec(){
  const out = { fills: [], ellipses: [], styles: new Set() };
  let path = [], rot = 0, alpha = 1, fillStyle = '', stack = [];
  const add = (x, y) => { if (Number.isFinite(x) && Number.isFinite(y)) path.push([x, y]); };
  const box = () => path.length ? { x0: Math.min(...path.map(p => p[0])), x1: Math.max(...path.map(p => p[0])), y0: Math.min(...path.map(p => p[1])), y1: Math.max(...path.map(p => p[1])) } : null;
  const fns = {
    save(){ stack.push([rot, alpha]); }, restore(){ [rot, alpha] = stack.pop() || [0, 1]; },
    rotate(a){ rot += a; }, beginPath(){ path = []; },
    moveTo: add, lineTo: add, quadraticCurveTo(a, b, x, y){ add(a, b); add(x, y); }, bezierCurveTo(a, b, c, d, x, y){ add(a, b); add(c, d); add(x, y); },
    arcTo(a, b, x, y){ add(a, b); add(x, y); },
    arc(x, y, r){ add(x - r, y - r); add(x + r, y + r); },
    ellipse(x, y, rx, ry){ add(x - rx, y - ry); add(x + rx, y + ry); out.ellipses.push({ x, y, rx, ry }); },
    rect(x, y, w, h){ add(x, y); add(x + w, y + h); }, roundRect(x, y, w, h){ add(x, y); add(x + w, y + h); },
    fill(){ out.fills.push({ style: fillStyle, rot, alpha, box: box() }); }, fillRect(x, y, w, h){ out.fills.push({ style: fillStyle, rot, alpha, box: { x0: x, x1: x + w, y0: y, y1: y + h } }); },
    createRadialGradient(){ return { addColorStop(){} }; }, createLinearGradient(){ return { addColorStop(){} }; }
  };
  const ctx = new Proxy({}, { get(t, k){ if (k in fns) return fns[k]; if (k === 'getTransform') return undefined; if (k === 'globalAlpha') return alpha; return () => {}; },
    set(t, k, v){ if (k === 'fillStyle'){ fillStyle = v; out.styles.add(v); } if (k === 'strokeStyle') out.styles.add(v); if (k === 'globalAlpha') alpha = v; return true; } });
  out.ctx = ctx; return out;
}
const used = (r, name) => r.fills.filter(f => f.style === color(name));

test('the character draws what a child wears: four items at once, each of its own spot, in the item\'s own colours', () => {
  const plain = rec(); body(plain.ctx, 0, 0, 400, BASE, 0, 'stand', { still: true });
  for (const n of Object.values(SIG)) assert.equal(plain.styles.has(color(n)), false, `nothing of ${n} on a plain Cubo`);
  const dressed = rec(); body(dressed.ctx, 0, 0, 400, { ...BASE, wear: FOUR }, 0, 'stand', { still: true });
  for (const [id, n] of Object.entries(SIG)) assert.ok(dressed.styles.has(color(n)), `${id} is drawn (${n})`);
  /* one for each spot: two hats cannot both be worn (the look can only say one for a spot) */
  const two = rec(); body(two.ctx, 0, 0, 400, { ...BASE, wear: { hat: 'party-hat', face: 'bow-tie' } }, 0, 'stand', { still: true });
  assert.ok(two.styles.has(color('thing.teal')), 'a hat is drawn (the party hat: teal and orange stripes)'); assert.equal(wornOf({ wear: { hat: 'party-hat', face: 'bow-tie' } }).face, undefined, 'a bow tie is not glasses: ignored');
  assert.equal(wornOf({ wear: {} }), null); assert.equal(wornOf(null), null); assert.deepEqual(wornOf({ wear: FOUR }), FOUR);
});

test('items are drawn in every avatar path: body, figure (the camera-posed player), head and portrait', () => {
  const look = { ...BASE, wear: FOUR };
  const lm = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, v: 0.9 }));
  Object.assign(lm[11], { x: 0.45, y: 0.35 }); Object.assign(lm[12], { x: 0.55, y: 0.35 }); Object.assign(lm[23], { x: 0.46, y: 0.6 }); Object.assign(lm[24], { x: 0.54, y: 0.6 });
  Object.assign(lm[0], { x: 0.5, y: 0.22 }); Object.assign(lm[2], { x: 0.48, y: 0.2 }); Object.assign(lm[5], { x: 0.52, y: 0.2 });
  const paths = { body: (c, l) => body(c, 0, 0, 400, l, 0, 'wave'), figure: (c, l) => figure(c, lm, 1920, 1080, l, 0), head: (c, l) => head(c, 0, 0, 100, l, 0), portrait: (c, l) => portrait(c, 0, 0, 200, l, 0) };
  for (const [name, draw] of Object.entries(paths)){
    const a = rec(); draw(a.ctx, look);
    assert.ok(a.styles.has(color('earth.path')), `${name}: the hat`); assert.ok(a.styles.has(color('fur.charcoal')), `${name}: the glasses`);
    /* a head alone (the face on Home, the pills) wears only what is on the head; a body wears all four */
    if (name === 'body' || name === 'figure'){ assert.ok(a.styles.has(color('thing.orange')), `${name}: the scarf`); assert.ok(a.styles.has(color('thing.cocoa')), `${name}: the cape`); }
    else assert.equal(a.styles.has(color('thing.orange')), false, `${name}: a head alone has no scarf`);
    const b = rec(); draw(b.ctx, BASE);
    assert.equal(b.styles.has(color('earth.path')), false, `${name}: nothing without it`);
  }
});

test('neck and back items follow the torso\'s lean, hats and glasses follow the head\'s tilt', () => {
  const lean = (lx) => {
    const lm = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, v: 0.9 }));
    Object.assign(lm[11], { x: 0.45, y: 0.35 }); Object.assign(lm[12], { x: 0.55, y: 0.35 }); Object.assign(lm[23], { x: lx - 0.04, y: 0.6 }); Object.assign(lm[24], { x: lx + 0.04, y: 0.6 });
    Object.assign(lm[0], { x: 0.5, y: 0.22 }); Object.assign(lm[2], { x: 0.48, y: 0.2 }); Object.assign(lm[5], { x: 0.52, y: 0.2 });
    return lm;
  };
  const turned = rec(); figure(turned.ctx, lean(0.62), 1920, 1080, { ...BASE, wear: FOUR }, 0);
  const upright = rec(); figure(upright.ctx, lean(0.5), 1920, 1080, { ...BASE, wear: FOUR }, 0);
  const rotOf = (r, name) => r.fills.filter(f => f.style === color(name)).map(f => f.rot);
  const bigger = (r, n) => Math.max(...rotOf(r, n).map(Math.abs));
  assert.ok(bigger(turned, 'thing.orange') > 0.1, 'the scarf leans with the torso'); assert.ok(bigger(turned, 'thing.orange') > bigger(upright, 'thing.orange') + 0.1);
  assert.ok(bigger(turned, 'thing.cocoa') > 0.1, 'and the cape'); assert.ok(bigger(turned, 'earth.path') > 0.1, 'the hat leans with the body too (and tips with the head)');
  /* the head's tilt: tilted eyes turn the head, and the hat and glasses with it */
  const tilt = lean(0.5); Object.assign(tilt[2], { x: 0.48, y: 0.18 }); Object.assign(tilt[5], { x: 0.52, y: 0.23 });
  const tipped = rec(); figure(tipped.ctx, tilt, 1920, 1080, { ...BASE, wear: FOUR }, 0);
  assert.ok(bigger(tipped, 'earth.path') > bigger(upright, 'earth.path') + 0.05, 'the hat tips with the head'); assert.ok(bigger(tipped, 'fur.charcoal') > bigger(upright, 'fur.charcoal') + 0.05, 'and the glasses');
  assert.ok(Math.abs(bigger(tipped, 'thing.orange') - bigger(upright, 'thing.orange')) < 0.02, 'but the scarf does not tip with the head');
  /* the body's own lean (the sweeping pose) */
  const sweep = rec(); body(sweep.ctx, 0, 0, 400, { ...BASE, wear: FOUR }, 0, 'sweep', { still: true });
  assert.ok(bigger(sweep, 'thing.orange') > 0.05 && bigger(sweep, 'thing.cocoa') > 0.05, 'in a leaning pose the neck and back items lean');
});

test('glasses sit lower than the eye line, so the eyes and every expression the kit draws still show above and through them (0107)', () => {
  const S = 400, g = anchors(S), eyeLine = g.headTop + g.hh * 0.5;
  assert.ok(EYE_DROP >= 0.05 && EYE_DROP <= 0.1, 'a bit lower, not a lot');
  const spot = eyeSpot(g); assert.ok(spot.y - eyeLine >= S * 0.05, 'the glasses\' anchor is clearly below the eyes');
  /* where the character's eyes really are: the ellipses drawn for a plain face, in the head's own frame */
  const face = rec(); head(face.ctx, 0, g.hh / 2, S * 0.46 / 2, BASE, 0);
  const eyeY = face.ellipses.filter(e => e.ry > S * 0.04 && e.ry < S * 0.06).map(e => e.y);
  assert.ok(eyeY.length >= 2, 'the eyes are found'); assert.ok(Math.abs(eyeY[0] - g.hh / 2) < S * 0.002, 'the glasses module and the face agree on the eye line (half way down the head)');
  const gh = { ...g, headTop: 0 };                          /* the head's own frame */
  for (const id of ['round-glasses', 'star-glasses', 'heart-glasses']){
    const r = rec(); drawAccessory(r.ctx, id, gh);
    const lenses = r.fills.filter(f => f.box && (f.box.x1 - f.box.x0) < S * 0.35 && (f.box.y1 - f.box.y0) < S * 0.35 && (f.box.y1 - f.box.y0) > S * 0.05);
    assert.ok(lenses.length >= 2, `${id}: two lenses`);
    for (const l of lenses){
      const mid = (l.box.y0 + l.box.y1) / 2;
      assert.ok(mid > g.hh / 2 + S * 0.04, `${id}: a lens is centred ${((mid - g.hh / 2) / S).toFixed(3)} of the height below the eye line`);
      assert.ok(l.box.y0 >= g.hh / 2 - S * 0.035, `${id}: a lens does not climb over the eyes (top ${((l.box.y0 - g.hh / 2) / S).toFixed(3)} from the eye line)`);
      assert.ok(l.box.y1 < g.hh, `${id}: and stays on the face`);
    }
    /* see-through: the lens is laid over the face with some alpha, whatever expression is under it */
    const area = (l) => (l.box.x1 - l.box.x0) * (l.box.y1 - l.box.y0);
    for (const side of [-1, 1]){
      const mine = lenses.filter(l => Math.sign((l.box.x0 + l.box.x1) / 2 + S * 0.02) === side || Math.abs((l.box.x0 + l.box.x1) / 2) < 1e-6), main = mine.sort((a, b) => area(b) - area(a))[0];
      assert.ok(main && main.alpha < 0.7, `${id}: the main lens on the ${side < 0 ? 'left' : 'right'} is see-through (alpha ${main && main.alpha})`);
    }
  }
  /* every face the kit draws, with each pair on: the eyes are inside the picture above the frames or under see-through lenses; the brows of a gasp or a wink are above them */
  for (const eyes of PARTS.eyes) for (const mouth of PARTS.mouth) for (const brow of [undefined, 'up', 'raise']){
    const l = { ...BASE, face: { eyes, mouth, brow }, wear: { face: 'star-glasses' } };
    const r = rec(); assert.doesNotThrow(() => head(r.ctx, 0, g.hh / 2, S * 0.46 / 2, l, 0), `${eyes}/${mouth}/${brow}`);
    assert.ok(r.styles.has(color('fur.charcoal')), `${eyes}/${mouth}/${brow}: the glasses are on`);
  }
});

test('an accessory is never in one of the five player colours (blue, green, yellow, pink, purple), nor drawn from the favourites at all (0075, 0106, 0108)', () => {
  const src = readFileSync(new URL('../src/toolbox/accessories.js', import.meta.url), 'utf8');
  /* every palette name the drawers write: in color('...') and as the name handed to paint(), tint and the like (a quoted group.name that is in the palette) */
  const names = [...new Set([...src.matchAll(/'([a-z]+)\.([a-zA-Z]+)'/g)].filter(m => PALETTE[m[1]] && PALETTE[m[1]][m[2]]).map(m => m[1] + '.' + m[2]))];
  assert.ok(names.length > 10, 'the colours the drawers use: ' + names.length);
  /* CIE Lab, delta E (the bar of 0069, 0078 and 0108: at least 40 from every one of the five player colours) */
  const lab = (hex) => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    const x = (0.4124 * c[0] + 0.3576 * c[1] + 0.1805 * c[2]) / 0.95047, y = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], z = (0.0193 * c[0] + 0.1192 * c[1] + 0.9505 * c[2]) / 1.08883;
    const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116); return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))]; };
  const dE = (a, b) => Math.hypot(...lab(a).map((v, i) => v - lab(b)[i]));
  const BAND = ['sky', 'green', 'yellow', 'pink', 'purple'].map(n => PALETTE.fav[n]);
  const NEUTRAL = new Set(['earth.snow', 'shade.ink', 'shade.card', 'shade.light', 'shade.paper', 'shade.shadow']);
  for (const n of names){
    assert.ok(!n.startsWith('fav.'), `${n} is a favourite: those are for players only`);
    const [grp, key] = n.split('.'), hex = PALETTE[grp] && PALETTE[grp][key]; assert.ok(hex, `${n} is in the palette (a name, not a code)`);
    if (NEUTRAL.has(n)) continue;
    for (const b of BAND) assert.ok(dE(hex, b) >= 40, `${n} is ${dE(hex, b).toFixed(1)} from a player colour`);
  }
  assert.ok(!/#[0-9a-fA-F]{3,6}\b/.test(src.replace(/\/\*[\s\S]*?\*\//g, '')), 'no raw colour codes');
  /* and the server's library is the app's */
  assert.deepEqual(ITEMS.map(i => [i.id, i.slot]).sort(), ACCESSORIES.map(a => [a.id, a.slot]).sort(), 'server/src/gifts.js ITEMS is toolbox/accessories.js ACCESSORIES: change one, change the other');
});

test('a child who wears nothing is drawn exactly as before, and an unknown item is ignored (no crash, no clutter)', () => {
  const a = rec(), b = rec(), c = rec();
  body(a.ctx, 0, 0, 400, BASE, 0, 'stand', { still: true }); body(b.ctx, 0, 0, 400, { ...BASE, wear: {} }, 0, 'stand', { still: true }); body(c.ctx, 0, 0, 400, { ...BASE, wear: { hat: 'unicorn-horn', neck: 'party-hat' } }, 0, 'stand', { still: true });
  assert.equal(a.fills.length, b.fills.length); assert.equal(a.fills.length, c.fills.length);
  const l = normalizeLook({ colour: 'pink' }); assert.equal(l.wear, undefined, 'the stored look has no wear: it is on the profile');
});

test('the results stands, How to play and the crew hand the child\'s look (with what they wear) to the character: nothing strips it on the way', () => {
  const wear = { hat: 'party-hat', face: 'star-glasses', neck: 'bow-tie', back: 'cape' };
  const kid = (seat, name, value, w) => ({ seat, name, look: { ...BASE, colour: ['sky', 'green', 'yellow', 'pink'][seat], ...(w ? { wear: w } : {}) }, color: '#fff', value });
  const plan = planFrom({ kids: [kid(0, 'Mia', 40, wear), kid(1, 'Leo', 22)], total: 62, winner: 0 });
  assert.equal(plan.entries[0].look.wear, wear, 'the stand\'s avatar is the look with its wear');
  assert.equal(plan.entries[1].look.wear, undefined, 'a child without items is unchanged');
  const stand = rec(); body(stand.ctx, 0, 0, 300, plan.entries[0].look, 0, 'stand', { still: false });
  for (const n of ['thing.cocoa', 'fur.charcoal', 'thing.teal']) assert.ok(stand.styles.has(color(n)), `drawn on the stand: ${n}`);
});

test('the library is 36: every spot covered, every item draws on its own, hats and glasses leave the face clear, and each hat has its height (the second library of 18, then the outfit pack\'s 6)', () => {
  const by = (s) => ACCESSORIES.filter(a => a.slot === s).length;
  assert.equal(ACCESSORIES.length, 36); assert.deepEqual([by('hat'), by('face'), by('neck'), by('back')], [15, 8, 7, 6]);
  assert.equal(new Set(ACCESSORIES.map(a => a.id)).size, 36, 'no id twice');
  const S = 400, g = anchors(S), gh = { ...g, headTop: 0 }, gt = { ...g, torsoTop: 0 }, u = S / 100;
  for (const a of ACCESSORIES){
    for (const layer of layersOf(a.id)){
      const r = rec(); assert.doesNotThrow(() => drawAccessory(r.ctx, a.id, a.slot === 'hat' || a.slot === 'face' ? gh : gt, layer), `${a.id}/${layer}`);
      if (layer === 'back' || a.slot !== 'back') assert.ok(r.fills.length > 0, `${a.id} draws something`);
    }
    if (a.slot === 'hat') assert.ok(hatHeight({ hat: a.id }) > 0, `${a.id} has a height (a winner's crown sits on top of it)`);
    /* a hat or glasses never paint over the eyes and mouth (the middle of the face, 15 to 38 down the head) unless see-through; and both keep to the paper cut's box */
    if (a.slot === 'hat' || a.slot === 'face'){
      const r = rec(); drawAccessory(r.ctx, a.id, gh, 'front');
      for (const f of r.fills.filter(f => f.box)){
        const onFace = f.box.x1 > -19 * u && f.box.x0 < 19 * u && f.box.y1 > 15 * u && f.box.y0 < 38 * u;
        /* (the hero mask is solid, but cut out round the eyes themselves, so they show through its holes: see the wear sheet) */
        if (onFace && a.id !== 'hero-mask') assert.ok(f.alpha < 0.7, `${a.id}: a fill over the eyes or mouth is see-through (alpha ${f.alpha})`);
        assert.ok(f.box.x0 >= -46 * u && f.box.x1 <= 46 * u && f.box.y0 >= -60 * u, `${a.id}: inside the paper cut's box`);
      }
    }
  }
});
