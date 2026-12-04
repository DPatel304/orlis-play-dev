/* The before-after sheets: today's tour still on the left, the mock on the right, drawn in a page and saved as a JPEG (no new dependencies). */
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), tour = join(here, '../tour');
const uri = (f) => 'data:image/jpeg;base64,' + readFileSync(f).toString('base64');

const SHEETS = [
  ['before-after-discover.jpg', [['042-discover-top.jpg', 'd2-discover-owner.jpg', 'Owner view'], ['043-discover-store-game-focused.jpg', 'd1-discover.jpg', 'Family view']]],
  ['before-after-create.jpg', [['047-create-start.jpg', 'c1-create.jpg', 'Create landing'], [null, 'c2-create-with-games.jpg', 'with two made games']]],
  ['before-after-pause.jpg', [['120-pause-card.jpg', 'p1-pause.jpg', 'Pause card'], [null, 'p2-still-there.jpg', 'Still there?']]]
];

export async function compare(b) {
  for (const [out, rows] of SHEETS) {
    const body = rows.map(([before, after, label]) => `<div class="row"><figure>${before ? `<img src="${uri(join(tour, before))}">` : '<div class="none">no tour still of this</div>'}<figcaption>Today${before ? '' : ''}</figcaption></figure><figure><img src="${uri(join(here, after))}"><figcaption>Mock: ${label}</figcaption></figure></div>`).join('');
    const p = await b.newPage({ viewport: { width: 2400, height: 400 }, deviceScaleFactor: 1 });
    await p.setContent(`<style>body{margin:0;background:#15112b;font:600 26px Outfit,system-ui,sans-serif;color:#fff;width:2400px}.row{display:flex;gap:16px;padding:16px 16px 0}figure{margin:0;width:1176px}img,.none{width:1176px;height:661px;display:block;border-radius:10px;object-fit:cover;background:#2a2547}.none{display:grid;place-items:center;color:#8a84b0;font-size:22px}figcaption{padding:8px 4px 4px;opacity:.85}</style>${body}`);
    await p.waitForTimeout(300);
    await p.screenshot({ path: join(here, out), type: 'jpeg', quality: 88, fullPage: true });
    await p.close();
  }
}
