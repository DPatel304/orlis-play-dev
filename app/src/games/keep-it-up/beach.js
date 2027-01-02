/* The sunny beach of Keep It Up (look stills: docs/games/keep-it-up.md and docs/keep-it-up/): new flat art in the house style, bright and clean.
   One base colour per object, shade and light by rule (color(name, 'shade' | 'light')), a thin ink edge only on characters and touchables (the beach
   balls, the seagull, the crab, the dolphin), never on scenery (the sky, sea, sand, umbrella and sandcastle). Palette by name only; the `beach` group
   of the palette holds the few colours the beach adds (0069, 0078). Scenery is calmer, lighter and less vivid than every player and object colour.
   Each drawer paints one thing, centred or based on (x, y), with a size s; nothing here allocates per frame, and the big static scene is baked once. */
import { color, alpha, sprite, assets as library, drawSun, aiOn, pic, drawPic, drawTinted, drawTheme, themeOn, clamp } from '../../../kit/index.js';

const TAU = Math.PI * 2;
const INK = () => color('shade.ink');
const edge = (c, w) => { c.strokeStyle = INK(); c.lineWidth = w; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); };

/* ---------- the beach ball: the one ball of Keep It Up (owner, 2026-12: the giant ball's look is the ball, at two sizes), in the object colours of 0078: white with orange and teal panels (purple left the object colours in 0108) ---------- */
export const BALL_PANELS = ['earth.snow', 'thing.orange', 'earth.snow', 'thing.teal', 'earth.snow', 'thing.orange'];
/* centred on (x, y), radius r; `spin` turns the panels round the middle, `tilt` leans the whole ball. Six wedges from the middle (the kept look),
   three of them white and three coloured, a white cap, a flat shade crescent, a shine and a thin ink edge */
export function beachBall(c, x, y, r, spin = 0.4, tilt = 0.35){
  /* one ball everywhere (the owner, 2026-12-14: "One ball everywhere"): the painted toy ball when the pictures are on; the code ball below is the fallback */
  const im = aiOn('toy-ball') && pic('toy-ball');
  if (im){ c.save(); c.translate(x, y); c.rotate(tilt + spin); c.drawImage(im, -r, -r, 2 * r, 2 * r); c.restore(); return; }
  c.save(); c.translate(x, y); c.rotate(tilt + spin);
  for (let k = 0; k < 6; k++){
    c.fillStyle = color(BALL_PANELS[k]); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, k * TAU / 6, (k + 1) * TAU / 6); c.closePath(); c.fill();
  }
  c.restore();
  c.save(); c.translate(x, y);
  c.save(); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.clip();
  c.fillStyle = alpha('shade.shadow', 0.13); c.beginPath(); c.rect(-r, -r, 2 * r, 2 * r); c.closePath(); c.moveTo(-r * 0.2 + r * 1.02, -r * 0.24); c.arc(-r * 0.2, -r * 0.24, r * 1.02, 0, TAU, true); c.fill(); c.restore();
  c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(0, 0, r * 0.17, 0, TAU); c.fill();
  c.beginPath(); c.arc(0, 0, r * 0.17, 0, TAU); edge(c, Math.max(1, r * 0.022));
  c.beginPath(); c.arc(0, 0, r, 0, TAU); edge(c, Math.max(1.5, r * 0.04));
  c.fillStyle = alpha('earth.snow', 0.7); c.beginPath(); c.ellipse(-r * 0.38, -r * 0.42, r * 0.22, r * 0.12, -0.7, 0, TAU); c.fill();
  c.restore();
}
/* the ball baked once at a pixel size and copied (docs/draw-speed.md); `spin` is rounded to 12 poses, so the cache holds a handful of balls.
   It is baked in the screen's own pixels (px: the canvas's scale, in eighths), not the page's: baked in page pixels and stretched by the
   screen's pixel ratio it came out blurry (the owner, 2026-12-21: "Why does the beachball look blurry?"). */
export function bakedBall(c, x, y, r, spin = 0, rot = 0){
  const m = c.getTransform && c.getTransform(), px = m ? Math.max(0.125, Math.round(Math.hypot(m.a, m.b) * 8) / 8) : 1;
  const R = Math.max(4, Math.round(r * px)), pad = Math.ceil(R * 0.1) + 2, S = 2 * (R + pad), pose = Math.round(((spin % TAU + TAU) % TAU) / (TAU / 12)) % 12;
  const pic = sprite(`beach|ball|${R}|${pose}`, S, S, (g) => { g.imageSmoothingQuality = 'high'; beachBall(g, S / 2, S / 2, R, pose * TAU / 12, 0); });
  if (!pic){ beachBall(c, x, y, r, spin, rot); return; }
  c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(pic, -S / 2 / px, -S / 2 / px, S / px, S / px); c.restore();
}
/* the soft shadow of a ball on the sand under it (the "hit me" cue's ground mark): a flat, calm ellipse */
export function ballShadow(c, x, groundY, r, high = 0){
  const k = 1 - clamp(high, 0, 1) * 0.35;
  c.save(); c.fillStyle = alpha('shade.shadow', 0.1); c.beginPath(); c.ellipse(x, groundY, r * 0.95 * k, r * 0.2 * k, 0, 0, TAU); c.fill(); c.restore();
}
/* the giant ball: the same beach ball two to three times the usual size (the same drawer, a bigger radius, with its own shadow) */
export function giantBall(c, x, y, r, spin = 0.4, groundY = null){
  if (groundY != null) ballShadow(c, x, groundY, r, 0.6);
  bakedBall(c, x, y, r, spin, 0.3);
}

/* ---------- the seagull: gliding, wings up a little, white with soft blue-grey tips; its thin ink edge ---------- */
export function seagull(c, x, y, s, flap = 0.2, face = 1){
  /* the painted seagull (the art slots, batch 3): gliding, its wings lifting a little with the flap */
  if (aiOn('seagull')){ drawPic(c, 'seagull', x, y - s * 0.06, s * 0.55 * (1 + 0.1 * flap), { w: s * 0.95, flip: face < 0 }); return; }
  c.save(); c.translate(x, y); c.scale(face * s, s); const lw = 0.012;
  const wing = (dir, lift, far) => {
    const tipY = -0.2 - lift * 0.24, tipX = dir * 0.46;
    c.beginPath(); c.moveTo(dir * 0.0, -0.04);
    c.quadraticCurveTo(dir * 0.1, -0.2 - lift * 0.1, dir * 0.25, -0.17 - lift * 0.16);      /* the wrist */
    c.quadraticCurveTo(dir * 0.38, -0.15 - lift * 0.2, tipX, tipY);                          /* the long hand to the tip */
    c.quadraticCurveTo(dir * 0.3, -0.06 - lift * 0.1, dir * 0.1, 0.0);                       /* back along the trailing edge */
    c.closePath(); c.fillStyle = far ? color('earth.snow', 'shade') : color('earth.snow'); c.fill();
    c.save(); c.clip(); c.fillStyle = color('beach.gull'); c.beginPath(); c.moveTo(dir * 0.33, -0.3); c.lineTo(dir * 0.55, -0.3); c.lineTo(dir * 0.55, 0.1); c.lineTo(dir * 0.33, 0.04); c.closePath(); c.fill(); c.restore();
    c.beginPath(); c.moveTo(dir * 0.0, -0.04);
    c.quadraticCurveTo(dir * 0.1, -0.2 - lift * 0.1, dir * 0.25, -0.17 - lift * 0.16); c.quadraticCurveTo(dir * 0.38, -0.15 - lift * 0.2, tipX, tipY);
    c.quadraticCurveTo(dir * 0.3, -0.06 - lift * 0.1, dir * 0.1, 0.0); c.closePath(); edge(c, lw);
  };
  wing(-1, flap, true);                                                                  /* the far wing, a touch in shade, behind */
  /* body: a tapered teardrop, tail to the left, a round head to the right */
  c.beginPath(); c.moveTo(-0.3, -0.02); c.quadraticCurveTo(-0.14, -0.1, 0.1, -0.07); c.quadraticCurveTo(0.2, -0.06, 0.2, 0.0);
  c.quadraticCurveTo(0.14, 0.09, -0.04, 0.09); c.quadraticCurveTo(-0.2, 0.08, -0.3, -0.02); c.closePath(); c.fillStyle = color('earth.snow'); c.fill(); edge(c, lw);
  c.beginPath(); c.arc(0.2, -0.04, 0.062, 0, TAU); c.fillStyle = color('earth.snow'); c.fill(); edge(c, lw);
  c.beginPath(); c.moveTo(0.255, -0.05); c.lineTo(0.35, -0.025); c.lineTo(0.255, -0.01); c.closePath(); c.fillStyle = color('beach.beak'); c.fill(); edge(c, lw * 0.8);
  c.fillStyle = INK(); c.beginPath(); c.arc(0.215, -0.055, 0.0105, 0, TAU); c.fill();
  wing(1, flap, false);                                                                   /* the near wing, in front */
  c.restore();
}

/* ---------- the crab: red, popping out of the sand and waving; `wave` turns its claws; `up` is how far out (0..1) ---------- */
export function crab(c, x, y, s, wave = 0, up = 1){
  /* (x, y) is the sand surface: the crab is clipped to what is above it, so it rises out of the sand as `up` goes from 0 to 1. In the game it
     stands on the sand (up 1) on a soft shadow (the owner, 2026-12-21: "it should be standing on the sand") */
  c.fillStyle = alpha('shade.shadow', 0.15 * up); c.beginPath(); c.ellipse(x, y, s * 0.36, s * 0.05, 0, 0, TAU); c.fill();
  c.save(); c.beginPath(); c.rect(x - s, y - 2 * s, 2 * s, 2 * s); c.clip();
  /* the painted crab (batch 3): it rises out of the sand the same way and rocks as it waves */
  if (aiOn('crab')){ const h = s * 0.62; drawPic(c, 'crab', x, y - h / 2 + s * 0.01 + (1 - up) * s * 0.5, h, { rot: 0.08 * Math.sin(wave) }); c.restore(); return; }
  c.translate(x, y - s * 0.2 + (1 - up) * s * 0.5); c.scale(s, s); const lw = 0.014, red = color('beach.crab');
  const claw = (d) => {
    const a = (d < 0 ? -1 : 1) * (0.5 + 0.35 * Math.sin(wave + (d < 0 ? 0 : 1.7)));
    c.save(); c.translate(d * 0.26, -0.1); c.rotate(d * (0.35) - a * 0.35 * d);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(d * 0.1, -0.2); c.strokeStyle = INK(); c.lineWidth = 0.075; c.lineCap = 'round'; c.stroke();
    c.strokeStyle = red; c.lineWidth = 0.05; c.beginPath(); c.moveTo(0, 0); c.lineTo(d * 0.1, -0.2); c.stroke();
    c.translate(d * 0.1, -0.27);
    c.beginPath(); c.arc(0, 0, 0.11, 0, TAU); c.fillStyle = red; c.fill(); edge(c, lw);
    c.beginPath(); c.moveTo(-0.032, -0.118); c.lineTo(0.032, -0.118); c.lineTo(0, -0.04); c.closePath(); c.fillStyle = color('beach.crab', 'shade'); c.fill();     /* the pinch: a small notch */
    c.restore();
  };
  claw(-1); claw(1);
  /* the legs peek out of the sand beside the body */
  c.strokeStyle = INK(); c.lineCap = 'round';
  for (const d of [-1, 1]) for (const k of [0, 1]){ c.lineWidth = 0.062; c.beginPath(); c.moveTo(d * 0.2, 0.0 + k * 0.05); c.lineTo(d * (0.36 + k * 0.05), 0.07 + k * 0.08); c.stroke(); }
  c.strokeStyle = red; for (const d of [-1, 1]) for (const k of [0, 1]){ c.lineWidth = 0.04; c.beginPath(); c.moveTo(d * 0.2, 0.0 + k * 0.05); c.lineTo(d * (0.36 + k * 0.05), 0.07 + k * 0.08); c.stroke(); }
  /* eye stalks and eyes */
  for (const d of [-1, 1]){
    c.strokeStyle = red; c.lineWidth = 0.035; c.beginPath(); c.moveTo(d * 0.09, -0.12); c.lineTo(d * 0.1, -0.24); c.stroke();
    c.beginPath(); c.arc(d * 0.1, -0.27, 0.06, 0, TAU); c.fillStyle = color('earth.snow'); c.fill(); edge(c, lw * 0.8);
    c.fillStyle = INK(); c.beginPath(); c.arc(d * 0.105, -0.265, 0.026, 0, TAU); c.fill();
  }
  /* the shell, wide and low, with its smile */
  c.beginPath(); c.ellipse(0, -0.02, 0.27, 0.19, 0, Math.PI, TAU); c.lineTo(0.27, 0.12); c.quadraticCurveTo(0, 0.2, -0.27, 0.12); c.closePath(); c.fillStyle = red; c.fill();
  c.save(); c.clip(); c.fillStyle = color('beach.crab', 'shade'); c.beginPath(); c.ellipse(0, 0.2, 0.34, 0.15, 0, 0, TAU); c.fill(); c.restore();
  c.beginPath(); c.ellipse(0, -0.02, 0.27, 0.19, 0, Math.PI, TAU); c.lineTo(0.27, 0.12); c.quadraticCurveTo(0, 0.2, -0.27, 0.12); c.closePath(); edge(c, lw);
  c.fillStyle = alpha('earth.snow', 0.45); c.beginPath(); c.ellipse(-0.1, -0.12, 0.07, 0.035, -0.4, 0, TAU); c.fill();
  c.strokeStyle = INK(); c.lineWidth = 0.014; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0.01, 0.07, 0.25, Math.PI - 0.25); c.stroke();
  c.restore();
}
/* the lip of sand at the front of the crab's hole (scenery: no edge), drawn over the crab's feet */
export function sandMound(c, x, y, w){
  c.save(); c.fillStyle = color('beach.sandDeep'); c.beginPath(); c.ellipse(x, y, w / 2, w * 0.1, 0, 0, TAU); c.fill();
  c.restore();
}

/* ---------- the dolphin: a soft blue-grey leap, pale belly, thin ink edge; centred on (x, y), s = its length, `lean` turns it along its arc ---------- */
export function dolphin(c, x, y, s, lean = -0.5){
  /* the painted dolphin (batch 3), turned along its arc */
  if (aiOn('dolphin')){ c.save(); c.translate(x, y); c.rotate(lean * 0.7); drawPic(c, 'dolphin', 0, 0, s * 0.63, { w: s }); c.restore(); return; }
  c.save(); c.translate(x, y); c.rotate(lean); c.scale(s, s); const lw = 0.008, blue = color('beach.gull');
  /* tail flukes, then the body: a long smooth bean from the nose (right) to the tail stem (left) */
  c.beginPath(); c.moveTo(-0.36, 0.0); c.quadraticCurveTo(-0.46, -0.1, -0.5, -0.13); c.quadraticCurveTo(-0.45, -0.03, -0.45, 0.0); c.quadraticCurveTo(-0.45, 0.03, -0.5, 0.13); c.quadraticCurveTo(-0.46, 0.1, -0.36, 0.0); c.closePath();
  c.fillStyle = blue; c.fill(); edge(c, lw);
  c.beginPath(); c.moveTo(-0.38, 0.0); c.quadraticCurveTo(-0.3, -0.12, -0.05, -0.15); c.quadraticCurveTo(0.2, -0.17, 0.34, -0.06);         /* back, to the forehead */
  c.quadraticCurveTo(0.4, -0.04, 0.5, -0.04); c.quadraticCurveTo(0.53, 0.0, 0.5, 0.02); c.quadraticCurveTo(0.4, 0.04, 0.33, 0.07);              /* the beak */
  c.quadraticCurveTo(0.15, 0.17, -0.06, 0.14); c.quadraticCurveTo(-0.28, 0.1, -0.38, 0.0); c.closePath(); c.fillStyle = blue; c.fill();
  c.save(); c.clip(); c.fillStyle = color('earth.snow'); c.beginPath(); c.moveTo(-0.5, 0.2); c.quadraticCurveTo(-0.1, 0.0, 0.34, 0.05); c.lineTo(0.6, 0.02); c.lineTo(0.6, 0.3); c.lineTo(-0.5, 0.3); c.closePath(); c.fill(); c.restore();
  c.beginPath(); c.moveTo(-0.38, 0.0); c.quadraticCurveTo(-0.3, -0.12, -0.05, -0.15); c.quadraticCurveTo(0.2, -0.17, 0.34, -0.06); c.quadraticCurveTo(0.4, -0.04, 0.5, -0.04);
  c.quadraticCurveTo(0.53, 0.0, 0.5, 0.02); c.quadraticCurveTo(0.4, 0.04, 0.33, 0.07); c.quadraticCurveTo(0.15, 0.17, -0.06, 0.14); c.quadraticCurveTo(-0.28, 0.1, -0.38, 0.0); c.closePath(); edge(c, lw);
  /* dorsal fin and flipper */
  c.beginPath(); c.moveTo(-0.04, -0.14); c.quadraticCurveTo(-0.01, -0.27, 0.1, -0.29); c.quadraticCurveTo(0.07, -0.2, 0.1, -0.16); c.closePath(); c.fillStyle = blue; c.fill(); edge(c, lw);
  c.beginPath(); c.moveTo(0.14, 0.08); c.quadraticCurveTo(0.1, 0.2, 0.0, 0.23); c.quadraticCurveTo(0.03, 0.14, 0.04, 0.1); c.closePath(); c.fillStyle = color('beach.gull', 'shade'); c.fill(); edge(c, lw);
  /* the eye and a smile */
  c.fillStyle = INK(); c.beginPath(); c.arc(0.31, -0.02, 0.014, 0, TAU); c.fill();
  c.strokeStyle = INK(); c.lineWidth = 0.007; c.lineCap = 'round'; c.beginPath(); c.moveTo(0.4, 0.03); c.quadraticCurveTo(0.44, 0.05, 0.48, 0.03); c.stroke();
  c.restore();
}

/* ---------- the beach umbrella (back on the beach, far left, the owner 2026-12-21: "I thought there used to be an umbrella"): pale-coral and white panels, tilted a little, a pale pole (scenery: no edge). (x, y) is where the pole meets the sand; s is its height ---------- */
export function umbrella(c, x, y, s, tilt = -0.12){
  /* the painted umbrella (Summer, 2026-12-14) when the pictures are on; the code umbrella below is the fallback */
  const im = aiOn('umbrella') && pic('umbrella');
  if (im){ const w = s * im.width / im.height; c.save(); c.translate(x, y); c.rotate(tilt * 0.5); c.drawImage(im, -w / 2, -s, w, s); c.restore(); return; }
  c.save(); c.translate(x, y); c.rotate(tilt); c.scale(s, s);
  c.fillStyle = alpha('shade.shadow', 0.08); c.save(); c.rotate(-tilt); c.beginPath(); c.ellipse(0.1, 0.0, 0.36, 0.05, 0, 0, TAU); c.fill(); c.restore();
  c.strokeStyle = color('beach.sandDeep', 'shade'); c.lineWidth = 0.025; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -0.86); c.stroke();
  const R = 0.5, top = -0.86, cx = 0;
  /* a dome of six panels: the canopy's lower rim scallops between the rib ends */
  const ribs = 7, xs = Array.from({ length: ribs }, (_, i) => cx - R + 2 * R * i / (ribs - 1));
  for (let i = 0; i < ribs - 1; i++){
    const a = xs[i], b = xs[i + 1];
    c.beginPath(); c.moveTo(0, top - 0.17);
    c.quadraticCurveTo(a * 0.75, top - 0.14, a, top + 0.02 + 0.07 * Math.pow(Math.abs(a) / R, 2));
    c.quadraticCurveTo((a + b) / 2, top + 0.08 + 0.06 * Math.pow(Math.abs((a + b) / 2) / R, 2) , b, top + 0.02 + 0.07 * Math.pow(Math.abs(b) / R, 2));
    c.quadraticCurveTo(b * 0.75, top - 0.14, 0, top - 0.17); c.closePath();
    c.fillStyle = i % 2 ? color('earth.snow') : color('beach.umbrella'); c.fill();
  }
  c.fillStyle = color('beach.umbrella', 'shade'); c.beginPath(); c.arc(0, top - 0.17, 0.018, 0, TAU); c.fill();
  c.restore();
}

/* ---------- the sandcastle: two towers and a wall, flat sand colour with a darker door (scenery: no edge). (x, y) is its base centre; s its height ---------- */
export function sandcastle(c, x, y, s, flag = true){
  /* the painted sandcastle (batch 3), its own little flag on top; (x, y) the middle of its foot */
  if (aiOn('sandcastle')){ const h = s * 1.25; drawPic(c, 'sandcastle', x, y - h / 2, h); return; }
  c.save(); c.translate(x, y); c.scale(s, s);
  const base = color('beach.sand', 'shade'), mid = color('beach.sandDeep'), hi = color('beach.sandDeep', 'light');
  c.fillStyle = alpha('shade.shadow', 0.08); c.beginPath(); c.ellipse(0.05, 0.0, 0.8, 0.07, 0, 0, TAU); c.fill();
  const tower = (cx, w, h) => {
    c.fillStyle = mid; c.beginPath(); c.roundRect(cx - w / 2, -h, w, h, 0.02); c.fill();
    c.fillStyle = hi; c.fillRect(cx - w / 2, -h, w * 0.28, h);
    for (let i = 0; i < 3; i++){ c.fillStyle = mid; c.fillRect(cx - w / 2 + i * w * 0.4, -h - 0.1, w * 0.2, 0.11); }
    c.fillStyle = base; c.beginPath(); c.arc(cx, -h * 0.55, w * 0.14, Math.PI, 0); c.lineTo(cx + w * 0.14, -h * 0.3); c.lineTo(cx - w * 0.14, -h * 0.3); c.fill();
  };
  c.fillStyle = mid; c.fillRect(-0.55, -0.45, 1.1, 0.45);
  c.fillStyle = hi; c.fillRect(-0.55, -0.45, 1.1, 0.07);
  for (let i = 0; i < 5; i++){ c.fillStyle = mid; c.fillRect(-0.5 + i * 0.22, -0.55, 0.12, 0.11); }
  tower(-0.52, 0.3, 0.8); tower(0.52, 0.3, 0.8);
  c.fillStyle = base; c.beginPath(); c.moveTo(-0.12, 0.0); c.lineTo(-0.12, -0.2); c.arc(0, -0.2, 0.12, Math.PI, 0); c.lineTo(0.12, 0.0); c.closePath(); c.fill();
  /* a little pennant on the middle: pale coral, as the umbrella (flag false: the castle alone; the game's beat sway draws the pole and the pennant itself, see pennant()) */
  if (flag) pennant(c, 0);
  c.restore();
}
/* the castle's pole and pennant, in the castle's own units (origin the castle's base centre); `flutter` -1..1 bends the pennant's tip up or down */
export function pennant(c, flutter = 0){
  c.strokeStyle = color('beach.sandDeep', 'shade'); c.lineWidth = 0.02; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -0.55); c.lineTo(0, -0.92); c.stroke();
  c.fillStyle = color('beach.umbrella'); c.beginPath(); c.moveTo(0.01, -0.92); c.lineTo(0.22 + 0.02 * Math.abs(flutter), -0.85 + 0.05 * flutter); c.lineTo(0.01, -0.78); c.closePath(); c.fill();
}

/* ---------- the whole beach: sky, the sun, soft clouds, a calm sea strip, a gentle wave line, light sand. ----------
   The sun is the shared sun asset (Pop Party's meadow sun, games/assets/props.js drawSun), laid on the sky as its own layer, not painted into the
   backdrop drawers; the umbrella stands far at the left, the sandcastle far at the right. With no beat the still picture is baked once; on the beat each layer is.
   warm 0..1: the sky a touch warmer (the finale). props: the umbrella and the sandcastle far at the edges (false: the bare beach, for the library card).
   beat: { on, n, pulse, accent } (audio/beat.js, as Pop Party's scene takes it): with it on the scenery moves a little on the beat (see beachDance);
   without it (or with the system's reduced-motion setting on, when the game gives none) it is the one baked picture it always was. */
export const HORIZON = 0.54, SHORE = 0.7;
const SUN = { x: 0.705, y: 0.19, r: 0.075 };
const CLOUDS = [[0.12, 0.22, 0.2], [0.64, 0.32, 0.14], [0.92, 0.46, 0.09]];
const CASTLE = { x: 0.915, y: 0.79, s: 0.1 }, UMB = { x: 0.085, y: 0.8, s: 0.24, tilt: -0.1 };
export function beachScene(c, W, H, { warm = 0, props = true, beat = null } = {}){
  if (summerBeach(c, W, H, warm, props, beat && beat.on ? beat : null)) return;
  if (aiOn('beach-backdrop') && paintedBeach(c, W, H, warm, props, beat && beat.on ? beat : null)) return;
  if (beat && beat.on){ beachDance(c, W, H, warm, props, beat); return; }
  const key = `beach|scene|${W}x${H}|${Math.round(warm * 10)}|${props ? 1 : 0}`;
  const pic = sprite(key, W, H, (g) => paintBeach(g, W, H, warm, props));
  if (pic) c.drawImage(pic, 0, 0, W, H); else paintBeach(c, W, H, warm, props);
}
const paintSky = (c, W, H, warm) => {
  const sky = c.createLinearGradient(0, 0, 0, H * HORIZON); sky.addColorStop(0, color('sky.clear')); sky.addColorStop(1, color('beach.skyLow'));
  c.fillStyle = sky; c.fillRect(0, 0, W, H * HORIZON + 2);
  if (warm > 0){ const w = c.createLinearGradient(0, 0, 0, H * HORIZON); w.addColorStop(0, alpha('sky.sunGlow', 0)); w.addColorStop(1, alpha('sky.sunGlow', 0.55 * warm)); c.fillStyle = w; c.fillRect(0, 0, W, H * HORIZON + 2); }
};
/* the sun, high in a corner, out of the way (k: the beat's swell) */
const paintSun = (c, x, y, H, k = 1) => { c.save(); c.translate(x, y); drawSun(c, H * SUN.r * k); c.restore(); };
/* a few soft clouds, low and quiet */
const paintCloud = (c, x, y, H, k) => library.draw(c, 'cloud', x, y, H * k, {});
/* the sea: one pale blue-green strip, a lighter band at the far edge, soft foam where it meets the shore (`to`: how far down the blue goes, under the sand) */
const paintSea = (c, W, H, to = SHORE) => {
  c.fillStyle = color('beach.sea'); c.fillRect(0, H * HORIZON, W, H * (to - HORIZON) + 2);
  c.fillStyle = alpha('earth.snow', 0.55); c.fillRect(0, H * HORIZON, W, H * 0.012);
  c.fillStyle = alpha('earth.snow', 0.35); c.fillRect(0, H * (HORIZON + 0.055), W, H * 0.008);
};
/* the sand, and the wave line: a gentle sine along the shore with a pale foam edge */
const paintSand = (c, W, H) => {
  const wave = (dy, amp) => { c.beginPath(); c.moveTo(0, H); for (let n = 0; n <= 64; n++){ const x = n * W / 64; c.lineTo(x, H * SHORE + dy + Math.sin(x / W * 6.2832 * 2.2 + 0.6) * amp); } c.lineTo(W, H); c.closePath(); };
  wave(-H * 0.012, H * 0.008); c.fillStyle = alpha('earth.snow', 0.85); c.fill();
  wave(H * 0.004, H * 0.008); c.fillStyle = color('beach.sandDeep'); c.fill();
  wave(H * 0.026, H * 0.008); c.fillStyle = color('beach.sand'); c.fill();
};
function paintBeach(c, W, H, warm, props){
  paintSky(c, W, H, warm);
  paintSun(c, W * SUN.x, H * SUN.y, H);
  for (const [cx, cy, k] of CLOUDS) paintCloud(c, W * cx, H * cy, H, k);
  paintSea(c, W, H);
  paintSand(c, W, H);
  /* the far prop, calm and low, at the edge */
  if (props){ umbrella(c, W * UMB.x, H * UMB.y, H * UMB.s, UMB.tilt); sandcastle(c, W * CASTLE.x, H * CASTLE.y, H * CASTLE.s); }
}

/* ---------- the painted beach (the art slots, batch 3, 2026-12-11): the picture's sea and sand under the scene's own sky, the shared sun and
   the soft clouds (its own sky was made clear, so the finale can still warm the sky); on the beat the sun and clouds move as in beachDance; the sea
   and sand stay still. Each layer is baked once and copied. Returns false when there's nothing to bake on. */
/* the shared Summer theme (toolbox/themes.js) when its pictures are here: the beach's own sky (warmer at the finale), the sun, then the theme's painted
   clouds, sea, sand and palms, and the sandcastle; the ground never moves on the beat (the owner, 2026-12-21: "why does the level shake") */
function summerBeach(c, W, H, warm, props, beat){
  if (!themeOn('summer')) return false;
  const sp = sunPose(W, H, beat);
  /* (the still sky and the sun, each painted once and laid down unscaled; the sun's baked size is even, so its middle is a whole pixel as sunPose's is) */
  const sky = (g) => { paintSky(g, W, H, warm); g.fillStyle = color('beach.skyLow'); g.fillRect(0, H * HORIZON, W, H * (1 - HORIZON)); };
  const skyCv = sprite(`beach|sky|${W}x${H}|${warm}`, W, H, sky);
  if (skyCv) c.drawImage(skyCv, 0, 0); else sky(c);
  const sunS = 2 * Math.ceil(H * SUN.r * 4.3 * (1 + BOB.sunSwell));
  const sunCv = sprite(`beach|sun|${H}|${sp.q}`, sunS, sunS, (g) => paintSun(g, sunS / 2, sunS / 2, H, sp.k));
  if (sunCv) c.drawImage(sunCv, sp.x - sunS / 2, sp.y - sunS / 2); else paintSun(c, sp.x, sp.y, H, sp.k);
  drawTheme(c, W, H, 'summer', { sky: false });
  /* (the sandcastle stands lower here, on the dry sand, clear of the damp band under the foam: the owner) */
  if (props){
    umbrella(c, W * 0.1, H * 0.88, H * 0.3, UMB.tilt);   /* (on the dry sand, a little up the beach from the sandcastle: the owner, 2026-12-21) */
    beachThings(c, W, H);
    /* bigger, with a soft flat shadow under it (centred: the owner found the one off to its right odd) and a warmer sand, so it reads against the pale sand (the owner: "The sand castle isn't noticeable") */
    const x = W * 0.89, y = H * 0.93, s = H * CASTLE.s * 1.6;
    c.fillStyle = alpha('shade.shadow', 0.18); c.beginPath(); c.ellipse(x, y, s * 0.6, s * 0.07, 0, 0, Math.PI * 2); c.fill();
    if (!drawTinted(c, 'sandcastle', color('beach.sandDeep'), x, y - s * 0.625, s * 1.25)) sandcastle(c, x, y, s, false);
  }
  return true;
}
/* a bucket and a spade stuck in the sand by the umbrella's pole (the owner, 2026-12-21: "a little boring"; the towel there did not look to scale and
   went). Pictures only. */
function beachThings(c, W, H){
  if (!drawPic(c, 'bucket', W * 0.135, H * 0.86, H * 0.085)) return;
  /* the spade: a pale wooden handle leaning out of the sand and a coral blade (scenery: no edge) */
  const x = W * 0.165, y = H * 0.9, s = H * 0.1;
  c.save(); c.translate(x, y); c.rotate(0.35);
  c.fillStyle = color('beach.sandDeep', 'shade'); c.fillRect(-s * 0.035, -s, s * 0.07, s * 0.75); c.fillRect(-s * 0.12, -s, s * 0.24, s * 0.07);
  c.fillStyle = color('thing.orange'); c.beginPath(); c.moveTo(-s * 0.15, -s * 0.3); c.lineTo(s * 0.15, -s * 0.3); c.quadraticCurveTo(s * 0.16, -s * 0.02, 0, s * 0.04); c.quadraticCurveTo(-s * 0.16, -s * 0.02, -s * 0.15, -s * 0.3); c.fill();
  c.restore();
}
/* little sparkles on the sea on the beat (the owner's pick, 2026-12-21): half of them on one beat and half on the next, bright on the beat and
   fading till the next one. None without the beat (reduced motion). */
const GLINTS = [[0.22, 0.6], [0.33, 0.565], [0.46, 0.625], [0.6, 0.575], [0.74, 0.615], [0.86, 0.57]];
export function seaGlints(c, W, H, beat){
  if (!beat || !beat.on) return;
  c.save(); c.fillStyle = color('earth.snow');
  GLINTS.forEach(([gx, gy], i) => {
    const k = beat.pulse * ((Math.floor(beat.n) + i) % 2 ? 1 : 0.4), r = H * 0.016 * (0.5 + 0.5 * k), x = W * gx, y = H * gy;
    if (k < 0.05) return;
    c.globalAlpha = k; c.beginPath(); c.ellipse(x, y, r, r * 0.16, 0, 0, TAU); c.ellipse(x, y, r * 0.16, r, 0, 0, TAU); c.fill();
  });
  c.restore();
}
function paintedBeach(c, W, H, warm, props, beat){
  const a = beat ? beat.accent : 0, im = pic('beach-backdrop');
  const sky = sprite(`beach|psky|${W}x${H}|${Math.round(warm * 10)}`, W, Math.ceil(H * 0.56), (g) => paintSky(g, W, H, warm));
  const land = sprite(`beach|pland|${W}x${H}`, W, H, (g) => g.drawImage(im, 0, 0, W, H));
  const sp = sunPose(W, H, beat), sunS = Math.ceil(H * SUN.r * 4.3 * 2 * (1 + BOB.sunSwell));
  const sun = sprite(`beach|dance|sun|${H}|${sp.q}`, sunS, sunS, (g) => paintSun(g, sunS / 2, sunS / 2, H, sp.k));
  const clouds = CLOUDS.map(([, , k]) => { const w = Math.ceil(H * k * 2.3), h = Math.ceil(H * k * 1.5); return [w, h, sprite(`beach|dance|cloud|${H}|${k}`, w, h, (g) => paintCloud(g, w / 2, h / 2, H, k))]; });
  if (!sky || !land || !sun || clouds.some(x => !x[2])) return false;
  c.drawImage(sky, 0, 0);
  c.drawImage(sun, Math.round(sp.x - sunS / 2), Math.round(sp.y - sunS / 2));
  CLOUDS.forEach(([cx, cy, k], i) => {
    const [w, h, cl] = clouds[i], near = 0.5 + k * 2.5, n = beat ? beat.n : 0;
    c.drawImage(cl, Math.round(W * cx - w / 2 + W * BOB.cloudDrift * a * Math.sin(n * Math.PI * 0.5 + i * 2) * near), Math.round(H * cy - h / 2 - H * BOB.cloud * a * near), w, h);
  });
  c.drawImage(land, 0, 0);
  if (props){ umbrella(c, W * UMB.x, H * UMB.y, H * UMB.s, UMB.tilt); sandcastle(c, W * CASTLE.x, H * CASTLE.y, H * CASTLE.s, false); }
  return true;
}

/* ---------- the beach on the beat ----------
   The same picture, in pieces that can move: the sky and sea (still), the sun, each cloud, the sand with its wave line, and the
   sandcastle with its flag. Each piece is baked once and laid down with a small move: the sun lifts and swells a little, the clouds lift and
   drift a hair (the nearer, bigger ones more), the flag flutters (the sand stays still: a ground that hops on the beat reads as the picture shaking); all of it bigger on a
   bar's first beat (beat.accent). Nothing flashes. At rest (accent 0) it is the picture beachScene always painted. */
const BOB = { sun: 0.007, sunSwell: 0.035, cloud: 0.006, cloudDrift: 0.004 };
/* where the sun is on this beat (the game draws its hat and its wink in step with it): { x, y, r, k } in pixels (r: the face's radius at rest) and a scale about its centre */
export function sunPose(W, H, beat){
  const a = beat && beat.on ? beat.accent : 0, q = Math.round(a * STEPS);     /* (the swell comes in STEPS+1 baked sizes, so laying the sun down stays a plain copy) */
  return { x: Math.round(W * SUN.x), y: Math.round(H * SUN.y - H * BOB.sun * a), r: H * SUN.r, k: 1 + BOB.sunSwell * q / STEPS, q };
}
const STEPS = 3;
function beachDance(c, W, H, warm, props, beat){
  const a = beat.accent, sw = Math.sin(beat.n * Math.PI);
  const sunS = Math.ceil(H * SUN.r * 4.3 * 2 * (1 + BOB.sunSwell)), top = Math.floor(H * (SHORE - 0.04));
  const base = sprite(`beach|dance|base|${W}x${H}|${Math.round(warm * 10)}`, W, Math.ceil(H * (SHORE + 0.015)), (g) => { paintSky(g, W, H, warm); paintSea(g, W, H, SHORE + 0.015); });
  const sand = sprite(`beach|dance|sand|${W}x${H}`, W, H - top, (g) => { g.translate(0, -top); paintSand(g, W, H); });
  const sp = sunPose(W, H, beat);
  const sun = sprite(`beach|dance|sun|${H}|${sp.q}`, sunS, sunS, (g) => paintSun(g, sunS / 2, sunS / 2, H, sp.k));
  const clouds = CLOUDS.map(([, , k]) => { const w = Math.ceil(H * k * 2.3), h = Math.ceil(H * k * 1.5); return [w, h, sprite(`beach|dance|cloud|${H}|${k}`, w, h, (g) => paintCloud(g, w / 2, h / 2, H, k))]; });
  const cs = H * CASTLE.s, cw = Math.ceil(cs * 1.9), ch = Math.ceil(cs * 1.1), cBase = Math.ceil(cs * 1.0);
  const cas = props ? sprite(`beach|dance|castle|${H}`, cw, ch, (g) => sandcastle(g, cw / 2, cBase, cs, false)) : null;
  if (!base || !sand || !sun || clouds.some(x => !x[2]) || (props && !cas)){ paintBeach(c, W, H, warm, props); return; }   /* (no canvas to bake on: the long way) */
  c.drawImage(base, 0, 0);
  c.drawImage(sun, Math.round(sp.x - sunS / 2), Math.round(sp.y - sunS / 2));
  CLOUDS.forEach(([cx, cy, k], i) => {
    const [w, h, pic] = clouds[i], near = 0.5 + k * 2.5;                      /* (the bigger the nearer: it moves more) */
    c.drawImage(pic, Math.round(W * cx - w / 2 + W * BOB.cloudDrift * a * Math.sin(beat.n * Math.PI * 0.5 + i * 2) * near), Math.round(H * cy - h / 2 - H * BOB.cloud * a * near), w, h);
  });
  c.drawImage(sand, 0, top);
  if (props){
    umbrella(c, W * UMB.x, H * UMB.y, H * UMB.s, UMB.tilt);
    c.save(); c.translate(W * CASTLE.x, H * CASTLE.y); c.drawImage(cas, -cw / 2, -cBase, cw, ch);
    c.scale(cs, cs); pennant(c, sw * (0.5 + 0.5 * a)); c.restore();
  }
}
