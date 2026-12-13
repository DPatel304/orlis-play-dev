const R = 'file:///home/user/orlis-play-dev/app/src/';
const { pose } = await import(R + 'tracking/pose.js');
const { default: game } = await import(R + 'games/pterry-sky.js');
const { landH, toScene, WATER, volcanoIn } = await import(R + 'games/ptero-flight/sky-3d.js');
import { writeFileSync } from 'node:fs';
const DT = 1 / 30, W = 1920, H = 1080;
const arms = (lY, rY, shY = 0.4) => { const lm = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, v: 1 })); Object.assign(lm[11], { x: 0.45, y: shY }); Object.assign(lm[12], { x: 0.55, y: shY }); Object.assign(lm[15], { x: 0.25, y: lY }); Object.assign(lm[16], { x: 0.75, y: rY }); return { present: true, lm, scale: 0.3, centre: { x: 0.5, y: 0.5 }, hands: { left: { x: 0.25, y: lY, speed: 0 }, right: { x: 0.75, y: rY, speed: 0 } } }; };
const setup = (list) => { pose.mouse.active = false; pose.players.forEach((q, i) => { if (list[i]) Object.assign(q, list[i]); else { q.present = false; q.lm = null; } }); };
setup([arms(0.4, 0.4)]);
const g = game.create(1); const path = [], wonders = new Map(), treats = new Map();
while (!g.over){
  const w = g.wonders.find(q => !q.got), want = w ? Math.atan2(w.x - g.x, w.z - g.z) : g.head, a = Math.atan2(Math.sin(want - g.head), Math.cos(want - g.head));
  const tip = Math.max(-0.12, Math.min(0.12, a * 0.3)), lift = g.alt > 3 ? 0.08 : g.alt < 2.2 ? -0.08 : 0;
  setup([arms(0.4 - tip + lift, 0.4 + tip + lift)]); g.step(DT, W, H);
  path.push(toScene(g.x, g.z)); for (const q of g.wonders) wonders.set(q, toScene(q.x, q.z)); for (const q of g.treats) treats.set(q, toScene(q.x, q.z));
}
console.log('found', g.found.length, 'path pts', path.length);
let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of path){ x0 = Math.min(x0, p.X); x1 = Math.max(x1, p.X); z0 = Math.min(z0, p.Z); z1 = Math.max(z1, p.Z); }
const M = 700; x0 -= M; x1 += M; z0 -= M; z1 += M;
const S = Math.max(x1 - x0, z1 - z0); const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; x0 = cx - S / 2; z0 = cz - S / 2;
const N = 1400, px = S / N;
writeFileSync('/tmp/mapwork/data.json', JSON.stringify({ x0, z0, S, N, water: WATER, path: path.filter((_, i) => i % 3 === 0).map(p => [p.X, p.Z]), wonders: [...wonders.entries()].map(([q, p]) => [p.X, p.Z, q.w.emoji || '', !!q.got]), treats: [...treats.values()].map(p => [p.X, p.Z]) }));
const hb = new Float32Array(N * N);
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) hb[j * N + i] = landH(x0 + i * px, z0 + j * px);
writeFileSync('/tmp/mapwork/h.bin', Buffer.from(hb.buffer));
console.log('px', px.toFixed(2), 'span', S.toFixed(0));
