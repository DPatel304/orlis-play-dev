/* Cubo's idle faces (owner, 2026-11-23; the set and the pace approved with the home mock-up, 2026-12-02): the head in the top right of Home is alive but calm. After ~8 s with
   no key or mouse input, and then only rarely (every 12 to 25 s, random), he does ONE small thing for a moment: a blink, a look to the left or the right, a wink, his tongue
   out, a sleepy blink or a sleepy yawn - then goes back to his resting face. Any input returns him at once and restarts the idle timer. With reduced motion he does none of them.

   Pure part (tested): EXPRESSIONS, planNext(from, rand, gap), tick(state, now, lastInput, rand, reduced).
   Live part: startIdleFace({ redraw, reduced, enabled, rand, now, timer, listen }) - redraws only when the face changes; stop() ends it. `enabled: false` (a face that cannot
   change, with no canvas to redraw) is the same as reduced motion: nothing runs at all. */

/* what each expression changes on the face (the drawing is avatar-art.js head's `face` option: eyes, mouth, brow, blink, look) */
/* the look to either side: the eyes move clearly (owner: the first try hardly moved them); any further and the near eye would touch the head's edge */
export const LOOK = 3.6;
export const EXPRESSIONS = {
  blink: { face: { blink: true }, dur: [0.18, 0.18], weight: 36 },
  lookleft: { face: { look: [-LOOK, 0] }, dur: [1.1, 1.5], weight: 11 },
  lookright: { face: { look: [LOOK, 0] }, dur: [1.1, 1.5], weight: 11 },
  wink: { face: { eyes: 'wink', mouth: 'smile' }, dur: [0.9, 1.2], weight: 10 },
  tongue: { face: { eyes: 'dot', mouth: 'tongue' }, dur: [1.1, 1.5], weight: 9 },
  sleepyblink: { face: { eyes: 'sleepy', mouth: 'smile' }, dur: [0.6, 0.9], weight: 9 },
  yawn: { face: { eyes: 'sleepy', mouth: 'o' }, dur: [1.2, 1.6], weight: 8 }
};
export const IDLE_AFTER = 8, GAP = [12, 25];

/* which expression: weighted by how often (blinks most) */
export function pick(rand){
  const names = Object.keys(EXPRESSIONS), total = names.reduce((n, k) => n + EXPRESSIONS[k].weight, 0);
  let r = rand() * total;
  for (const k of names){ r -= EXPRESSIONS[k].weight; if (r < 0) return k; }
  return 'blink';
}
/* the next one to play: starts `gap` seconds after `from` */
export function planNext(from, rand, gap = null){
  const name = pick(rand), d = EXPRESSIONS[name].dur;
  const g = gap == null ? GAP[0] + rand() * (GAP[1] - GAP[0]) : gap;
  const dur = d[0] + rand() * (d[1] - d[0]);
  return { name, start: from + g, end: from + g + dur };
}
/* One step. state: { plan: { name, start, end } | null }. Returns { state, playing: name | null }.
   Input in the last IDLE_AFTER seconds: nothing plays and the plan is dropped. Otherwise the first expression comes when the idle time
   reaches IDLE_AFTER, and each next one 12 to 25 s after the last one ended. Reduced motion: none at all. */
export function tick(state, now, lastInput, rand, reduced = false){
  if (reduced || now - lastInput < IDLE_AFTER) return { state: { plan: null }, playing: null };
  let plan = state.plan || planNext(lastInput + IDLE_AFTER, rand, 0);
  for (let k = 0; now >= plan.end && k < 1000; k++) plan = planNext(plan.end, rand);   /* (catch up if ticks were missed) */
  return { state: { plan }, playing: now >= plan.start && now < plan.end ? plan.name : null };
}

/* ---- live ---- */
const INPUTS = ['keydown', 'mousemove', 'mousedown', 'pointerdown', 'touchstart', 'wheel'];
export function startIdleFace({ redraw, reduced = false, enabled = true, rand = Math.random, now = () => performance.now() / 1000,
  timer = { every: (f, ms) => setInterval(f, ms), cancel: (id) => clearInterval(id) },
  listen = (ev, f) => { addEventListener(ev, f, true); return () => removeEventListener(ev, f, true); } } = {}){
  /* nothing to run: reduced motion, or a face that cannot change */
  if (reduced || !enabled) return { play(){}, get stopped(){ return true; }, stop(){} };
  let lastInput = now(), state = { plan: null }, shown = null, stopped = false, forcedUntil = 0;
  const show = (name) => { if (name === shown) return; shown = name; redraw(name ? EXPRESSIONS[name].face : null); };
  const onInput = () => { forcedUntil = 0; lastInput = now(); state = { plan: null }; show(null); };
  const offs = INPUTS.map(ev => listen(ev, onInput));
  const id = timer.every(() => { if (stopped) return; if (now() < forcedUntil) return; const r = tick(state, now(), lastInput, rand); state = r.state; show(r.playing); }, 100);
  return {
    /* a debug hook: play one expression now */
    play(name){ if (!stopped && EXPRESSIONS[name]){ forcedUntil = now() + 3; show(name); } },
    get stopped(){ return stopped; },
    stop(){ if (stopped) return; stopped = true; timer.cancel(id); offs.forEach(f => f()); shown = null; redraw(null); }
  };
}
