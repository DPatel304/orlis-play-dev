/* Your family's real bodies, measured from saved tracking recordings, for the playtest rig (docs/playtest/family-sessions.md).

     cd app && node tools/family-bodies.mjs ../.family/*.json.gz [--out ../.family/family-bodies.json]
     node tools/playtest.mjs --games pop-party --lineups 1c,2m,4m --family      # the rig with those bodies instead of its made-up ones

   Reads each look's body points (Settings > Testing > Save recording: points only, never the picture), sorts each body into grown-up
   or child by its size in the picture, and writes the medians the rig is built from: height in the picture (pic), where the feet stand
   (feetY) and arm length (arm, a share of the height, from the longest reaches). Numbers only: no recording is copied anywhere.
   The recordings and this file stay in .family/ (git ignores it): the repository is public. */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { L } from '../src/tracking/pose-shared.js';
import { KINDS, A } from './playtest/rig.mjs';

const SPLIT = 0.52;                                  /* nose to ankles, in picture heights: the rig's adult is about 0.66, its child about 0.38 */
const mid = (a) => a.length ? a.slice().sort((x, y) => x - y)[a.length >> 1] : null;
const p95 = (a) => a.length ? a.slice().sort((x, y) => x - y)[Math.floor(a.length * 0.95)] : null;
const r3 = (v) => v == null ? null : Math.round(v * 1000) / 1000;

/* looks: an iterable of people, each 33 points { x, y, v } as the tracker got them. Gives { adult, child }: { n, pic, feetY, arm } or null. */
export function measure(people){
  const got = { adult: { h: [], feet: [], arm: [] }, child: { h: [], feet: [], arm: [] } };
  for (const lm of people){
    const ok = (i) => lm[i] && (lm[i].v ?? 1) > 0.5;
    if (![L.NOSE, L.L_SHOULDER, L.R_SHOULDER, L.L_ANKLE, L.R_ANKLE].every(ok)) continue;
    const ankY = (lm[L.L_ANKLE].y + lm[L.R_ANKLE].y) / 2, span = ankY - lm[L.NOSE].y;
    if (span < 0.15) continue;                       /* (too small or folded up to say) */
    const kind = span > SPLIT ? 'adult' : 'child', K = KINDS[kind], g = got[kind], h = span / (K.ankle - K.nose);
    g.h.push(h); g.feet.push(ankY + (1 - K.ankle) * h);
    for (const [s, w] of [[L.L_SHOULDER, L.L_WRIST], [L.R_SHOULDER, L.R_WRIST]]) if (ok(w)) g.arm.push(Math.hypot((lm[w].x - lm[s].x) * A, lm[w].y - lm[s].y) / h);
  }
  const out = {};
  for (const [kind, g] of Object.entries(got)) out[kind] = g.h.length ? { n: g.h.length, pic: r3(mid(g.h)), feetY: r3(mid(g.feet)), arm: r3(p95(g.arm)) } : null;
  return out;
}

if (process.argv[1] && process.argv[1].endsWith('family-bodies.mjs')){
  const argv = process.argv.slice(2), files = argv.filter((a, i) => !a.startsWith('--') && argv[i - 1] !== '--out');
  const out = argv.includes('--out') ? argv[argv.indexOf('--out') + 1] : '../.family/family-bodies.json';
  if (!files.length){ console.error('usage: node tools/family-bodies.mjs <recording> [...] [--out file]'); process.exit(2); }
  const { load } = await import('./replay.mjs');
  const { unpack } = await import('../src/tracking/recorder.js');
  const people = (function* (){ for (const f of files) for (const look of load(f).frames) for (const p of look.p) yield unpack(p); })();
  const m = measure(people);
  const prof = { orlis: 'family-bodies', v: 1, made: new Date().toISOString().slice(0, 10), recordings: files.length, ...m };
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify(prof, null, 1));
  const rig = { adult: KINDS.adult, child: { ...KINDS.child, pic: KINDS.adult.pic * 0.6 } };
  for (const k of ['adult', 'child']) console.log(m[k] ? `${k}: ${m[k].n} looks, height ${m[k].pic} (rig ${r3(rig[k].pic)}), feet at ${m[k].feetY} (rig ${rig[k].feetY}), arm ${m[k].arm} (rig ${rig[k].arm})` : `${k}: none seen`);
  console.log('written', out);
}
