/* Phone camera lag test (the owner, 2026-12-20; LABS): is a phone a good enough wireless camera? The phone finds the body itself and sends only the
   body points (app/pads/phone-cam/pad.js). The TV draws two skeletons side by side, the Box's own wired camera on the left and the phone on the right,
   so a quick arm drop shows which follows first, plus the phone's numbers: points a second, its time from frame to sent, the Wi-Fi's one-way time
   (half the round trip) and their sum. A millisecond clock in the corner is for filming the TV and the player in slow motion to time it end to end.
   (Phone as the tracking camera was declined on 2026-11-29; the owner asked for this test on 2026-12-20. docs/not-building.md says so.) */
import { pose } from '../../tracking/pose.js';
import { color } from '../assets/palette.js';
import { drawGhost, card, text } from './mirror-cubo-art.js';

const now = () => performance.now();
const avg = (a) => a.length ? Math.round(a.reduce((s, v) => s + v, 0) / a.length) : null;
const ms = (v) => v == null ? '--' : `${v} ms`;

export default {
  id: 'phone-cam', moods: ['move'], unit: '', name: 'Phone camera (lag test)', theme: 'spring', stars: 1, accent: color('fav.sky'), secs: 600, endless: true,
  moves: ['arms', 'phone'], lab: true,
  seats: { tracked: [0, 1], pads: [0, 1] },            /* (the phone is optional, so Start works before it joins: the Games and Home check presses it) */
  pads: { program: '/pads/phone-cam/', need: 'controller' },
  create(n, env = {}){ return new PhoneCam(env.pads || null); }
};

class PhoneCam {
  constructor(pads){
    this.t = 0; this.over = false; this.phone = null; this.last = [];     /* the phone's last second of messages: { at, age, inf, rtt } */
    this.off = pads ? pads.on('input', ({ m }) => this._in(m)) : () => {};
  }
  _in(m){
    const at = now(), j = Array.isArray(m.j) && m.j.length === 99 ? m.j : null;
    this.phone = j ? Array.from({ length: 33 }, (_, i) => ({ x: j[i * 3] / 1000, y: j[i * 3 + 1] / 1000, v: j[i * 3 + 2] / 1000 })) : null;
    this.last.push({ at, age: +m.age || 0, inf: +m.inf || 0, rtt: m.rtt == null ? null : +m.rtt });
    while (this.last[0].at < at - 1000) this.last.shift();
  }
  step(dt){ this.t += dt; }
  stats(){
    const L = this.last, rtt = L.map(q => q.rtt).filter(v => v != null), age = avg(L.map(q => q.age)), wifi = rtt.length ? Math.round(avg(rtt) / 2) : null;
    return { fps: L.length, age, inf: avg(L.map(q => q.inf)), wifi, total: age != null && wifi != null ? age + wifi : null };
  }
  draw(c, W, H){
    c.fillStyle = color('shade.paper'); c.fillRect(0, 0, W, H);
    const p = pose.players[0], s = this.stats(), px = H * 0.032;
    const panel = (x0, title, lm, lines) => {
      const w = W * 0.46, x = x0 + W * 0.02, y = H * 0.1, h = H * 0.62;
      card(c, x, y, w, h, { a: 0.1 });
      text(c, title, x + w / 2, y - px * 0.6, px * 1.3, { align: 'center', col: color('shade.ink'), w: 800 });
      if (lm) drawGhost(c, lm, (u, v) => ({ x: x + w / 2 + (u - 0.5) * h * 0.95 * 4 / 3, y: y + v * h }), { r: H * 0.008 });
      else text(c, 'nobody seen', x + w / 2, y + h / 2, px, { align: 'center', col: color('shade.ink') });
      lines.forEach((l, i) => text(c, l, x + px * 0.5, y + h + px * (1.6 + i * 1.35), px, { col: color('shade.ink') }));
    };
    panel(0, 'Wired camera', p && p.present ? p.lm : null,
      [`${Math.round(pose.fps || 0)} looks a second`, `body finder ${ms(pose.inferMs ? Math.round(pose.inferMs) : null)} a look`]);
    panel(W / 2, 'Phone camera', this.phone,
      [`${s.fps} points a second`, `on the phone: ${ms(s.age)} (body finder ${ms(s.inf)})`, `Wi-Fi: ${ms(s.wifi)}`, `phone total: ${ms(s.total)}`]);
    text(c, `${Math.floor(now()) % 100000}`.padStart(5, '0'), W * 0.98, H * 0.96, px * 1.6, { align: 'right', col: color('shade.ink'), w: 800 });
  }
  hud(){ return { score: [], hideScore: true, hideClock: true }; }
  pausable(){ return true; }
  tally(){ return []; }
  winner(){ return null; }
  value(){ return 0; }
  destroy(){ this.off(); }
}
