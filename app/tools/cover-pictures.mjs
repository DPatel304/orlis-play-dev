/* The covers' pictures (the owner, 2026-12-18: "I want the tile to represent the game, but as light and quick as possible"): every game's own `cover(c, W, H)`
   drawn once, with the painted art, into its folder: src/games/<id>/cover.webp the tile's square close-up (576 px, 0174), cover-big.webp the big spot's close-up (the games that
   can have it, season-games.js BIG_GAMES) and cover-wide.webp the whole scene (960 x 540). Home then shows a picture and loads none of the games' code to start.
     node tools/cover-pictures.mjs [id ...]            draw them again (all of them, or these games'), after changing a cover or art it draws
     node tools/cover-pictures.mjs --check [id ...]    draw them and fail if any differs from the saved one (or one is missing)
   Starts vite on port 6198 itself and stops it afterwards. */
import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { globSync, mkdirSync, readFileSync, writeFileSync, unlinkSync, existsSync } from 'node:fs';
import { launch } from './draw-common.mjs';

const app = resolve(dirname(fileURLToPath(import.meta.url)), '..'), GAMES = resolve(app, 'src/games'), ONLY = process.argv.slice(2).filter(a => a !== '--check');
const CHECK = process.argv.includes('--check'), PORT = 6198, TOLERANCE = 2;     /* (mean difference per channel, of 255: another machine's canvas may round a little differently) */
const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: app, stdio: 'ignore', detached: true });
let failed = [];
try {
  for (let i = 0; ; i++){
    try { if ((await fetch(`http://127.0.0.1:${PORT}/`)).ok) break; } catch {}
    if (i > 60) throw new Error('vite did not start');
    await new Promise(r => setTimeout(r, 500));
  }
  const b = await launch(process.env.CHROME), p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto(`http://127.0.0.1:${PORT}/tools/cover-pictures.html`);
  await p.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
  const missing = await p.evaluate(() => window.__missing);
  if (missing.length) throw new Error('painted pictures that did not load: ' + missing.join(', '));
  const ids = (await p.evaluate(() => window.__ids)).filter(id => !ONLY.length || ONLY.includes(id)), made = new Set();
  for (const id of ids){
    const pics = await p.evaluate((i) => window.__draw(i), id);
    for (const [name, url] of Object.entries(pics)){
      const file = `${id}/${name}`, path = resolve(GAMES, file); made.add(file);
      if (CHECK){
        const old = existsSync(path) ? 'data:image/webp;base64,' + readFileSync(path).toString('base64') : null;
        const d = old ? await p.evaluate(([u, v]) => window.__diff(u, v), [url, old]) : 255;
        if (d > TOLERANCE) failed.push(`${file} (${old ? 'differs by ' + d.toFixed(1) : 'missing'})`);
      } else { mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, Buffer.from(url.split(',')[1], 'base64')); }
    }
  }
  const stale = ONLY.length ? [] : globSync('*/cover*.webp', { cwd: GAMES }).map(f => f.replaceAll('\\', '/')).filter(f => !made.has(f));
  if (CHECK) failed.push(...stale.map(f => f + ' (no game draws it)')); else stale.forEach(f => unlinkSync(resolve(GAMES, f)));
  await b.close();
  if (errs.length) throw new Error('page errors: ' + errs.join(' | '));
  console.log(CHECK ? (failed.length ? 'Cover pictures out of date (run node tools/cover-pictures.mjs and commit them):\n  ' + failed.join('\n  ') : 'cover pictures up to date') : `${made.size} cover pictures in src/games/`);
} finally { try { process.kill(-vite.pid); } catch { vite.kill(); } }
if (failed.length) process.exit(1);
