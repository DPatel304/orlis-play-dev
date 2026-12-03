/* Stills for decision 0092 in the REAL app (the shell, the HUD), played by the playtest rig's bodies: a big moment in Rocket Race (Freeze!) and in Leaf Pile (Get ready to jump!),
   the score pop-up in Pop Party and Leaf Pile, and a 3-player round showing one colour for each child in the pill, the avatar on How to play and the results stage.
     cd app && DRAW_URL=http://127.0.0.1:PORT/ node tools/consistency-shots.mjs [--out ../docs/consistency] */
import { mkdtempSync, rmSync, mkdirSync, existsSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { launch, URL } from './draw-common.mjs';

const argv = process.argv.slice(2);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const OUT = resolve(opt('out', '../docs/consistency'));
const ONLY = opt('only', 'all'), VIDEO = !argv.includes('--no-video'), CARD = opt('card', null);
const VW = +opt('w', 1920), VH = +opt('h', 1080);
mkdirSync(OUT, { recursive: true });
let failed = 0;
const check = (what, ok, got) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${ok ? '' : '  got: ' + JSON.stringify(got)}`); if (!ok) failed++; };

const VIRTUAL = () => {
  let now = 1000, id = 1; const timers = new Map(); let rafs = [];
  let a = 1; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  performance.now = () => now; Date.now = () => 1.7e12 + now;
  window.setTimeout = (fn, ms = 0, ...r) => { const i = id++; timers.set(i, { fn, at: now + Math.max(0, +ms || 0), r, every: 0 }); return i; };
  window.setInterval = (fn, ms = 0, ...r) => { const i = id++; timers.set(i, { fn, at: now + Math.max(1, +ms || 0), r, every: Math.max(1, +ms || 0) }); return i; };
  window.clearTimeout = window.clearInterval = (i) => { timers.delete(i); };
  window.requestAnimationFrame = (cb) => { const i = id++; rafs.push([i, cb]); return i; };
  window.cancelAnimationFrame = (i) => { rafs = rafs.filter(r => r[0] !== i); };
  window.__pump = (frames = 1) => {
    for (let f = 0; f < frames; f++){
      now += 1000 / 60;
      for (;;){ let best = null, bi = 0; for (const [i, t] of timers) if (t.at <= now && (!best || t.at < best.at || (t.at === best.at && i < bi))){ best = t; bi = i; } if (!best) break; if (best.every) best.at += best.every; else timers.delete(bi); try { best.fn(...best.r); } catch (e) { console.error(e); } }
      const run = rafs; rafs = []; for (const [, cb] of run){ try { cb(now); } catch (e) { console.error(e); } }
    }
  };
};

const b = await launch();

/* one game, from a fresh page, to the moment its round has been made (How to play has just begun). what(rig) takes the pictures and checks. */
async function round({ id, lineup, seed = 1, what }){
  const p = await b.newPage({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1 });
  p.on('pageerror', e => console.log('pageerror', e.message.slice(0, 300))); p.on('console', m => { if (m.type() === 'error') console.log('console.error', m.text().slice(0, 300)); });
  await p.addInitScript(`(${VIRTUAL})()`);
  await p.addInitScript(() => { window.__songLog = []; });
  await p.goto(URL + `?game=${id}&splash=0`);
  const pump = (n) => p.evaluate((n) => window.__pump(n), n);
  for (let i = 0; i < 600 && !(await p.evaluate(() => !!(window.__pose && window.__go))); i++){ await pump(5); await p.waitForTimeout(20); }
  for (let i = 0; i < 400 && !(await p.evaluate(() => window.__mode && ['play', 'starting', 'lineup'].includes(window.__mode()))); i++){ await pump(5); await p.waitForTimeout(10); }
  /* (the address already started this game once: back to Home, so the rig's own start is the only one and a new round is always made) */
  await p.evaluate(() => window.__go.toMenu()); await pump(30);
  await p.evaluate(async () => {
    window.__ptm = await import('/tools/playtest/page.mjs');
    /* (what the song and the music were asked, and when on the page's clock) */
    const s = window.__song, m = window.__music, log = window.__songLog;
    if (s && s.start){ const o = s.start.bind(s); s.start = (...a) => { log.push(['song', performance.now()]); return o(...a); }; }
    if (m && m.start){ const o = m.start.bind(m); m.start = (...a) => { log.push(['music', performance.now()]); return o(...a); }; }
  });
  const started = p.evaluate(({ seed, lineup, id }) => window.__ptm.start({ lineup, seed, id }), { seed, lineup, id });
  for (let i = 0; i < 4000; i++){ await pump(2); await p.waitForTimeout(2); if (await Promise.race([started.then(() => true), new Promise(r => setTimeout(() => r(false), 0))])) break; }
  await started;
  const rig = {
    p, pump,
    start: () => p.evaluate(() => { const s = window.__start && window.__start(); return s ? { t: s.t, went: s.went, how: s.how, own: s.own, go: s.times.go, ready: s.times.ready, done: s.done } : null; }),
    clock: () => p.evaluate(() => window.__round().t),
    score: () => p.evaluate(() => (window.__round().score || []).slice(0, 4)),
    mode: () => p.evaluate(() => window.__mode()),
    /* one 1/30 s picture step: while the game waits, the bodies move by the rig's own step (once GO has happened the game's own step feeds them) */
    tick: async () => { await p.evaluate(() => { const s = window.__start && window.__start(); if (!s || !s.went) window.__ptm.live(1 / 30); }); await pump(2); },
    toStart: async (t) => { for (let g = 0; g < 4000; g++){ const s = await rig.start(); if (!s || s.t >= t) return; await rig.tick(); } },
    toPlay: async (secs) => { for (let g = 0; g < 4000; g++){ if (await rig.clock() >= secs) return; await rig.tick(); } },
    shot: async (name) => { await p.screenshot({ path: join(OUT, name + '.jpg'), type: 'jpeg', quality: 88 }); const s = await rig.start(); console.log('still', name, 'start', s && s.t.toFixed(2), 'game t', (await rig.clock()).toFixed(2)); },
  };
  try { await what(rig); } finally { await p.close(); }
}


const playTo=async(r,t)=>{ for(let g=0;g<20000;g++){ if(await r.clock()>=t) return; await r.tick(); } };
await round({ id:'rocket-race', lineup:'3m', what: async (r)=>{
  await r.toStart(5.6);
  for(let g=0;g<4000;g++){ const s=await r.start(); if(!s||s.went) break; await r.tick(); }
  await playTo(r, 28.55); await r.shot('c1-rocket-race-freeze');
}});
await round({ id:'leaf-pile', lineup:'3m', what: async (r)=>{
  for(let g=0;g<4000;g++){ const s=await r.start(); if(!s||s.went) break; await r.tick(); }
  await playTo(r, 20.7); await r.shot('c2a-leaf-pile-gust');
  await playTo(r, 75.9); await r.shot('c2-leaf-pile-get-ready-to-jump');
}});
await round({ id:'leaf-pile', lineup:'3m', what: async (r)=>{
  for(let g=0;g<4000;g++){ const s=await r.start(); if(!s||s.went) break; await r.tick(); }
  await playTo(r, 14);
  await r.p.evaluate(()=>{ const g=window.__round(); const c=window.__crew; g.j.score(1920*0.5,1080*0.62,5,{color:window.__pose.players[1].color,level:2}); });
  for(let i=0;i<8;i++) await r.tick();
  await r.shot('c4-leaf-pile-score-pop');
}});
await round({ id:'pop-party', lineup:'3m', what: async (r)=>{
  await r.toStart(3.4); await r.shot('c5b-how-to-play-avatars');
  for(let g=0;g<4000;g++){ const s=await r.start(); if(!s||s.went) break; await r.tick(); }
  let got=false;
  for(let g=0;g<4000&&!got;g++){ await r.tick(); got=await r.p.evaluate(()=>{ const j=window.__round().j; return j.pops.length>0 && j.pops.some(p=>p.age>0.12&&p.age<0.3); }); }
  await r.shot('c3-pop-party-score-pop');
  await r.p.evaluate(()=>{ const g=window.__round(); g.j.score(1920*0.45,1080*0.5,9,{color:window.__pose.players[2].color,level:3}); });
  for(let i=0;i<7;i++) await r.tick();
  await r.shot('c3b-pop-party-combo-pop');
  console.log('colours', await r.p.evaluate(()=>({ pill: window.__pose.players.slice(0,3).map(p=>p.color), crew: [0,1,2].map(i=>window.__crew.colorOf(i)), look: [0,1,2].map(i=>window.__crew.lookOf(i).colour) })));
  await r.p.evaluate(()=>window.__finish());
  for(let g=0;g<6000&&(await r.mode())!=='results';g++) await r.pump(2);
  for(let g=0;g<330;g++) await r.pump(2);
  await r.p.evaluate(()=>{ const sc=window.__scene(); sc&&sc.skip&&sc.skip(); });
  for(let g=0;g<200;g++) await r.pump(2);
  await r.shot('c5c-results-stands');
}});
await b.close();
console.log(failed?'FAILED':'done');
