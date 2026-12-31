/* The picture src/assets/pictures/cube-planet.webp: the cube planet of Cubo's Board Game, from its own 3D model (src/games/cubo-board/planet3d.js), without the board's spaces, on nothing.
   It is drawn on black and on white, and what differs is see-through.   node tools/cube-planet-picture.mjs   (with the dev server on 6420) */
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || '/opt/node-tools/node_modules/playwright');
const b = await chromium.launch({ args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage();
p.on('pageerror', e => console.log(e.message));
await p.goto('http://127.0.0.1:6420/tools/ninja-course-play.html'); await p.waitForFunction('window.__ready');
const url = await p.evaluate(async () => {
  const S = 1200, { viewOf } = await import('/src/games/cubo-board/planet3d.js'), { planetBoard } = await import('/src/games/cubo-board/planet.js');
  const v = viewOf(planetBoard()), shot = () => { const cv = Object.assign(document.createElement('canvas'), { width: S, height: S }), c = cv.getContext('2d'); v.cam = v.whole(4, 0); v.draw(c, S, S, { kids: [], t: 0 }); return c.getImageData(0, 0, S, S); };
  for (let i = 0; i < 200 && !v.built; i++){ shot(); await new Promise(r => setTimeout(r, 100)); }
  const { scene } = v.A, Color = scene.fog.color.constructor; v.frame = () => {}; scene.fog.near = 1e6; scene.fog.far = 1e7; for (const o of [...v.far, v.comet, v.flock, v.ring, ...v.glows]) o.visible = false;
  v.world.traverse(o => { if (o.isInstancedMesh && o.geometry.type === 'BoxGeometry' && o.count === v.dry.length) o.visible = false; });
  const on = (g) => { scene.background = new Color(g, g, g); shot(); return shot(); }, k = on(0), w = on(1), d = k.data, e = w.data, k0 = d[0], w0 = e[0];
  let x0 = S, x1 = 0, y0 = S, y1 = 0;
  for (let i = 0; i < d.length; i += 4){
    const a = Math.min(1, Math.max(0, 1 - ((e[i] + e[i + 1] + e[i + 2]) - (d[i] + d[i + 1] + d[i + 2])) / 3 / (w0 - k0)));
    for (let q = 0; q < 3; q++) d[i + q] = a ? Math.min(255, (d[i + q] - k0 * (1 - a)) / a) : 0; d[i + 3] = a < 0.03 ? 0 : a * 255;
    if (a > 0.1){ const x = i / 4 % S, y = Math.floor(i / 4 / S); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  }
  const cut = Object.assign(document.createElement('canvas'), { width: x1 - x0 + 1, height: y1 - y0 + 1 }); cut.getContext('2d').putImageData(k, -x0, -y0);
  const out = Object.assign(document.createElement('canvas'), { width: 800, height: Math.round(800 * cut.height / cut.width) }), g = out.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(cut, 0, 0, out.width, out.height);
  return out.toDataURL('image/webp', 0.9);
});
writeFileSync(new URL('../src/assets/pictures/cube-planet.webp', import.meta.url), Buffer.from(url.split(',')[1], 'base64'));
await b.close();
