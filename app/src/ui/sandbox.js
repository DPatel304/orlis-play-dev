/* The sandbox: where a downloaded game runs - sealed off from the app.

   Each running game is a hidden frame of its own (an iframe with only
   "allow-scripts"): a different, empty origin, so it can't reach this page,
   the account, the app's storage or its files; and a content policy that
   lets it load nothing and connect to nothing, so no internet. Inside, the
   game's code and the Orlis runtime (kit/runtime/) talk to this side only by
   messages:

     this -> game   the players' body points each frame (never camera
                    pictures), and "step", "draw", "start a round"
     game -> this   its picture (a finished image), its score and the like,
                    and sounds it would like - played only if they're the
                    app's own

   To the rest of the app, a sandboxed game is a game like any other: it has
   create(n), and its rounds step, draw, report their score and end. They
   answer a frame late - the picture shown is the one it sent last. */
import { pose, PLAYER_COLORS } from '../tracking/pose.js';
import { POSE_NAMES } from '../games/figure.js';
import { voice } from '../audio/voice.js';
import { sfx, music, ambience, isQuiet } from '../audio/sound.js';
import { handsMode } from './handsmode.js';
import { pictureFiles, picturesNow, slotsNamed } from './art-slots.js';
import { modelFamilies } from './model-files.js';

/* Orlis's own fonts (style.css), handed to every sealed game so its lettering is in the same type as built in (a worker has no page and no
   style sheet; the frame's policy lets it load nothing, so the bytes are given). Fetched once, the first time a game starts. */
const FONT_FILES = [
  ['Fredoka', '300 700', new URL('../fonts/fredoka.woff2', import.meta.url)],
  ['Outfit', '400', new URL('../fonts/outfit-Regular.woff2', import.meta.url)],
  ['Outfit', '700', new URL('../fonts/outfit-Bold.woff2', import.meta.url)],
  ['Inter Title', '600', new URL('../fonts/inter-title-600.woff2', import.meta.url)],
  ['Inter Title', '400', new URL('../fonts/inter-title-400.woff2', import.meta.url)]
];
let fontsGot = null, fontsNow = null;
const fontFiles = () => (fontsGot ||= (typeof document === 'undefined' || typeof fetch !== 'function' ? Promise.resolve([]) :
  Promise.all(FONT_FILES.map(([family, weight, url]) => fetch(url).then(r => r.ok ? r.arrayBuffer() : null).then(data => data && { family, weight, data }, () => null))))
  .then(list => (fontsNow = list.filter(Boolean)), () => (fontsNow = [])));
/* A 3D game's models go in before its round (it builds its scene as it starts); a 2D game names none, and its round starts in the same moment
   as before. The fonts never hold a round up: they go in as soon as they are here (fetched once, the first time a game starts). */
const giftsNow = (code) => !modelFamilies(code).length ? [null] : (Round.gifts.get(code) || null);
const roundGifts = (code) => import('./model-slots.js').then(m => m.modelArrays(code)).catch(() => null).then(m => { const g = [m]; Round.gifts.set(code, g); return g; });

const POLICY = "default-src 'none'; script-src 'unsafe-inline'; worker-src blob:; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:";
const BANKS = { sfx, music, ambience };
const READY_WAIT = 8000;
/* a round whose game has not answered a frame for this long has stopped (an endless loop, say): it ends, and the app carries on */
export const STALL_MS = 4000;

/* the players, as plain body points (what crosses into the sandbox) */
function snapshot(fake){
  const src = fake || pose;
  return {
    players: src.players.map(p => ({
      id: p.id, color: p.color, present: !!p.present, lostFor: p.lostFor, watching: p.watching,
      lm: p.lm ? p.lm.map(k => ({ x: k.x, y: k.y, z: k.z, v: k.v })) : null,
      hands: { left: { ...p.hands.left }, right: { ...p.hands.right } },
      centre: { ...p.centre }, scale: p.scale
    })),
    mouse: { active: !!src.mouse.active, x: src.mouse.x, y: src.mouse.y },
    personCount: src.personCount || 0, seenCount: src.seenCount || 0
  };
}

/* Run first in every sealed frame: the browser's speech synthesis taken away, so no game can speak in the computer's voice. */
export const NO_SPEECH = "for(const k of ['speechSynthesis','SpeechSynthesisUtterance','webkitSpeechSynthesisUtterance']){try{Object.defineProperty(window,k,{value:undefined,writable:false,configurable:false})}catch(e){try{delete window[k]}catch(e2){}}}";
/* What runs first in the game's worker: the shape a game's runtime expects of a sealed frame (kit/runtime/main.js posts to
   `parent` and listens for messages from it), so every game ever built - old .orlis files included - runs unchanged. */
/* It also takes Orlis's own fonts ({ t: 'fonts' }, from the app only), so a game's lettering is in the same type as built in: a worker has no page or
   style sheet to read them from, and its frame's policy lets it load nothing, so the bytes are given. (Here, not in the game's runtime: the app's
   code, so the checks on a made game's file are the same as before.) */
export const WORKER_PRELUDE = "(()=>{const P={postMessage:(m,o,t)=>self.postMessage(m,Array.isArray(o)?o:(t||[]))};Object.defineProperty(self,'parent',{value:P,writable:false,configurable:false});const add=self.addEventListener.bind(self);"
  + "add('message',(e)=>{const m=e.data;if(!m||m.t!=='fonts'||!Array.isArray(m.fonts))return;for(const f of m.fonts.slice(0,8)){try{const F=new FontFace(String(f.family).slice(0,40),f.data,{weight:String(f.weight||'400')});if(self.fonts)self.fonts.add(F);F.load().catch(()=>{})}catch(_){}}});"
  + "self.addEventListener=(type,fn,opt)=>type==='message'?add(type,(e)=>fn({data:e.data,source:P}),opt):add(type,fn,opt);})();";
/* The frame's own script: it starts the game in a worker and passes messages both ways. The game's code runs on the worker's
   own thread, so a game stuck in an endless loop can't freeze the app (safety guards plan, 2026-12-11): the app sees it stop
   answering and closes the frame, which ends the worker. The worker has the frame's empty origin and its content policy:
   nothing to load, nowhere to connect. H pressed while the frame has the keyboard is passed up, as before. */
const BOOT = "const w=new Worker(URL.createObjectURL(new Blob([document.getElementById('g').textContent],{type:'text/javascript'})));"
  + "w.onmessage=(e)=>{const m=e.data||{};parent.postMessage(m,'*',m&&m.bitmap?[m.bitmap]:[])};"
  + "w.onerror=(e)=>{e.preventDefault();parent.postMessage({t:'error',message:String(e.message||'error').slice(0,300)},'*')};"
  + "addEventListener('message',(e)=>{if(e.source===parent)w.postMessage(e.data)});"
  + "addEventListener('keydown',(e)=>{if((e.key==='h'||e.key==='H')&&!e.ctrlKey&&!e.metaKey&&!e.altKey)parent.postMessage({t:'key',key:e.key},'*')});";
/* The sealed frame's page for a game's code. */
export function srcdocFor(code){
  /* the game's code rides in a non-running script block (the worker reads it from there); "</script" inside it would end the block early */
  const safe = (WORKER_PRELUDE + '\n' + code).replace(/<\/script/gi, '<\\/script');
  /* the computer's voice (speech synthesis) is never used in Orlis (owner, 2026-12-01): gone from the frame's window, and a worker has none */
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${POLICY}"></head><body><script>${NO_SPEECH}</script><script type="text/plain" id="g">${safe}</script><script>${BOOT}</script></body></html>`;
}
/* One sealed frame running the game's code. */
function frame(code, onMessage){
  const f = document.createElement('iframe');
  f.setAttribute('sandbox', 'allow-scripts');
  f.setAttribute('aria-hidden', 'true');
  f.tabIndex = -1;
  f.style.cssText = 'position:fixed;width:1px;height:1px;left:-10px;top:-10px;border:0;opacity:0;pointer-events:none';
  f.srcdoc = srcdocFor(code);
  const listen = (e) => { if (e.source === f.contentWindow) onMessage(e.data || {}); };
  addEventListener('message', listen);
  document.body.appendChild(f);
  return {
    send: (m) => { try { f.contentWindow && f.contentWindow.postMessage(m, '*'); } catch {} },
    close: () => { removeEventListener('message', listen); f.remove(); }
  };
}

/* A sound the game asked for: the app's own, and only while it's not meant
   to be quiet (a trailer, say). */
function play(m, quiet){
  if (quiet || isQuiet()) return;
  const bank = BANKS[m.bank];
  if (!bank || typeof m.name !== 'string' || !Object.prototype.hasOwnProperty.call(bank, m.name)) return;
  const fn = bank[m.name];
  if (typeof fn !== 'function') return;
  try { fn.apply(bank, (m.args || []).slice(0, 4)); } catch {}
}

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
/* A 3D game too slow in its sealed worker (2026-12-17: the built-in copy is the fallback): a round in which the game took longer than this to
   answer a frame, half the time or more, over at least SLOW_FRAMES frames, is too slow for 30 frames a second, and the listeners hear of it
   once the round is over (library.js: the built-in copy plays from then on). */
export const SLOW_MS = 40, SLOW_FRAMES = 90;
const slowHeard = [];
export const onSlowGame = (fn) => { slowHeard.push(fn); };
/* the median of a round's answer times, when there are enough of them to judge (else null) */
export const slowJudge = (times) => { if (!times || times.length < SLOW_FRAMES) return null; const s = [...times].sort((a, b) => a - b); return s[s.length >> 1]; };

/* A round, run in a frame: the shape the app's shell expects of a game. */
class Round {
  constructor(code, n, { quiet = false, fake = null, watch = null } = {}){
    this.quiet = quiet; this.fake = fake; this.watch = watch; this.times = [];
    this.state = null; this.bitmap = null; this.waiting = false; this.dt = 0; this.failed = null;
    this.code = code;
    this.box = frame(code, (m) => this._hear(m));
    this.started = false; this.n = n;
  }
  static gifts = new Map();
  _hear(m){
    /* (the painted pictures go in first, so the game draws them as built-in games do; then the round) */
    if (m.t === 'ready' && !this.started){
      const sendFonts = (fonts) => { if (!this.closed && fonts && fonts.length) this.box.send({ t: 'fonts', fonts: fonts.map(f => ({ ...f, data: f.data.slice(0) })) }); };
      if (fontsNow) sendFonts(fontsNow); else fontFiles().then(sendFonts);
      const go = (files, gifts = [null]) => {
        if (this.closed) return;
        if (files && Object.keys(files).length) this.box.send({ t: 'art', files, open: slotsNamed(this.code, files) });
        const [models] = gifts;
        if (models) this.box.send({ t: 'models', models });
        this.started = true; this.box.send({ t: 'create', n: this.n, hands: handsMode() });
      };
      /* (at once when the pictures are already fetched, or there are none to give (the code art on, or no page), and there is nothing else to
         wait for; the fonts and a 3D game's models come once, then are kept) */
      const now = picturesNow(), gifts = giftsNow(this.code);
      if (now && gifts) go(now, gifts);
      else { this.started = 'art'; Promise.all([now || pictureFiles(), gifts || roundGifts(this.code)]).then(([files, g]) => go(files, g)); }
    }
    else if (m.t === 'frame'){
      if (this.watch && this.askedAt && this.askedKind === 'step' && m.bitmap && this.times.length < 3600) this.times.push(now() - this.askedAt);
      this.waiting = false; this.askedAt = 0;
      if (this.bitmap && this.bitmap.close) this.bitmap.close();
      this.bitmap = m.bitmap || null;
      this.state = m.state || this.state;
      if (this.state && this.state.over) this._judge();
    }
    else if (m.t === 'sound') play(m, this.quiet);
    /* (H, pressed while the game's frame has the keyboard: handed on as if pressed in the app - the app decides who may use it) */
    else if (m.t === 'key'){ if (m.key === 'h' || m.key === 'H'){ try { dispatchEvent(new KeyboardEvent('keydown', { key: m.key })); } catch {} } }
    else if (m.t === 'say'){ if (!this.quiet && typeof m.text === 'string' && m.text.length <= 80) voice.say(m.text); }      /* (the game's first words, said once: already through the words check) */
    else if (m.t === 'error'){ this.failed = m.message; this.waiting = false; }
  }
  _ask(dt, W, H, kind){
    this.dt += dt;
    /* stopped answering (an endless loop, a crash the frame never reported): the round ends as failed and the frame goes, which ends its worker */
    if (this.waiting && this.askedAt && !this.failed && now() - this.askedAt > STALL_MS){ this.failed = 'the game stopped answering'; this.waiting = false; this.box.close(); return; }
    if (this.started !== true || this.waiting || this.failed) return;            /* still busy with the last one: it gets the time next */
    this.waiting = true; this.askedAt = now(); this.askedKind = kind;
    this.box.send({ t: 'frame', dt: this.dt, W, H, pose: snapshot(this.fake), hands: handsMode(), step: kind === 'step', outro: kind === 'outro' });
    this.dt = 0;
  }
  step(dt, W, H){ this._ask(dt, W, H, 'step'); }
  /* How to play and Ready, Set, GO! (0091): the game is shown but not stepped; a frame still comes back, so the picture and what it shows (its card, its words) are there */
  startStep(dt, W, H){ this._ask(dt, W, H, 'idle'); }
  get stillAtStart(){ return true; }      /* (an unstepped sealed game is a still picture: the shell sways it a little) */
  howTo(){ const h = this.state && this.state.how; return h && typeof h === 'object' ? { move: typeof h.move === 'string' ? h.move : null, text: typeof h.text === 'string' ? h.text : null, icon: typeof h.icon === 'string' ? h.icon : '' } : undefined; }
  outro(dt, W, H){ this._ask(dt, W, H, 'outro'); return !!(this.state && this.state.outroDone) || !!this.failed; }
  draw(c, W, H){
    if (this.bitmap) c.drawImage(this.bitmap, 0, 0, W, H);
    else { c.fillStyle = '#0d0b1a'; c.fillRect(0, 0, W, H); }
  }
  get over(){ return !!(this.state && this.state.over) || !!this.failed; }
  get mood(){ return this.state && typeof this.state.mood === 'number' ? this.state.mood : null; }
  pausable(){ return !this.state || this.state.pausable !== false; }
  /* which move card to show (one of Cubo's, or none) */
  card(){ const k = this.state && this.state.card; return typeof k === 'string' && POSE_NAMES.includes(k) ? k : null; }
  hud(){
    const h = this.state && this.state.hud;
    return h && typeof h === 'object' ? { score: [], ...h } : { score: [0, 0, 0, 0], hideScore: true };
  }
  value(){ const v = this.state && this.state.value; return typeof v === 'number' ? v : 0; }
  close(){
    if (this.closed) return;
    this.closed = true; this.box.close(); if (this.bitmap && this.bitmap.close) this.bitmap.close();
    this._judge();
  }
  /* (once, when the round is over or closed) */
  _judge(){
    if (!this.watch || this.judged) return;
    this.judged = true;
    const med = slowJudge(this.times);
    if (med != null && med > SLOW_MS) try { this.watch(med); } catch {}
  }
}

/* A game from the Store, made ready: its code started once in a frame, to
   hear what it says about itself (name, round length, music...), then a
   game object for the home screen and the shell. */
/* The shared kit library (kit/runtime/lib.js, built with the app by vite.config.js): a kit 3 game reads the kit from it instead of
   carrying its own copy, so it goes in front of the game's code. Loaded the first time such a game starts, then kept. */
let kitLib = null;
export const usesKitLib = (code) => /\b__orlisKit\b/.test(code);
const loadKitLib = () => (kitLib ||= import('virtual:orlis-kit-lib').then(m => m.default, (e) => { kitLib = null; throw e; }));

/* (a game that does not use it starts at once, as before) */
export function sandboxed(rec){
  if (!usesKitLib(rec.code)) return start(rec, rec.code);
  return loadKitLib().then(lib => start(rec, lib + '\n' + rec.code));
}
function start(rec, code){
  return new Promise((ok, no) => {
    let done = false;
    const probe = frame(code, (m) => {
      if (m.t !== 'ready' || done) return;
      done = true; probe.close();
      const meta = m.meta || {};
      if (meta.id !== rec.id) return no(new Error('not this game'));
      /* (a 3D game where its sealed worker cannot draw in 3D: not used, so the built-in copy plays) */
      if (rec.manifest && rec.manifest.gl && !m.gl) return no(Object.assign(new Error('no 3D drawing here'), { noGl: true }));
      let playing = null, showing = null;
      const g = {
        ...meta, id: rec.id, name: String(meta.name || rec.manifest.name).slice(0, 40), sandboxed: true,
        /* (a colour for its tile and banner: its own, its icon's, or Orlis violet) */
        accent: /^#[0-9a-f]{3,8}$/i.test(meta.accent || '') ? meta.accent : ((rec.manifest.icon && rec.manifest.icon.cols && rec.manifest.icon.cols[0]) || '#6d5efc'),
        create(n){
          if (playing) playing.close();
          /* (a 3D game is watched: too slow here, and the built-in copy plays instead, onSlowGame) */
          const watch = rec.manifest && rec.manifest.gl ? (ms) => slowHeard.forEach(f => { try { f(rec.id, rec.version, ms); } catch {} }) : null;
          playing = new Round(code, n, { watch }); return playing;
        },
        /* the home screen's trailer: the game playing itself, quietly, with
           two pretend players reaching about */
        trailer(){ if (showing) showing.close(); showing = new Round(code, 2, { quiet: true, fake: pretend() }); return trailerOf(showing); }
      };
      ok(g);
    });
    setTimeout(() => { if (!done){ done = true; probe.close(); no(new Error('the game didn\'t start')); } }, READY_WAIT);
  });
}

/* Two pretend players for a trailer: present, hands drifting over the
   middle of the screen. */
function pretend(){
  const fake = { players: pose.players.map((p, i) => ({ ...p, id: i, color: PLAYER_COLORS[i], present: i < 2, lm: null, hands: { left: { x: .5, y: .5, vx: 0, vy: 0, speed: 0 }, right: { x: .5, y: .5, vx: 0, vy: 0, speed: 0 } }, centre: { x: .5, y: .5 }, scale: 0.3 })), mouse: { active: true, x: .5, y: .5 }, personCount: 2, seenCount: 2, t: 0 };
  return fake;
}
function trailerOf(round){
  const fake = round.fake;
  return {
    anchor: 0.5,
    step(dt, W, H){
      fake.t += dt;
      fake.players.slice(0, 2).forEach((p, i) => {
        const t = fake.t * (0.6 + i * 0.17) + i * 2;
        const x = 0.5 + Math.sin(t) * 0.25 + i * 0.1 - 0.05, y = 0.45 + Math.sin(t * 1.7) * 0.2;
        p.hands.right = { x, y, vx: 0, vy: 0, speed: 0.5 }; p.hands.left = { x: x - 0.08, y: y + 0.1, vx: 0, vy: 0, speed: 0.3 };
        p.centre = { x, y: 0.6 };
      });
      fake.mouse.x = fake.players[0].hands.right.x; fake.mouse.y = fake.players[0].hands.right.y;
      round.step(Math.min(dt, 1 / 20), W, H);
    },
    draw(c, W, H){ round.draw(c, W, H); },
    close(){ round.close(); }
  };
}
