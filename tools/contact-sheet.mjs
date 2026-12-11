/* One small picture made of several: so a thread looks at one image (about 1,500 tokens) instead of one per still.

     node tools/contact-sheet.mjs out.jpg a.png b.png c.png ...   [--cols 3] [--width 1600]

   Each picture becomes one cell of a grid (16:9 cells, in the order given), the whole sheet --width pixels wide (1600 by default).
   For looking only: the full-size stills stay as they are for the owner. Needs ffmpeg (as the song tools do). */
import { execFileSync } from 'node:child_process';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); if (i < 0) return d; const v = Number(args[i + 1]); args.splice(i, 2); return v; };
const cols0 = opt('--cols', 0), width = opt('--width', 1600);
const [out, ...pics] = args;
if (!out || !pics.length){ console.error('node tools/contact-sheet.mjs out.jpg a.png b.png ... [--cols 3] [--width 1600]'); process.exit(1); }
const cols = cols0 || Math.min(pics.length, pics.length <= 4 ? 2 : 3), rows = Math.ceil(pics.length / cols);
const cw = Math.floor(width / cols / 2) * 2, ch = Math.floor(cw * 9 / 16 / 2) * 2;
const cells = pics.map((_, i) => `[${i}:v]scale=${cw}:${ch}:force_original_aspect_ratio=decrease,pad=${cw}:${ch}:(ow-iw)/2:(oh-ih)/2:color=white,setsar=1[c${i}]`);
const layout = pics.map((_, i) => `${(i % cols) * cw}_${Math.floor(i / cols) * ch}`).join('|');
const n = pics.length;
const tail = n === 1 ? `[c0]pad=${cols * cw}:${rows * ch}:0:0:color=white[o]`
  : `${pics.map((_, i) => `[c${i}]`).join('')}xstack=inputs=${n}:layout=${layout}:fill=white[s];[s]pad=${cols * cw}:${rows * ch}:0:0:color=white[o]`;
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...pics.flatMap(p => ['-i', p]), '-filter_complex', [...cells, tail].join(';'), '-map', '[o]', '-frames:v', '1', '-q:v', '4', out], { stdio: 'inherit' });
console.log(`${out}: ${pics.length} pictures, ${cols} x ${rows}, ${cols * cw} x ${rows * ch}`);
