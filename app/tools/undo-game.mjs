#!/usr/bin/env node
/* Put one game back to an older version, without touching any other (0305).
     node tools/undo-game.mjs leaf-pile              the version before the one out now
     node tools/undo-game.mjs leaf-pile 261230.1910  that version
     node tools/undo-game.mjs leaf-pile stable       the one out when Dharmesh last said "stable" (Mark stable); all stable: every game
     node tools/undo-game.mjs leaf-pile off          the game's own code again (do this in the change that fixes it)
   Writes "hold" in the game's orlis.json. Once that is merged, the games feed sends the old version out again under a new number (kit/build-feed.mjs). */
import { readFileSync, writeFileSync } from 'node:fs';
import { FEED } from '../../server/src/games-feed.js';

const file = (id) => new URL(`../src/games/${id}/orlis.json`, import.meta.url);
const list = async (name) => { const r = await fetch(FEED + name); if (!r.ok) throw new Error(`${name}: ${r.status}`); return new Map((await r.json()).games.map(g => [g.id, g])); };

/* an orlis.json's text, holding this version (null: none) */
export const holding = (text, version) => {
  const free = text.replace(/\n  "hold": "[^"]*",/, '');
  return version ? free.replace(/\n  "id": "[^"]*",/, (id) => `${id}\n  "hold": "${version}",`) : free;
};
/* the version before the one out now, or before the one it is held at; g: its entry in games.json */
export const before = (g) => { const all = [g.version, ...(g.was || [])]; return all[all.indexOf(g.hold || g.version) + 1]; };

if (process.argv[1]?.endsWith('undo-game.mjs')){
  const [id, to] = process.argv.slice(2), now = await list('games.json'), stable = to === 'stable' && await list('stable.json');
  const ids = id === 'all' && stable ? [...now.keys()].filter(i => stable.has(i) && stable.get(i).code !== now.get(i).code) : [id];
  for (const i of ids){
    if (!now.has(i)) throw new Error(`No game ${i} on Home`);
    const v = to === 'off' ? null : stable ? stable.get(i)?.version : to || before(now.get(i));
    if (to !== 'off' && !(v && (await fetch(`${FEED}${i}-${v}.orlis`, { method: 'HEAD' })).ok)) throw new Error(`${i} has no version ${v || 'before this one'}. Before the one out now: ${(now.get(i).was || []).join(', ')}`);
    writeFileSync(file(i), holding(readFileSync(file(i), 'utf8'), v));
    console.log(v ? `${i}: back to ${v} (out now: ${now.get(i).version})` : `${i}: its own code again`);
  }
}
