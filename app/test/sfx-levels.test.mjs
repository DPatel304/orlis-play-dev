/* Decision 0092: the synthesised effects are in line across games. src/audio/sfx-levels.json is what tools/sfx-levels.mjs measured by rendering each effect alone in headless
   Chromium through an OfflineAudioContext (the loudest 150 ms RMS and the peak, dBFS). The test holds every effect to its class's target, and holds the table to the games:
   an effect a live game calls that is not in it fails, so a new sound cannot slip in at any level. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { TARGET, CLASS_TOLERANCE, GROUPS } from '../tools/sfx-levels.mjs';

const read = (p) => readFileSync(fileURLToPath(new URL(p, import.meta.url)), 'utf8');
const levels = JSON.parse(read('../src/audio/sfx-levels.json'));
const rows = Object.entries(levels.table).flatMap(([group, list]) => list.map(r => ({ group, ...r })));
const sound = read('../src/audio/sound.js');
const LIVE = ['pop-party', 'rocket-race', 'leaf-pile', 'sky-painter', 'keep-it-up', 'ptero-flight'];
/* a game's main file: its own folder's game.js once it has moved (0140), else the flat file (ptero-flight: the painted Pterry Flight, whose sounds the 3D one plays) */
const gameFile = (g) => g === 'ptero-flight' ? '../src/games/ptero-flight/painted.js' : existsSync(new URL(`../src/games/${g}.js`, import.meta.url)) ? `../src/games/${g}.js` : `../src/games/${g}/game.js`;

test('every effect measured is in line with its class: an action sound, a texture, a reward, a beep, a horn', () => {
  assert.deepEqual(levels.target, TARGET); assert.equal(levels.tolerance, CLASS_TOLERANCE);
  assert.ok(rows.length >= 55, 'every group is measured: ' + rows.length);
  for (const r of rows){
    assert.ok(r.rms != null, `${r.group}/${r.name}: ${r.error || (r.missing && 'not in sfx')}`);
    assert.ok(Math.abs(r.rms - TARGET[r.cls]) <= CLASS_TOLERANCE, `${r.group}/${r.name}(${r.args}) is ${r.rms} dBFS, ${(r.rms - TARGET[r.cls]).toFixed(1)} from ${r.cls} (${TARGET[r.cls]})`);
  }
});

test('no game is much louder or quieter than another: each live game\'s effects (the action sounds and the rewards) average within 5 dB of the others\'', () => {
  const mean = {};
  for (const g of LIVE){ const rs = rows.filter(r => r.group === g && (r.cls === 'touch' || r.cls === 'reward')); mean[g] = rs.reduce((a, r) => a + r.rms, 0) / rs.length; }
  const v = Object.values(mean);
  assert.ok(Math.max(...v) - Math.min(...v) <= 5, JSON.stringify(Object.fromEntries(Object.entries(mean).map(([k, x]) => [k, +x.toFixed(1)]))));
  /* and the textures under the hands (a scrub, a sweep, a whoosh) sit together */
  const bed = rows.filter(r => r.cls === 'bed').map(r => r.rms); assert.ok(Math.max(...bed) - Math.min(...bed) <= 8, 'textures: ' + bed.join(' '));
  /* every effect class holds together in itself */
  for (const cls of ['touch', 'reward']){ const x = rows.filter(r => r.cls === cls).map(r => r.rms); assert.ok(Math.max(...x) - Math.min(...x) <= 2 * CLASS_TOLERANCE, cls); }
});

test('the shell\'s beeps (the last ten seconds, Ready Set, the big moment\'s warning) are one family, and its horns are one family', () => {
  const beeps = rows.filter(r => r.cls === 'beep').map(r => r.rms), horns = rows.filter(r => r.cls === 'horn').map(r => r.rms);
  assert.ok(Math.max(...beeps) - Math.min(...beeps) <= 10, 'beeps within 10 dB of one another: ' + beeps.join(' '));
  assert.ok(Math.max(...horns) - Math.min(...horns) <= 3, 'horns within 3 dB: ' + horns.join(' '));
  assert.ok(rows.some(r => r.name === 'momentWarn'), 'the warning is measured with the family');
  assert.ok(Math.min(...horns) - Math.max(...beeps) >= 6, 'a horn is clearly louder than a beep');
});

test('every effect a live game or the shell calls is measured (a new sound has to be put in the table and brought into line)', () => {
  const known = new Set(rows.map(r => r.name));
  /* sounds that are never effects of their own: the song and music, and the ones a game only calls through another */
  const exempt = new Set(['plop', 'hush', 'fireOut', 'on', 'off', 'start', 'stop', 'intensity', 'dream', 'chord', 'lift', 'hold', 'grid', 'parade']);
  const missing = [];
  for (const f of [...LIVE.map(gameFile), '../src/games/results-stage.js', '../src/games/round-start.js', '../src/main.js', '../src/games/sky-painter/pictures.js', '../src/games/leaf-pile/leaf-fx.js']){
    let src = ''; try { src = read(f); } catch { continue; }
    for (const m of src.matchAll(/\b(?:sfx|sound)\??\.([a-zA-Z]+)\??\.?\(/g)){ const n = m[1]; if (!known.has(n) && !exempt.has(n) && sound.includes(`  ${n}(`)) missing.push(`${f.split('/').pop()}: ${n}`); }
  }
  assert.deepEqual([...new Set(missing)].sort(), [], 'effects the games call that are not in tools/sfx-levels.mjs GROUPS');
  /* the table and the tool's groups say the same */
  assert.deepEqual(Object.keys(levels.table), Object.keys(GROUPS));
});

test('Pop Party\'s recorded hits (0264) ship with the app, one a second for as many as sound.js names', () => {
  const [, table] = sound.match(/const HITS = \{(.*?)\}/), takes = [...table.matchAll(/\[(\d+), (\d+)\]/g)].map(m => [+m[1], +m[2]]);
  assert.equal(takes.length, 5);
  let at = 0; for (const [first, n] of takes){ assert.equal(first, at); at += n; }
  /* (an ogg's last page says how many samples it holds, at 48 kHz) */
  const ogg = readFileSync(new URL('../src/assets/hits/pop-party.ogg', import.meta.url));
  assert.ok(Math.abs(Number(ogg.readBigInt64LE(ogg.lastIndexOf('OggS') + 6)) / 48000 - at) < 0.1);
});
