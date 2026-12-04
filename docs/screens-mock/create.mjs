/* The Create landing in the new Home look (see render.mjs): the real Create page (Cubo's canvas, the three slots) restyled dark, over a soft kit world. */
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { appPage, repo } from './world.mjs';

export const PLAYED = { 'pop-party': 1000, 'rocket-race': 900, 'keep-it-up': 800, 'leaf-pile': 700, 'sky-painter': 600, 'ptero-flight': 500 };

const CREATE_CSS = `
.screen.cmake.mock{ background:#1b1535; color:#fff; }
.cmock-bg{ position:absolute; inset:0; background:center/cover no-repeat; z-index:0; transform:scale(1.04); }
.cmock-scrim{ position:absolute; inset:0; z-index:1; background:
  linear-gradient(180deg,rgba(14,10,34,.55) 0,rgba(14,10,34,.2) calc(var(--u)*18),rgba(14,10,34,.14) calc(var(--u)*30)),
  linear-gradient(rgba(18,12,42,.12),rgba(18,12,42,.12)),
  linear-gradient(180deg,rgba(20,14,44,0) calc(var(--u)*38),rgba(24,16,48,.6) calc(var(--u)*62),rgba(26,16,50,.9) calc(var(--u)*100)); }
.screen.cmake.mock .cstage{ position:absolute; left:0; top:0; width:100%; height:100%; z-index:2; transform:none; }
.mock .btn.chero{ overflow:visible; }
.mock .ctop{ display:none; }
.mock .csys{ z-index:7; right:calc(var(--u)*4.4); top:calc(var(--u)*3.3); }
.mock .btn.chero{ left:calc(var(--u)*5); right:calc(var(--u)*5); top:calc(var(--u)*5); height:calc(var(--u)*56); background:none !important; box-shadow:none !important; border:0 !important; transform:none !important; }
.mock .btn.chero .lbl{ justify-content:center; padding:0 0 0 calc(var(--u)*1); }
.mock .chtext b{ display:block; font:800 calc(var(--u)*12.5)/1 var(--ui); letter-spacing:-.015em; color:#fff; text-shadow:0 calc(var(--u)*.5) calc(var(--u)*2.2) rgba(10,6,30,.5); }
.mock .chtext span{ display:block; margin-top:calc(var(--u)*2.2); font:500 calc(var(--u)*3.6)/1.2 var(--ui); color:#fff; opacity:.95; text-shadow:0 calc(var(--u)*.3) calc(var(--u)*1.2) rgba(10,6,30,.5); }
.mock .chcubo{ right:calc(var(--u)*10); top:calc(var(--u)*-1); width:calc(var(--u)*60); height:calc(var(--u)*60); filter:drop-shadow(0 calc(var(--u)*1.4) calc(var(--u)*2.4) rgba(8,4,28,.5)); }
.mock .chring{ opacity:.55; }
.mock .crowlab{ left:calc(var(--u)*5); top:calc(var(--u)*53.8); color:#fff; text-shadow:0 calc(var(--u)*.2) calc(var(--u)*.8) rgba(10,6,30,.55); }
.mock .crowlab b{ font:700 calc(var(--u)*2.8)/1 var(--ui); } .mock .crowlab small{ font:500 calc(var(--u)*2.2)/1 var(--ui); color:#fff; opacity:.8; }
.mock .cslots{ left:calc(var(--u)*5); top:calc(var(--u)*63.5); gap:calc(var(--u)*1.5); }
.mock .btn.cslot{ width:calc(var(--u)*26.7); aspect-ratio:1/1; border-radius:calc(var(--u)*2.2); overflow:visible; box-shadow:0 calc(var(--u)*.9) calc(var(--u)*2.4) rgba(8,4,24,.42); background-size:cover; }
.mock .btn.cslot.full .cslotname{ display:none; }
.mock .btn.cslot.full::after{ content:''; position:absolute; inset:0; border-radius:inherit; background:rgba(16,10,40,.22); pointer-events:none; }
.mock .btn.cslot.lit{ transform:translateY(calc(var(--u)*-.93)) scale(1.1); transform-origin:50% 100%; z-index:3; box-shadow:0 0 0 calc(var(--u)*.46) #fff, 0 0 calc(var(--u)*3.2) calc(var(--u)*.55) rgba(255,255,255,.35), 0 calc(var(--u)*2.2) calc(var(--u)*3.4) rgba(8,4,24,.45); }
.mock .btn.cslot.lit::after{ display:none; }
.mock .btn.cslot .cby{ display:none; }
.mock .btn.cslot.empty{ background:rgba(255,255,255,.10); -webkit-backdrop-filter:blur(calc(var(--u)*1.2)); backdrop-filter:blur(calc(var(--u)*1.2)); border:0; color:rgba(255,255,255,.92); }
.mock .btn.cslot.empty:not(.lit){ box-shadow:none; }
.mock .btn.cslot.empty::before{ content:''; position:absolute; inset:0; border-radius:inherit; border:calc(var(--u)*.35) dashed rgba(255,255,255,.55); pointer-events:none; }
.mock .btn.cslot.empty .lbl{ color:rgba(255,255,255,.92); font:600 calc(var(--u)*2.9)/1.2 var(--ui); gap:calc(var(--u)*1.4); }
.mock .btn.cslot.empty .cplus{ display:grid; place-items:center; width:calc(var(--u)*7.6); height:calc(var(--u)*7.6); border-radius:50%; background:rgba(255,255,255,.2); color:#fff; }
.mock .btn.cslot.empty .cplus svg{ width:calc(var(--u)*3.6); height:calc(var(--u)*3.6); }
.mock .btn.cslot.empty.lit{ background:rgba(255,255,255,.2); }
.mock .btn.cslot.empty.lit .cplus{ background:#fff; color:#7a5cf0; }
.mock .cc{ display:none; }
#over{ display:none !important; }
`;

export async function create(b, w, shot) {
  const R = await import(pathToFileURL(join(repo, 'app/src/create/recipe.js')).href);
  const bgPicks = R.clean({ things: [{ id: 'apple', job: 'collect' }], where: 'meadow', speed: 4, many: 3 });
  for (const [file, games] of [['c1-create.jpg', false], ['c2-create-with-games.jpg', true]]) {
    if (games) { await w.makeGame('Apple Bonanza', 'apple', 'beach'); await w.makeGame('Starry Bee Rally', 'bee', 'night'); }
    const { ctx, p } = await appPage(b, w, { current: 'Mia', played: PLAYED });
    await p.waitForTimeout(1500);
    await p.evaluate(() => window.__go.toCreate());
    await p.waitForTimeout(3500);
    await p.addStyleTag({ content: CREATE_CSS });
    await p.evaluate(async ({ bgPicks, games }) => {
      const { madeCover } = await import('/src/create/made-game.js');
      const s = document.querySelector('.screen.cmake');
      s.classList.add('mock');
      const bg = document.createElement('div'); bg.className = 'cmock-bg';
      const { assets } = await import('/src/games/assets/index.js'); const cv = document.createElement('canvas'); cv.width = 1920; cv.height = 1080; assets.scene(cv.getContext('2d'), 1920, 1080, 'meadow', { t: 1.2, p: 0.35 }); bg.style.backgroundImage = 'url(' + cv.toDataURL('image/jpeg', 0.9) + ')';
      const sc = document.createElement('div'); sc.className = 'cmock-scrim';
      s.prepend(sc); s.prepend(bg);
      s.querySelector('.chtext').innerHTML = '<b>Make a game</b><span>Raise both arms to start</span>';
      for (const t of s.querySelectorAll('.cslot.full')) t.dataset.name = t.getAttribute('aria-label').split(':')[0];
      s.querySelector(games ? '.cslot' : '.cslot.empty').classList.add('lit');
      s.querySelector('.chero').classList.remove('hot', 'kfocus', 'focus');
      const sm = s.querySelector('.crowlab small'); sm.textContent = sm.textContent.replace(/ slots used/, '');
      if (games) {
        const acc = JSON.parse(localStorage.getItem('orlis.account'));
        const r = await (await fetch(acc.server.url + '/api/creations', { headers: { authorization: 'Bearer ' + acc.token } })).json();
        const by = Object.fromEntries(r.creations.map(c => [c.name, c]));
        for (const t of s.querySelectorAll('.cslot.full')) { const c = by[t.dataset.name]; if (c) t.style.backgroundImage = 'url(' + madeCover(c, 720, 720, { title: true }) + ')'; }
      }
    }, { bgPicks, games });
    await p.waitForTimeout(1200);
    if (process.env.DBG) console.log(JSON.stringify(await p.evaluate(() => ['.cstage', '.chero', '.chtext', '.chcubo', '.crowlab', '.cslots', '.csys'].map(q => { const e = document.querySelector(q); const r = e.getBoundingClientRect(); return [q, Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; }))));
    await shot(p, file);
    await ctx.close();
  }
}
