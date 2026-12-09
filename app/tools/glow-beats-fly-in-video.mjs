/* Glow Beats fly-in demo video (MOCK ONLY): renders tools/glow-beats-4moves-mock.html?frame=video frame by frame, then muxes a slice of the song.
     cd app && node tools/glow-beats-fly-in-video.mjs [--out /mnt/project-files/orlis/glow-beats/4moves/glow-beats-fly-in-demo-v2.mp4] [--frames /tmp/gb-video-frames2] [--only-frame 120]
   Slice: the Drop starts at 30 s (sections 8+14+8 s), which is song beat 60; the video starts on that beat. */
import http from 'node:http';
import { dirname, resolve, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, statSync, readFileSync, existsSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const OUT = opt('out', '/tmp/glow-beats-fly-in-demo-v2.mp4'), FR = opt('frames', '/tmp/gb-video-frames2'), FPS = 30, BPM = 119.998, FIRST = 0.026, START_BEAT = 60, BEATS = 28;
const BEAT_S = 60 / BPM, T0 = FIRST + START_BEAT * BEAT_S, DUR = BEATS * BEAT_S, N = Math.round(DUR * FPS), only = opt('only-frame', null);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.woff2': 'font/woff2', '.json': 'application/json' };
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || '/opt/node-tools/node_modules/playwright');
mkdirSync(FR, { recursive: true });
const server = http.createServer((req, res) => {
  const p = join(app, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(app) || !existsSync(p) || !statSync(p).isFile()){ res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' }); res.end(readFileSync(p));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const b = await chromium.launch({ args: ['--no-sandbox'] }), errs = [];
try {
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(`http://127.0.0.1:${server.address().port}/tools/glow-beats-4moves-mock.html?frame=video`);
  await p.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
  for (let i = 0; i < N; i++){
    if (only != null && +only !== i) continue;
    const url = await p.evaluate(t => { window.__drawVideo(t); return document.getElementById('c').toDataURL('image/jpeg', 0.93); }, i / FPS);
    writeFileSync(join(FR, 'f' + String(i).padStart(4, '0') + '.jpg'), Buffer.from(url.split(',')[1], 'base64'));
  }
} finally { await b.close(); server.close(); }
console.log(errs.length ? 'ERRORS: ' + errs.join(' | ') : 'no page errors', `frames ${N}, dur ${DUR.toFixed(3)} s, song slice ${T0.toFixed(3)} s`);
if (only == null){
  const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-framerate', String(FPS), '-i', join(FR, 'f%04d.jpg'), '-ss', T0.toFixed(4), '-t', DUR.toFixed(4), '-i', join(app, 'src/audio/songs/glow-beats.ogg'),
    '-af', `afade=t=in:st=0:d=0.3,afade=t=out:st=${(DUR - 0.6).toFixed(3)}:d=0.6`, '-vf', 'format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-r', String(FPS), '-c:a', 'aac', '-b:a', '160k', '-t', DUR.toFixed(4), '-movflags', '+faststart', OUT], { stdio: 'inherit' });
  console.log('ffmpeg exit', r.status, OUT);
}
