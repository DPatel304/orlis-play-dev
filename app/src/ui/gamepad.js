/* Game controllers for the menus (decision 0101). Any USB or Bluetooth controller the browser's Gamepad API shows - the 8BitDo Micro, an
   Xbox or Switch pad - drives the same paths the keyboard and the TV remote do (ui/remote.js and the screens' own key handlers): this file
   only turns a controller's buttons into the key presses those already understand, so no screen has a controller mode of its own.

     D-pad, left stick (dead zone)  ->  arrow keys, held = key repeat (400 ms, then every 120 ms, as a held key)
     A  -> OK (Enter)      B  -> Back (Escape)       - by the button's LABEL, not its place (below)
     Start   -> 'GamepadStart'  (main.js: pause a game / carry on)       Select -> 'GamepadSelect' (Home and All games: the profile sheet)
     L / R   -> PageUp / PageDown (Home: the row above / below, its first tile; All games: the section above / below)

   A and B. The Gamepad API's "standard" mapping names the buttons by PLACE: 0 is the bottom face button, 1 the right one. An Xbox pad
   labels the bottom one A; a Nintendo-layout pad (Switch Pro, Joy-Con, the 8BitDo Micro in its Nintendo modes) labels the RIGHT one A and
   the bottom one B. So on a Nintendo-layout pad OK is button 1 and Back is button 0; everywhere else OK is 0 and Back is 1. There is no
   "swap" setting (owner): the layout is told from the controller's id.
     Nintendo layout:  the id names a Nintendo vendor (057e), 8BitDo's vendor (2dc8), or says Nintendo / Switch / Joy-Con / Pro Controller / 8BitDo.
     Standard layout:  everything else - an XInput pad (Windows shows "Xbox 360 Controller (XInput STANDARD GAMEPAD)"), a PlayStation pad,
                       and any id we do not know (when unsure: button 0 = OK, 1 = Back).
   A pad whose mapping is not "standard" (a raw DirectInput pad) has no agreed button numbers; for those we read the numbers a Nintendo-style
   8BitDo gives in its D-input mode (RAW_NINTENDO), or else the standard numbers. That is a best guess: see decision 0101.

   The camera plays the games, so while a round is on screen (the caller's `allow()` says false) only Start and Back count. A controller
   that has just been connected is ignored until its buttons are let go (the press that woke it is not an OK). */

export const REPEAT_FIRST = 0.4, REPEAT_EVERY = 0.12, STICK_DEAD = 0.5;

/* the vendor id in a pad's id: Chrome and WebView2 "... (Vendor: 057e Product: 2009)", Firefox "057e-2009-Pro Controller" */
export function vendorOf(id){
  const s = String(id || '');
  const a = /vendor:\s*([0-9a-f]{4})/i.exec(s) || /^([0-9a-f]{4})-[0-9a-f]{4}-/i.exec(s);
  return a ? a[1].toLowerCase() : '';
}
/* does this controller label its right face button A (a Nintendo layout)? */
export function nintendoLayout(id){
  const s = String(id || '');
  if (/xinput|xbox/i.test(s)) return false;
  if (['057e', '2dc8'].includes(vendorOf(s))) return true;
  return /nintendo|switch|joy-?con|pro controller|8bitdo/i.test(s);
}

/* button numbers by what they are */
const STANDARD = { A: 0, B: 1, SELECT: 8, START: 9, L: 4, R: 5, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };
const RAW_NINTENDO = { A: 1, B: 0, SELECT: 10, START: 11, L: 6, R: 7, hat: 9 };   /* (best guess for a raw 8BitDo; not checked on the hardware) */

const down = (b) => !!b && (typeof b === 'object' ? (b.pressed || b.value > 0.5) : b > 0.5);

/* What is a controller holding? A set of: left right up down ok back start select l r. */
export function actionsOf(pad){
  const out = new Set();
  if (!pad || pad.connected === false) return out;
  const nin = nintendoLayout(pad.id), std = pad.mapping === 'standard';
  const m = std ? STANDARD : (nin ? RAW_NINTENDO : STANDARD);
  const btn = (i) => down(pad.buttons && pad.buttons[i]);
  /* the face buttons by label: on a Nintendo layout A is the right-hand one (1), B the bottom one (0) */
  const okI = std ? (nin ? 1 : 0) : m.A, backI = std ? (nin ? 0 : 1) : m.B;
  if (btn(okI)) out.add('ok');
  if (btn(backI)) out.add('back');
  if (btn(m.START)) out.add('start');
  if (btn(m.SELECT)) out.add('select');
  if (btn(m.L)) out.add('l');
  if (btn(m.R)) out.add('r');
  if (std || !m.hat){
    if (btn(STANDARD.UP)) out.add('up');
    if (btn(STANDARD.DOWN)) out.add('down');
    if (btn(STANDARD.LEFT)) out.add('left');
    if (btn(STANDARD.RIGHT)) out.add('right');
  } else {
    /* a raw pad's D-pad is a hat on one axis: -1 up, then clockwise in steps of 2/7, and about 1.29 when centred */
    const v = pad.axes && pad.axes[m.hat];
    if (typeof v === 'number' && v >= -1.05 && v <= 1.05){
      const k = Math.round((v + 1) * 3.5);   /* 0 up, 1 up-right, 2 right, 3 down-right, 4 down, 5 down-left, 6 left, 7 up-left */
      if ([7, 0, 1].includes(k)) out.add('up');
      if ([1, 2, 3].includes(k)) out.add('right');
      if ([3, 4, 5].includes(k)) out.add('down');
      if ([5, 6, 7].includes(k)) out.add('left');
    }
  }
  /* the left stick: the stronger way wins, and only past the dead zone */
  const x = (pad.axes && pad.axes[0]) || 0, y = (pad.axes && pad.axes[1]) || 0;
  if (Math.max(Math.abs(x), Math.abs(y)) > STICK_DEAD){
    if (Math.abs(x) >= Math.abs(y)) out.add(x < 0 ? 'left' : 'right'); else out.add(y < 0 ? 'up' : 'down');
  }
  return out;
}

/* What a controller is asking for right now, for a game one player may steer with it (Cubo in the Crowd's magnifying glass, 0276): { x, y: -1..1, ok: A is down }, or null with no
   controller. Start and Back are the shell's and are not here. */
export function padNow(pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : []){
  const all = [...pads].filter(p => p && p.connected !== false); if (!all.length) return null;
  const pad = all.find(p => actionsOf(p).size) || all[0], a = actionsOf(pad), stick = (i) => { const v = pad.axes?.[i] || 0; return Math.abs(v) > 0.2 ? v : 0; };
  return { x: stick(0) || a.has('right') - a.has('left'), y: stick(1) || a.has('down') - a.has('up'), ok: a.has('ok') };
}

const KEY = { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown', ok: 'Enter', back: 'Escape', start: 'GamepadStart', select: 'GamepadSelect', l: 'PageUp', r: 'PageDown' };
const MOVES = ['left', 'right', 'up', 'down'];
const ALWAYS = ['start', 'back'];

/* The watcher. getPads: () => the pads (navigator.getGamepads); send: (key) => press that key; allow: () => may the menus be driven now
   (false while a round is being played: only Start and Back pass). poll(t) takes the time in seconds; tests call it by hand. */
export function makeGamepad({ getPads, send, allow = () => true } = {}){
  const seen = new Map();          /* pad index -> true while its first buttons are still held */
  const held = new Map();          /* action -> { at: time it fires next } */
  const api = {
    poll(t){
      const pads = [...(getPads() || [])].filter(Boolean);
      const alive = new Set(pads.map(p => p.index));
      for (const i of [...seen.keys()]) if (!alive.has(i)) seen.delete(i);
      const now = new Set();
      for (const p of pads){
        const a = actionsOf(p);
        if (!seen.has(p.index)) seen.set(p.index, true);          /* just connected: wait for it to be let go */
        if (seen.get(p.index)){ if (a.size) continue; seen.set(p.index, false); }
        a.forEach(x => now.add(x));
      }
      for (const a of [...held.keys()]) if (!now.has(a)) held.delete(a);
      const ok = allow();
      for (const a of now){
        if (!ok && !ALWAYS.includes(a)) continue;
        const h = held.get(a);
        if (!h){
          held.set(a, { at: t + REPEAT_FIRST });
          send(KEY[a], a);
        } else if (MOVES.includes(a) && t >= h.at){
          h.at = Math.max(h.at + REPEAT_EVERY, t + 0.001);
          send(KEY[a], a);
        }
      }
    },
    held: () => [...held.keys()]
  };
  return api;
}

/* the real thing: poll on every animation frame, press keys at the page (the focused box, else the body) so the screens hear them as they hear a keyboard */
export function installGamepad({ allow } = {}){
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function' || typeof requestAnimationFrame !== 'function') return null;
  const send = (key) => {
    const target = (typeof document !== 'undefined' && (document.activeElement || document.body)) || window;
    try { target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); } catch { /* (no keyboard events here) */ }
  };
  const pad = makeGamepad({ getPads: () => { try { return navigator.getGamepads(); } catch { return []; } }, send, allow });
  const frame = (ms) => { pad.poll(ms / 1000); requestAnimationFrame(frame); };
  requestAnimationFrame(frame);   /* (a pad plugged in or out mid-session needs nothing more: it shows up in, or leaves, the next poll) */
  return pad;
}
