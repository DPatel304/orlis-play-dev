#!/usr/bin/env node
/* How big each game and each screen is, against its own limit (app/budget.json, units), so a heavy one is seen by name and not only in the whole app's size.
   (A game's own art and song are not in "other": they count toward what a TV downloads, which has its own limit: downloadSizes below.)
   Usage (from app/):  node tools/sizes.mjs        every one, the nearest its limit first (test/size-limits.test.mjs and the Games and Home check use the same numbers) */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = fileURLToPath(new URL('..', import.meta.url));
const { units } = JSON.parse(fs.readFileSync(path.join(APP, 'budget.json'), 'utf8'));
const KB = (n) => Math.round(n / 1024);

/* [{ id, kind, code, other (KB), limit: { code, other }, share (of its limit, the fuller of the two) }] */
export function unitSizes(){
  const of = (kind, dir) => fs.readdirSync(path.join(APP, dir), { withFileTypes: true }).filter(d => d.isDirectory() && (kind === 'screen' || fs.existsSync(path.join(APP, dir, d.name, 'orlis.json')))).map(({ name: id }) => {
    const files = fs.readdirSync(path.join(APP, dir, id), { recursive: true }).map(f => path.join(APP, dir, id, String(f))).filter(f => !/^(art[\\/]|song\.ogg$)/.test(path.relative(path.join(APP, dir, id), f)) && fs.statSync(f).isFile());
    const sum = (code) => KB(files.filter(f => f.endsWith('.js') === code).reduce((n, f) => n + fs.statSync(f).size, 0));
    const limit = { ...units[kind], ...units.own[id] }, code = sum(true), other = sum(false);
    return { id, kind, code, other, limit, share: Math.max(code / limit.code, other / limit.other) };
  });
  return [...of('game', 'src/games'), ...of('screen', 'src/ui')].sort((a, b) => b.share - a.share);
}
export const overLimit = () => unitSizes().filter(u => u.share > 1).map(u => ({ ...u,
  words: `${u.id} is over its own size limit: code ${u.code} KB of ${u.limit.code}, the rest ${u.other} KB of ${u.limit.other}. Make it smaller, or give it a bigger limit in app/budget.json (units, own) and say why.` }));

/* [{ id, download, song (KB), limit }] for each game on Home or in LABS: what a TV downloads when it is picked, the biggest first */
export async function downloadSizes(){
  const { downloads } = await import('../kit/download-build.mjs');
  return Object.entries(await downloads()).map(([id, d]) => ({ id, download: KB(d.game), song: KB(d.song), limit: { ...units.game, ...units.own[id] } })).sort((a, b) => b.download - a.download);
}

if (process.argv[1] === fileURLToPath(import.meta.url)){
  const down = new Map((await downloadSizes()).map(d => [d.id, d]));
  for (const u of unitSizes()) console.log(`${String(Math.round(u.share * 100)).padStart(4)}%  ${u.id.padEnd(26)} code ${String(u.code).padStart(4)} of ${u.limit.code} KB, other ${String(u.other).padStart(4)} of ${u.limit.other} KB${down.has(u.id) ? `, download ${String(down.get(u.id).download).padStart(4)} of ${u.limit.download} KB, song ${down.get(u.id).song} KB` : ''}`);
}
