/* Puff Up's picture: the Autumn scene, each child's pump, hose and balloon, and their Cubo copying them. The pump is the one piece of its own (art slots
   'pump', its body recoloured to the child's colour, and 'pump-handle', the part a squat pushes down; tools/blender/pump.py). */
import { color, startTheme, drawPic, drawTinted, drawRecoloured, drawLook, paintRainbow, popBehind, figure, body, blinkAt, crew, pose, standLandmarks, clamp, lerp, alpha, fxState } from '../../../kit/index.js';

const bg = startTheme('autumn', 'side'), LEAVES = ['autumn.rust', 'autumn.amber', 'ui.gold'];

/* where things stand (px): x(slot) a child's place, the pump beside them, the knot of a balloon on the pump, r the biggest balloon, rise how high a flight goes */
export function layout(W, H, n){
  const lane = W / n;
  return { W, H, x: (slot) => (slot + 0.5) * lane - H * 0.05, foot: H * 0.93, cubo: H * 0.25, pump: H * 0.23, pumpX: H * 0.155, knot: H * 0.655, r: Math.min(H * 0.18, lane * 0.44), rise: H * 0.2 };
}
export function scene(c, W, H, t){ if (!bg.draw(c, W, H, { t })){ c.fillStyle = color('autumn.straw'); c.fillRect(0, H * 0.6, W, H); } }

/* who comes by, and the wind (each by the seconds since it began) */
export function visitors(c, W, H, { bird, squirrel, gust }){
  if (bird > 0 && bird < 6) bg.place(c, Math.sin(bird * 12) > 0 ? 'bird' : 'bird-down', W * (bird / 6 * 1.3 - 0.15), H * (0.3 + 0.03 * Math.sin(bird * 2)), H * 0.09);
  if (squirrel > 0 && squirrel < 5) bg.place(c, 'squirrel', W * (1.15 - squirrel / 5 * 1.3), H * 0.8 - Math.abs(Math.sin(squirrel * 9)) * H * 0.02, H * 0.1, { flip: true });
  if (gust > 0 && gust < 4) for (let n = 0; n < 14; n++){
    const go = gust * 0.5 - (n * 0.37) % 0.6; if (go < 0 || go > 1.1) continue;
    drawTinted(c, 'leaf', color(LEAVES[n % 3]), W * (go * 1.1 - 0.05), H * (0.28 + (n * 0.61) % 0.5 + 0.03 * Math.sin(gust * 5 + n)), H * 0.035, { rot: gust * 4 + n });
  }
}

const shadow = (c, x, y, w, a = 0.22) => { c.fillStyle = alpha('shade.shadow', a); c.beginPath(); c.ellipse(x, y, w, w * 0.16, 0, 0, 7); c.fill(); };
/* the pump at a child's side: low 0..1 how far down its handle is */
export function pump(c, L, x, col, low = 0){
  const px = x + L.pumpX, mid = L.foot - L.pump * 0.467;             /* (its floor is a thirtieth above the picture's foot) */
  shadow(c, px, L.foot, L.pump * 0.24);
  drawPic(c, 'pump-handle', px, mid + low * L.pump * 0.3, L.pump);
  drawRecoloured(c, 'pump', col, px, mid, L.pump);
}
export function hose(c, L, x, b){
  const px = x + L.pumpX, y = L.foot - L.pump * 0.12;
  c.strokeStyle = color('shade.ink'); c.lineWidth = L.pump * 0.035; c.lineCap = 'round';
  c.beginPath(); c.moveTo(px + L.pump * 0.1, y); c.bezierCurveTo(px + L.pump * 0.5, y, px + L.pump * 0.25, b.knotY + L.pump * 0.3, b.knotX, b.knotY); c.stroke();
}
/* the balloon, swaying on its knot; string: how long a string hangs from it (px) */
export function balloon(c, b, look, { rainbow = false, t = 0, string = 0, giant = false } = {}){
  if (string){ c.strokeStyle = alpha('earth.snow', 0.9); c.lineWidth = string * 0.05; c.beginPath(); c.moveTo(b.knotX, b.knotY); c.lineTo(b.knotX, b.knotY + string); c.stroke(); }
  c.save(); c.translate(b.x, b.y); c.rotate(b.sway);
  if (giant || rainbow) popBehind(c, 0, 0, b.r * 2.2);
  if (rainbow) paintRainbow(c, b.r, t);
  else drawLook(c, b.r, look, 0);                                    /* (0: never the fussy-free pattern of a small balloon) */
  c.restore();
}

/* a child's Cubo, copying them. The camera sees a squat from the front, where thighs only look short, so the knees bend by how low the child is */
const bend = (lm, W, H, low) => {
  const out = lm.map(p => ({ ...p })), floor = Math.max(lm[27].y, lm[28].y) * H, mid = (lm[23].x + lm[24].x) / 2;
  for (const [h, k, a] of [[23, 25, 27], [24, 26, 28]]){
    const side = lm[h].x < mid ? -1 : 1, hx = lm[h].x * W, hy = lm[h].y * H, thigh = 1.08 * low, shin = 0.3 * low, len = (floor - hy) / 2;
    const kx = hx + side * Math.sin(thigh) * len, ky = hy + Math.cos(thigh) * len, ax = kx - side * Math.tan(shin) * (floor - ky);
    Object.assign(out[k], { x: kx / W, y: ky / H, v: 1 }); Object.assign(out[a], { x: ax / W, y: floor / H, v: 1 });
  }
  return out;
};
export function cubo(c, L, i, k, lift, t){
  if (fxState.hidePlayers) return;
  const { W, H } = L, p = pose.players[i], lm = p && p.present && (p.clm || p.lm), look = crew.lookOf(i);
  const squash = clamp(1 - k.landed / 0.35, 0, 1), foot = L.foot - lift;
  shadow(c, k.x, L.foot, L.cubo * lerp(0.36, 0.2, lift / L.rise), 0.22);
  const at = lm && standLandmarks(lm, W, H, k.x, foot, L.cubo), low = Math.max(k.low, squash);
  if (at) figure(c, low > 0.05 ? bend(at, W, H, low) : at, W, H, look, t + i);
  else body(c, k.x, foot, L.cubo, look, low > 0.5 ? 1 : t + i, low > 0.5 ? 'squat' : 'stand', { face: { blink: blinkAt(t + i), look: null, talk: null } });
}
