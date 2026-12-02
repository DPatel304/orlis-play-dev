/* How heavy is Home? CPU time of the whole browser (all its processes) and the page's main-thread work while Home sits idle with one game highlighted, and while the highlight moves
   along a row, over a few seconds each - software rendering (no graphics chip), the nearest this box gets to the family's modest PC. For comparing two builds of the app:
     node tools/home-perf.mjs <an app/ directory> [label]            (starts vite on port 6196 in that directory itself and stops it afterwards)
   Prints one line per case: CPU seconds per wall second (1.00 = one core busy), and the page's script / layout / style / paint-ish main-thread seconds per second. */
import { spawn } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch as browser } from './draw-common.mjs';

const dir = resolve(process.argv[2] || resolve(dirname(fileURLToPath(import.meta.url)), '..')), label = process.argv[3] || dir, PORT = 6196, base = `http://127.0.0.1:${PORT}/`;
const FAMILY = { server: { url: 'http://127.0.0.1:8099', id: 's', name: 'Home' }, token: 't', account: { id: 'a', email: 'a@b.c', role: 'owner' }, household: { id: 'h', name: 'Family' }, profiles: [{ id: 'p1', accountId: 'a', name: 'Sam' }], current: 'p1' };

/* the CPU seconds used so far by every process under this one (the browser): utime + stime from /proc, in clock ticks (100 a second) */
function cpuOf(rootPid){
  const kids = new Map(); const stat = (pid) => { try { return readFileSync(`/proc/${pid}/stat`, 'utf8'); } catch { return null; } };
  for (const d of readdirSync('/proc')){ if (!/^\d+$/.test(d)) continue; const s = stat(d); if (!s) continue; const f = s.slice(s.lastIndexOf(')') + 2).split(' '); kids.set(+d, { ppid: +f[1], t: (+f[11] + +f[12]) / 100 }); }
  const all = new Set([rootPid]); let grew = true;
  while (grew){ grew = false; for (const [pid, k] of kids) if (!all.has(pid) && all.has(k.ppid)){ all.add(pid); grew = true; } }
  let t = 0; for (const pid of all) if (kids.has(pid)) t += kids.get(pid).t;
  return t;
}

const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: dir, stdio: 'ignore', detached: true });
try {
  for (let i = 0; ; i++){ try { if ((await fetch(base)).ok) break; } catch (e){} if (i > 60) throw new Error('vite did not start'); await new Promise(r => setTimeout(r, 500)); }
  const b = await browser();
  const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, reducedMotion: process.env.PERF_REDUCED ? 'reduce' : 'no-preference' });
  await ctx.addInitScript((fam) => { try { localStorage.setItem('orlis.account', JSON.stringify(fam)); localStorage.setItem('orlis.lastGame', 'pop-party'); } catch (e) {} }, FAMILY);
  const p = await ctx.newPage();
  await p.goto(base + '?debug');
  await p.waitForFunction(() => document.querySelector('.screen.home .htile'), null, { timeout: 90000 });
  if (process.env.PERF_CSS) await p.addStyleTag({ content: process.env.PERF_CSS });      /* (to try a change to the look without editing it: PERF_CSS='.htile.on{animation:none}') */
  await p.waitForTimeout(6000);                               /* (the pictures made and baked; the page settled) */
  const cdp = await ctx.newCDPSession(p); await cdp.send('Performance.enable');
  /* the browser's own process: the child of this one whose command line names the browser (Playwright keeps it to itself) */
  const pid = (() => { for (const d of readdirSync('/proc')){ if (!/^\d+$/.test(d)) continue; try { const st = readFileSync(`/proc/${d}/stat`, 'utf8'); const f = st.slice(st.lastIndexOf(')') + 2).split(' '); if (+f[1] === process.pid && /chrom|headless/i.test(readFileSync(`/proc/${d}/cmdline`, 'utf8'))) return +d; } catch {} } return null; })();
  const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
  const sample = async (name, secs, act) => {
    const m0 = await metrics(), c0 = pid ? cpuOf(pid) : 0, t0 = Date.now();
    await act(secs);
    const m1 = await metrics(), c1 = pid ? cpuOf(pid) : 0, w = (Date.now() - t0) / 1000;
    const d = (k) => ((m1[k] - m0[k]) / w).toFixed(3);
    console.log(`${label}  ${name.padEnd(28)} cpu ${((c1 - c0) / w).toFixed(2)} cores | page: script ${d('ScriptDuration')}  layout ${d('LayoutDuration')}  style ${d('RecalcStyleDuration')}  tasks ${d('TaskDuration')}`);
  };
  await p.evaluate(() => window.__scene().focusAt({ row: 1, col: 1 }, { remote: true }));
  await sample('idle, one game lit', 8, (s) => p.waitForTimeout(s * 1000));
  await sample('moving along the row', 8, async (s) => { const n = 12; for (let i = 0; i < n; i++){ await p.evaluate((i) => window.__scene().focusAt({ row: 1, col: i % 8 }, { remote: true }), i); await p.waitForTimeout(s * 1000 / n); } });
  await sample('idle, Featured tile lit', 8, async (s) => { await p.evaluate(() => window.__scene().focusAt({ row: 0, col: 0 }, { remote: true })); await p.waitForTimeout(s * 1000); });
  await b.close();
} finally { try { process.kill(-vite.pid); } catch (e){ vite.kill(); } }
