/* A player's eye on a whole round: the game is played by pretend children from its entrance to past its end, and the computer watches every
   1/30 s for what people call "weird": a thing that jumps, pops in or out, or changes size from one picture to the next.
     cd app && node tools/eye.mjs <id> <folder> [--who 1a|2c|4c] [--fps 4] [--size 960x540] [--app <another checkout's app>] [--watch]
   Writes <folder>/<who>-film.mp4 (fps pictures a second), <who>-sheet01.jpg... (one picture a second, 20 to a sheet, the second written on each),
   <who>-flags.json, and <who>-close.jpg: one row for each flag, eight pictures 1/30 s apart, cropped round the thing. --watch: the flags only.
   --look 3.5,12,40: only big stills (1600x900) at these seconds, <who>-look-3.5.jpg..., to see how a thing is held, worn and turned.
   With one player the camera loses them from 20 to 26 s into the round, as a real one does.
   A flag is a question, not a fault (a popped balloon is meant to go): look at its row. What it can't see (taste, meaning, how a thing is held) is docs/before-the-owner-sees-it.md's.
   It needs nothing in the game: 2D pieces are seen as they are drawn (drawImage, and paper() for a Cubo), 3D ones in the scene. --app works on old builds. */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createServer } from 'vite';
import { launch } from './draw-common.mjs';

const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const [id, OUT] = argv, WHO = opt('who', '4c'), FPS = +opt('fps', 4), LOOK = opt('look', ''), [W, H] = opt('size', LOOK ? '1600x900' : '960x540').split('x').map(Number), root = path.resolve(opt('app', '.')), ROWS = 14;
fs.mkdirSync(OUT, { recursive: true });
const out = (n) => path.join(OUT, `${WHO}-${n}`);

/* ------------------------------------------------------------------------------------------------ in the page */
const PAGE = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:Outfit;font-weight:400;src:url(/src/fonts/outfit-Regular.woff2)}@font-face{font-family:Outfit;font-weight:700 900;src:url(/src/fonts/outfit-Bold.woff2)}body{margin:0}</style>
<canvas id="c" width="${W}" height="${H}"></canvas>
<script>{ let s = 7; Math.random = () => (s = s * 16807 % 2147483647) / 2147483647; } (${inPage})(); ${judge}</script>
<script type="module">
import { makeWorld, Feeder, resetPose, BRAINS } from '/tools/playtest/rig.mjs';
import { pose, sizeOf, seated, CLOSE, WATCH_AFTER, headOf } from '/src/tracking/pose.js';
import { sandbox, fakePlayers } from '/src/toolbox/trailer.js';
import { drawShellHud, PLAYER_COLORS, crew, installPaperCut } from '/kit/index.js';
import { byId, loadGame } from '/src/games/index.js';
const E = window.__eye, DT = 1 / 30, cv = document.getElementById('c'), c = cv.getContext('2d'), W = ${W}, H = ${H}, who = '${WHO}';
import { drawLog } from '/src/toolbox/draw-log.js';
installPaperCut(); drawLog.on = true; drawLog.piece = E.piece;
const game = await loadGame(byId('${id}')), n = +who[0], g = game.create(n, 3), timed = !game.endless && !game.finishLine, enter = g.startStep && game.entrance || 0; let t = 0, over = 0;
const fake = Object.assign(Object.create(pose), { players: fakePlayers(), mouse: { active: false, x: 0.5, y: 0.5, clicks: 0 }, admit: null, door: null });
resetPose(fake);
const world = makeWorld(who, 1), feeder = new Feeder(fake, { sizeOf, seated, CLOSE, WATCH_AFTER, headOf }, { assist: true, tamper: (dets, at) => { if (n === 1 && t - enter > 20 && t - enter < 26) dets.length = 0; return dets; } }), ctx = { inst: g, world, game }, brain = BRAINS[game.id] || null;
for (let i = 0; i < 40; i++){ world.step(DT, null, null); feeder.step(world, DT); }
await document.fonts.load('700 20px Outfit'); await new Promise(r => setTimeout(r, 3000));

window.__secs = () => t; window.__done = () => over > 3.5 || t > ${opt('secs', '200')};
window.__to = (to, see, pixels) => {
  E.blind = !pixels;
  while (t < to - 1e-6 && !window.__done()){
    t += DT; E.now = t * 1000;
    sandbox(fake, () => {
      if (t < enter){ g.entering = t; g.startStep(DT, W, H); }
      else if (g.over || timed && t - enter > game.secs){ if (!over && !g.over) g.finish?.(W, H); over += DT; g.entering = null; g.holdStep?.(DT, W, H); }
      else { g.entering = null; world.step(DT, brain, ctx); feeder.step(world, DT); g.step(DT, W, H); }
    });
    if (see){ E.begin(); draw(); E.end(t); }
  }
  if (!pixels) return null;
  draw(); hud(); c.save(); c.fillStyle = '#000a'; c.fillRect(W - 92, H - 30, 92, 30); c.fillStyle = '#fff'; c.font = '700 20px Outfit'; c.textAlign = 'right'; c.fillText(t.toFixed(2) + ' s', W - 8, H - 9); c.restore();
  return cv.toDataURL('image/jpeg', 0.88);
};
const draw = () => sandbox(fake, () => g.draw(c, W, H));
const hud = () => { if (t >= enter) try { drawShellHud(c, W, H, g.hud(), { players: [0, 1, 2, 3].slice(0, n), colors: PLAYER_COLORS, lookOf: (i) => crew.lookOf(i), present: () => true, now: 9000 + t * 1000, clock: { left: Math.max(0, game.secs - t + enter), total: game.secs } }); } catch { /* (an older HUD) */ } };
window.__ready = true;
</script>`;

/* the watcher: what was drawn in each step, matched with the step before */
function inPage(){
  const E = window.__eye = { now: 0, flags: [], frames: [], sizes: {}, blind: false }, IN = 0.03;
  const real = performance.now.bind(performance), t0 = real(); 
  performance.now = () => E.now ? 5000 + E.now : real() - t0;
  let seen = [], on = false, inCubo = 0; const cams = new Map();
  const flag = (t, rule, what, x, y, h, by) => { const f = E.flags.find(f => f.rule === rule && f.what === what); if (f){ f.n++; if (f.at.length < 6) f.at.push(+t.toFixed(2)); } else E.flags.push({ rule, what, n: 1, at: [+t.toFixed(2)], x, y, h, by }); };
  /* 2D: every painted piece (the draw log's), and every Cubo, on the screen's own canvas */
  const see = (c, id, x0, y0, x1, y1, size, al = 1) => {
    const m = c.getTransform(), W = c.canvas.width, H = c.canvas.height, pts = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => [(m.a * x + m.c * y + m.e) / W, (m.b * x + m.d * y + m.f) / H]), xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), r = (v) => Math.round(v * 1e4) / 1e4, a = al * c.globalAlpha;
    if (a > 0.05 && size * Math.hypot(m.b, m.d) > H * 0.012) seen.push([id, r((Math.min(...xs) + Math.max(...xs)) / 2), r((Math.min(...ys) + Math.max(...ys)) / 2), r(size * Math.hypot(m.b, m.d) / H), r(Math.max(...xs) - Math.min(...xs)), r(a)]);
  };
  const P = CanvasRenderingContext2D.prototype, stamp = P.drawImage;      /* (and every other stamp, all called 'sprite') */
  P.drawImage = function(im, ...a){
    if (on && !inCubo && this.canvas.id === 'c'){ const [x, y, w = im.width, h = im.height] = a.length > 4 ? a.slice(4) : a; see(this, 'sprite', x, y, x + w, y + h, h); }
    return stamp.call(this, im, ...a);
  };
  E.piece = (c, id, x, y, w, h, o = {}) => { if (on && !inCubo && c.canvas.id === 'c'){ const sx = Math.abs(o.sx || 1) / 2, sy = Math.abs(o.sy || 1) / 2; see(c, String(id), x - w * sx, y - h * sy, x + w * sx, y + h * sy, h * sy * 2, o.alpha ?? 1); } };
  E.cubo = (c, box, S, fn) => { if (!on || inCubo || c.canvas.id !== 'c') return fn(); see(c, 'Cubo', box[0], box[1], box[0] + box[2], box[1] + box[3], S); inCubo++; try { return fn(); } finally { inCubo--; } };
  /* 3D: every scene's things, as the screen's camera sees them */
  window.__THREE_DEVTOOLS__ = Object.assign(new EventTarget(), {});
  let shots = [];
  __THREE_DEVTOOLS__.addEventListener('observe', ({ detail: r }) => { if (!r.isWebGLRenderer) return;
    const render = r.render.bind(r);
    r.render = (s, cam) => { if (on && cam.isPerspectiveCamera) shots.push([s, cam]); if (!E.blind) return render(s, cam); s.updateMatrixWorld(); if (!cam.parent) cam.updateMatrixWorld(); };
    if (r.compile) r.compileAsync = async () => {}; });
  const label = (o) => { const p = []; for (let q = o; q && q.parent; q = q.parent) p.unshift(q.name || (q.userData && q.userData.kind) || q.type + '#' + q.parent.children.indexOf(q)); return p.slice(-4).join('/'); };
  const radius = (o) => { let r = 0; const e = o.matrixWorld.elements;      /* how far its pieces reach from its own middle (world) */
    o.traverseVisible(m => { const g = m.geometry; if (!g || m.isInstancedMesh) return; if (!g.boundingSphere) g.computeBoundingSphere(); const b = g.boundingSphere; if (!b || !(b.radius < 1e4)) return; const q = m.matrixWorld.elements, k = Math.hypot(q[0], q[1], q[2]), cx = b.center.x, cy = b.center.y, cz = b.center.z;
      r = Math.max(r, Math.hypot(q[0] * cx + q[4] * cy + q[8] * cz + q[12] - e[12], q[1] * cx + q[5] * cy + q[9] * cz + q[13] - e[13], q[2] * cx + q[6] * cy + q[10] * cz + q[14] - e[14]) + b.radius * k); }); return r; };
  const clear = (o) => { let a = 0; o.traverseVisible(m => { if (m.material) for (const k of [].concat(m.material)) if (k.visible !== false && k.colorWrite !== false) a = Math.max(a, k.transparent ? k.opacity : 1); }); return a; };
  const project = (cam, e) => { const v = cam.matrixWorldInverse.elements, p = cam.projectionMatrix.elements, f = (i) => v[i] * e[0] + v[i + 4] * e[1] + v[i + 8] * e[2] + v[i + 12]; const z = -f(2); return { x: (f(0) * p[0] / z + 1) / 2, y: (1 - f(1) * p[5] / z) / 2, z, k: p[5] / z }; };
  function look3(t, s, cam){
    cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    const key = s.uuid + cam.uuid, was = cams.get(key), ce = cam.matrixWorld.elements, now = new Map(); cams.set(key, { at: now, cam: ce.slice() });
    const cut = was && Math.hypot(ce[12] - was.cam[12], ce[13] - was.cam[13], ce[14] - was.cam[14]) + Math.hypot(ce[8] - was.cam[8], ce[9] - was.cam[9], ce[10] - was.cam[10]) * 8;
    if (was && cut > 3 * (was.move || 0.3) + 0.6) flag(t, 'camera cut', 'the camera', 0.5, 0.5, 1);
    if (was) cams.get(key).move = cut;
    const visit = (o, quiet) => {
      if (o.isLight || o.isCamera || o.isBone) return;
      const vis = o.visible, e = o.matrixWorld.elements, me = { vis, e: [e[12], e[13], e[14]], s: Math.hypot(e[4], e[5], e[6]) }, b = was && was.at.get(o.id); now.set(o.id, me);
      if (b && !quiet && (vis || b.vis)){
        const p = project(cam, me.e), q = project(cam, b.e), d = Math.hypot((p.x - q.x) * 1.78, p.y - q.y), step = Math.hypot(me.e[0] - b.e[0], me.e[1] - b.e[1], me.e[2] - b.e[2]); me.d = d;
        const shown = (k) => k.z > 0 && k.x > -0.02 && k.x < 1.02 && k.y > -0.05 && k.y < 1.05, hit = (rule, extra = '') => { flag(t, rule, label(o) + extra, p.x, p.y, 2 * (me.r || 0) * p.k / 2); quiet = true; };
        if (vis !== b.vis){ if (vis ? me.s > 0.02 : b.s > 0.02){ const was2 = o.visible; o.visible = true; me.r = radius(o); const a = clear(o); o.visible = was2; const w = vis ? p : q; if (me.r * w.k > IN && a > 0.3 && shown(w)) hit(vis ? 'pops in' : 'pops out'); } }
        else if (vis && shown(p) && shown(q)){
          const ratio = me.s / (b.s || 1e-6);
          if ((ratio > 1.3 || ratio < 0.77) && Math.max(me.s, b.s) > 0.05){ me.r = radius(o); if (me.r * p.k * Math.max(1, 1 / ratio) > IN && clear(o) > 0.3) hit('size jumps'); }
          else if (d > 0.07 && d > 4 * (b.d || 0) + 0.03 && step > 0.05){ me.r = radius(o); if (me.r * p.k > IN * 0.6 && clear(o) > 0.3) hit('jumps'); }
        }
      } else if (!b && was && vis && !quiet && me.s > 0.02){ const p = project(cam, me.e); me.r = radius(o); if (p.z > 0 && p.x > 0 && p.x < 1 && p.y > 0 && p.y < 1 && me.r * p.k > IN && clear(o) > 0.3){ flag(t, 'pops in', label(o) + ' (new)', p.x, p.y, me.r * p.k); quiet = true; } }
      if (!vis){ return; }
      for (const k of o.children) visit(k, quiet);
      if (/cubo|kid|player/i.test(o.name)) { const z = E.sizes[o.name] ||= [9e9, 0]; z[0] = Math.min(z[0], me.s); z[1] = Math.max(z[1], me.s); }
    };
    /* (a part's own wheel of ids: what sits in a hidden group is forgotten until it shows again, its group answers for it) */
    for (const k of s.children) visit(k, cut > 1.5);
  }
  E.begin = () => { on = true; seen = []; shots = []; };
  E.end = (t) => {
    on = false;
    for (const [s, cam] of shots) look3(t, s, cam);
    E.frames.push(seen);
  };
}

/* ------------------------------------------------------------------------------------------------ 2D: each piece followed from picture to picture */
function judge(frames, flags, sizes){
  const done = [], far = (p, q) => Math.hypot((p[1] - q[1]) * 1.78, p[2] - q[2]); let live = [];
  frames.forEach((seen, f) => {
    const pairs = [], used = new Set(); for (const tr of live){ const l = tr.at.at(-1), b = tr.at.at(-2) || l, go = [0, 2 * l[1] - b[1], 2 * l[2] - b[2]]; tr.hit = false; seen.forEach((p, i) => { if (p[0] === tr.id){ const d = Math.min(far(p, go), far(p, l)); if (d < 0.04 + p[3] * 0.3) pairs.push([d + Math.abs(p[3] - l[3]), tr, i]); } }); }
    pairs.sort((a, b) => a[0] - b[0]); for (const [, tr, i] of pairs) if (!tr.hit && !used.has(i)){ tr.hit = true; used.add(i); tr.at.push(seen[i]); }
    done.push(...live.filter(tr => !tr.hit)); live = live.filter(tr => tr.hit); seen.forEach((p, i) => { if (!used.has(i)) live.push({ id: p[0], from: f, at: [p] }); });
  });
  const all = [...done, ...live].filter(tr => tr.at.length > 5), ends = new Map(), last = frames.length - 1, inside = (p) => (p[0] !== 'sprite' || p[3] > 0.1) && p[1] > 0.03 && p[1] < 0.97 && p[2] > 0.03 && p[2] < 0.97 && p[3] > 0.03 && p[3] < 0.85;
  const add = (f, rule, what, p) => { const at = +((f + 1) / 30).toFixed(2), o = flags.find(x => x.rule === rule && x.what === what); if (o){ o.n++; if (o.at.length < 6) o.at.push(at); } else flags.push({ rule, what, n: 1, at: [at], x: p[1], y: p[2], h: p[3] }); };
  all.sort((a, b) => (a.id === 'sprite') - (b.id === 'sprite'));
  for (const tr of all){ const e = tr.from + tr.at.length; (ends.get(e) || ends.set(e, []).get(e)).push(tr); }
  for (const tr of all){
    const a = tr.at, p = a[0], later = a[Math.min(8, a.length - 1)];
    for (let i = 1; i < a.length; i++){ const r = a[i][3] / a[i - 1][3]; if ((r > 1.2 || r < 0.83) && Math.max(a[i][3], a[i - 1][3]) > (tr.id === 'sprite' ? 0.1 : 0.04)) add(tr.from + i, 'size jumps', tr.id, a[i]); if (tr.id === 'Cubo'){ const z = sizes.Cubo ||= [9, 0]; z[0] = Math.min(z[0], a[i][3]); z[1] = Math.max(z[1], a[i][3]); } }
    if (tr.from > 1 && inside(p) && p[5] > 0.5 && p[3] > later[3] * 0.7){ const same = (ends.get(tr.from) || []).find(o => o.id === tr.id && !o.moved && inside(o.at.at(-1)) && Math.abs(o.at.at(-1)[3] / p[3] - 1) < 0.25); if (same){ same.moved = true; add(tr.from, 'jumps', tr.id, p); } else add(tr.from, 'pops in', tr.id, p); }
  }
  for (const tr of all){ const q = tr.at.at(-1), e = tr.from + tr.at.length, was = tr.at.at(-7) || tr.at[0]; if (!tr.moved && e <= last && inside(q) && q[5] > 0.5 && q[3] > was[3] * 0.7) add(e, 'pops out', tr.id, q); }
}

/* ------------------------------------------------------------------------------------------------ the run */
const eye = { name: 'eye', enforce: 'pre',
  transform(code, f){ if (f.includes('toolbox/avatar-art.js')) return code.replace(/export function paper\(c, box, S,([^{]*)\{/, (m, a) => `export function paper(c, box, S, ...a){ return globalThis.__eye?.cubo ? globalThis.__eye.cubo(c, box, S, () => paper0(c, box, S, ...a)) : paper0(c, box, S, ...a); }\nfunction paper0(c, box, S,${a}{`); },
  configureServer(s){ s.middlewares.use((q, r, next) => q.url.startsWith('/eye') ? (r.setHeader('content-type', 'text/html'), r.end(PAGE)) : next()); } };
const vite = await createServer({ root, configFile: path.join(root, 'vite.config.js'), logLevel: 'error', plugins: [eye], cacheDir: path.join(root, '.vite-eye'), server: { port: 0, host: '127.0.0.1', watch: null, hmr: false }, optimizeDeps: { entries: [], include: ['three', 'cannon-es', '@mediapipe/tasks-vision'] } });
await vite.listen();
const url = `http://127.0.0.1:${vite.httpServer.address().port}/eye`, b = await launch(), errors = [];
const open = async () => { const p = await b.newPage(); p.on('pageerror', e => errors.push(String(e).slice(0, 300))); p.on('console', m => m.type() === 'error' && errors.push(m.text().slice(0, 200))); await p.goto(url); try { await p.waitForFunction(() => window.__ready, null, { timeout: 45000 }); } catch { console.error(`${id} never started:`, [...new Set(errors)].join('\n')); process.exit(1); } return p; };
if (LOOK){ const p = await open(); for (const t of LOOK.split(',').map(Number).sort((a, z) => a - z)) fs.writeFileSync(out(`look-${t}.jpg`), Buffer.from((await p.evaluate((t) => window.__to(t, false, true), t)).split(',')[1], 'base64')); process.exit(0); }
const p = await open(), started = Date.now();
while (!(await p.evaluate(() => { const end = Date.now() + 2000; while (Date.now() < end && !window.__done()) window.__to(window.__secs() + 1 / 30, true, false); return window.__done(); }))) if (Date.now() - started > 900000) break;
const { flags, sizes, secs } = await p.evaluate(() => { const E = window.__eye; judge(E.frames, E.flags, E.sizes); return { flags: E.flags, sizes: E.sizes, secs: window.__secs() }; }); await p.close();
const order = ['camera cut', 'size jumps', 'jumps', 'pops out', 'pops in']; flags.sort((a, z) => order.indexOf(a.rule) - order.indexOf(z.rule) || z.h - a.h);
fs.writeFileSync(out('flags.json'), JSON.stringify({ id, who: WHO, secs, errors: [...new Set(errors)], cuboSize: sizes, flags }, null, 1));
console.log(`${id} ${WHO}: ${secs.toFixed(0)} s, ${flags.length} flags, ${new Set(errors).size} errors (${((Date.now() - started) / 1000).toFixed(0)} s)`); for (const e of new Set(errors)) console.log('  ERROR', e);
for (const f of flags.slice(0, 40)) console.log(`  ${f.rule.padEnd(11)} ${f.what}  x${f.n}  at ${f.at.slice(0, 4).join(', ')} s`);
if (!argv.includes('--watch')){
  const dir = fs.mkdtempSync(path.join(OUT, '.f-')), q = await open(), rows = [...flags].sort((a, z) => (a.n > 40) - (z.n > 40)).slice(0, ROWS), want = new Map();
  for (let t = 1 / FPS; t <= secs; t += 1 / FPS) want.set(Math.round(t * 30), true);
  rows.forEach(f => { for (let k = -4; k < 4; k++) want.set(Math.max(1, Math.round(f.at[0] * 30) + k), true); });
  for (const k of [...want.keys()].sort((a, z) => a - z)){ const d = await q.evaluate((t) => window.__to(t, false, true), k / 30); fs.writeFileSync(path.join(dir, `f${String(k).padStart(5, '0')}.jpg`), Buffer.from(d.split(',')[1], 'base64')); }
  const film = []; for (let t = 1 / FPS; t <= secs; t += 1 / FPS) film.push(path.join(dir, `f${String(Math.round(t * 30)).padStart(5, '0')}.jpg`));
  const list = (n, files) => { const f = path.join(dir, n); fs.writeFileSync(f, files.map(x => `file '${path.resolve(x)}'\nduration ${1 / FPS}`).join('\n')); return f; }, ff = (...a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a]);
  ff('-f', 'concat', '-safe', '0', '-i', list('film.txt', film), '-r', String(FPS), '-pix_fmt', 'yuv420p', '-crf', '20', out('film.mp4'));
  ff('-f', 'concat', '-safe', '0', '-r', '1', '-i', list('sheet.txt', film.filter((_, i) => i % FPS === FPS - 1)), '-vf', 'scale=480:-2,tile=4x5:padding=4', '-q:v', '4', out('sheet%02d.jpg'));
  rows.forEach((f, r) => { const h = Math.min(H, Math.max(H * 0.3, f.h * H * 2.4)) & ~1, w = Math.min(W, h) & ~1, x = Math.round(Math.max(0, Math.min(W - w, f.x * W - w / 2))), y = Math.round(Math.max(0, Math.min(H - h, f.y * H - h / 2)));
    [...Array(8)].forEach((_, k) => ff('-i', path.join(dir, `f${String(Math.max(1, Math.round(f.at[0] * 30) + k - 4)).padStart(5, '0')}.jpg`), '-vf', `crop=${w}:${h}:${x}:${y},scale=200:200:force_original_aspect_ratio=decrease,pad=204:204`, path.join(dir, `r${String(r * 8 + k).padStart(4, '0')}.png`))); });
  if (rows.length) ff('-i', path.join(dir, 'r%04d.png'), '-vf', `tile=8x${rows.length}`, '-frames:v', '1', '-q:v', '4', out('close.jpg'));
  fs.rmSync(dir, { recursive: true });
}
await b.close(); await vite.close(); process.exit(0);
