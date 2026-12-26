/* The levels of the synthesised sound effects (decision 0092): each effect is rendered by itself in headless Chromium through an OfflineAudioContext (the real code of
   audio/sound.js, Pop Party's recorded hits (0264) loaded first, the app's master gain and compressor) and measured: its peak (dBFS) and the RMS of its loudest 150 ms (dBFS, the ear's own time-weighting for a
   short sound). The point: no game's effects are much louder or quieter than another's.

     cd app && npx vite --port 5191 --strictPort &       (or any port: DRAW_URL=http://127.0.0.1:PORT/)
     node tools/sfx-levels.mjs                     the table, each effect's distance from its class's target
     node tools/sfx-levels.mjs --write            ...and write src/audio/sfx-levels.json (the checked-in measurement test/sfx-levels.test.mjs reads)
     node tools/sfx-levels.mjs --json              the table as JSON on stdout

   Each effect is called as the games call it (the arguments below), and sorted into a CLASS, because a pop heard fifty times a round and a fanfare heard once are not meant to be
   as loud as each other:
     touch   the sound of an action, heard again and again (a pop, a leaf, a scrub, a chime): TARGET.touch
     reward  a stinger for something good (hooray, a golden leaf, a combo, a patch breaking): TARGET.reward
     bed     a texture that repeats many times a second under the hands (a scrub, a leaf sweep, a hand's whoosh, a rise) or a distant event (wind, a squirrel): TARGET.bed
     beep    the shell's short blips (ticks, the Ready, Set beeps, the big moment's warning): TARGET.beep
     horn    the shell's fanfares (GO!, Finished!, Winner!): TARGET.horn
   A sound within CLASS_TOLERANCE of its class's target is in line. (A bed - rain, a fire, a drone - or a layer that only ever plays with another is not in the table.) */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launch, URL as PAGE } from './draw-common.mjs';

export const SECS = 4.2, SR = 48000, LEAD = 0.25;      /* (a sound that starts at the very first sample of an offline render is cut down by the compressor's start: the render starts it a quarter second in) */
export const TARGET = { touch: -33, bed: -42, reward: -26, beep: -27, horn: -15 };      /* the loudest-150 ms RMS, dBFS, each class aims at */
export const CLASS_TOLERANCE = 5;
/* [name, arguments as the games call it, class] */
export const GROUPS = {
  shell: [['lastTick', [10], 'beep'], ['lastTick', [2], 'beep'], ['readyBeep', [1], 'beep'], ['readyBeep', [3], 'beep'], ['momentWarn', [], 'beep'], ['goHorn', [], 'horn'], ['finished', [], 'horn'],
    ['tick', [], 'beep'], ['select', [], 'touch'], ['back', [], 'touch'], ['whoosh', [], 'touch'], ['gold', [], 'reward'],
    /* the weekly gifts (0106, 0107): the present floating in, and opening */
    ['giftIn', [], 'touch'], ['giftPop', [], 'reward']],
  results: [['drumHit', [0.4], 'touch'], ['countDing', [1, 3, false], 'reward'], ['cymbal', [], 'reward'], ['crownLand', [], 'reward'], ['winnerFanfare', [], 'horn'], ['cheer', [], 'reward']],
  'pop-party': [['burst', [0.6, 0], 'touch'], ['burst', [1, 0], 'touch'], ['burst', [0.6, 0, true], 'touch'], ['slash', [], 'touch'], ['sweep', [4], 'reward'], ['combo', [1], 'reward'], ['rainbow', [], 'reward'], ['blast', [], 'reward'], ['boing', [1], 'touch'], ['parade', [], 'reward'], ['slowmo', [], 'reward'], ['speedup', [], 'reward']],
  'rocket-race': [['liftoff', [], 'reward'], ['handWhoosh', [0.7], 'bed'], ['squeak', [], 'touch'], ['fanfare', [], 'reward'], ['hooray', [], 'reward'], ['pop', [0.6, 0], 'touch'], ['sizzle', [2], 'bed'], ['coolHiss', [1], 'bed']],
  'leaf-pile': [['leafSweep', [8, 0.8], 'bed'], ['leafLand', [0.5], 'bed'], ['leafBurst', [], 'reward'], ['gust', [], 'bed'], ['chitter', [], 'bed'],
    ['spring', [1], 'touch'], ['twinkle', [], 'touch'], ['tada', [2], 'reward'], ['yawn', [], 'touch'], ['hooray', [], 'reward']],
  'sky-painter': [['scrub', [0.7], 'bed'], ['layerGone', [1], 'reward'], ['patchPop', [], 'reward'], ['rise', [0.5], 'bed'], ['pop', [0.6, 0], 'touch'], ['fanfare', [], 'reward'], ['hooray', [], 'reward'], ['whoosh', [], 'touch']],
  'keep-it-up': [['pop', [1], 'touch'], ['splash', [], 'touch'], ['chirp', [2], 'touch'], ['squeak', [], 'touch'], ['boing', [1], 'touch'], ['tada', [0], 'reward'], ['hooray', [], 'reward'], ['whoosh', [], 'touch']],
  'ptero-flight': [['chime', [1], 'touch'], ['twinkle', [], 'touch'], ['boing', [1], 'touch'], ['hooray', [], 'reward']],
  /* Ninja Course (0103): the cushion boing, the noodle's whoosh, the cardboard thump, the sprinkler's hiss, the splash, the cat's meow (a new best), the split flag's chime */
  /* Tumble Town: the candy crash's own effects (a domino's tock, a building's crunch, the landing, the volcanoes, the soda rocket, a gumball machine) */
  'tumble-town': [['tumbleClack', [3], 'touch'], ['tumbleCrunch', [1], 'touch'], ['tumbleSmash', [], 'reward'], ['tumbleErupt', [false], 'reward'], ['tumbleErupt', [true], 'reward'], ['tumbleFizz', [], 'reward'], ['tumbleGumballs', [], 'touch']],
  'ninja-course': [['boing', [0.5], 'touch'], ['noodle', [0.7], 'touch'], ['thump', [0.7], 'touch'], ['sprinkler', [], 'bed'], ['splash', [], 'touch'], ['meow', [], 'touch'], ['whoosh', [], 'touch'], ['select', [], 'touch']]
};

const dbs = (x) => 20 * Math.log10(Math.max(1e-9, x));

/* in the page: render one effect with a fresh copy of the module (a new URL is a new module, so a new AudioContext) */
async function renderOne({ name, args, n, secs, sr, lead }){
  window.AudioContext = class extends OfflineAudioContext { constructor(){ super(2, Math.round((secs + lead) * sr), sr); window.__ac = this; } get currentTime(){ return lead; } };
  window.webkitAudioContext = window.AudioContext;
  const m = await import(`/src/audio/sound.js?probe=${n}`);
  const fn = m.sfx[name];
  if (typeof fn !== 'function') return { missing: true };
  await m.loadHits();
  try { fn.apply(m.sfx, args); } catch (e) { return { error: String(e).slice(0, 120) }; }
  if (!window.__ac) return { error: 'no context' };
  const buf = await window.__ac.startRendering();
  const a = buf.getChannelData(0), b = buf.getChannelData(1);
  let pk = 0; for (let i = 0; i < a.length; i++){ const v = Math.max(Math.abs(a[i]), Math.abs(b[i])); if (v > pk) pk = v; }
  /* the loudest 150 ms' RMS (the two channels together) */
  const w = Math.round(0.15 * sr); let best = 0, acc = 0;
  const sq = new Float64Array(a.length); for (let i = 0; i < a.length; i++) sq[i] = (a[i] * a[i] + b[i] * b[i]) / 2;
  for (let i = 0; i < a.length; i++){ acc += sq[i]; if (i >= w) acc -= sq[i - w]; if (i >= w - 1 && acc > best) best = acc; }
  let last = 0; for (let i = a.length - 1; i >= 0; i--) if (Math.abs(a[i]) > 0.003 || Math.abs(b[i]) > 0.003){ last = i; break; }
  return { peak: pk, rms: Math.sqrt(best / w), secs: Math.max(0, last / sr - lead) };
}

export async function measureAll(groups = GROUPS){
  const b = await launch();
  const p = await b.newPage();
  await p.goto(PAGE + 'floortest.html');
  const out = {}; let n = 0;
  for (const [g, list] of Object.entries(groups)){
    out[g] = [];
    for (const [name, args, cls] of list){
      const r = await p.evaluate(renderOne, { name, args, n: ++n, secs: SECS, sr: SR, lead: LEAD }).catch((e) => ({ error: String(e).slice(0, 100) }));
      out[g].push({ name, args, cls, ...(r.missing || r.error ? r : { peak: +dbs(r.peak).toFixed(1), rms: +dbs(r.rms).toFixed(1), secs: +r.secs.toFixed(2) }) });
    }
  }
  await b.close();
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)){
  const a = process.argv.slice(2);
  const table = await measureAll();
  if (a.includes('--json')) console.log(JSON.stringify(table, null, 1));
  else {
    console.log(`class targets (loudest 150 ms RMS, dBFS): ${Object.entries(TARGET).map(([k, v]) => k + ' ' + v).join(', ')}; in line within ${CLASS_TOLERANCE} dB\n`);
    for (const [g, fx] of Object.entries(table)){
      console.log(`[${g}]`);
      for (const r of fx){
        const label = `${r.name}(${(r.args || []).join(', ')})`;
        if (r.rms == null){ console.log(`  ${label.padEnd(24)} ${r.missing ? 'not in sfx' : r.error}`); continue; }
        const d = r.rms - TARGET[r.cls];
        console.log(`  ${label.padEnd(24)} ${r.cls.padEnd(7)} peak ${String(r.peak).padStart(6)}  rms150 ${String(r.rms).padStart(6)}  ${(d >= 0 ? '+' : '') + d.toFixed(1).padStart(5)} from ${r.cls}${Math.abs(d) > CLASS_TOLERANCE ? '   <-- OUT' : ''}`);
      }
    }
  }
  if (a.includes('--write')){ writeFileSync(fileURLToPath(new URL('../src/audio/sfx-levels.json', import.meta.url)), JSON.stringify({ measure: 'loudest 150 ms RMS and peak, dBFS, each effect rendered alone offline through the app master gain (0.7) and compressor', target: TARGET, tolerance: CLASS_TOLERANCE, table }, null, 1) + '\n'); console.log('wrote src/audio/sfx-levels.json'); }
}
