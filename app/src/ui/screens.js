import { pose, BONES } from '../tracking/pose.js';
import { cubo } from './cubo.js';
import { button, onPick } from './cursor.js';
import { sfx } from '../audio/sound.js';
import { icon, propIcon, GAME_PROP } from './brand.js';
import { faceOf } from './avatar-maker.js';
import { looks } from './menu.js';
import { resultWords } from './units.js';
import { color } from '../games/assets/palette.js';
import { hearted, toggleHeart } from './hearts.js';
import { ResultsStage, draw as drawStage, buttonsOpacity } from '../games/results-stage.js';

const ui = () => document.getElementById('ui');

export function clearUI(){ ui().innerHTML = ''; }

export function screen(cls = ''){
  const d = document.createElement('div');
  d.className = 'screen ' + cls;
  ui().appendChild(d);
  return d;
}

export function h(tag, cls, html){
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
}

/* ---------- calibration ----------
   Waits for whole bodies rather than any detection at all: a head and
   shoulders will track, but every game here needs legs, so letting someone
   start too close is a bug that only shows up once they are already playing. */
export function calibration(onDone){
  const s = screen('dim');
  const title = h('h2', '', 'Stand back until we can see all of you');
  const info  = h('p', 'lede', 'Up to four people can play. Stand side by side, about two metres back.');
  const state = h('p', 'lede', '');
  s.append(title, info, state);

  /* A rolling ratio rather than a stopwatch. Detection flickers frame to frame
     - measured, only about a third of frames clear the gate on a figure the
     camera can plainly see - so any timer that wants an unbroken run never
     finishes. Advance when the body was findable for more than half of a
     couple of seconds, which needs no magic confidence number and survives
     the flicker by construction. */
  let good = 0, total = 0, seenFor = 0;
  const WINDOW = 2.2, NEED = 0.5;
  const skip = onPick(button('Skip'), () => { done(); });
  skip.style.marginTop = '2vh';
  s.appendChild(skip);

  let live = true;
  function done(){ if (!live) return; live = false; sfx.gold(); onDone(); }

  return {
    tick(dt){
      if (!live) return;
      /* With no camera there is no body to find, and waiting for one strands
         the whole app on this screen. Mouse mode passes straight through. */
      if (pose.mouse.active){
        /* Its own counter: the camera path's gate is a ratio of good frames,
           and there are no frames to rate here. */
        seenFor += dt;
        state.style.color = 'var(--dim)';
        const why = {
          denied:   'Camera permission was refused.',
          nocamera: 'No camera was found.',
          nonetwork:'The camera works, but the pose runtime could not be downloaded. ' +
                    'Check the connection, or run `npm run offline` to keep it locally.',
          badassets:'The local pose runtime would not load. Try `npm run offline` again.',
          debug:    'Debug mode.'
        }[pose.reason] || 'No camera.';
        state.textContent = why + ' The mouse will play instead.';
        title.textContent = 'Mouse mode';
        info.textContent = 'Move the pointer; hold it over a button for a second to press it.';
        if (seenFor >= 3) done();
        return;
      }
      const full = pose.players.filter(p => pose.fullBody(p)).length;
      const anybody = pose.personCount > 0 || full > 0;
      seenFor = Math.max(0, seenFor + (anybody ? dt : -dt * 0.5));

      total += dt; if (full >= 1) good += dt;
      if (total > WINDOW){ const k = WINDOW / total; good *= k; total *= k; }
      const ratio = total > 0 ? good / total : 0;

      if (ratio > NEED * 0.6){
        const left = Math.max(0, WINDOW - total) + (ratio > NEED ? 0 : 0.8);
        state.textContent = (['One player', 'One player', 'Two players', 'Three players'][full] || 'Four players') +
                            ` — starting in ${left.toFixed(1)}s`;
        state.style.color = 'var(--good)';
        if (total >= WINDOW * 0.7 && ratio > NEED) done();
      } else {
        /* Decay rather than reset. Detection flickers - a frame where an arm
           crosses the body or the figure blurs drops the landmark confidence -
           and a timer that starts over on every bad frame never finishes even
           though the camera can plainly see someone. */
        state.style.color = 'var(--dim)';
        state.textContent = pose.personCount || ratio > 0.1
          ? 'Almost — step back so your legs are in frame'
          : (pose.mouse.active ? 'No camera. Move the mouse to play.' : 'Looking for you…');
      }
      /* Nobody gets trapped here. If a person has been visible for a while but
         the gate never quite closes, go anyway and say why. */
      if (seenFor > 14){
        state.textContent = 'Close enough — you can always re-calibrate from Settings.';
        done();
      }
    },
    /* The skeleton alone: proof it can see you, which is the only thing this
       screen has to establish. The camera's picture is never shown. */
    draw(c, W, H){
      drawSkeletons(c, W, H, 0.95);
    }
  };
}

export function drawSkeletons(c, W, H, alpha = 0.35){
  for (const p of pose.players){
    if (!p.present || !p.lm) continue;
    c.save();
    c.globalAlpha = alpha;
    c.strokeStyle = p.color; c.fillStyle = p.color;
    c.lineWidth = Math.max(3, H * 0.008); c.lineCap = 'round';
    for (const [a, b] of BONES){
      const A = p.lm[a], B = p.lm[b];
      if ((A.v ?? 1) < 0.35 || (B.v ?? 1) < 0.35) continue;
      c.beginPath(); c.moveTo(A.x * W, A.y * H); c.lineTo(B.x * W, B.y * H); c.stroke();
    }
    for (const i of [15, 16]){
      const k = p.lm[i];
      c.beginPath(); c.arc(k.x * W, k.y * H, Math.max(6, H * 0.016), 0, 6.2832); c.fill();
    }
    c.restore();
  }
}

/* ---------- results and pause: a clean card over the game (decision 0045; the mockup is docs/screens-mockup.html) ---------- */
/* The big buttons carry a picture, so a child who can't read knows which is which: round again, keep playing, home. Each has the hand
   ring (cursor.js fills it, in the colour of whoever waves) and is the one size everywhere. */
const bigButton = (name, label, cls, fn) => onPick(button(`${icon(name)}<span>${label}</span>`, 'cbtn ringed ' + cls), fn);
/* the heart on the results (ui/hearts.js; the owner, 2026-12-16): "Love it", pressed, turns red and says "Loved"; pressed again, it lets go. ok() says whether a press counts now. */
const heartButton = (id, ok = () => true) => {
  const b = bigButton('heart', 'Love it', 'ghost heartbtn', () => { if (!ok()) return; const on = toggleHeart(id); paint(on); if (on) sfx.gold?.(); });
  const paint = (on) => { b.classList.toggle('loved', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); const l = b.querySelector('.lbl > span'); if (l) l.textContent = on ? 'Loved' : 'Love it'; };
  paint(hearted(id));
  return b;
};

/* a card, flat white, over the game: the small kicker, then what it has to say */
function card(cls){
  const s = screen(cls + ' gamecard');
  const c = h('div', 'gcard');
  s.appendChild(c);
  return { s, c };
}

/* After the round's own ending: what everyone did together, then the way on. The ending scene stays in view behind - the bouquets, the
   lanterns, the sky full of pictures - with a card on the left: the count big with the game's painted icon, "New best!" if there is
   one, and Play again and Home. Each child's face, name and count sits in seat order along the bottom (never a ranking, no winner).
   back: where the other button goes ('Home', or 'Back to Create' for a game being tried).
   summary: { line, best } (the friendly line, for a game that says it its own way); extra: { total, kids: [{ i, name, look, value, color }] }. */
/* a player's health bar on the results card (decision 0064): the bar as it ended (rose, like the one in the game), or "Out at 1:12" when it ran out (at: seconds into the round) */
export const lastedText = (at) => { const t = Math.max(0, Math.round(at || 0)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
export function healthOf({ fill = 1, out = false, at = null } = {}){
  const box = h('span', out ? 'ghealth out' : 'ghealth');
  if (out){
    const w = h('b', 'ghout'); w.textContent = at == null ? 'Out' : `Out at ${lastedText(at)}`; box.appendChild(w);
    box.setAttribute('aria-label', at == null ? 'Out' : `Out after ${lastedText(at)}`);
    return box;
  }
  const track = h('i', 'ghtrack'), bar = h('i', 'ghfill');
  bar.style.width = Math.round(Math.max(0, Math.min(1, fill)) * 100) + '%'; bar.style.background = color('ui.go');
  track.appendChild(bar); box.appendChild(track);
  box.setAttribute('aria-label', fill >= 0.999 ? 'Bar still full' : `Bar ${Math.round(fill * 100)} percent full`);
  return box;
}
export function results(game, onAgain, onMenu, back = 'Home', summary = null, extra = null){
  const { s, c } = card('end');
  s.style.setProperty('--accent', game.accent);
  const kick = h('div', 'gk');
  kick.append(game.passive ? 'The end' : 'Well played!');
  if (summary && summary.best){
    const b = h('span', 'newbest'); b.append(propIcon('star', 96, {}, 'bestico'), 'New best!'); kick.appendChild(b);
  }
  c.appendChild(kick);
  const total = extra && Number.isFinite(extra.total) && extra.total > 0 ? Math.round(extra.total) : 0;
  if (total && !game.passive){
    const big = h('div', 'gbig'); big.setAttribute('data-nocursor', '');       /* (a hand's ring or orb is never drawn over the count) */
    const [prop, opts] = game.prop || GAME_PROP[game.id] || [];
    big.appendChild(prop ? propIcon(prop, 240, opts || {}, 'gico') : looks({ id: game.id, icon: game.store && game.store.icon }).icon('gico sicon'));
    const num = h('b'); num.textContent = String(total);
    big.setAttribute('data-digits', String(Math.min(4, String(total).length)));      /* (the count's size steps down for a long one, so its words keep room: clean-screens.css) */
    const words = h('span'); resultWords(game, total).forEach((w, i) => { if (i) words.appendChild(document.createElement('br')); words.append(w); });
    big.append(num, words); c.appendChild(big);
    if (summary && summary.line && summary.line.length > 0 && !/^(You|Together you) got /.test(summary.line)){ const l = h('p', 'gline'); l.textContent = summary.line; c.appendChild(l); }
  } else if (summary && summary.line){ const l = h('p', 'gline big'); l.textContent = summary.line; c.appendChild(l); }
  const row = h('div', 'btnrow');
  row.append(bigButton('again', game.passive ? 'Read again' : 'Play again', 'go', onAgain));
  /* a game the family made (0057): Change it, between Play again and Home - the builder again on that game */
  if (extra && typeof extra.change === 'function') row.appendChild(bigButton('pencil', 'Change it', 'ghost', extra.change));
  if (extra && extra.heart && game.id) row.appendChild(heartButton(game.id));
  row.appendChild(bigButton('house', back, 'ghost', onMenu));
  c.appendChild(row);
  /* each child: their face, name and count */
  const kids = extra && extra.kids || [];
  if (kids.length){
    const crewEl = h('div', 'gkids'); crewEl.setAttribute('data-n', String(Math.min(4, kids.length)));
    for (const k of kids){
      const pill = h('div', 'gkid'); pill.style.setProperty('--c', k.color);
      const face = h('span', 'gkface'); face.appendChild(faceOf({ look: k.look }, 96));
      const nm = h('span', 'gkname'); nm.textContent = k.name;
      const txt = h('span', 'gktext'); txt.appendChild(nm);
      if (k.health) txt.appendChild(healthOf(k.health));      /* (a Dodge game has no score: their bar as it ended, or Out and when) */
      else if (k.value != null){ const n = h('b'); n.textContent = String(Math.round(k.value)); txt.appendChild(n); }
      pill.append(face, txt);
      crewEl.appendChild(pill);
    }
    s.appendChild(crewEl);
  }
  sfx.fanfare();
  return { tick(){}, draw(){}, leave(){} };
}

/* ---------- the results stage (decision 0088) ----------
   The shared ending of every game that tallies: the live game as a blurred backdrop, a stand for each player with their avatar on it, the count-up, the
   spotlight and the crown, and then Play again and Home (games/results-stage.js has the plan, the timings and the drawing; this is the page around it).
   The canvas is drawn by the scene's draw(); the page itself holds only the bar of buttons along the bottom, which fades in after the reveal and cannot be chosen
   before then. A grown-up can skip straight to the end (skip(), which main.js gives to the remote's Back and OK, and a click on the picture).
     plan:   planFrom() (games/results-stage.js)
     o:      { onAgain, onMenu, back, change, heart (true: the Love it button, ui/hearts.js), summary: { line, best }, poseOf(seat) -> landmarks | null, backdrop: { draw(c, W, H), step(dt), sway }, sound }
   Returns the scene main.js runs: { stage, tick(dt), draw(c, W, H), skip(), news(moves), leave() }. */
export const HANDS_UP = 1.2;
export function resultsStage(game, plan, o = {}){
  const s = screen('rstage');
  s.style.setProperty('--accent', game.accent);
  const stage = new ResultsStage(plan, { sound: o.sound || sfx });
  const foot = h('div', 'rfoot');
  const info = h('div', 'rinfo');
  const sum = o.summary || {};
  if (sum.best){ const b = h('span', 'newbest rbest'); b.append(propIcon('star', 96, {}, 'bestico'), 'New best!'); info.appendChild(b); }
  if (sum.line){ const l = h('p', 'rline'); l.textContent = sum.line; info.appendChild(l); }
  /* the buttons, on a cream bar so Play again (dark) reads over the dimmed world; the same big buttons with the hand ring as everywhere */
  const bar = h('div', 'rbar'), row = h('div', 'btnrow');
  const again = bigButton('again', 'Play again<small class="hands">or hands up!</small>', 'go', () => { if (stage.buttonsOn) o.onAgain && o.onAgain(); });
  const home = bigButton('house', o.back || 'Home', 'ghost', () => { if (stage.buttonsOn) o.onMenu && o.onMenu(); });
  row.append(again);
  const buttons = [again, home];
  if (typeof o.change === 'function'){ const ch = bigButton('pencil', 'Change it', 'ghost', () => { if (stage.buttonsOn) o.change(); }); row.appendChild(ch); buttons.push(ch); }
  /* (0195) the next game, with its cover: the evening keeps going */
  if (o.next){
    const nx = onPick(button('', 'cbtn ringed ghost nextbtn'), () => { if (stage.buttonsOn) o.next.go(); });
    const lbl = nx.querySelector('.lbl') || nx.lastChild;
    const t = document.createElement('span'); t.textContent = 'Next: ' + o.next.name; lbl.appendChild(t);
    /* (the cover may still be on its way: a promise of it) */
    Promise.resolve(o.next.pic).then((src) => { if (!src) return; const im = document.createElement('img'); im.className = 'nxpic'; im.alt = ''; im.src = src; lbl.insertBefore(im, t); }, () => {});
    row.appendChild(nx); buttons.push(nx);
  }
  if (o.heart && game.id){ const hb = heartButton(game.id, () => stage.buttonsOn); row.appendChild(hb); buttons.push(hb); }
  row.appendChild(home);
  bar.appendChild(row);
  foot.append(info, bar);
  s.appendChild(foot);
  /* nothing can be chosen before the buttons come: disabled buttons are skipped by the hand, the remote and the keyboard alike */
  let enabled = false, held = false;      /* (held: the unwrap of a present popped in the round is on top, 0106: the buttons wait for it) */
  const gate = () => {
    const on = stage.buttonsOn && !held;
    if (on === enabled) return;
    enabled = on; buttons.forEach(b => { b.disabled = !on; });
    foot.style.pointerEvents = on ? 'auto' : 'none';
  };
  buttons.forEach(b => { b.disabled = true; });
  foot.style.pointerEvents = 'none'; foot.style.opacity = '0';
  s.addEventListener('pointerdown', (e) => { if (!(e.target && e.target.closest && e.target.closest('.btn'))) scene.skip(); });
  /* the live game, drawn small into a picture of its own each frame (the blur is soft, so half size costs nothing you can see) */
  let off = null, offC = null;
  const backdropOf = (W, H) => {
    if (!o.backdrop) return null;
    try {
      const w = Math.max(2, Math.round(W / 2)), hh = Math.max(2, Math.round(H / 2));
      if (!off || off.width !== w || off.height !== hh){ off = document.createElement('canvas'); off.width = w; off.height = hh; offC = off.getContext('2d'); }
      if (!offC) return null;
      offC.setTransform(w / W, 0, 0, hh / H, 0, 0); offC.clearRect(0, 0, W, H);
      o.backdrop.draw(offC, W, H);
      return off;
    } catch (e){ return null; }
  };
  /* (0195) Play again by gesture, never by itself: everyone the camera sees holds both hands above their head for HANDS_UP seconds; Play again's ring fills meanwhile */
  let up = 0, lit = false;
  const handsUp = (dt) => {
    const seen = o.poseOf ? plan.entries.map(e => o.poseOf(e.seat)).filter(lm => lm && lm[16]) : [];
    up = enabled && seen.length && seen.every(lm => lm[15].y < lm[0].y && lm[16].y < lm[0].y) ? up + dt : 0;
    if (up > 0 || lit){ lit = up > 0; again.classList.toggle('hot', lit); again.style.setProperty('--k', `${Math.round(Math.min(1, Math.max(0, up) / HANDS_UP) * 100)}%`); }     /* (only the ring it lit: a hand's own hover is the cursor's) */
    if (up >= HANDS_UP){ up = -Infinity; o.onAgain && o.onAgain(); }
  };
  const scene = {
    stage: true, plan, run: stage,
    tick(dt){
      stage.step(dt); handsUp(dt);
      try { o.backdrop && o.backdrop.step && o.backdrop.step(dt); } catch (e){ /* (the backdrop is only a picture) */ }
      gate(); foot.style.opacity = held ? '0' : String(buttonsOpacity(plan, stage.t));
    },
    draw(c, W, H){
      const bg = backdropOf(W, H);
      if (!bg){ c.fillStyle = color('night.shade'); c.fillRect(0, 0, W, H); }
      drawStage(c, W, H, stage, { backdrop: bg, poseOf: o.poseOf, sway: o.backdrop && o.backdrop.sway != null ? o.backdrop.sway : 1 });
    },
    /* a grown-up skips: straight to the end state (true if there was something to skip) */
    skip(){ const did = stage.skip(); if (did){ gate(); foot.style.opacity = held ? '0' : '1'; } return did; },
    /* the unwrap (ui/unwrap.js) holds the way on while it is up; the buttons come back when it is over */
    hold(on){ held = !!on; gate(); if (held) foot.style.opacity = '0'; },
    leave(){}
  };
  return scene;
}

/* ---------- pause ---------- */
/* A card on the left, the paused game visible beside it: "Paused", the game's name, the time left, "Who's who?" (main.js puts it in the
   .pwho slot), and the big Keep playing and Home buttons with the hand ring. Cubo holds still on the right.
   left: seconds left in the round (none for an endless game). */
export function pauseOverlay(game, left, onResume, onQuit, back = 'Home', more = {}){
  const line = left == null || !isFinite(left) ? '' : `${Math.floor(left / 60)}:${String(Math.max(0, Math.floor(left % 60))).padStart(2, '0')} left`;
  return pauseCard('Paused', game, line, onResume, onQuit, back, '', more);
}

/* "Still there?": the pause card's look, for a game that nobody has moved in for a minute. The game waits (main.js); the card goes
   by itself when someone steps in or moves, and Keep playing / Home are there for a hand or the remote. */
export function stillOverlay(game, onResume, onQuit, back = 'Home'){
  return pauseCard('Still there?', game, 'Wave or step back in to carry on', onResume, onQuit, back, 'still');
}

/* The Esc menu over Home (the owner, 2026-12-15: "When I hit esc, it should bring up a menu asking to quit"; 2026-12-16: "when I press esc, it should
   show 'home' 'settings' and 'quit'"): the pause card's look, Cubo waving. Home comes first and is the one lit - on Home it just closes the card,
   so a child pressing OK by accident stays; Settings opens Settings; Quit (only in the Windows app: onQuit null hides it) closes the app.
   Back again closes the card (main.js). */
export function quitOverlay(onStay, onQuit, onSettings = null){
  const { s, c } = card('dim pause quitcard');
  const hero = h('div', 'gbcubo'); c.appendChild(hero); cubo(hero, { pose: 'wave' });
  c.appendChild(orlisWord('Menu'));
  const row = h('div', 'btnrow'), bar = h('div', 'rbar');
  const stay = bigButton('house', 'Home', 'go focus', onStay);
  row.appendChild(stay);
  if (onSettings) row.appendChild(bigButton('gear', 'Settings', 'ghost', onSettings));
  if (onQuit) row.appendChild(bigButton('close', 'Quit', 'ghost', onQuit));
  bar.appendChild(row); c.appendChild(bar);
  /* a click on the veil, outside the card, stays too */
  s.addEventListener('pointerdown', (e) => { if (e.target === s) onStay(); });
  s.__stay = stay;
  return s;
}

/* The words Orlis itself says, in one lettering, white with an ink outline (decision 0102; clean-screens.css `.orlis-word`). One shared lettering: Paused, Still there?, Settings, the sign-in headings and the family's name on "Who's playing?" use it (the text is set as text, never as markup).
   A heading passes its own tag ('h2') so it stays a heading; setWord() changes the words of one already drawn. */
export function orlisWord(text, tag = 'div'){
  const w = h(tag, 'orlis-word'); const s = h('span'); s.textContent = text; w.setAttribute('data-t', text); w.appendChild(s);
  return w;
}
export function setWord(w, text){ w.setAttribute('data-t', text); const s = w.querySelector('span'); if (s) s.firstChild ? (s.firstChild.nodeValue = text) : (s.textContent = text); }
/* (0102) Cubo small above, the big word, the game's name and the line (the time left, or the card's own), then Keep playing (dark) and Home on the results stage's cream bar. */
function pauseCard(word, game, line, onResume, onQuit, back, extra = '', more = {}){
  const { s, c } = card('dim pause' + (extra ? ' ' + extra : ''));
  s.style.setProperty('--accent', game.accent);
  const hero = h('div', 'gbcubo'); c.appendChild(hero); cubo(hero, { pose: 'freeze' });      /* Cubo holds still */
  c.appendChild(orlisWord(word));
  const title = h('h3'); title.textContent = game.name; c.appendChild(title);
  if (line){ const p = h('p', 'gleft'); p.textContent = line; c.appendChild(p); }
  c.appendChild(h('div', 'pwho'));
  const row = h('div', 'btnrow'), bar = h('div', 'rbar');
  row.append(bigButton('play', 'Keep playing', 'go', onResume), bigButton('house', back, 'ghost', onQuit));
  /* the Esc menu's other two, on the pause card (2026-12-16): Settings over the paused game, and Quit in the Windows app */
  if (more.onSettings) row.appendChild(bigButton('gear', 'Settings', 'ghost', more.onSettings));
  if (more.onExit) row.appendChild(bigButton('close', 'Quit', 'ghost', more.onExit));
  bar.appendChild(row); c.appendChild(bar);
  return s;
}

/* ---------- lost player ---------- */
/* A picture first - a child stepping into the camera's frame - for the
   ones who can't read, and one short line for the ones who can. */
const STEP_IN = '<svg viewBox="0 0 120 120" aria-hidden="true">' +
  '<rect x="10" y="10" width="100" height="100" rx="18" fill="none" stroke="currentColor" stroke-width="5" stroke-dasharray="14 10"/>' +
  '<g class="kid"><circle cx="60" cy="38" r="11" fill="currentColor"/>' +
  '<path d="M60 52v26M60 60l-16 10M60 60l16 10M60 78l-11 20M60 78l11 20" stroke="currentColor" stroke-width="7" stroke-linecap="round" fill="none"/></g></svg>';
export function lostOverlay(){
  const s = screen('dim lost');
  s.append(h('div', 'stepin', STEP_IN));
  s.append(h('p', 'lede', 'Step back into view - the game carries on when it can see you.'));
  return s;
}
