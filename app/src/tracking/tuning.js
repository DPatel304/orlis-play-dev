/* The owner's tuning sliders (Settings > Tuning), kept on this PC like the Testing switches (tracking/switches.js). Each slider is one number a game or
   the hand code used to have written in it; with nothing changed, tune(key) gives exactly that number, so nothing behaves differently.

   Games read their numbers ONCE per round (in their constructor) and the hand code keeps its own copy refreshed by onTune, so nothing here is
   looked up per frame. A change takes effect live for the hands and at the next round for a game.

   Only the values that differ from the default are stored (one JSON text under orlis_tuning), so a default that later changes in code is picked up.
   It lives here, not in ui/, so the camera engine and the games can read it without reaching into the screens. */
const GROUPS = {
  hands: 'Hands', 'pop-party': 'Pop Party', 'sky-painter': 'Sky Painter', 'sleepy-bear': 'Sleepy Bear', 'leaf-pile': 'Leaf Pile',
  'stack-it-high': 'Stack It High', 'animal-gym': 'Animal Gym', 'keep-it-up': 'Keep It Up', 'ptero-flight': 'Pterry Flight',
  'save-the-harvest': 'Save the Harvest', dodge: 'Dodge games (made in Create)'
};
/* [key, label, tip, { def, min, max, step, unit }]. The default is the number as it is written in the code today. */
const S = (def, min, max, step, unit = '') => ({ def, min, max, step, unit });
export const TUNING = [
  ['hands.smoothMin', 'Orb smoothing at rest', 'Lower is steadier. The tracker\'s MIN_CUTOFF (pose.js).', S(0.7, 0.2, 3, 0.05, 'Hz')],
  ['hands.smoothBeta', 'Orb catch-up when moving', 'Higher keeps up with a fast hand. The tracker\'s BETA (pose.js).', S(6, 1, 20, 0.5, 'Hz per width/s')],
  ['hands.calm', 'Calm hands strength', 'Higher is calmer (only with Calm hands switched on).', S(1, 0.25, 4, 0.05, 'x')],
  ['hands.trail', 'Trail length', 'How long the sparkle trail behind a fast hand lasts.', S(0.24, 0.05, 1, 0.01, 's')],
  ['hands.pull', 'Pull radius', 'How far from a target the orb starts to be drawn toward it.', S(0.14, 0, 0.4, 0.01, 'screen heights')],

  ['pop-party.rise', 'Balloons rise speed', 'How fast balloons float up.', S(1, 0.4, 2.5, 0.05, 'x')],
  ['pop-party.count', 'Balloons at once', 'How many balloons are in the sky together.', S(1, 0.5, 2.5, 0.05, 'x')],
  ['pop-party.size', 'Balloon size', 'How big the balloons are.', S(1, 0.6, 1.8, 0.05, 'x')],

  ['sky-painter.brush', 'Brush size', 'How wide a hand wipes the cover away.', S(0.36, 0.12, 0.6, 0.01, 'screen heights')],
  ['sky-painter.thick', 'Cover thickness', 'How many passes it takes to wear through.', S(2.125, 0.15, 4, 0.025, 'x')],

  ['sleepy-bear.freeze', 'Freeze length', 'How long the bear peeks.', S(1, 0.5, 2, 0.05, 'x')],
  ['sleepy-bear.still', 'How still counts', 'Movement under this is frozen.', S(0.06, 0.02, 0.15, 0.005, 'widths/s')],

  ['leaf-pile.speed', 'Sweep speed needed', 'How fast a hand must move to push leaves.', S(0.3, 0.1, 0.8, 0.02, 'heights/s')],
  ['leaf-pile.reach', 'Sweep reach', 'How near a leaf a hand must be to push it.', S(0.09, 0.04, 0.2, 0.01, 'screen heights')],
  ['leaf-pile.leaves', 'Leaves at the start', 'How many leaves are on the ground when a round starts.', S(46, 20, 120, 2, 'leaves')],

  ['stack-it-high.every', 'Blocks arrive every', 'How long between new blocks (1 is the usual 4.5 to 6.5 s).', S(1, 0.4, 2.5, 0.05, 'x')],
  ['stack-it-high.grab', 'Time to grab a block', 'How long a hand must hold on a block to pick it up.', S(0.3, 0.1, 1, 0.05, 's')],
  ['stack-it-high.heavy', 'Heavy block speed limit', 'How fast a carried block may be moved.', S(1.6, 0.8, 3, 0.1, 'heights/s')],

  ['animal-gym.beat', 'Pause after a cheer', 'How long the cheer lasts before the next animal.', S(2, 0.5, 5, 0.25, 's')],
  ['animal-gym.reps', 'Moves to fill the bar', 'How many moves each player needs.', S(6, 2, 14, 1, 'moves')],

  ['keep-it-up.grav', 'Ball gravity', 'How fast the ball falls.', S(0.5, 0.2, 1, 0.05, 'heights/s2')],
  ['keep-it-up.ball', 'Ball size', 'The ball\'s radius.', S(0.065, 0.04, 0.12, 0.005, 'screen heights')],
  ['keep-it-up.every', 'A new ball every', 'A new ball joins after this many hits in a row.', S(10, 3, 25, 1, 'hits')],

  ['ptero-flight.speed', 'Flying speed', 'How fast Pterry flies.', S(4.2, 2, 8, 0.2, 'units/s')],
  ['ptero-flight.turn', 'Turning', 'How sharply leaning turns Pterry.', S(0.7, 0.3, 1.5, 0.05, 'x')],
  ['ptero-flight.climb', 'Climbing', 'How fast arms up and down climb and dive.', S(1.4, 0.5, 3, 0.1, 'units/s')],

  ['save-the-harvest.spin', 'Wheel spin time', 'How long the wheel spins.', S(0.9, 0.4, 2, 0.1, 's')],
  ['save-the-harvest.time', 'Round time limit', 'The round ends warmly after this long.', S(130, 60, 300, 10, 's')],
  ['save-the-harvest.hop', 'Reach counts after', 'If no hop is seen, a reach up counts after this long.', S(3.5, 1, 10, 0.5, 's')],

  ['dodge.chunk', 'Size of a hit', 'How much of the health bar one hit takes (1 is full).', S(0.1, 0.02, 0.34, 0.01, 'of a bar')],
  ['dodge.safe', 'Safe time after a hit', 'How long a player cannot be hit again.', S(2, 0, 5, 0.25, 's')],
  ['dodge.every', 'Things appear every', 'How long between things appearing (1 is as the game says).', S(1, 0.4, 2.5, 0.05, 'x')]
].map(([key, label, tip, s]) => ({ key, label, tip, area: GROUPS[key.slice(0, key.indexOf('.'))], ...s }));
export const AREAS = [...new Set(TUNING.map(t => t.area))];
const BY_KEY = new Map(TUNING.map(t => [t.key, t]));
export const tuningOf = (key) => BY_KEY.get(key) || null;

const STORE = 'orlis_tuning';
let cache = null;            /* the changed values: { key: number } (loaded from storage the first time) */
let forced = null;           /* in-memory values that win over storage, for the replay tool and the tests (null: storage decides) */
const listeners = new Set();
const tell = () => { for (const f of listeners) try { f(); } catch (e){ /* (a listener must not stop the others) */ } };
export function forceTuning(map){ forced = map ? { ...map } : null; tell(); }
const dec = (step) => { const s = String(step), i = s.indexOf('.'); return i < 0 ? 0 : s.length - i - 1; };
const clamp = (t, v) => { const r = Math.min(t.max, Math.max(t.min, v)); return +r.toFixed(dec(t.step) + 2); };
function load(){
  if (cache) return cache;
  cache = {};
  try {
    const o = JSON.parse(localStorage.getItem(STORE) || '{}');
    if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) if (BY_KEY.has(k) && Number.isFinite(v)) cache[k] = clamp(BY_KEY.get(k), v);
  } catch (e){ /* (no storage, or damaged: the defaults) */ }
  return cache;
}
/* The value now: the owner's, or the number the code always had. Cheap (an object lookup), but games still read it once a round. */
export function tune(key){
  const t = BY_KEY.get(key);
  if (!t) throw new Error('unknown tuning ' + key);
  if (forced && key in forced) return clamp(t, forced[key]);
  const v = load()[key];
  return v === undefined ? t.def : v;
}
/* the values of a game's sliders as { rise: 1, count: 1 ... } (the names after the game's prefix), read once when a round is made */
export function tuned(prefix){
  const o = {};
  for (const t of TUNING) if (t.key.startsWith(prefix + '.')) o[t.key.slice(prefix.length + 1)] = tune(t.key);
  return o;
}
const save = () => { try { if (Object.keys(cache).length) localStorage.setItem(STORE, JSON.stringify(cache)); else localStorage.removeItem(STORE); } catch (e){ /* (kept for this visit only) */ } };
export function setTune(key, v){
  const t = BY_KEY.get(key);
  if (!t || !Number.isFinite(+v)) return;
  load();
  const x = clamp(t, +v);
  if (x === t.def) delete cache[key]; else cache[key] = x;
  save(); tell();
}
export function resetTune(key){ load(); if (key in cache){ delete cache[key]; save(); tell(); } }
export function resetAllTunes(){ load(); cache = {}; save(); tell(); }
/* the sliders that are not at their default, for the screen and for "Copy my tuning" */
export const changedTunes = () => TUNING.filter(t => tune(t.key) !== t.def).map(t => ({ ...t, value: tune(t.key) }));
export function onTune(fn){ listeners.add(fn); return () => listeners.delete(fn); }
const num = (v) => String(+v.toFixed(4));
/* Plain text the owner pastes to the assistant: the changed values, by area, with the old value and the key that names it in the code. */
export function tuningText({ build = 'dev' } = {}){
  const ch = changedTunes();
  const lines = ['Orlis tuning (the values I changed)', `build: ${build}`];
  if (!ch.length){ lines.push('nothing changed: every slider is at its default'); return lines.join('\n'); }
  for (const area of AREAS){
    const mine = ch.filter(t => t.area === area);
    if (!mine.length) continue;
    lines.push('', area);
    for (const t of mine) lines.push(`- ${t.label}: ${num(t.value)}${t.unit ? ' ' + t.unit : ''} (default ${num(t.def)}, range ${num(t.min)} to ${num(t.max)}) [${t.key}]`);
  }
  return lines.join('\n');
}
/* test hook: forget what was loaded (storage is read again at the next tune) */
export function _reloadTunes(){ cache = null; }
