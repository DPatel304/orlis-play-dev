/* How different two pictures are (PNG files), measured in headless Chromium so no image package is needed.
   Returns { changed } - the share of pixels (0..1) whose colour moved by more than a small amount - and, when `out` is given,
   writes a picture of the difference there (changed pixels in magenta over a faded copy of the first picture). */
import fs from 'node:fs';

export async function pictureDiff(browser, a, b, out = null){
  const page = await browser.newPage();
  try {
    const url = (f) => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
    const r = await page.evaluate(async ([ua, ub, wantOut]) => {
      const load = (u) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = u; });
      const [ia, ib] = await Promise.all([load(ua), load(ub)]);
      if (ia.width !== ib.width || ia.height !== ib.height) return { changed: 1, size: true };
      const W = ia.width, H = ia.height;
      const px = (img) => { const c = new OffscreenCanvas(W, H), x = c.getContext('2d'); x.drawImage(img, 0, 0); return x.getImageData(0, 0, W, H); };
      const da = px(ia).data, db = px(ib).data;
      const c = new OffscreenCanvas(W, H), x = c.getContext('2d'), o = x.createImageData(W, H);
      let n = 0;
      for (let i = 0; i < da.length; i += 4){
        const d = Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]);
        const hit = d > 48;
        if (hit) n++;
        if (wantOut){
          const g = (da[i] + da[i + 1] + da[i + 2]) / 3;
          o.data[i] = hit ? 255 : 200 + g * 0.2; o.data[i + 1] = hit ? 0 : 200 + g * 0.2; o.data[i + 2] = hit ? 200 : 200 + g * 0.2; o.data[i + 3] = 255;
        }
      }
      let png = null;
      if (wantOut){ x.putImageData(o, 0, 0); const blob = await c.convertToBlob({ type: 'image/png' }); png = await new Promise((res) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(',')[1]); fr.readAsDataURL(blob); }); }
      return { changed: n / (W * H), png };
    }, [url(a), url(b), !!out]);
    if (out && r.png) fs.writeFileSync(out, Buffer.from(r.png, 'base64'));
    return { changed: r.changed, size: !!r.size };
  } finally { await page.close(); }
}

/* Is a picture (nearly) one flat colour? Returns the share (0..1) of pixels that are within a small distance of the picture's most common colour. */
export async function flatShare(browser, file){
  const page = await browser.newPage();
  try {
    return await page.evaluate(async (u) => {
      const i = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = u; });
      const W = 160, H = Math.round(160 * i.height / i.width), c = new OffscreenCanvas(W, H), x = c.getContext('2d');
      x.drawImage(i, 0, 0, W, H);
      const d = x.getImageData(0, 0, W, H).data, count = new Map();
      for (let k = 0; k < d.length; k += 4){ const key = (d[k] >> 4) << 8 | (d[k + 1] >> 4) << 4 | (d[k + 2] >> 4); count.set(key, (count.get(key) || 0) + 1); }
      return Math.max(...count.values()) / (W * H);
    }, 'data:image/png;base64,' + fs.readFileSync(file).toString('base64'));
  } finally { await page.close(); }
}

/* Before and after side by side, half size, with a caption (for a change to the kit or shared art: tools/games-check.mjs). */
export async function sideBySide(browser, before, after, out, caption = ''){
  const page = await browser.newPage();
  try {
    const url = (f) => f && fs.existsSync(f) ? 'data:image/png;base64,' + fs.readFileSync(f).toString('base64') : null;
    const b64 = await page.evaluate(async ([ub, ua, cap]) => {
      const load = (u) => u ? new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = u; }) : null;
      const [ib, ia] = await Promise.all([load(ub), load(ua)]);
      const w = 640, h = 360, pad = 12, top = 44, c = new OffscreenCanvas(w * 2 + pad * 3, h + top + pad), x = c.getContext('2d');
      x.fillStyle = '#1d1b2c'; x.fillRect(0, 0, c.width, c.height);
      x.fillStyle = '#fff'; x.font = 'bold 20px sans-serif'; x.fillText(cap, pad, 28);
      x.font = '16px sans-serif'; x.fillStyle = '#bbb'; x.fillText('before (main)', pad + w - 110, 28); x.fillText('after (this change)', pad * 2 + w * 2 - 150, 28);
      for (const [img, i] of [[ib, 0], [ia, 1]]){
        const X = pad + i * (w + pad);
        if (img) x.drawImage(img, X, top, w, h); else { x.fillStyle = '#333'; x.fillRect(X, top, w, h); x.fillStyle = '#aaa'; x.fillText('(none)', X + w / 2 - 24, top + h / 2); }
      }
      const blob = await c.convertToBlob({ type: 'image/png' });
      return await new Promise((res) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(',')[1]); fr.readAsDataURL(blob); });
    }, [url(before), url(after), caption]);
    fs.writeFileSync(out, Buffer.from(b64, 'base64'));
  } finally { await page.close(); }
}

/* How different two pictures look from across the room: both shrunk to 32 x 18 (a blur that forgives things a few pixels to the side, which a
   game's moving pieces always are), then the average colour distance per cell, 0 (same) to 1 (black against white). */
export async function lookDiff(browser, a, b){
  const page = await browser.newPage();
  try {
    const url = (f) => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
    return await page.evaluate(async ([ua, ub]) => {
      const load = (u) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = u; });
      const small = (img) => { const c = new OffscreenCanvas(32, 18), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, 32, 18); return x.getImageData(0, 0, 32, 18).data; };
      const [da, db] = (await Promise.all([load(ua), load(ub)])).map(small);
      let sum = 0;
      for (let i = 0; i < da.length; i += 4) sum += (Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2])) / (3 * 255);
      return sum / (da.length / 4);
    }, [url(a), url(b)]);
  } finally { await page.close(); }
}
