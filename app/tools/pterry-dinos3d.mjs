/* Pictures of Pterry Flight's 3D dinosaurs beside the painted ones (tools/pterry-dinos3d.html is the page; the models come from tools/blender/pterry-dinos.py).
     cd app && npx vite --port 5591 --strictPort &          # the dev server first (DRAW_URL names it)
     DRAW_URL=http://127.0.0.1:5591/ node tools/pterry-dinos3d.mjs sheet [--old /some/served/prefix/] [--out file.jpg]
     DRAW_URL=http://127.0.0.1:5591/ node tools/pterry-dinos3d.mjs turn --frames 120 --out /tmp/turn      (frames for a clip: ffmpeg -i /tmp/turn/%03d.jpg)
   Headless Chromium draws WebGL in software: the picture is right, the milliseconds mean nothing. */
import { mkdirSync, statSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { launch, URL } from './draw-common.mjs';

const argv = process.argv.slice(2), cmd = argv[0] || 'sheet';
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const b = await launch(process.env.CHROME);
const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
p.on('pageerror', e => console.log('pageerror', e.message.slice(0, 300)));
p.on('console', m => { if (m.type() === 'error') console.log('console', m.text().slice(0, 300)); });
async function shot(query, out){
  await p.goto(URL + 'tools/pterry-dinos3d.html?' + query);
  await p.waitForFunction(() => window.__ready, null, { timeout: 240000 });
  mkdirSync(dirname(out), { recursive: true });
  await (await p.$('#c')).screenshot({ path: out, type: 'jpeg', quality: 88 });
  return p.evaluate(() => window.__info);
}
if (cmd === 'turn'){
  const n = Number(opt('frames', 120)), dir = resolve(opt('out', '/tmp/pterry-dinos-turn'));
  for (let i = 0; i < n; i++) await shot('view=turn&a=' + (i / n), join(dir, String(i).padStart(3, '0') + '.jpg'));
  console.log(dir, n, 'frames');
} else {
  const out = resolve(opt('out', '/tmp/pterry-dinos3d-sheet.jpg'));
  const info = await shot('view=sheet' + (opt('old') ? '&old=' + encodeURIComponent(opt('old')) : ''), out);
  console.log(out, statSync(out).size, JSON.stringify(info));
}
await b.close();
