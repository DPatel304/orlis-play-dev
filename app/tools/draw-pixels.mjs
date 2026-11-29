/* Pixel match for drawing changes: render every game at fixed seeds and fixed times, save the pictures, and later compare new pictures with them.

     cd app && npx vite --port 5191 --strictPort &                    # the dev server, first
     node tools/draw-pixels.mjs --save /tmp/before                    # on the code as it is now: one PNG per game and moment
     ... change the drawing code ...
     node tools/draw-pixels.mjs --compare /tmp/before                 # draw again, compare, print the numbers
     node tools/draw-pixels.mjs --compare /tmp/before --shots ../docs/draw-speed --show pop-party,leaf-pile
                                                                      # also keep before / after / diff PNGs (960 wide) for those games
     node tools/draw-pixels.mjs --compare /tmp/a --save /tmp/b        # (the second run alone shows the noise: same code twice should say 0)

   The page's clock is virtual and Math.random is seeded (draw-common.mjs), the rig's bodies play the game for 20 seconds, then 150 more frames
   are stepped and drawn (every frame, so caches see repeats); pictures are taken at frames 0, 10, 60 and 150 of those (--at 0,10,60,150).
   Per picture the numbers are: mean absolute difference per colour channel (0-255), the share of pixels that differ by more than 8 anywhere,
   the largest single difference, and the worst 64x64 block's mean difference (a visible patch would show there). Exit code 1 if a mean is
   above --mean (default 1.0) or a block mean above --block (default 8: a 1-pixel ring on a dark outline that moved by a pixel is worth about 10 in one block, and invisible).
   Also --scales 1,0.6667 (default 1), --games a,b. */
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { deflateSync, inflateSync } from 'node:zlib';
import { join } from 'node:path';
import { launch, prepare, ALL } from './draw-common.mjs';

const argv = process.argv.slice(2);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : true); };
const GAMES = opt('games') ? String(opt('games')).split(',') : ALL;
const SCALES = String(opt('scales', '1')).split(',').map(Number);
const AT = String(opt('at', '0,10,60,150')).split(',').map(Number);
const SAVE = opt('save'), COMPARE = opt('compare'), SHOTS = opt('shots'), SHOW = opt('show') ? String(opt('show')).split(',') : [];
const MEAN_MAX = +opt('mean', 1.0), BLOCK_MAX = +opt("block", 8);
const BLOCK = 64;

/* ---------- PNG, just enough: 8-bit RGBA, no interlace (what the browser writes, and what this writes) ---------- */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++){ let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc = (buf) => { let c = 0xFFFFFFFF; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
function encodePNG(w, h, rgba){
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++){ raw[y * (w * 4 + 1)] = 0; Buffer.from(rgba.buffer, rgba.byteOffset + y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]);
}
function decodePNG(buf){
  let p = 8, w = 0, h = 0, ct = 0; const idat = [];
  while (p < buf.length){
    const len = buf.readUInt32BE(p), type = buf.toString('latin1', p + 4, p + 8), d = buf.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR'){ w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; if (d[8] !== 8 || d[12]) throw new Error('png: only 8-bit, no interlace'); }
    else if (type === 'IDAT') idat.push(d);
    p += 12 + len;
  }
  const bpp = ct === 6 ? 4 : ct === 2 ? 3 : 0; if (!bpp) throw new Error('png: colour type ' + ct);
  const raw = inflateSync(Buffer.concat(idat)), stride = w * bpp, out = new Uint8Array(w * h * 4);
  let prev = new Uint8Array(stride);
  for (let y = 0; y < h; y++){
    const f = raw[y * (stride + 1)], line = new Uint8Array(raw.buffer, raw.byteOffset + y * (stride + 1) + 1, stride).slice();
    for (let i = 0; i < stride; i++){
      const a = i >= bpp ? line[i - bpp] : 0, b = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
      line[i] = (line[i] + (f === 0 ? 0 : f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : (() => { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); return pa <= pb && pa <= pc ? a : pb <= pc ? b : c; })())) & 255;
    }
    for (let x = 0; x < w; x++){ const o = (y * w + x) * 4; out[o] = line[x * bpp]; out[o + 1] = line[x * bpp + 1]; out[o + 2] = line[x * bpp + 2]; out[o + 3] = bpp === 4 ? line[x * bpp + 3] : 255; }
    prev = line;
  }
  return { w, h, rgba: out };
}
/* half size, by averaging 2x2 (for the small before / after / diff pictures) */
function half(img){
  const w = img.w >> 1, h = img.h >> 1, o = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let k = 0; k < 4; k++){
    const i = ((2 * y) * img.w + 2 * x) * 4 + k; o[(y * w + x) * 4 + k] = (img.rgba[i] + img.rgba[i + 4] + img.rgba[i + img.w * 4] + img.rgba[i + img.w * 4 + 4] + 2) >> 2;
  }
  return { w, h, rgba: o };
}

/* ---------- the comparison ---------- */
function compare(A, B){
  const n = A.w * A.h; let sum = [0, 0, 0], big = 0, max = 0;
  const bw = Math.ceil(A.w / BLOCK), bh = Math.ceil(A.h / BLOCK), blocks = new Float64Array(bw * bh), counts = new Uint32Array(bw * bh);
  const diff = new Uint8Array(n * 4);
  for (let y = 0; y < A.h; y++) for (let x = 0; x < A.w; x++){
    const o = (y * A.w + x) * 4; let m = 0, s = 0;
    for (let k = 0; k < 3; k++){ const d = Math.abs(A.rgba[o + k] - B.rgba[o + k]); sum[k] += d; if (d > m) m = d; s += d; }
    if (m > 8) big++; if (m > max) max = m;
    const bi = ((y / BLOCK) | 0) * bw + ((x / BLOCK) | 0); blocks[bi] += s / 3; counts[bi]++;
    /* (the diff picture: grey paper, with differences in red, eight times stronger) */
    const v = Math.min(255, m * 8); diff[o] = v ? 255 : 235; diff[o + 1] = v ? 255 - v : 235; diff[o + 2] = v ? 255 - v : 235; diff[o + 3] = 255;
  }
  let worst = 0, wi = 0; for (let i = 0; i < blocks.length; i++){ const m = blocks[i] / counts[i]; if (m > worst){ worst = m; wi = i; } }
  return { mean: sum.map(v => +(v / n).toFixed(4)), bigShare: +(big / n * 100).toFixed(4), max, worstBlock: +worst.toFixed(3), worstAt: [(wi % bw) * BLOCK, ((wi / bw) | 0) * BLOCK], diff: { w: A.w, h: A.h, rgba: diff } };
}

/* ---------- in the page: step and draw, handing back a picture at each wanted frame ---------- */
const RENDER = ({ scale, at }) => {
  const W = Math.round(1920 * scale), H = Math.round(1080 * scale), B = window.__bench;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
  window.__seed(7);
  const out = [], last = Math.max(...at);
  for (let f = 0; f <= last; f++){
    B.step(1 / 30, W, H); B.draw(c, W, H);
    if (at.includes(f)) out.push(cv.toDataURL('image/png').slice(22));
  }
  return out;
};

async function main(){
  if (!SAVE && !COMPARE){ console.log('say --save DIR or --compare DIR (see the top of this file)'); process.exit(2); }
  const b = await launch(opt('chrome'));
  let bad = 0; const rows = [];
  for (const g of GAMES) for (const scale of SCALES){
    let p;
    try {
      p = await prepare(b, g, { virtual: true });
      const shots = await p.evaluate(RENDER, { scale, at: AT });
      for (let i = 0; i < AT.length; i++){
        const name = `${g.replace('@', '-')}@${scale}-f${AT[i]}`, png = Buffer.from(shots[i], 'base64');
        if (SAVE){ mkdirSync(SAVE, { recursive: true }); writeFileSync(join(SAVE, name + '.png'), png); }
        if (COMPARE){
          const ref = join(COMPARE, name + '.png');
          if (!existsSync(ref)){ console.log(name, 'no reference'); continue; }
          const A = decodePNG(readFileSync(ref)), N = decodePNG(png), r = compare(A, N);
          const ok = Math.max(...r.mean) <= MEAN_MAX && r.worstBlock <= BLOCK_MAX; if (!ok) bad++;
          rows.push({ name, ...r, diff: undefined });
          console.log(`${ok ? 'ok ' : 'BAD'} ${name}  mean RGB ${r.mean.join(' ')}  >8: ${r.bigShare}%  max ${r.max}  worst ${BLOCK}px block ${r.worstBlock} at ${r.worstAt}`);
          if (SHOTS && SHOW.includes(g) && AT[i] === AT[AT.length > 2 ? 2 : AT.length - 1]){
            mkdirSync(SHOTS, { recursive: true });
            for (const [tag, img] of [['before', A], ['after', N], ['diff', r.diff]]) { const h = half(img); writeFileSync(join(SHOTS, `${g.replace('@', '-')}-${tag}.png`), encodePNG(h.w, h.h, h.rgba)); }
          }
        }
      }
    } catch (e){ console.log(g, scale, 'ERR', String(e.message).slice(0, 300)); bad++; }
    if (p) await p.close();
  }
  await b.close();
  if (COMPARE){ const worstMean = Math.max(0, ...rows.map(r => Math.max(...r.mean))), worstBlock = Math.max(0, ...rows.map(r => r.worstBlock)); console.log(`\n${rows.length} pictures: worst mean ${worstMean.toFixed(4)}, worst block ${worstBlock}; ${bad} over the limits`); }
  process.exit(bad ? 1 : 0);
}
main();
