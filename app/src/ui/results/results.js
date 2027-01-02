import { propIcon } from '../../toolbox/brand.js';
import { sfx } from '../../audio/sound.js';
import { faceOf } from '../../toolbox/faces.js';
import { looks } from '../../toolbox/game-icon.js';
import { about } from '../../games/index.js';
import { resultWords } from '../../toolbox/units.js';
import { color } from '../../games/assets/palette.js';
import { hearted, toggleHeart } from '../../toolbox/hearts.js';
import { ResultsStage, draw as drawStage, buttonsOpacity } from '../../games/results-stage.js';
import { screen, h } from '../../toolbox/page.js';
import { bigButton, card } from '../../toolbox/game-card.js';

/* ---------- results: a clean card over the game (decision 0045; the mockup is docs/screens-mockup.html) ---------- */
/* the heart on the results (toolbox/hearts.js; the owner, 2026-12-16): "Love it", pressed, turns red and says "Loved"; pressed again, it lets go. */
const heartButton = (id) => {
  const b = bigButton('heart', 'Love it', 'ghost heartbtn', () => { const on = toggleHeart(id); paint(on); if (on) sfx.gold?.(); });
  const paint = (on) => { b.classList.toggle('loved', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.setAttribute('aria-label', on ? 'Loved' : 'Love it'); const l = b.querySelector('.lbl > span'); if (l) l.textContent = on ? 'Loved' : 'Love it'; };
  paint(hearted(id));
  return b;
};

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
    const [prop, opts] = game.prop || about(game).prop || [];
    big.appendChild(prop ? propIcon(prop, 240, opts || {}, 'gico') : looks({ id: game.id, icon: game.store && game.store.icon }).icon('gico sicon'));
    const num = h('b'); num.textContent = String(total);
    big.setAttribute('data-digits', String(Math.min(4, String(total).length)));      /* (the count's size steps down for a long one, so its words keep room: toolbox/cards.css) */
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
     o:      { onAgain, onMenu, back, heart (may it be hearted), change, poseOf(seat) -> landmarks | null, backdrop: { draw(c, W, H), step(dt), sway }, sound }
   Returns the scene main.js runs: { stage, tick(dt), draw(c, W, H), skip(), news(moves), leave() }. */
export const HANDS_UP = 1.2;
export function resultsStage(game, plan, o = {}){
  const s = screen('rstage');
  s.style.setProperty('--accent', game.accent);
  const stage = new ResultsStage(plan, { sound: o.sound || sfx });
  /* (0202, the owner: "too busy") one big Play again at the bottom middle (hands up does it too); Home, Change it for a game the family made, and the heart, small at the top left */
  const foot = h('div', 'rfoot'), corner = h('div', 'rcorner'), mid = h('div', 'ragain');
  const again = bigButton('again', 'Play again', 'go', () => { if (stage.buttonsOn) o.onAgain && o.onAgain(); });
  const home = bigButton('house', o.back || 'Home', 'ghost', () => { if (stage.buttonsOn) o.onMenu && o.onMenu(); });
  const buttons = [again, home];
  corner.append(home);
  if (typeof o.change === 'function'){ const ch = bigButton('pencil', 'Change it', 'ghost', () => { if (stage.buttonsOn) o.change(); }); corner.appendChild(ch); buttons.push(ch); }
  if (o.heart){ const love = heartButton(game.id); corner.appendChild(love); buttons.push(love); }      /* (only the heart, no words: toolbox/cards.css) */
  mid.append(again);
  foot.append(corner, mid);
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
    /* the unwrap (ui/results/unwrap.js) holds the way on while it is up; the buttons come back when it is over */
    hold(on){ held = !!on; gate(); if (held) foot.style.opacity = '0'; },
    leave(){}
  };
  return scene;
}
