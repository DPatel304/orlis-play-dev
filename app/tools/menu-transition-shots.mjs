/* Records Home -> Discover -> Home, Home -> All games -> Home and the profile sheet open/close of the REAL app (owner, 2026-12-05: "flashes white", "glitchy"),
   as a video per transition (the wall clock, so a flash of any length shows), then frames (ffmpeg) and how white/bright each frame is.
     node tools/menu-transition-shots.mjs [--dpr 2] [--tag before|after] [--only discover,all,profile] [--port 6521]
   Capture only: it changes no app code. Starts vite itself. A signed-in family is faked in the page's storage (as tools/home-calm-shots.mjs does).
   Leaves the frames in <tmp>/orlis-mt-<tag>-<dpr>/<name>-frames/ and prints a line of "mean grey/white share" per frame. */
import { spawn, execFileSync } from 'node:child_process';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, readdirSync, rmSync, writeFileSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { launch as browser } from './draw-common.mjs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const OUTD = opt('out', ''), DPR = +opt('dpr', 1), TAG = opt('tag', 'after'), PORT = +opt('port', 6521);
const ONLY = opt('only', 'discover,all,profile').split(',');
const base = `http://127.0.0.1:${PORT}/`;
const work = join(tmpdir(), `orlis-mt-${TAG}-${DPR}`); rmSync(work, { recursive: true, force: true }); mkdirSync(work, { recursive: true });
const profiles = [{ id: 'p1', accountId: 'a', name: 'Mum' }, { id: 'p2', accountId: 'a', name: 'Leo' }];
const family = { server: { url: 'http://127.0.0.1:8099', id: 's', name: 'Home' }, token: 't', account: { id: 'a', email: 'a@b.c', role: 'owner' }, household: { id: 'h', name: 'Family' }, profiles, current: 'p1' };
const PLAYED = { 'pop-party': 1000, 'rocket-race': 900, 'keep-it-up': 800, 'leaf-pile': 700 };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: app, stdio: 'ignore', detached: true });
try {
  for (let i = 0; ; i++){ try { if ((await fetch(base)).ok) break; } catch (e){} if (i > 60) throw new Error('vite did not start'); await sleep(500); }
  const b = await browser();
  async function record(name, steps){
    const dir = join(work, name); mkdirSync(dir, { recursive: true });
    const tCtx = Date.now(), marks = [];
    const mark = (n) => marks.push([n, (Date.now() - tCtx) / 1000]);
    const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: DPR, recordVideo: { dir, size: { width: 1920, height: 1080 } } });
    await ctx.addInitScript(({ fam, played }) => { try { localStorage.setItem('orlis.account', JSON.stringify(fam)); localStorage.setItem('orlis.lastGame', 'pop-party'); localStorage.setItem('orlis.beta', '1'); localStorage.setItem('orlis.played', JSON.stringify(played)); } catch (e) {} }, { fam: family, played: PLAYED });
    const p = await ctx.newPage();
    p.on('pageerror', e => console.log('pageerror', String(e)));
    await p.goto(base + '?debug');
    await p.waitForFunction(() => document.querySelector('.screen.home .htile'), null, { timeout: 90000 });
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(2500);
    await steps(p, mark);
    await p.waitForTimeout(500);
    await ctx.close();
    return { vid: join(dir, readdirSync(dir).find(f => f.endsWith('.webm'))), marks };
  }
  const pick = (p, sel) => p.evaluate((s) => document.querySelector(s).dispatchEvent(new CustomEvent('pick')), sel);
  const T = {
    discover: async (p, mark) => { mark('go'); await p.evaluate(() => window.__scene().items.find(i => i.item && i.item.kind === 'discover').el.dispatchEvent(new CustomEvent('pick'))); await p.waitForTimeout(2200); mark('back'); await pick(p, '.homebtn'); await p.waitForTimeout(2200); },
    all: async (p, mark) => { mark('go'); await pick(p, '.htile.allg'); await p.waitForTimeout(2200); mark('back'); await pick(p, '.agback'); await p.waitForTimeout(2200); },
    profile: async (p, mark) => { mark('go'); await pick(p, '.hme'); await p.waitForTimeout(1800); mark('back'); await p.keyboard.press('Escape'); await p.waitForTimeout(1800); },
  };
  for (const name of ONLY){
    const { vid, marks } = await record(name, T[name]);
    const fdir = join(work, name + '-frames'); mkdirSync(fdir, { recursive: true });
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', vid, '-vf', 'fps=25,scale=960:-1', join(fdir, 'f%04d.png')]);
    const frames = readdirSync(fdir).sort();
    const stats = frames.map((f) => { const o = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', join(fdir, f), '-vf', 'scale=48:27,format=gray', '-f', 'rawvideo', '-'], { maxBuffer: 1 << 24 }); let s = 0, white = 0; for (const v of o){ s += v; if (v > 235) white++; } return { f, mean: s / o.length, white: white / o.length }; });
    writeFileSync(join(work, name + '-stats.json'), JSON.stringify(stats));
    console.log(name, frames.length, 'frames (25/s); marks', JSON.stringify(marks));
    /* the verdict: from the first press on, no frame may be mostly paper-white (the pages are dark: Home, Discover and All games, and the veil over Home) */
    const t1 = Math.round(marks[0][1] * 25) - 2, whiteFrames = stats.slice(t1).filter(s => s.white > 0.5).length;
    console.log(name, `dpr ${DPR} ${TAG}: ${whiteFrames} mostly-white frames from the first press on`);
    for (const [mk, t] of marks){
      const i0 = Math.max(0, Math.round(t * 25) - 2), n = 24;
      console.log(' ', mk, 'frame', i0, 'index:mean grey/white%:', stats.slice(i0, i0 + n).map((s, i) => `${i0 + i}:${s.mean.toFixed(0)}/${(s.white * 100).toFixed(0)}`).join(' '));
      /* a filmstrip: 12 frames from just before the press, every 2nd frame (80 ms), 4 x 3, the frame number on each */
      if (OUTD){
        mkdirSync(OUTD, { recursive: true });
        const pick12 = Array.from({ length: 12 }, (_, i) => frames[i0 + i * 2]).filter(Boolean);
        const inputs = [], filt = [];
        pick12.forEach((f, i) => { inputs.push('-i', join(fdir, f)); filt.push(`[${i}:v]scale=480:-1,drawbox=x=0:y=0:w=84:h=26:color=black@0.75:t=fill,drawtext=text='${i * 80} ms':x=5:y=3:fontsize=20:fontcolor=white[v${i}]`); });
        const layout = pick12.map((_, i) => `${(i % 4) * 480}_${Math.floor(i / 4) * 270}`).join('|');
        const chain = filt.join(';') + ';' + pick12.map((_, i) => `[v${i}]`).join('') + `xstack=inputs=${pick12.length}:layout=${layout}[o]`;
        try { execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', chain, '-map', '[o]', '-frames:v', '1', '-q:v', '3', join(OUTD, `${name}-${mk}-${TAG}-dpr${DPR}.jpg`)]); } catch (e){ console.log('strip failed', String(e.message).slice(0, 200)); }
      }
    }
  }
  await b.close();
} finally { try { process.kill(-vite.pid); } catch (e){ vite.kill(); } }
console.log('work folder', work);
