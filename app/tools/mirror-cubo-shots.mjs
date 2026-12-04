/* Mirror Cubo's stills (docs/mirror-cubo/): the LABS test in the real app, played by the playtest rig's scripted bodies through the real tracker (pose._assign),
   1920x1080, as JPEG. The bodies are scripted: there is no camera, so the panel says so, and the delay line says nothing was measured.
     cd app && npx vite --port 5191 --strictPort &   then   BASE=http://127.0.0.1:5191 node tools/mirror-cubo-shots.mjs [out dir] [--only name,name]
   Pictures: one-arms-up, one-squat, four-players, ghost, copy-the-pose, raw, arms-only, hold-still. */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || '/opt/node-tools/node_modules/playwright');
const argv = process.argv.slice(2);
const OUT = resolve(process.cwd(), argv.find(a => !a.startsWith('--') && argv[argv.indexOf(a) - 1] !== '--only') || '../docs/mirror-cubo'), BASE = process.env.BASE || 'http://127.0.0.1:5191';
const ONLY = argv.includes('--only') ? argv[argv.indexOf('--only') + 1].split(',') : null;
mkdirSync(OUT, { recursive: true });

/* the scripted moves (run in the page, where the rig's bodies are): what each person is asked to do. p.J: their joints; p.L, p.R: their hands (goal x, y as shares of the picture) */
const BRAINS = `({
  armsUp: (p, now) => { const R = p.armLen * p.k; p.L.goal(p.J.lSh.x - 0.012, p.J.topY - R * 0.55, now); p.R.goal(p.J.rSh.x + 0.012, p.J.topY - R * 0.55, now); },
  tpose: (p, now) => { const R = p.armLen * p.k * 0.97 / (16 / 9); p.L.goal(p.J.lSh.x - R, p.J.shY, now); p.R.goal(p.J.rSh.x + R, p.J.shY, now); },
  tposeDroop: (p, now) => { const R = p.armLen * p.k * 0.97 / (16 / 9); p.L.goal(p.J.lSh.x - R, p.J.shY, now); p.R.goal(p.J.rSh.x + R * 0.55, p.J.shY + p.armLen * p.k * 0.55, now); },
  squat: (p, now) => { p.cmd.crouch = 1; p.cmd.hold = false; const R = p.armLen * p.k * 0.8 / (16 / 9); p.L.goal(p.J.lSh.x - R, p.J.shY + p.armLen * p.k * 0.35, now); p.R.goal(p.J.rSh.x + R, p.J.shY + p.armLen * p.k * 0.35, now); },
  knee: (p, now) => { p.cmd.kr = 1; const R = p.armLen * p.k * 0.6 / (16 / 9); p.L.goal(p.J.lSh.x - R, p.J.shY + p.armLen * p.k * 0.5, now); p.R.goal(p.J.rSh.x + R, p.J.shY + p.armLen * p.k * 0.5, now); },
  left: (p, now) => { const R = p.armLen * p.k * 0.95 / (16 / 9); p.L.goal(p.J.lSh.x - R, p.J.shY - 0.01, now); p.R.goal(p.J.rSh.x - R * 1.9, p.J.shY + 0.01, now); },
  still: (p, now) => { p.releaseHands(now); }
})`;
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });

async function shot(name, { lineup, brain, key = [], secs = 4, perPlayer = null, after = null }){
  if (ONLY && !ONLY.includes(name)) return;
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
  await page.goto(`${BASE}/?fx=0&splash=0`);
  await page.waitForFunction(() => window.__pose && window.__go && window.__mode, null, { timeout: 60000 });
  await page.evaluate(async () => { window.__ptm = await import('/tools/playtest/page.mjs'); });
  await page.evaluate(({ lineup }) => window.__ptm.start({ lineup, seed: 3, id: 'mirror-cubo' }), { lineup });
  /* (the real start: How to play, Ready, Set, GO) */
  await page.waitForFunction(() => { const s = window.__start && window.__start(); return !s || s.went; }, null, { timeout: 60000 });
  await page.waitForTimeout(3500);                      /* (the GO! sting fades) */
  await page.evaluate(({ BR, brain, perPlayer }) => {
    const B = eval(BR);
    window.__ptm.setBrain({ act(ctx, p, now){ const n = perPlayer ? perPlayer[p.idx % perPlayer.length] : brain; B[n](p, now); } }, { noLapse: true });
  }, { BR: BRAINS, brain, perPlayer });
  for (const k of key) await page.keyboard.press(k);
  await page.evaluate((secs) => window.__ptm.ff(secs), secs);
  if (after) await page.evaluate(after);
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(OUT, name + '.jpg'), type: 'jpeg', quality: 90 });
  console.log('wrote', name);
  await ctx.close();
}

await shot('one-arms-up', { lineup: '1a', brain: 'armsUp', secs: 5 });
await shot('one-squat', { lineup: '1a', brain: 'squat', secs: 5 });
await shot('four-players', { lineup: '4m', perPlayer: ['armsUp', 'tpose', 'squat', 'knee'], secs: 6 });
await shot('ghost', { lineup: '1a', brain: 'tposeDroop', key: ['4'], secs: 5 });
await shot('copy-the-pose', { lineup: '1a', brain: 'tposeDroop', key: ['p', 'p'], secs: 5 });
await shot('raw', { lineup: '1a', brain: 'armsUp', key: ['2'], secs: 5 });
await shot('arms-only', { lineup: '1a', brain: 'tpose', key: ['3'], secs: 5 });
await shot('hold-still', { lineup: '4c', brain: 'still', key: ['h'], secs: 5.5 });
await browser.close();
