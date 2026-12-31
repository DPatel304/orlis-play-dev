/* Home's clips (the owner, 2026-12-30: "Bring the highlighted tile to life"): each game playing itself for a few seconds, silent, in src/art/clips/<id>.webm, shown in its tile once it has
   been lit for a moment (ui/menu/tile-clip.js). Run it after changing how a game looks:
     node tools/cover-clips.mjs [id ...]       film these games again (none named: all of them)
   Starts vite on port 6197 itself and stops it afterwards. Needs ffmpeg. */
import { spawn, execFileSync } from 'node:child_process';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, mkdtempSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { launch } from './draw-common.mjs';

const app = resolve(dirname(fileURLToPath(import.meta.url)), '..'), OUT = resolve(app, 'src/art/clips'), PORT = 6197, AT_ONCE = 5, FPS = 15, SECS = 4, SIDE = 400;
/* where the camera looks (x, y, size: tools/cover-clips.html), how many play and how many seconds later it starts, where it is not two children, the middle of the screen, at the game's good moment */
const KART = { x: 0.25, y: 0.55, size: 0.88, skip: 7 };
const FILM = { 'turbo-cubo': KART, 'turbo-cubo-painted': KART, 'robot-rope': { y: 0.7, size: 0.7 }, 'telephone-dance': { x: 0.27, skip: 0.7 },
  'big-swing': { y: 0.65, size: 0.7, skip: 3.5 }, 'paint-plane': { x: 0.6, y: 0.7, size: 0.8, skip: 6 }, 'apple-catch': { y: 0.65, size: 0.75 }, 'ice-hop': { y: 0.65, size: 0.7 }, 'puff-up': { x: 0.42, y: 0.6, size: 0.8 },
  'garden-grow': { x: 0.62, y: 0.45, size: 0.8, skip: 8 }, 'sandcastle-guard': { x: 0.4, y: 0.75, size: 0.65, players: 4 }, 'tumble-town': { skip: 9 }, 'white-water': { y: 0.7, size: 0.65 }, 'ninja-course': { x: 0.42, y: 0.6, size: 0.6 }, 'move-train': { x: 0.45, y: 0.6, size: 0.75 }, 'tiny-dash': { y: 0.7, size: 0.75 }, 'stack-it-high': { y: 0.75, size: 0.75 } };
const made = new Map();      /* (saved only when all are filmed: vite reloads the pages when a clip changes) */
const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: app, stdio: 'ignore', detached: true });
const page = async (b) => { const p = await b.newPage(); p.on('pageerror', e => console.log('  page error', e.message.slice(0, 160))); await p.goto(`http://127.0.0.1:${PORT}/tools/cover-clips.html`); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 }); return p; };
async function film(b, id){
  const p = await page(b), look = FILM[id] || {}, dir = mkdtempSync(join(tmpdir(), 'clip-'));
  try {
    if (!await p.evaluate((a) => window.__open(...a), [id, look])) return console.log(`${id}: does not play itself, no clip`);
    for (let n = 0; n < FPS * SECS; n++) writeFileSync(join(dir, `${String(n).padStart(3, '0')}.jpg`), Buffer.from((await p.evaluate((a) => window.__next(...a), [FPS, SIDE, look])).split(',')[1], 'base64'));
    const out = join(dir, 'clip.webm');
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', join(dir, '%03d.jpg'), '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '44', '-deadline', 'good', '-cpu-used', '1', '-row-mt', '1', '-g', '999', '-pix_fmt', 'yuv420p', '-an', out]);
    made.set(id, readFileSync(out)); console.log(`${id}: ${Math.round(made.get(id).length / 1024)} KB`);
  } catch (e){ console.log(`${id}: ${e.message.slice(0, 200)}`); process.exitCode = 1; } finally { rmSync(dir, { recursive: true, force: true }); await p.close(); }
}
try {
  for (let i = 0; ; i++){ try { if ((await fetch(`http://127.0.0.1:${PORT}/`)).ok) break; } catch { /* (not up yet) */ } if (i > 60) throw new Error('vite did not start'); await new Promise(r => setTimeout(r, 500)); }
  mkdirSync(OUT, { recursive: true });
  const b = await launch(process.env.CHROME), first = await page(b), ids = process.argv.length > 2 ? process.argv.slice(2) : await first.evaluate(() => window.__ids); await first.close();
  await Promise.all(Array.from({ length: AT_ONCE }, async () => { while (ids.length) await film(b, ids.shift()); }));
  await b.close();
  for (const [id, clip] of made) writeFileSync(resolve(OUT, id + '.webm'), clip);
} finally { try { process.kill(-vite.pid); } catch { vite.kill(); } }
