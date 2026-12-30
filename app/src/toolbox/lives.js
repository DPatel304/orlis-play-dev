import { color, alpha } from '../games/assets/palette.js';

/* ---------- lives (decision 0138): small red hearts in a row under a Cubo, n of `of`, s about how big; a lost one is a faint outline ---------- */
function heartShape(c, x, y, r){
  c.beginPath(); c.moveTo(x, y + r * 0.9);
  c.bezierCurveTo(x - r * 1.4, y - r * 0.1, x - r * 0.7, y - r * 1.2, x, y - r * 0.4);
  c.bezierCurveTo(x + r * 0.7, y - r * 1.2, x + r * 1.4, y - r * 0.1, x, y + r * 0.9); c.closePath();
}
export function hearts(c, x, y, n, of, s){
  for (let k = 0; k < of; k++){
    const r = s * 0.24;
    heartShape(c, x + (k - (of - 1) / 2) * s * 0.65, y, r);
    if (k < n){ c.fillStyle = color('toy.red'); c.fill(); c.strokeStyle = color('shade.ink'); c.lineWidth = Math.max(1, r * 0.16); c.stroke(); }
    else { c.strokeStyle = alpha('shade.mid', 0.4); c.lineWidth = Math.max(1, r * 0.2); c.stroke(); }
  }
}
