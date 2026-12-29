/* Home's cover pictures (the owner, 2026-12-18: "I want the tile to represent the game, but as light and quick as possible"): every cover recipe in
   ui/cover-art.js drawn once, with the painted art, into src/art/covers/ (webp): <id>.webp the tile's square close-up (576 px, 0174), <id>-vacant.webp
   the same without its pop-out piece (a recipe with one), <id>-big.webp the big spot's close-up (the games that can have it, season-games.js BIG_GAMES), <id>-wide.webp the whole scene (960 x 540), and src/ui/cover-pics.gen.js, the list of them.
   Home then shows a picture and loads none of the games' code to start. Run it after changing a cover recipe or art it draws:
     node tools/cover-pictures.mjs            draw them all again
     node tools/cover-pictures.mjs --check    draw them and fail if any differs from the saved one (or one is missing)
   Starts vite on port 6198 itself and stops it afterwards. */
import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, readdirSync, readFileSync, writeFileSync, unlinkSync, existsSync } from 'node:fs';
import { launch } from './draw-common.mjs';

const app = resolve(dirname(fileURLToPath(import.meta.url)), '..'), OUT = resolve(app, 'src/art/covers'), LIST = resolve(app, 'src/ui/cover-pics.gen.js');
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
  const ids = await p.evaluate(() => window.__ids), made = new Set();
  mkdirSync(OUT, { recursive: true });
  for (const id of ids){
    const pics = await p.evaluate((i) => window.__draw(i), id);
    for (const [name, url] of Object.entries(pics)){
      const path = resolve(OUT, name + '.webp'); made.add(name + '.webp');
      if (CHECK){
        const old = existsSync(path) ? 'data:image/webp;base64,' + readFileSync(path).toString('base64') : null;
        const d = old ? await p.evaluate(([u, v]) => window.__diff(u, v), [url, old]) : 255;
        if (d > TOLERANCE) failed.push(`${name} (${old ? 'differs by ' + d.toFixed(1) : 'missing'})`);
      } else writeFileSync(path, Buffer.from(url.split(',')[1], 'base64'));
    }
  }
  const stale = readdirSync(OUT).filter(f => !made.has(f));
  const list = `/* Made by tools/cover-pictures.mjs: the games whose cover recipe (ui/cover-art.js) has its pictures in art/covers/. Do not edit. */\nexport default { ids: ${JSON.stringify(ids)} };\n`;
  if (CHECK){
    failed.push(...stale.map(f => f + ' (no recipe draws it)'));
    if (!existsSync(LIST) || readFileSync(LIST, 'utf8') !== list) failed.push('cover-pics.gen.js');
  } else { stale.forEach(f => unlinkSync(resolve(OUT, f))); writeFileSync(LIST, list); }
  await b.close();
  if (errs.length) throw new Error('page errors: ' + errs.join(' | '));
  console.log(CHECK ? (failed.length ? 'Cover pictures out of date (run node tools/cover-pictures.mjs and commit them):\n  ' + failed.join('\n  ') : 'cover pictures up to date') : `${made.size} cover pictures in src/art/covers/`);
} finally { try { process.kill(-vite.pid); } catch { vite.kill(); } }
if (failed.length) process.exit(1);
