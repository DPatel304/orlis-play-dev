/* The pause card (and "Still there?") in the new look (see render.mjs): a real Pop Party round, stepped to mid-round on the page's own virtual clock as the screen tour does, the real pause
   overlay opened (the real Keep playing / Home buttons and Cubo), then restyled: the game blurred behind, the word in the round-start lettering, the results stage's cream bar. */
import { BASE, VW, VH } from './world.mjs';
import { VIRTUAL } from './virtual.mjs';

/* a round outline made of shadows in a ring (a text stroke has sharp corners) */
const ring = (r, col, n = 90) => Array.from({ length: n }, (_, i) => 'calc(var(--u)*' + (r * Math.cos((2 * Math.PI * i) / n)).toFixed(2) + ') calc(var(--u)*' + (r * Math.sin((2 * Math.PI * i) / n)).toFixed(2) + ') .12px ' + col).join(',');
const PAUSE_CSS = `
#stage{ filter:blur(1.7vh) brightness(.86) saturate(.95); transform:scale(1.04); }
#over{ display:none !important; }
.screen.pmock{ display:flex; align-items:center; justify-content:center; padding:0; text-align:center; font-family:var(--ui); color:#fff; background:rgba(26,20,52,.30); -webkit-backdrop-filter:none; backdrop-filter:none; }
.pm{ display:flex; flex-direction:column; align-items:center; gap:0; margin-top:calc(var(--u)*-2); }
.pm .gbcubo{ position:relative; right:auto; bottom:auto; top:auto; width:calc(var(--u)*17); height:calc(var(--u)*19); margin-bottom:calc(var(--u)*1.2); filter:drop-shadow(0 calc(var(--u)*.8) calc(var(--u)*1.4) rgba(8,4,28,.4)); }
/* The words Orlis itself says (Paused, Still there?) are in the logo's colours, so they never read as a game's own big moment (Ready, GO, Finished!, Winner and the
   moments are yellow, 0087/0091/0092). Look A: the logo's blue to violet gradient, an ink outline and a white edge. Look B: white, a violet outline and a soft blue glow. */
.pm .word{ position:relative; isolation:isolate; font:800 calc(var(--u)*15)/1.05 var(--ui); letter-spacing:.005em; padding:0 calc(var(--u)*2); filter:drop-shadow(0 calc(var(--u)*.7) calc(var(--u)*1.4) rgba(20,14,50,.45)); }
.pm .word span{ display:block; background:linear-gradient(120deg,#3da9ff 15%,#8b5cf6 85%); -webkit-background-clip:text; background-clip:text; color:transparent; }
.pm .word::before, .pm .word::after{ content:attr(data-t); position:absolute; left:calc(var(--u)*2); top:0; z-index:-1; color:#fff; }
.pm .word::before{ text-shadow:${ring(3.3, '#fff')}; }
.pm .word::after{ text-shadow:${ring(1.15, '#2d2a48')}; }
.pm.lookC .word span{ background:none; color:#fff; }
.pm.lookC .word::before{ text-shadow:none; }
.pm.lookC .word::after{ text-shadow:${ring(1.3, '#1d1b2e')}; }
.pm.lookB .word span{ background:none; color:#fff; }
.pm.lookB .word::before{ text-shadow:${ring(3.3, 'rgba(61,169,255,.55)')}; filter:blur(calc(var(--u)*.6)); }
.pm.lookB .word::after{ text-shadow:${ring(1.4, '#6d3fe0')}; }
.screen.pmock::before{ content:''; position:absolute; left:0; right:0; top:0; height:15vh; -webkit-backdrop-filter:blur(3.5vh) brightness(1.08); backdrop-filter:blur(3.5vh) brightness(1.08); -webkit-mask-image:linear-gradient(180deg,#000 55%,transparent); mask-image:linear-gradient(180deg,#000 55%,transparent); }
.pm .gname{ margin:calc(var(--u)*1.4) 0 0; font:700 calc(var(--u)*3.2)/1.1 var(--ui); color:#fff; text-shadow:0 calc(var(--u)*.3) calc(var(--u)*1.1) rgba(20,14,50,.7); }
.pm .gline{ margin:calc(var(--u)*.6) 0 0; font:600 calc(var(--u)*2.4)/1.2 var(--ui); color:rgba(255,255,255,.85); text-shadow:0 calc(var(--u)*.2) calc(var(--u)*.8) rgba(20,14,50,.7); }
.pm .rbar{ --u:calc(min(1vh,.5625vw)*.9); margin-top:calc(var(--u)*4.4); padding:calc(var(--u)*2) calc(var(--u)*3.6); border-radius:calc(var(--u)*8); background:rgba(250,246,236,.94); box-shadow:0 1vh 4vh rgba(20,14,50,.35); }
.pm .rbar .btnrow{ flex-wrap:nowrap; margin:0; gap:calc(var(--u)*2.4); }
`;

export async function pause(b, shot) {
  const p = await b.newPage({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 200)));
  await p.addInitScript('(' + VIRTUAL + ')()');
  await p.goto(BASE + '?game=pop-party&splash=0');
  const pump = (n) => p.evaluate((n) => window.__pump(n), n);
  for (let i = 0; i < 600 && !(await p.evaluate(() => !!(window.__pose && window.__go))); i++) { await pump(5); await p.waitForTimeout(20); }
  for (let i = 0; i < 400 && !(await p.evaluate(() => window.__mode && ['play', 'starting', 'lineup'].includes(window.__mode()))); i++) { await pump(5); await p.waitForTimeout(10); }
  await p.evaluate(() => window.__go.toMenu());
  await pump(30);
  await p.evaluate(async () => { window.__ptm = await import('/tools/playtest/page.mjs'); });
  const started = p.evaluate(() => window.__ptm.start({ lineup: '3m', seed: 1, id: 'pop-party' }));
  for (let i = 0; i < 4000; i++) { await pump(2); await p.waitForTimeout(2); if (await Promise.race([started.then(() => true), new Promise((r) => setTimeout(() => r(false), 0))])) break; }
  await started;
  const start = () => p.evaluate(() => { const s = window.__start && window.__start(); return s ? { went: s.went } : null; });
  const tick = async () => { await p.evaluate(() => { const s = window.__start && window.__start(); if ((!s || !s.went) && window.__mode() !== 'results') window.__ptm.live(1 / 30); }); await pump(2); };
  for (let g = 0; g < 4000; g++) { const s = await start(); if (!s || s.went) break; await tick(); }
  await pump(60 * 25);

  const restyle = (title, line, look = '') => p.evaluate(({ title, line, look }) => {
    const s = document.querySelector('.screen.pause'), h = (t, c, x) => { const e = document.createElement(t); e.className = c; if (x) e.textContent = x; return e; };
    const name = s.querySelector('h3') && s.querySelector('.gk') ? window.__game().name : window.__game().name;
    const row = s.querySelector('.btnrow'), cubo = s.querySelector('.gbcubo');
    s.className = 'screen pmock'; s.replaceChildren();
    const pm = h('div', 'pm' + (look ? ' ' + look : '')), word = h('div', 'word'); word.dataset.t = title; word.append(h('span', '', title));
    const bar = h('div', 'rbar'); bar.append(row);
    pm.append(cubo, word, h('div', 'gname', name));
    if (line) pm.append(h('div', 'gline', line));
    pm.append(bar); s.append(pm);
  }, { title, line, look });

  /* 1. Paused */
  await p.evaluate(() => window.__go.openPause());
  await pump(40);
  await p.addStyleTag({ content: PAUSE_CSS });
  await restyle('Paused', '1:04 left');
  await pump(30);
  await p.waitForTimeout(500);
  await shot(p, 'p1-pause.jpg');
  const name = await p.evaluate(() => window.__game().name);
  const row = await p.evaluate(() => { document.querySelector('.pm').classList.add('lookB'); });
  await pump(5); await p.waitForTimeout(300);
  await shot(p, 'p1-pause-b.jpg');
  await p.evaluate(() => { const m = document.querySelector('.pm'); m.classList.remove('lookB'); m.classList.add('lookC'); });
  await pump(5); await p.waitForTimeout(300);
  await shot(p, 'p1-pause-c.jpg');
  await p.evaluate(() => document.querySelector('.pm').classList.remove('lookC'));

  /* 2. Still there? (the real overlay, opened the way main.js opens it) */
  await p.evaluate(() => document.querySelector('.screen.pmock').remove());
  await p.evaluate(async () => { const m = await import('/src/ui/screens.js'); m.stillOverlay(window.__game(), () => {}, () => {}, 'Home'); });
  await pump(40);
  await restyle('Still there?', 'Wave or step back in to carry on');
  await pump(30);
  await p.waitForTimeout(500);
  await shot(p, 'p2-still-there.jpg');
  await p.close();
}
