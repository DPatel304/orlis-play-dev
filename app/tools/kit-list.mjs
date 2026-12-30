#!/usr/bin/env node
/* The list of what games may ask the toolbox for (0304): every name in the kit, and the core of it, the names three games or more use.
   As long as a name on the list keeps working, what is behind it can be rewritten without touching a game.

   The live names (kit/live.mjs, 0300) are on it too: a game already downloaded asks the app for those as it starts, so losing one breaks it on every TV.

   Usage (from app/):  node tools/kit-list.mjs            the core, with how many games use each, and what no game uses
                       node tools/kit-list.mjs --write    after adding a name on purpose: kit/names.json and docs/kit-list.md (a name is never taken off: 0140)
   test/kit-list.test.mjs fails when the kit and the list differ. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { exportsOf as liveNames } from '../kit/live.mjs';

const APP = fileURLToPath(new URL('..', import.meta.url)), at = (...p) => path.join(APP, ...p), CORE = 3;
export const KITS = ['index', '3d'];
export const exportsOf = async (kit) => Object.keys(await import(`../kit/${kit}.js`)).sort();
/* what downloaded games ask of the app: ['ui/crew crew', ...] */
export const liveNow = async () => Object.entries(await liveNames()).flatMap(([part, names]) => names.map(n => `${part} ${n}`)).sort();
export const listed = () => JSON.parse(fs.readFileSync(at('kit', 'names.json'), 'utf8'));

/* { name: [the games that use it] } for one kit file */
export function usedBy(kit){
  const out = {};
  for (const id of fs.readdirSync(at('src', 'games')).filter(d => fs.existsSync(at('src', 'games', d, 'orlis.json'))))
    for (const f of fs.readdirSync(at('src', 'games', id), { recursive: true }).map(String).filter(f => f.endsWith('.js')))
      for (const [, names, from] of fs.readFileSync(at('src', 'games', id, f), 'utf8').matchAll(/import\s*\{([^}]*)\}\s*from\s*'[^']*kit\/(\w+)\.js'/g))
        if (from === kit) for (const n of names.replace(/\/\*[\s\S]*?\*\//g, '').split(',').map(s => s.trim().split(/\s+as\s+/)[0]).filter(Boolean)) (out[n] ??= new Set()).add(id);
  return Object.fromEntries(Object.entries(out).map(([n, s]) => [n, [...s]]));
}

if (process.argv[1] === fileURLToPath(import.meta.url)){
  const now = {}, doc = ['# What games ask the toolbox for', '', 'Made by `node tools/kit-list.mjs --write` (0304). The core: the names three games or more use, the most used first. Reach for these first, and never change what one means.', ''];
  for (const kit of KITS){
    const names = await exportsOf(kit), use = usedBy(kit), n = (x) => use[x]?.length || 0, core = names.filter(x => n(x) >= CORE).sort((a, b) => n(b) - n(a) || (a < b ? -1 : 1));
    now[kit] = { core: [...core].sort(), more: names.filter(x => n(x) < CORE) };
    console.log(`kit/${kit}.js: ${names.length} names, ${core.length} in the core\n  core: ${core.map(x => `${x} ${n(x)}`).join(', ')}\n  used by no game: ${names.filter(x => !n(x)).join(', ')}\n`);
    doc.push(`## kit/${kit}.js: ${core.length} core names of ${names.length}`, '', core.map(x => `\`${x}\` (${n(x)})`).join(', '), '');
  }
  now.live = await liveNow();
  if (process.argv.includes('--write')){
    const old = fs.existsSync(at('kit', 'names.json')) ? listed() : null;
    const all = (l) => [...KITS.flatMap(k => [...l[k].core, ...l[k].more].map(x => `${k} ${x}`)), ...(l.live || [])], have = all(now), gone = old ? all(old).filter(x => !have.includes(x)) : [];
    if (gone.length){ console.error(`the kit lost ${gone.join(', ')}: a name is never removed (0140), since games already downloaded may use it. Keep it, and let it point to the new way.`); process.exit(1); }
    fs.writeFileSync(at('kit', 'names.json'), JSON.stringify(now, null, 1) + '\n'); fs.writeFileSync(at('..', 'docs', 'kit-list.md'), doc.join('\n').trimEnd() + '\n');
  }
}
