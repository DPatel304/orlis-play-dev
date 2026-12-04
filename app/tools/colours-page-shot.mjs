/* One still of a canvas page of the dev server (the sheets under tools/): the page is loaded, waited for until it says window.__ready, and photographed.
     cd app && node tools/colours-page-shot.mjs <page url> <out.jpg> [width height]
   Used for decision 0108's before / after stills of art that is not on screen in a short round (Sky Painter's octopus, Pterry Flight's long-neck): the same page against the old code and the new. */
import { launch } from './draw-common.mjs';
const [url, out, w = 1920, h = 1080] = process.argv.slice(2);
const b = await launch();
const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
p.on('pageerror', e => console.log('pageerror', String(e).slice(0, 200)));
await p.goto(url);
await p.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
await p.waitForTimeout(300);
await p.screenshot({ path: out, type: 'jpeg', quality: 88 });
console.log('still', out);
await b.close();
