/* Hands up to play (decision 0285; the owner, 2026-12-29: "seamlessly integrate into the current loading screen ... easy for four people to join, but also easy to start a game even if only 2 or 1 or 3
   are joining for one round"; then "it looks busy again", and he picked "One thing at a time"). How to play first; then the game goes still and soft in its window, and in front of it stand the places,
   pale Cubos with their hands up. Whoever puts a hand up takes one: it fills with their colour and copies them. The game starts by itself, soon after the last one joined; at once when every place is
   taken. Play again asks the same way over the blurred game. The camera's side (who takes a place) is pose.openDoor / joined / closeDoor: a hand up during How to play counts already.

     const join = new JoinIn({ pose, need, room, lookOf, onJoin })
     join.step(dt, left)   every frame. left: seconds of How to play still to come. Returns true on the frame the doors close; join.seats is then who plays (a Set), or null: whoever is in view
     join.start()          a grown-up pressed OK: start now
     join.draw(c, W, H)    the words and the places in a W x H picture (the window, or the screen), at join.alpha; join.asked: how far the asking has come in (0..1), and it stays */
import { body, cuboFigure, figure, helloWave } from '../../toolbox/avatar-art.js';
import { standLandmarks, DESIGN_W, DESIGN_H } from '../../games/results-stage.js';
import { plainLine } from './game-window.js';
import { color as pal } from '../../games/assets/palette.js';

/* seconds: from the last one to join until the start (count: the last of them, shown as a countdown); the same with every place taken; and with nobody (or too few) joining, until it starts with whoever is in view */
export const JOIN = { wait: 10, count: 5, full: 0.8, nobody: 30 };
export const HANDS_UP = 'Hands up to play!';
const HANDS = { of: 'wave', arms: [[-165], [165]] }, EMPTY = { colour: 'grey', away: 'grey' };          /* (an empty place: both hands up, what to do) */
const FADE = 0.35, clamp = (x) => Math.min(1, Math.max(0, x));

export class JoinIn {
  constructor({ pose, need = 1, room = 4, lookOf, onJoin = () => {} }){
    Object.assign(this, { pose, need, room: Math.min(room, pose.cap), lookOf, onJoin, here: new Set(), at: [], t: 0, since: 0, left: JOIN.nobody, now: false, done: false, seats: null, shown: 0, out: 0 });
    pose.openDoor(this.room);
  }
  start(){ this.now = true; }
  step(dt, howLeft = 0){
    this.t += dt; this.since += dt;
    if (this.done){ this.out += dt; return false; }
    const now = this.pose.joined(), n = now.size;
    for (const i of now) if (!this.here.has(i)){ this.at[i] = this.t; this.since = 0; this.onJoin(i); }
    this.here = now;
    if (howLeft > 0) this.since = 0; else this.shown += dt;
    this.left = (n >= this.room ? JOIN.full : n >= this.need ? JOIN.wait : JOIN.nobody) - this.since;
    if (this.left > 0 && !this.now) return false;
    this.done = true; this.seats = n >= this.need ? now : null;
    this.pose.closeDoor(this.seats);
    return true;
  }
  get asked(){ return clamp(this.shown / FADE); }
  get alpha(){ return this.asked * clamp(1 - this.out / FADE); }
  get words(){
    if (this.here.size >= this.room) return "Everyone's in!";
    return this.here.size >= this.need && this.left <= JOIN.count ? `Starting in ${Math.max(1, Math.ceil(this.left))}` : HANDS_UP;
  }
  /* the places side by side, each s high, standing on y */
  places(c, x, y, s){
    for (let i = 0; i < this.room; i++){
      const px = x + (i - (this.room - 1) / 2) * s * 1.02;
      if (!this.here.has(i)){
        c.save(); c.globalAlpha *= 0.6; body(c, px, y, s * 0.86, EMPTY, 0, HANDS); c.restore();
        continue;
      }
      const age = this.t - this.at[i], pop = 1 + 0.35 * Math.exp(-6 * age) * Math.cos(12 * age), look = this.lookOf(i), p = this.pose.players[i];
      const lm = p.present && standLandmarks(p.clm || p.lm, DESIGN_W, DESIGN_H, px, y, s * 0.84 * pop);
      c.save(); c.fillStyle = pal('fav.' + look.colour); c.globalAlpha *= 0.4; c.beginPath(); c.ellipse(px, y, s * 0.4 * pop, s * 0.09 * pop, 0, 0, 7); c.fill(); c.restore();
      if (lm) figure(c, lm, DESIGN_W, DESIGN_H, look, this.t); else cuboFigure(c, px, y, s * 0.86 * pop, helloWave(this.t), this.t, 'grin', { colour: look.colour, wear: look.wear });
    }
  }
  draw(c, W, H){
    if (!this.alpha) return;
    const k = Math.min(W / DESIGN_W, H / DESIGN_H);
    c.save(); c.translate((W - DESIGN_W * k) / 2, (H - DESIGN_H * k) / 2); c.scale(k, k); c.globalAlpha *= this.alpha;
    plainLine(c, this.words, DESIGN_W / 2, 250, 140, 1700); this.places(c, DESIGN_W / 2, 880, 400);
    c.restore();
  }
}
