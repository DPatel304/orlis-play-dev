/* The Orlis sandbox runtime: what a downloaded game runs inside.

   The game lives in a sealed frame - no internet, no storage, nothing of
   the app's - and talks to the app only through these messages:

     app -> game   art    { files }              the painted pictures' bytes, by slot (before create; none when the code art is on)
                   models { models }             a 3D game's models, as geometry arrays by slot (before create; toolbox/model-slots.js)
                   create { n }                  start a round for n players
                   frame  { dt, W, H, pose, hands, step, outro }
                                                 (step it,) draw it, send it back
     game -> app   ready  { meta, gl }           its name, round length, music...; gl: can it draw in 3D (WebGL) here
                   frame  { bitmap, state }      the picture, and its score etc.
                   sound  { bank, name, args }   a sound it'd like played
                   key    { key }              H, if this frame has the keyboard
                   error  { message }

   The picture is drawn on a canvas of its own and handed over whole, so the
   app puts it on screen - the game never touches the app's screen. */
import { applyPose } from './pose.js';
import { setHandsMode } from '../../src/toolbox/handsmode.js';

const plain = (v, depth = 0) => {
  if (v == null || typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') return v;
  if (depth > 4 || typeof v === 'function') return undefined;
  if (Array.isArray(v)) return v.slice(0, 64).map(x => plain(x, depth + 1));
  if (typeof v === 'object'){ const o = {}; for (const k of Object.keys(v).slice(0, 64)) o[k] = plain(v[k], depth + 1); return o; }
  return undefined;
};

export function run(game){
  const post = (m, transfer) => parent.postMessage(m, '*', transfer || []);
  const meta = {};
  for (const [k, v] of Object.entries(game)) if (typeof v !== 'function') meta[k] = plain(v);
  let inst = null, canvas = null, ctx = null, outroDone = false, opening = null, creating = false;

  const state = () => {
    if (!inst) return null;
    const call = (f) => { try { return typeof inst[f] === 'function' ? plain(inst[f]()) : undefined; } catch { return undefined; } };
    return {
      hud: call('hud'), value: call('value'), card: call('card'), how: call('howTo'),
      over: !!inst.over, mood: typeof inst.mood === 'number' ? inst.mood : null,
      pausable: typeof inst.pausable === 'function' ? !!inst.pausable() : true,
      outroDone
    };
  };

  addEventListener('message', (e) => {
    if (e.source !== parent) return;
    const m = e.data || {};
    try {
      /* (the pictures go to the kit's art slots when the game uses them: toolbox/art-slots.js leaves its door here; a game that draws no
         painted piece does not carry that module, and has nothing to give them to) */
      if (m.t === 'art'){ const give = self.__orlisGivePictures; if (typeof give === 'function'){ const r = give(m.files, m.open); if (r && typeof r.then === 'function') opening = r; } return; }
      if (m.t === 'models'){ const give = self.__orlisGiveModels; if (typeof give === 'function') give(m.models); return; }
      /* (once the pictures the game names are open: a game that bakes its scene as it starts has them; the frames asked for meanwhile come back empty) */
      if (m.t === 'create'){
        if (m.hands) setHandsMode(m.hands);
        inst = null; creating = true; outroDone = false;
        const make = () => { creating = false; try { inst = game.create(m.n); } catch (err){ post({ t: 'error', message: String(err && err.message || err).slice(0, 300) }); } };
        if (opening){ const o = opening; opening = null; Promise.race([o, new Promise(r => setTimeout(r, 5000))]).then(make, make); } else make();
        return;
      }
      if (m.t === 'frame' && !inst && creating){
        post({ t: 'frame', state: null });
        return;
      }
      if (m.t === 'frame' && inst){
        applyPose(m.pose);
        if (m.hands) setHandsMode(m.hands);        /* (how the app shows hands: this frame has no storage to read it from) */
        const W = Math.max(1, Math.min(4096, m.W | 0)), H = Math.max(1, Math.min(4096, m.H | 0));
        if (!canvas || canvas.width !== W || canvas.height !== H){ canvas = new OffscreenCanvas(W, H); ctx = canvas.getContext('2d'); }
        if (m.step) inst.step(m.dt, W, H);
        if (m.outro && typeof inst.outro === 'function') outroDone = !!inst.outro(m.dt, W, H);
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.clearRect(0, 0, W, H);
        inst.draw(ctx, W, H);
        const bitmap = canvas.transferToImageBitmap();
        post({ t: 'frame', bitmap, state: state() }, [bitmap]);
      }
    } catch (err){ post({ t: 'error', message: String(err && err.message || err).slice(0, 300) }); }
  });
  /* the app's owner keys (H) still work if this frame has the keyboard: passed up, the app decides */
  addEventListener('keydown', (e) => { if ((e.key === 'h' || e.key === 'H') && !e.ctrlKey && !e.metaKey && !e.altKey) post({ t: 'key', key: e.key }); });
  /* (can this worker draw in 3D: a 3D game is only used where it can, services/sandbox.js) */
  let gl = false; try { const c = new OffscreenCanvas(1, 1); const g = c.getContext('webgl2') || c.getContext('webgl'); gl = !!g; const lose = g && g.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext(); } catch {}
  post({ t: 'ready', meta, gl });
}
