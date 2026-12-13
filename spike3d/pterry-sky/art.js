/* drive the real 3D scene (app/src/games/ptero-flight/sky-3d.js) with a made-up flight, for quick looks: window.mk.set(t), window.mk.render() */
import { createSkyArt } from '../../app/src/games/ptero-flight/sky-3d.js';
const W = +(new URLSearchParams(location.search).get('w') || 960), H = Math.round(W * 9 / 16);
const cv = document.getElementById('c'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
const art = createSkyArt(); art.init(W, H);
let t = 0, x = 0, z = 0, head = 0, last = 0;
const wonders = [{ x: 0.5, z: +(new URLSearchParams(location.search).get('wz') || 30), kind: +(new URLSearchParams(location.search).get('k') || 0) }];
function view(){ return { t, f: t / 90, x, z, head, alt: 2.6 + Math.sin(t * 0.3), bank: Math.sin(t * 0.2) * 0.4, pitch: 0, flap: t * 4, wob: 0, flock: t > 4 && t < 20 ? 1 : 0,
  wonders: wonders.map(w => ({ ...w, got: false, age: 5 })), treats: [0, 1, 2, 3, 4].map(n => ({ x: x - Math.sin(head) * 0 + 1, z: z + 12 + n * 3.4, alt: 2.8 + Math.sin(n) * 0.4, kind: n % 2 ? 'apple' : 'ring', got: false, age: 0 })), puffs: [{ x: x - 6, z: z + 26, alt: 3, bumped: false }] }; }
function set(v){ const dt = 1 / 30; while (last < v){ last += dt; t = last; head = 0.25 * Math.sin(t * 0.07); x += Math.sin(head) * 4.2 * dt; z += Math.cos(head) * 4.2 * dt; art.update(view(), dt); } }
window.mk = { set, render(){ art.render(c, W, H); }, info(){ return { ...art.info(), tris: art.trisIn() }; }, ms(n = 6){ const a = performance.now(); for (let i = 0; i < n; i++){ set(last + 1 / 30); art.render(c, W, H); c.getImageData(0, 0, 1, 1); } return (performance.now() - a) / n; } };
set(0.01); art.render(c, W, H);
