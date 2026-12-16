/* The owner's tracking switches (Settings > Testing), kept on this PC like the other Testing switches (see ui/testing.js). All are off
   unless turned on. They live here, not in ui/, so the camera engine can read them without reaching into the screens.
     appearance  Recognise players by clothes (appearance.js)        zoom   Look closer at small players (zoom.js)
     info        Show tracking details                                record Record tracking (points only) (recorder.js)
     steady      Steadier hands (steady.js)                           camera Sharper camera (camera.js)
     light       Lighting tips (lighting.js)                          apart  Tell players apart better (shape.js)
     screenlight Brighten the screen in dark rooms (lighting.js Lift, ui/screenlight.js)
     bands       Track coloured wristbands (bands.js)                 hands  Exact hands (hands.js)
     calm        Calm hands (calm.js)                                 placement  Camera placement tips (placement.js)
     twocam      Two cameras (schedule.js, stereo.js, crossview.js)                                                                      */
export const SWITCH_KEYS = { appearance: 'orlis_appearance', zoom: 'orlis_zoomin', info: 'orlis_trackinfo', record: 'orlis_trackrecord',
  steady: 'orlis_steadier', camera: 'orlis_sharpercam', light: 'orlis_lighttips', screenlight: 'orlis_screenlight', apart: 'orlis_tellapart',
  bands: 'orlis_wristbands', hands: 'orlis_exacthands', calm: 'orlis_calmhands', placement: 'orlis_placementtips', twocam: 'orlis_twocameras' };
/* In-memory settings that win over storage: for the replay tool and tests, which run without a browser's storage. null: storage decides. */
let forced = null;
export function forceSwitches(map){ forced = map ? { ...map } : null; }
/* Settled with no switch (the owner, 2026-12-16: "turn on the easy wins"; "You can remove the tips"): on for everyone, or off for everyone, whatever was stored.
   (Tell players apart better and Steadier hands keep their switches for now: on by default they changed who is player one and the sofa-watcher rule
   in test/pose.test.mjs, and running in a very noisy picture in test/run-in-place.test.mjs.)
   (forceSwitches still wins, so the replay tool and tests can compare with and without.) */
export const SETTLED = { appearance: true, screenlight: true, placement: false, light: false };
export function switchOn(name){
  if (forced && name in forced) return !!forced[name];
  if (name in SETTLED) return SETTLED[name];
  try { return localStorage.getItem(SWITCH_KEYS[name]) === '1'; } catch (e){ return false; }
}
export function setSwitch(name, on){
  try { localStorage.setItem(SWITCH_KEYS[name], on ? '1' : '0'); } catch (e){ /* (kept for this visit only: nothing to do) */ }
}
/* every switch's state, for a recording's header */
export function switchStates(){ const o = {}; for (const k of Object.keys(SWITCH_KEYS)) o[k] = switchOn(k); return o; }
/* Camera placement tips: the owner's answer to "Where's your camera?" - 'top' (on top of the TV), 'below' (below the TV), 'other', or null (not asked). Kept
   on this PC like the switches (forced.camplace wins, for tests). */
const CAMPLACE = 'orlis_camplace';
export function camPlace(){
  if (forced && 'camplace' in forced) return forced.camplace || null;
  try { const v = localStorage.getItem(CAMPLACE); return v === 'top' || v === 'below' || v === 'other' ? v : null; } catch (e){ return null; }
}
export function setCamPlace(v){
  if (forced && 'camplace' in forced) forced.camplace = v || null;
  try { if (v) localStorage.setItem(CAMPLACE, v); else localStorage.removeItem(CAMPLACE); } catch (e){ /* (kept for this visit only: nothing to do) */ }
}

/* Two cameras: which camera is A (the game's) and which is B, by deviceId (two identical webcams report the same label, so the id is all there is). Kept on
   this PC: { a, b } - either may be '' (not chosen yet). forced.twocamids wins, for tests. */
const TWOCAM_IDS = 'orlis_twocam_ids';
export function twoCamIds(){
  if (forced && 'twocamids' in forced) return { a: '', b: '', ...(forced.twocamids || {}) };
  try { const o = JSON.parse(localStorage.getItem(TWOCAM_IDS) || '{}'); return { a: typeof o.a === 'string' ? o.a : '', b: typeof o.b === 'string' ? o.b : '' }; } catch (e){ return { a: '', b: '' }; }
}
export function setTwoCamIds(ids){
  const v = { a: String((ids && ids.a) || ''), b: String((ids && ids.b) || '') };
  if (forced && 'twocamids' in forced) forced.twocamids = v;
  try { localStorage.setItem(TWOCAM_IDS, JSON.stringify(v)); } catch (e){ /* (kept for this visit only: nothing to do) */ }
}
/* Swap A and B: the same two cameras, the roles the other way round */
export function swapTwoCams(){ const { a, b } = twoCamIds(); setTwoCamIds({ a: b, b: a }); return { a: b, b: a }; }
/* Which of the video inputs (as pose.cameras() lists them: [{ id, label }]) are A and B: the remembered ids if they are still there, else A is `preferred` (or
   the first) and B the first other one. Gives { a, b } ids; b is '' when there is no second camera. */
export function pickTwoCams(list, preferred = ''){
  const ids = list.map(c => c.id), saved = twoCamIds();
  const a = ids.includes(saved.a) ? saved.a : ids.includes(preferred) ? preferred : (ids[0] || '');
  const b = ids.includes(saved.b) && saved.b !== a ? saved.b : (ids.find(i => i !== a) || '');
  return { a, b: b === a ? '' : b };
}
