/* Stills and clips of Boo Who on its own page (tools/boo-who-stills.html), with vite running on DRAW_URL:
     node tools/boo-who-stills.mjs out.jpg 4m 20            a still 20 s in (line-up, time); 20,40,60 makes out-20.jpg and so on
     node tools/boo-who-stills.mjs out.mp4 4m 20 32         a clip from 20 s to 32 s, 30 frames a second; FPS=15 WIDE=960 makes a long one sooner */
import { writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { launch, URL } from './draw-common.mjs';
const FPS = +process.env.FPS || 30, WIDE = process.env.WIDE || 1920, [out, lineup, from, to] = process.argv.slice(2), b = await launch(), p = await b.newPage();
p.on('pageerror', e => console.log('pageerror', e.message)); p.on('console', m => m.type() === 'error' && console.log(m.text()));
await p.goto(URL + 'tools/boo-who-stills.html?w=' + WIDE); await p.waitForFunction(() => window.__ready);
if (!await p.evaluate((l) => window.__start(l), lineup)) throw new Error('the 3D place was not made');
const at = async (t) => { await p.evaluate(t => window.__to(t), t); return Buffer.from((await p.evaluate(() => window.__shot())).split(',')[1], 'base64'); };
if (!to) for (const t of from.split(',')){ const f = from.includes(',') ? out.replace('.', `-${t}.`) : out; writeFileSync(f, await at(+t)); console.log(f, await p.evaluate(() => window.__info())); }
else {
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-r', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '21', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let t = +from; t < +to; t += 1 / FPS) ff.stdin.write(await at(t));
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); console.log(out);
}
await b.close();
