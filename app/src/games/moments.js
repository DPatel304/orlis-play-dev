/* Big moments during play (decision 0092): two levels of words on the game screen.

     HINTS stay what they were: the small paper bubble under the clock (hud().words, sayBubble in hud.js), a painted icon and a few words, easing away; they
       must never cover the action.
     BIG MOMENTS are the few things in a round that change what the children do or that they should not miss (Freeze!, a gust, "Get ready to jump!", "Off to
       the moon!"). A game asks for one with hud().moment = { text, t, warn? } and the shell stamps it in the lettering of "Finished!" and "GO!" (lettering() in
       results-stage.js), smaller (MOMENT.size, 0.6 x), up in the middle of the upper half, for about two seconds, with a short warning sound just before it lands
       (sfx.momentWarn, in the family of the last-ten-seconds tick and the Ready, Set beeps).

   `text`  the words (a few: "Freeze!", "Whoosh! A gust!"; a long line is set smaller to fit)
   `t`     seconds since the game began this moment. The shell tells a NEW moment by its text changing, or by `t` starting over, so the game only keeps one object
           for a few seconds (it may stop sending it once it has been up MOMENT.keep seconds, or keep sending it: the shell shows each moment once)
   `warn`  false when something already says the moment out loud (Cubo's recorded FREEZE!, 0085) or a sound of its own comes with it (a fanfare): no warning
           sound, and the stamp lands at once instead of after the lead

   A moment never shows over How to play or Ready, Set, GO! (the shell does not draw the HUD then), nor over "Finished!" (that has the screen).

   The state is a plain object and every time is a function of the shell's own clock, so it is tested without a screen (test/moments.test.mjs). */
import { lettering, FONT } from './results-stage.js';

/* NO WORDS IN PLAY (0210; the owner, 2026-12-22: "there are too many, how about we get rid of them in all games for now and I will add as needed"). A game shows its hint bubbles or its
   big moments only when the game itself (game.js, beside its name) asks: says: ['hints', 'moments'], either or both (then node tools/build-catalogue.mjs). The games keep their words, so adding them back is that one line.
   How to play, which comes before the round, still shows a game's first words. */
export const quietHud = (spec, says = []) => ({ ...spec, words: says.includes('hints') ? spec.words : null, moment: says.includes('moments') ? spec.moment : null });

export const MOMENT = {
  size: 0.6,          /* the lettering's size next to "Finished!" */
  y: 0.28,            /* where its middle is, as a share of the screen's height (the upper area, under the clock and the hint words' row) */
  maxW: 0.8,          /* the widest it may be, as a share of the screen's width (a long line is set smaller) */
  lead: 0.32,         /* seconds between the warning sound and the stamp landing (0 for a moment that is voiced or has a sound of its own) */
  stamp: 0.35,        /* the stamp's own time to land (the lettering's) */
  hold: 1.25,         /* seconds it stays after landing */
  fade: 0.35,         /* ...and takes to go */
  keep: 3             /* a game may stop sending a moment this many seconds after it began */
};
export const momentLife = (warn = true) => (warn ? MOMENT.lead : 0) + MOMENT.stamp + MOMENT.hold + MOMENT.fade;

/* The words as the game's hud().moment gave them, or null. */
export function cleanMoment(m){
  if (!m || typeof m !== 'object') return null;
  const text = String(m.text == null ? '' : m.text).replace(/\s+/g, ' ').trim().slice(0, 40);
  if (!text) return null;
  return { text, t: Number.isFinite(m.t) ? m.t : 0, warn: m.warn !== false };
}

export class MomentRun {
  /* warn(): the warning sound (the shell gives sfx.momentWarn) */
  constructor({ warn = null } = {}){ this.warn = warn; this.reset(); }
  reset(){ this.cur = null; this.last = null; this.warned = 0; this.shown = 0; }
  get showing(){ return !!this.cur; }
  /* each frame of play: the game's moment this frame (or null), and the seconds this frame took (0 while paused) */
  step(dt, spec){
    const m = cleanMoment(spec);
    if (m){
      const fresh = !this.last || this.last.text !== m.text || m.t + 1e-6 < this.last.t;
      this.last = m;
      if (fresh){
        this.cur = { text: m.text, warn: m.warn, age: 0 }; this.shown++;
        if (m.warn){ this.warned++; try { this.warn && this.warn(); } catch {} }
      }
    } else this.last = null;
    if (this.cur){
      this.cur.age += dt;
      if (this.cur.age >= momentLife(this.cur.warn)) this.cur = null;
    }
  }
  /* the stamp's own clock: seconds since it began to land (negative during the lead: nothing is drawn yet) and how much of it is left to show */
  look(){
    const m = this.cur; if (!m) return null;
    const t = m.age - (m.warn ? MOMENT.lead : 0);
    if (t < 0) return null;
    const out = Math.max(0, Math.min(1, (momentLife(m.warn) - m.age) / MOMENT.fade));
    return { text: m.text, t, alpha: out, grow: 1 - 0.06 * (1 - out) };
  }
  draw(c, W, H){
    const l = this.look(); if (!l) return;
    momentStamp(c, W, H, l);
  }
}

/* One frame of a moment: the lettering of "Finished!", MOMENT.size of its size (smaller still to fit a long line), a little above the middle. */
export function momentStamp(c, W, H, { text, t, alpha = 1, grow = 1 }){
  c.save();
  const base = Math.min(H * 0.24, W * 0.15) * MOMENT.size;
  c.font = `900 ${Math.round(base)}px ${FONT}`;
  const wid = c.measureText ? c.measureText(text).width : 0;
  const fit = wid > W * MOMENT.maxW ? (W * MOMENT.maxW) / wid : 1;       /* (the stamp lands up to 1.6 x over-size and settles; the fit is for its resting size) */
  c.globalAlpha *= alpha;
  c.translate(W / 2, H * MOMENT.y); c.scale(grow, grow); c.translate(-W / 2, -H * MOMENT.y);
  lettering(c, W, H, t, text, H * MOMENT.y, MOMENT.size * fit);
  c.restore();
}

/* What a game keeps to ask for moments (one at a time; a newer one replaces the one up): moment.say('Freeze!', { warn: false }), moment.step(dt) each frame,
   and hud() answers `moment: moment.spec`. The shell stamps each one once, whatever the game goes on sending. */
export class MomentSlot {
  constructor(){ this.cur = null; }
  say(text, { warn = true } = {}){ this.cur = { text, t: 0, warn }; return this.cur; }
  step(dt){ if (this.cur) this.cur.t += dt; }
  get spec(){ return this.cur && this.cur.t < MOMENT.keep ? this.cur : null; }
}
