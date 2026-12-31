/* Mock-ups of three screens in the new Home look (owner approved): Discover, the Create landing, the pause card (and "Still there?").
     node docs/screens-mock/render.mjs [discover,create,pause,compare]
   Writes d1/d2/c1/c2/p1/p2 and the before-after-*.jpg here. It loads the REAL app (vite on port 6411, a temp Orlis Server with a faked family, as app/tools/screen-tour.mjs does)
   and restyles it with injected CSS/DOM: Discover reuses Home's own pop-out rules (ui/menu/home.css with `:not(.discover)` turned into `.discover.mock`); Create and the pause card are
   the real screens' own pieces (Cubo, the kits' worlds, the results stage's buttons) on a dark stage. Capture only: no app code is changed, nothing is written outside this folder. */
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync, existsSync } from 'node:fs';
import { launch } from '../../app/tools/draw-common.mjs';
import { startWorld, appPage, VW, VH, app, repo } from './world.mjs';
import { create } from './create.mjs';
import { pause } from './pause.mjs';
import { compare } from './compare.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const want = (process.argv[2] || 'discover,create,pause,compare').split(',');
const out = (n) => join(here, n);
const shot = (p, n) => p.screenshot({ path: out(n), type: 'jpeg', quality: 90 });
const PLAYED = { 'pop-party': 1000, 'rocket-race': 900, 'keep-it-up': 800, 'leaf-pile': 700, 'sky-painter': 600, 'ptero-flight': 500 };

/* ------------------------------------------------------------------ Discover ------------------------------------------------------------------ */
/* Home's own pop-out rules, aimed at Discover: every `.home:not(.discover)` in ui/menu/home.css becomes `.home.discover.mock` (more specific than the old `.home.discover` look) */
const homeCss = readFileSync(join(app, 'src/ui/menu/home.css'), 'utf8').replace(/\.home:not\(\.discover\)/g, '.home.discover.mock').replace(/\.home\.calm:not\(\.discover\)/g, '.home.calm.discover.mock');
const DISCOVER_CSS = homeCss + `
/* the way back: a small "‹ Home" pill top left; the name and the players sit right after it (Home's top, with one pill added) */
.home.discover.mock .htop{ height:auto; }
.home.discover.mock .btn.homebtn{ position:absolute; left:calc(var(--u)*4.63); top:calc(var(--u)*3.0); width:auto; height:calc(var(--u)*6); padding:0 calc(var(--u)*2.6) 0 calc(var(--u)*1.6); }
.home.discover.mock .btn.homebtn{ background:rgba(255,255,255,.2) !important; box-shadow:0 calc(var(--u)*.3) calc(var(--u)*1.2) rgba(8,4,24,.3) !important; -webkit-backdrop-filter:blur(calc(var(--u)*1)); backdrop-filter:blur(calc(var(--u)*1)); }
.home.discover.mock .btn.homebtn .fill{ display:none; }
.home.discover.mock .btn.homebtn, .home.discover.mock .btn.homebtn .lbl, .home.discover.mock .btn.homebtn .lbl *{ color:#fff !important; }
.home.discover.mock.scrolled .hbgwrap{ height:100%; box-shadow:none; }
.home.discover.mock.scrolled .hbgart{ height:100%; }
.home.discover.mock.scrolled .hhead{ display:block; }
.home.discover.mock.scrolled .hlab{ color:#fff; text-shadow:0 calc(var(--u)*.2) calc(var(--u)*.8) rgba(10,6,30,.55); }
.home.discover.mock.scrolled .hscrim{ background:linear-gradient(180deg,rgba(14,10,34,.62) 0,rgba(14,10,34,.24) calc(var(--u)*17.6),rgba(14,10,34,.14) calc(var(--u)*27.8)), linear-gradient(rgba(18,12,42,.2),rgba(18,12,42,.2)), linear-gradient(180deg,rgba(20,14,44,0) calc(var(--u)*30.5),rgba(24,16,48,.62) calc(var(--u)*57.4),rgba(26,16,50,.9) calc(var(--u)*100)); } background:rgba(255,255,255,.22) !important; opacity:1 !important; -webkit-backdrop-filter:blur(calc(var(--u)*1)); backdrop-filter:blur(calc(var(--u)*1)); }
.home.discover.mock .btn.homebtn .lbl{ color:#fff; font:700 calc(var(--u)*2.6)/1 var(--ui); gap:calc(var(--u)*.6); text-shadow:0 calc(var(--u)*.2) calc(var(--u)*.9) rgba(10,6,30,.55); }
.home.discover.mock .btn.homebtn .chev{ width:calc(var(--u)*2.8); height:calc(var(--u)*2.8); }
.home.discover.mock .hinfo{ left:calc(var(--u)*25.5); }
.home.discover.mock .hhead{ font-size:calc(var(--u)*3.52) !important; }
.home.discover.mock .hsys{ position:absolute; right:calc(var(--u)*4.4); top:calc(var(--u)*3.3); }
/* the tiles: square covers; the name is not painted into a Store cover, so it is drawn in the cover lettering (bold caps, a dark outline) low in the tile */
.home.discover.mock .htile.covered .hname, .home.discover.mock .htile .hname{ position:absolute; left:calc(var(--u)*1.6); right:calc(var(--u)*1.6); bottom:calc(var(--u)*1.7); width:auto; height:auto; margin:0; overflow:visible; clip-path:none;
  font:800 calc(var(--u)*3.1)/1.02 var(--ui); text-transform:uppercase; letter-spacing:.01em; color:#fff; -webkit-text-stroke:calc(var(--u)*.55) rgba(34,26,64,.9); paint-order:stroke fill; text-shadow:0 calc(var(--u)*.3) calc(var(--u)*.8) rgba(10,6,30,.5); z-index:2; white-space:normal; }
.home.discover.mock .htile::before{ display:none; }
/* the Get badge: small, in the top right corner, a cream pill (Try it the same, in the owner's row) */
.home.discover.mock .getpill{ left:auto; right:calc(var(--u)*1.2); top:calc(var(--u)*1.2); padding:calc(var(--u)*.35) calc(var(--u)*1.2) calc(var(--u)*.35) calc(var(--u)*.8); font:700 calc(var(--u)*1.9)/1.2 var(--ui); background:#f6efe0; color:#2a2547; z-index:3; box-shadow:0 calc(var(--u)*.3) calc(var(--u)*.8) rgba(8,4,24,.35); gap:calc(var(--u)*.4); }
.home.discover.mock .getpill svg.i{ width:calc(var(--u)*2.1); height:calc(var(--u)*2.1); }
.home.discover.mock .htile.on .getpill{ background:#fff; }
.home.discover.mock .hsec.hid{ display:none; }
.home.discover.mock .hrows{ left:calc(var(--u)*5); }
`;

async function discover(b, w){
  const owner0 = null;
  for (const [file, owner] of [['d1-discover.jpg', false], ['d2-discover-owner.jpg', true]]){
    const { ctx, p } = await appPage(b, w, { current: 'Mia', played: PLAYED });
    await p.waitForTimeout(2500);
    /* Cubo's face from Home (its canvas turned into a picture), to put top right on Discover */
    const face = await p.evaluate(() => { const hme = document.querySelector('.btn.hme'); const c = hme.querySelector('canvas'); const img = document.createElement('img'); img.src = c.toDataURL(); img.style.cssText = 'width:100%;height:100%;display:block'; const el = hme.cloneNode(true); el.querySelector('.hface').replaceChildren(img); return el.outerHTML; });
    await p.evaluate(() => window.__go.toStore()); await p.waitForTimeout(4500);
    await p.addStyleTag({ content: DISCOVER_CSS });
    await p.evaluate(({ face, owner }) => {
      const s = document.querySelector('.screen.home.discover'); s.classList.add('mock');
      const hb = s.querySelector('.homebtn .lbl'); hb.innerHTML = '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Home</span>';
      const sys = document.createElement('div'); sys.className = 'hsys'; sys.innerHTML = face; s.querySelector('.htop').append(sys);
      for (const l of s.querySelectorAll('.hlab')) if (l.textContent === 'New') l.textContent = 'New this week';
      s.querySelector('.hblurb').remove();
      if (!owner) s.querySelectorAll('.hsec').forEach(e => { if (e.querySelector('.hlab').textContent === 'Waiting for your OK') e.classList.add('hid'); });
      s.dataset.owner = owner ? '1' : '';
    }, { face, owner });
    /* focus the first tile of the first visible row; place the rows like Home's rest: the lit row whole, the next one peeking under it */
    const place = async (visibleRow, col) => {
      await p.evaluate(({ visibleRow, col, owner }) => {
        const s = document.querySelector('.screen.home.discover'), secs = [...s.querySelectorAll('.hsec')].filter(e => !e.classList.contains('hid'));
        secs.forEach((e, k) => { e.style.setProperty('--y', k < visibleRow ? -60 : k === visibleRow ? 43.5 : k === visibleRow + 1 ? 89.4 : 150); e.classList.toggle('cur', k === visibleRow); e.classList.toggle('away', k < visibleRow); });
        const sc = window.__scene(); const rows = sc.rows.map((r, i) => i).filter(i => owner || sc.rows[i].title !== 'Waiting for your OK'); window.__row = rows[visibleRow];
        sc.focusAt({ row: rows[visibleRow], col }, { remote: true });
      }, { visibleRow, col, owner });
      await p.waitForTimeout(1800);
    };
    await place(0, 0);
    await shot(p, file);
    if (!owner){ /* a still with a later row focused is not asked for: the one still is enough */ }
    await ctx.close();
  }
}

/* ------------------------------------------------------------------ main ------------------------------------------------------------------ */
const w = await startWorld(); const b = await launch();
try {
  if (want.includes('discover')) await discover(b, w);
  if (want.includes('create')) await create(b, w, shot);
  if (want.includes('pause')) await pause(b, shot);
  if (want.includes('compare')) await compare(b);
} finally { await b.close(); await w.stop(); }
