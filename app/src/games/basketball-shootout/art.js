/* Basketball Shootout's picture: the Summer beach, a hoop for each child and their Cubo in front of it with a ball. The hoop is the painted one seen from the front,
   in two pictures so a ball goes in between them: 'hoop-front' and, drawn over the ball, 'hoop-front-net' (tools/blender/hoop.py). The ball is the asset library's. */
import { color, alpha, startTheme, drawPic, popBehind, sprite, assets, figure, body, blinkAt, crew, pose, standLandmarks, clamp, lerp } from '../../../kit/index.js';

const bg = startTheme('summer', 'side');

/* where things are (px): x(slot) a child's place, foot the Cubos' ground, hoop the hoop picture's height, board its width, base its ground; rim and net the heights of the rim and the net's end; half: half the rim's width; sway how far a hoop glides at most (so that one gliding wide never touches one standing still) */
export function layout(W, H, n){
  const lane = Math.min(W / n, H * (n > 3 ? 0.42 : 0.55)), hoop = H * (n > 2 ? 0.68 : 0.76), board = hoop * 0.46, base = H * 0.88, top = base - hoop * 0.953;
  return { W, H, x: (slot) => W / 2 + (slot - (n - 1) / 2) * lane, foot: H * 0.955, cubo: H * 0.235, hoop, board, base, mid: top + hoop / 2, rim: top + hoop * 0.353, net: top + hoop * 0.54, half: hoop * 0.125, sway: Math.min(H * 0.17, lane - board - H * 0.005), ball: H * 0.043 };
}
export function scene(c, W, H, t){ if (!bg.draw(c, W, H, { t })){ c.fillStyle = color('beach.sand'); c.fillRect(0, H * 0.6, W, H); } }

/* who comes by, each by the seconds since it began: a seagull over the sea, a crab along the sand */
export function visitors(c, W, H, { gull, crab }){
  if (gull > 0 && gull < 6) drawPic(c, 'seagull', W * (gull / 6 * 1.3 - 0.15), H * (0.14 + 0.02 * Math.sin(gull * 2)), H * 0.08);
  if (crab > 0 && crab < 6) drawPic(c, 'crab', W * (1.1 - crab / 6 * 1.2), H * 0.8 - Math.abs(Math.sin(crab * 9)) * H * 0.008, H * 0.06);
}

const shadow = (c, x, y, w, a) => { c.fillStyle = alpha('shade.shadow', a); c.beginPath(); c.ellipse(x, y, w, w * 0.16, 0, 0, 7); c.fill(); };
export function hoop(c, L, x){ shadow(c, x, L.base - L.H * 0.005, L.hoop * 0.17, 0.25); drawPic(c, 'hoop-front', x, L.mid, L.hoop); }
/* the near half of the rim and the net; swish 1..0: it billows as a ball goes through */
export function net(c, L, x, swish = 0){
  const k = 1 + 0.16 * Math.sin(swish * Math.PI * 3) * swish;
  drawPic(c, 'hoop-front-net', x, L.rim + (L.mid - L.rim) * k, L.hoop, { sy: k });
}
export function ball(c, x, y, r, { gold = false, spin = 0, fade = 1 } = {}){
  const d = Math.ceil(r * 2.6), cv = sprite(`basketball:${d}:${gold}`, d, d, (g) => {
    g.save(); g.translate(d / 2, d / 2); assets.draw(g, 'basketball', 0, 0, r * 2.3); g.restore();
    if (gold){ g.globalCompositeOperation = 'lighter'; g.fillStyle = alpha('ui.gold', 0.38); g.beginPath(); g.arc(d / 2, d / 2, r * 0.95, 0, 7); g.fill(); }
  });
  if (!cv) return;
  if (gold) popBehind(c, x, y, r * 2.6, r * 2.6, { alpha: fade });
  c.save(); c.globalAlpha *= fade; c.translate(x, y); c.rotate(spin); c.drawImage(cv, -d / 2, -d / 2); c.restore();
}

/* the ball in a Cubo's hands, by how high the child's hands are: 0 at the tummy, 1 over the head (quickly past the face) */
const raised = (up) => { const u = clamp((up - 0.4) / 0.45, 0, 1); return u * u * (3 - 2 * u); };
export const heldY = (L, up) => L.foot - L.cubo * lerp(0.28, 1.16, raised(up));
/* a child's Cubo: they stand as the child does, with both hands on the ball as high as the child's */
export function cubo(c, L, i, x, up, t){
  const { W, H } = L, p = pose.players[i], lm = p && p.present && (p.clm || p.lm), look = crew.lookOf(i), at = lm && standLandmarks(lm, W, H, x, L.foot, L.cubo);
  shadow(c, x, L.foot, L.cubo * 0.34, 0.22);
  if (!at) return body(c, x, L.foot, L.cubo, look, t + i, up > 0.7 ? 'cheer' : 'stand', { face: { blink: blinkAt(t + i), look: null, talk: null } });
  const arm = L.cubo * 0.15, r = raised(up), mid = (at[11].x + at[12].x) / 2, turn = (from, a, side) => ({ x: from.x + side * Math.sin(a) * arm / W, y: from.y + Math.cos(a) * arm / H, v: 1 });
  for (const [sh, el, wr] of [[11, 13, 15], [12, 14, 16]]){
    const side = at[sh].x < mid ? -1 : 1;
    at[el] = turn(at[sh], lerp(0.7, 2.9, r), side); at[wr] = turn(at[el], lerp(5.0, 3.2, r), side);      /* (the forearms swing up on the inside, round the ball) */
  }
  figure(c, at, W, H, look, t + i);
}
