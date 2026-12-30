/* Mock-up of a calmer Home (owner, 2026-12-03). Stills only; no app code is changed. Run from the repo:
     node docs/home/calm-mock/render.mjs
   It starts the app's vite (port 6199), loads the REAL Home as home-shots.mjs does (1920x1080, a grown-up signed in, faked in storage), and then changes the page's DOM and CSS from here:
   the Play/Create tabs and the "Orlis Play" logo are removed, a third row "Create" with three open slots is added, and the top-right button is Cubo's face (A, 15% smaller) or the two-square mark (B).
   Writes a-home.jpg, a-create-focused.jpg, b-home.jpg, a-made-by-us.jpg and a-vs-b.jpg next to this script. */
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch as browser } from '../../../app/tools/draw-common.mjs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '../../../app');
const PORT = 6199, base = `http://127.0.0.1:${PORT}/`;
const FAMILY = { server: { url: 'http://127.0.0.1:8099', id: 's', name: 'Home' }, token: 't', account: { id: 'a', email: 'a@b.c', role: 'owner' }, household: { id: 'h', name: 'Family' },
  profiles: [{ id: 'p1', accountId: 'a', name: 'Sam' }], current: 'p1' };

/* the mock's own CSS (injected). Three rows must fit under the hero, so the rows sit closer (19.8 units apart instead of 24.8, tiles 12% narrower) and the name and blurb move up with them. */
const CSS = `
.hbrand{ display:none !important; }
.home .hinfo, .home.rest .hinfo{ bottom:calc(var(--u)*64.5) !important; }
.home.rest .hrows{ top:calc(var(--u)*39.5) !important; }
.home.rest .btn.htile{ width:calc(var(--u)*21.4) !important; }
.home.rest .hsec{ height:calc(var(--u)*19.8) !important; }
.home.rest .hlab{ height:calc(var(--u)*5) !important; }
.btn.htile.slot{ background:rgba(255,255,255,.10); backdrop-filter:blur(calc(var(--u)*1.2)); -webkit-backdrop-filter:blur(calc(var(--u)*1.2)); box-shadow:none; overflow:visible; }
.btn.htile.slot::before{ content:''; position:absolute; inset:0; border-radius:inherit; border:calc(var(--u)*.35) dashed rgba(255,255,255,.55); pointer-events:none; background:none; height:auto; }
.btn.htile.slot .plus{ position:absolute; left:50%; top:41%; width:calc(var(--u)*7.6); height:calc(var(--u)*7.6); transform:translate(-50%,-50%); border-radius:50%; background:rgba(255,255,255,.2); }
.btn.htile.slot .plus::before,.btn.htile.slot .plus::after{ content:''; position:absolute; left:50%; top:50%; background:#fff; border-radius:calc(var(--u)*.3); transform:translate(-50%,-50%); }
.btn.htile.slot .plus::before{ width:calc(var(--u)*3.6); height:calc(var(--u)*.7); } .btn.htile.slot .plus::after{ width:calc(var(--u)*.7); height:calc(var(--u)*3.6); }
.btn.htile.slot .hname{ left:0; right:0; bottom:calc(var(--u)*1.7); text-align:center; font-size:calc(var(--u)*2.9); font-weight:600; color:rgba(255,255,255,.9); }
.btn.htile.slot.on{ background:rgba(255,255,255,.2); box-shadow:0 0 0 calc(var(--u)*.55) #fff, 0 0 0 calc(var(--u)*1.25) var(--accent,var(--violet)), 0 0 calc(var(--u)*6) calc(var(--u)*1.4) color-mix(in srgb, var(--accent,var(--violet)) 58%, transparent), 0 calc(var(--u)*2.2) calc(var(--u)*3.4) rgba(0,0,0,.45); }
.btn.htile.slot.on .plus{ background:#fff; } .btn.htile.slot.on .plus::before,.btn.htile.slot.on .plus::after{ background:var(--violet); }
.mockA .btn.hme{ width:calc(var(--u)*8.84) !important; height:calc(var(--u)*8.84) !important; }
.mockB .btn.hme .hface{ display:none; }
.mockB .btn.hme .markb{ display:block; width:100%; height:100%; padding:14%; box-sizing:border-box; border-radius:28%; background:rgba(255,255,255,.14); backdrop-filter:blur(calc(var(--u)*1)); -webkit-backdrop-filter:blur(calc(var(--u)*1)); }
.mockB .btn.hme .markb .lm{ width:100%; height:100%; overflow:visible; } .mockB .btn.hme .markb .sq-b{ fill:#fff; } .mockB .btn.hme .markb .sq-v{ fill:rgba(255,255,255,.6); stroke:none; }
`;

const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: app, stdio: 'ignore', detached: true });
try {
  for (let i = 0; ; i++){
    try { if ((await fetch(base)).ok) break; } catch (e){}
    if (i > 60) throw new Error('vite did not start');
    await new Promise(r => setTimeout(r, 500));
  }
  const b = await browser();
  const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 } });
  await ctx.addInitScript((fam) => { try { localStorage.setItem('orlis.account', JSON.stringify(fam)); localStorage.setItem('orlis.lastGame', 'pop-party'); localStorage.setItem('orlis.beta', '1'); } catch (e) {} }, FAMILY);
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  const out = (n) => resolve(here, n);
  const shot = (n, opt = {}) => p.screenshot({ path: out(n), type: 'jpeg', quality: 90, ...opt });

  /* variant: 'A' | 'B'; made: the first Create slot holds a family-made game; focus: 'create' puts the highlight on the first open slot */
  async function render(name, { variant = 'A', made = false, focus = null } = {}){
    await p.goto(base + '?debug');
    await p.waitForFunction(() => document.querySelector('.screen.home .htile'), null, { timeout: 90000 });
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(2000);
    const idx = await p.evaluate(() => window.__scene().rows[0].items.findIndex(i => i.g && i.g.id === 'rocket-race'));
    await p.evaluate((i) => window.__scene().focusAt({ row: 0, col: Math.max(0, i) }), idx);
    await p.waitForTimeout(1200);
    await p.addStyleTag({ content: CSS });
    await p.evaluate(async ({ variant, made, focus }) => {
      const s = document.querySelector('.screen.home'); s.classList.add('mock' + variant);
      const { twoSquares } = await import('/src/toolbox/brand.js');
      if (variant === 'B'){ const m = document.createElement('span'); m.className = 'markb'; m.innerHTML = twoSquares(); document.querySelector('.btn.hme').appendChild(m); }
      const rowsEl = s.querySelector('.hrows'), sec = document.createElement('section'), lab = document.createElement('div'), row = document.createElement('div');
      sec.className = 'hsec'; lab.className = 'hlab'; row.className = 'hrow'; lab.textContent = 'Create'; sec.append(lab, row); rowsEl.appendChild(sec);
      const slot = () => { const t = document.createElement('button'); t.className = 'btn htile slot'; t.setAttribute('aria-label', 'Make a game'); t.innerHTML = '<span class="lbl"><span class="plus"></span><span class="hname">Make a game</span></span>'; return t; };
      const slots = [slot(), slot(), slot()];
      if (made){
        const { madeCover } = await import('/src/create/made-game.js');
        const url = madeCover({ id: 'm1', name: 'Apple Catch Party', picks: { things: [{ id: 'apple', job: 'collect' }], where: 'meadow' } }, 960, 600);
        const t = document.createElement('button'); t.className = 'btn htile game covered'; t.setAttribute('aria-label', 'Apple Catch Party');
        t.style.backgroundImage = url ? `url(${url})` : ''; if (!url){ t.style.setProperty('--c1', '#6fc86f'); t.style.setProperty('--c2', '#58a6e8'); }
        t.innerHTML = '<span class="lbl"><span class="hname">Apple Catch Party</span></span>';
        slots[0] = t;
      }
      row.append(...slots);
      if (focus === 'create'){
        const lit = s.querySelector('.htile.on'); if (lit){ lit.classList.remove('on'); lit.style.translate = ''; }
        const f = slots[1]; f.classList.add('on'); s.style.setProperty('--accent', 'var(--violet)');
        s.querySelector('.hhead').textContent = 'Make a game';
        s.querySelector('.hblurb').textContent = 'Pick a few things, and your family can play it on the big screen.';
        s.querySelector('.hhows').textContent = '';
      }
    }, { variant, made, focus });
    await p.waitForTimeout(1500);
    await shot(name);
  }

  await render('a-home.jpg', { variant: 'A' });
  await render('a-create-focused.jpg', { variant: 'A', focus: 'create' });
  await render('b-home.jpg', { variant: 'B' });
  await render('a-made-by-us.jpg', { variant: 'A', made: true });

  /* side by side: the top strip of each as it sits on Home (left), and its top-right corner enlarged (right) */
  const page = await ctx.newPage();
  const uri = (n) => 'data:image/jpeg;base64,' + readFileSync(out(n)).toString('base64');
  const cell = ([t, f]) => `<div style="padding:30px 40px 0"><div style="margin-bottom:12px">${t}</div><div style="display:flex;gap:24px;align-items:flex-start">
      <div style="width:1100px;height:250px;overflow:hidden;border-radius:14px;position:relative"><img src="${uri(f)}" style="position:absolute;left:0;top:0;width:1920px;transform:scale(.573);transform-origin:0 0"></div>
      <div style="width:660px;height:250px;overflow:hidden;border-radius:14px;position:relative"><img src="${uri(f)}" style="position:absolute;left:0;top:0;width:1920px;transform:scale(2.2);transform-origin:0 0;margin-left:-3700px;margin-top:-40px"></div></div></div>`;
  await page.setViewportSize({ width: 1920, height: 660 });
  await page.setContent(`<body style="margin:0;background:#16142a;font:600 28px sans-serif;color:#fff">${[["A: Cubo's face, 15% smaller", 'a-home.jpg'], ['B: the two-square mark', 'b-home.jpg']].map(cell).join('')}
    <div style="padding:14px 40px;font-size:22px;opacity:.7">Left: the top strip as it sits on Home. Right: the top-right corner, enlarged. Both: no logo and no tabs.</div></body>`);
  await page.waitForTimeout(500);
  await page.screenshot({ path: out('a-vs-b.jpg'), type: 'jpeg', quality: 92 });
  await b.close();
  console.log(errs.length ? 'ERRORS: ' + errs.join(' | ') : 'no page errors');
} finally { try { process.kill(-vite.pid); } catch (e){ vite.kill(); } }
