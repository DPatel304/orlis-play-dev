import { launch, URL } from './draw-common.mjs';
const b = await launch(), out = {};
for (const [page, l, t] of [['painted-kart','4m',20],['painted-kart','1c',32],['painted-two-headed','4m',60]]) for (const q of ['', '?p']){
  const p = await b.newPage(); await p.goto(URL + `tools/${page}.html${q}`); await p.waitForFunction(() => window.__ready); await p.evaluate(l => window.__start(l), l); await p.evaluate(t => window.__to(t), t);
  out[page + l + q] = await p.evaluate(() => { const A = (window.__g.view || window.__g.house).A; A.gov.locked = true; const c = document.getElementById('c').getContext('2d'), ms = []; for (let i = 0; i < 5; i++){ const s = performance.now(); window.__draw(); c.getImageData(0, 0, 1, 1); ms.push((performance.now() - s) / 2); } ms.sort((a, b) => a - b); return { ms: Math.round(ms[2]), ...window.__info() }; });
  console.log(page + l + q, JSON.stringify(out[page + l + q])); await p.close();
}
await b.close();
