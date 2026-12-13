/* Pterry Flight's dinosaurs, as stills for the owner (decision 0104, point 4). Capture only: changes no app code.
     node tools/pterry-dinos.mjs [--small]
   Draws app/src/games/ptero-dinos.js on a canvas in headless Chromium (a tiny static server of app/ on a free port; the one bare import,
   the tracker, is stubbed) and writes ../docs/pterry-dinos/:
     d1-lineup.jpg      all eight, calm, with their names
     d2-reactions.jpg   all eight in their reaction, with what they do
     d3-in-world.jpg    a day scene: the real game's world behind (the real draw, with the dinosaurs standing in the real depth order)
     d4-in-world.jpg    a warm sunset scene (the tint is a mock-up of 0104 point 5's sunset)
     d5-in-world.jpg    a second day scene
     cost.json          what drawing each costs (headless software drawing: only the ratios mean anything)
   --small also writes 480x270 copies next to the scratch files (for checking the stills at couch distance). */
import http from 'node:http';
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync } from 'node:fs';
import { dirname, resolve, join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..'), repo = resolve(app, '..'), OUT = resolve(repo, 'docs/pterry-dinos');
const SMALL = process.env.PD_SMALL || '';
mkdirSync(OUT, { recursive: true });
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || '/opt/node-tools/node_modules/playwright');

const MIME = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' };
const STUB = 'export const FilesetResolver = {}; export const PoseLandmarker = {}; export const HandLandmarker = {};';
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (u === '/__stub.js'){ res.writeHead(200, { 'content-type': 'text/javascript' }); return res.end(STUB); }
  if (u === '/__blank'){ res.writeHead(200, { 'content-type': 'text/html' }); return res.end('<!doctype html><meta charset=utf-8><body style="margin:0;background:#fff">'); }
  const f = join(app, u);
  if (!f.startsWith(app) || !existsSync(f) || !statSync(f).isFile()){ res.writeHead(404); return res.end('no'); }
  let body = readFileSync(f);
  if (extname(f) === '.js') body = Buffer.from(body.toString().replace(/'@mediapipe\/tasks-vision'/g, "'/__stub.js'"));
  res.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); res.end(body);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;

const b = await chromium.launch({ args: ['--no-sandbox'] });
const page = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
const errs = [];
page.on('pageerror', e => { errs.push(String(e)); console.log('pageerror', e.message.slice(0, 300)); });
page.on('console', m => { if (m.type() === 'error') { errs.push(m.text()); console.log('console', m.text().slice(0, 300)); } });
await page.goto(BASE + '/__blank');

/* ------------------------------------------------------------ the page's drawing code (runs in the browser) */
await page.evaluate(async () => {
  const D = await import('/src/games/ptero-dinos.js');
  const { color, alpha } = await import('/src/games/assets/palette.js');
  window.D = D; window.color = color; window.alpha = alpha;
  const cv = document.createElement('canvas'); cv.width = 1920; cv.height = 1080; document.body.appendChild(cv);
  window.cv = cv; window.cx = cv.getContext('2d');
  const FONT = '"Fredoka","Baloo 2","Nunito","Segoe UI",system-ui,sans-serif';
  const wrap = (c, text, maxW) => { const words = text.split(' '), lines = []; let line = ''; for (const w of words){ const t2 = line ? line + ' ' + w : w; if (c.measureText(t2).width > maxW && line){ lines.push(line); line = w; } else line = t2; } if (line) lines.push(line); return lines; };
  /* how tall each stands in its reaction (units) and how wide it is: the size in the sheets is the biggest that fits a tile, the same for calm and reaction */
  const sizeOf = (d) => Math.min(420 * 100 / d.w, 300 * 100 / d.hr);
  window.sheet = (react) => {
    const c = window.cx, W = 1920, H = 1080;
    c.fillStyle = color('earth.snow'); c.fillRect(0, 0, W, H);
    c.fillStyle = color('shade.paper'); c.fillRect(0, 0, W, H);
    D.DINOS.forEach((d, i) => {
      const col = i % 4, row = (i / 4) | 0, tw = 456, th = 500, x0 = 24 + col * (tw + 24), y0 = 40 + row * (th + 20);
      c.save(); c.beginPath(); c.roundRect(x0, y0, tw, th, 30); c.clip();
      const g = c.createLinearGradient(0, y0, 0, y0 + th * 0.62); g.addColorStop(0, color('sky.high')); g.addColorStop(1, color('sky.horizon'));
      c.fillStyle = g; c.fillRect(x0, y0, tw, th);
      c.fillStyle = color('shade.mid'); c.globalAlpha = 0.45; c.beginPath(); c.moveTo(x0, y0 + 250); c.lineTo(x0 + 120, y0 + 170 + (i % 3) * 14); c.lineTo(x0 + 250, y0 + 235); c.lineTo(x0 + 360, y0 + 180); c.lineTo(x0 + tw, y0 + 240); c.lineTo(x0 + tw, y0 + 300); c.lineTo(x0, y0 + 300); c.fill(); c.globalAlpha = 1;
      const gg = c.createLinearGradient(0, y0 + 290, 0, y0 + th); gg.addColorStop(0, color('meadow.soft')); gg.addColorStop(1, color('meadow.fresh'));
      c.fillStyle = gg; c.fillRect(x0, y0 + 290, tw, th - 290);
      const size = sizeOf(d), gx = x0 + tw / 2 - d.cx * size / 100, gy = y0 + 345 - (d.air ? 80 : 0);
      c.globalAlpha = 0.16; c.fillStyle = color('shade.ink'); c.beginPath(); c.ellipse(gx, gy + 5, d.w * size / 100 * 0.4, 14, 0, 0, 6.2832); c.fill(); c.globalAlpha = 1;
      d.draw(c, gx, gy, size, react ? 1 : 0, d.st[react ? 1 : 0], false);
      const lh = react ? 116 : 62, ly = y0 + th - lh - 12;
      c.fillStyle = color('shade.paper'); c.globalAlpha = 0.95; c.beginPath(); c.roundRect(x0 + 14, ly, tw - 28, lh, 22); c.fill(); c.globalAlpha = 1;
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color('shade.ink');
      c.font = `700 33px ${FONT}`; c.fillText(`${i + 1}  ${d.name}`, x0 + tw / 2, ly + 31);
      if (react){ c.font = `500 24px ${FONT}`; c.fillStyle = color('shade.inkSoft'); wrap(c, d.reaction, tw - 70).slice(0, 2).forEach((l, k) => c.fillText(l, x0 + tw / 2, ly + 66 + k * 28)); }
      c.restore();
      c.lineWidth = 3; c.strokeStyle = color('shade.line'); c.beginPath(); c.roundRect(x0, y0, tw, th, 30); c.stroke();
    });
  };

  /* ---- the real game's world behind: the real draw, with the dinosaurs standing in the real depth order as "wonders" with a `dino` field ---- */
  const PF = await import('/src/games/ptero-flight/painted.js');
  window.PF = PF;
  const WORLD_H = { longneck: 2.3, trikes: 1.55, napper: 1.5, roarer: 1.7, pteros: 1.1, duckbill: 2.0, roller: 1.1, runner: 1.5 };
  window.scene = ({ f = 0.35, alt = 2.6, head = 0, bank = 0, put, warm = 0, ox = 0, oz = 0 }) => {
    const c = window.cx, W = 1920, H = 1080, g = PF.default.create(1);
    g.t = f * PF.ROUND; g.x = ox; g.z = oz; g.head = head; g.alt = alt; g.bank = bank; g.pitch = 0; g.flap = 0.6; g.found = []; g.wonders = []; g.treats = []; g.puffs = [];
    const hc = Math.cos(head), hs = Math.sin(head);
    for (const q of put) g.wonders.push({ x: ox + q.rx * hc + q.rz * hs, z: oz - q.rx * hs + q.rz * hc, w: { emoji: 'dinosaur', size: 1, dino: q }, got: false, born: 0 });
    const orig = g._thing.bind(g);
    g._thing = function(c2, W2, H2, horizon, F, o){
      if (o.wonder && o.wonder.w.dino){
        const q = o.wonder.w.dino, d = D.DINOS.find(z => z.id === q.id), s = F / o.rz;
        const fade = Math.max(0, Math.min(1, (PF.FAR - o.rz) / 12)) * Math.max(0, Math.min(1, (o.rz - 1.6) / 2.4));
        const x = W2 / 2 + o.rx * s, y = q.air != null ? horizon + (this.alt - q.air) * s : horizon + this.alt * s;
        c2.save(); c2.globalAlpha = Math.max(0.25, fade) * (q.alpha ?? 1);
        d.draw(c2, x, y, (WORLD_H[q.id] * (q.k || 1) * s) / (d.h / 100), q.pose || 0, q.t ?? 1.2, !!q.flip);
        c2.restore(); return;
      }
      /* the old scenery dinosaur (the one green head) is what these replace: leave it out */
      if (!o.wonder && !o.treat && !o.puff && o.kind >= 0.93 && o.kind < 0.97) return;
      return orig(c2, W2, H2, horizon, F, o);
    };
    /* a quiet world: the scenery cells stay as the game has them; just ask it to draw */
    c.clearRect(0, 0, W, H); g.draw(c, W, H);
    if (warm){
      /* a mock-up of 0104's warm sunset (the real one is the game's own change, step 1): a rose and orange sky, a gentle peach wash over the land, a low sun */
      const hz = 362;
      c.save();
      const sk = c.createLinearGradient(0, 0, 0, hz); sk.addColorStop(0, '#d9709a'); sk.addColorStop(0.55, '#ff9a6e'); sk.addColorStop(1, '#ffd08a');
      c.globalCompositeOperation = 'soft-light'; c.globalAlpha = 1; c.fillStyle = sk; c.fillRect(0, 0, W, hz);
      c.globalCompositeOperation = 'overlay'; c.globalAlpha = 0.45 * warm; c.fillStyle = sk; c.fillRect(0, 0, W, hz);
      c.globalCompositeOperation = 'multiply'; c.globalAlpha = 0.28 * warm; c.fillStyle = '#ffd0a0'; c.fillRect(0, hz, W, H - hz);
      c.globalCompositeOperation = 'soft-light'; c.globalAlpha = 0.5 * warm; c.fillStyle = '#ff8a50'; c.fillRect(0, hz, W, H - hz);
      c.globalCompositeOperation = 'screen'; c.globalAlpha = 1;
      const az = -0.9 + 1.8 * f, sx0 = W / 2 + (az - head) * W * 0.6, sy0 = H * 0.36 - H * (0.28 - Math.abs(f - 0.45) * 0.3), sx = W / 2 + 1.18 * (sx0 - W / 2), sy = H / 2 + 1.18 * (sy0 - H / 2), sg = c.createRadialGradient(sx, sy, 20, sx, sy, 620);
      sg.addColorStop(0, alpha('earth.peach', 0.8 * warm)); sg.addColorStop(0.35, alpha('earth.peach', 0.28 * warm)); sg.addColorStop(1, alpha('earth.peach', 0));
      c.fillStyle = sg; c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = 'source-over'; c.fillStyle = color('sky.sun'); c.globalAlpha = 0.95 * warm; c.beginPath(); c.arc(sx, sy, 62, 0, 6.2832); c.fill();
      c.restore();
    }
  };
  window.small = () => { const s = document.createElement('canvas'); s.width = 480; s.height = 270; const c = s.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(window.cv, 0, 0, 480, 270); return s.toDataURL('image/png'); };

  /* ---- what drawing each costs (milliseconds per drawing, headless software canvas) ---- */
  window.cost = () => {
    const t0 = document.createElement('canvas'); t0.width = 700; t0.height = 700; const c = t0.getContext('2d'); const out = {};
    for (const d of D.DINOS){
      const r = {};
      for (const [k, pose] of [['calm', 0], ['reaction', 1]]){
        for (let i = 0; i < 20; i++){ c.clearRect(0, 0, 700, 700); d.draw(c, 350, 600, 200, pose, i * 0.1); }
        const runs = []; for (let rr = 0; rr < 7; rr++){ const t1 = performance.now(), N = 100; for (let i = 0; i < N; i++){ c.clearRect(0, 0, 700, 700); d.draw(c, 350, 600, 200, pose, i * 0.037); } runs.push((performance.now() - t1) / N); }
        runs.sort((a, b) => a - b); r[k] = +runs[3].toFixed(3);
        const s = document.createElement('canvas'); s.width = 400; s.height = 400; const sc = s.getContext('2d'); d.draw(sc, 200, 380, 130, pose, 0.5);
        const t2 = performance.now(), M = 600; for (let i = 0; i < M; i++){ c.drawImage(s, 100, 100); } r[k + 'Baked'] = +((performance.now() - t2) / M).toFixed(4);
      }
      out[d.id] = r;
    }
    return out;
  };
});

const save = async (name, small) => {
  const url = await page.evaluate(() => window.cv.toDataURL('image/jpeg', 0.92));
  writeFileSync(join(OUT, name), Buffer.from(url.split(',')[1], 'base64'));
  if (small){ const s = await page.evaluate(() => window.small()); writeFileSync(join(SMALL, 'small-' + name.replace('.jpg', '.png')), Buffer.from(s.split(',')[1], 'base64')); }
};
const only = process.argv.slice(2).filter(a => !a.startsWith('--'));
const want = (n) => !only.length || only.includes(n);
const sm = !!SMALL;

if (want('d1')){ await page.evaluate(() => window.sheet(false)); await save('d1-lineup.jpg', sm); }
if (want('d2')){ await page.evaluate(() => window.sheet(true)); await save('d2-reactions.jpg', sm); }
const SCENES = await import('./pterry-dinos-scenes.mjs');
/* --solo id[,id]: each of those dinosaurs big, calm and reaction side by side, into PD_SMALL (for looking closely) */
if (process.argv.includes('--solo')){
  for (const id of only){
    const url = await page.evaluate((id) => {
      const c = window.cx, d = window.D.DINOS.find(z => z.id === id); c.fillStyle = window.color('sky.horizon'); c.fillRect(0, 0, 1920, 1080);
      c.fillStyle = window.color('meadow.lawn'); c.fillRect(0, 760, 1920, 320);
      const size = Math.min(800 * 100 / d.w, 560 * 100 / d.hr);
      d.draw(c, 480 - d.cx * size / 100, d.air ? 540 : 800, size, 0, d.st[0]); d.draw(c, 1440 - d.cx * size / 100, d.air ? 540 : 800, size, 1, d.st[1]);
      return window.cv.toDataURL('image/png');
    }, id);
    writeFileSync(join(SMALL || OUT, 'solo-' + id + '.png'), Buffer.from(url.split(',')[1], 'base64'));
  }
  await b.close(); server.close(); process.exit(0);
}
/* --scan d3: the same scene over eight stretches of the world (the scenery is the game's own, by where you are), as one contact sheet in PD_SMALL, to pick the prettiest */
if (process.argv.includes('--scan')){
  const name = Object.keys(SCENES.default).find(k => k.startsWith(only[0])), spec = SCENES.default[name];
  const url = await page.evaluate(({ spec }) => {
    const m = document.createElement('canvas'); m.width = 1920; m.height = 1080; const mc = m.getContext('2d');
    for (let i = 0; i < 8; i++){ window.scene({ ...spec, ox: (i % 4) * 37 + i * 5, oz: 11 + ((i / 4) | 0) * 53 + i * 3 }); mc.drawImage(window.cv, (i % 4) * 480, ((i / 4) | 0) * 270, 480, 270); mc.fillStyle = '#000'; mc.font = '20px sans-serif'; mc.fillText(String(i), (i % 4) * 480 + 8, ((i / 4) | 0) * 270 + 22); }
    return m.toDataURL('image/png');
  }, { spec });
  writeFileSync(join(SMALL || OUT, 'scan-' + name + '.png'), Buffer.from(url.split(',')[1], 'base64'));
  await b.close(); server.close(); process.exit(0);
}
for (const [name, spec] of Object.entries(SCENES.default)){
  if (!want(name.slice(0, 2))) continue;
  await page.evaluate((s) => window.scene(s), spec); await save(name + '.jpg', sm);
}
if (want('cost')){ const cost = await page.evaluate(() => window.cost()); writeFileSync(join(OUT, 'cost.json'), JSON.stringify(cost, null, 1)); console.log(JSON.stringify(cost)); }
await b.close(); server.close();
if (errs.length){ console.log('ERRORS', errs.slice(0, 5)); process.exitCode = 1; }
