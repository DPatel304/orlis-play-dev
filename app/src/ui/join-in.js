/* Hands up to play (decision 0285; the owner, 2026-12-29: "seamlessly integrate into the current loading screen ... easy for four people to join, but also easy to start a game even if only 2 or 1 or 3
   are joining for one round"). On the loading screen, under Cubo, each place is a pale Cubo with its hands up. Whoever puts a hand up takes one: it fills with their colour and copies them. The
   game starts by itself, soon after the last one joined; at once when every place is taken. Play again has the same places in the middle of the screen, over the blurred game.
   The camera's side (who takes a place) is pose.openDoor / joined / closeDoor.

     const join = new JoinIn({ pose, need, room, lookOf, onJoin })
     join.step(dt, left)   left: seconds of How to play still to come. Returns true on the frame the doors close; join.seats is then who plays (a Set), or null: whoever is in view
     join.start()          a grown-up pressed OK: start now
     join.draw(c, x, y)    the words and the places, under (x, y); join.drawBig(c, W, H, dt) Play again's */
import { body, cuboFigure, figure, helloWave } from './avatar-art.js';
import { standLandmarks, DESIGN_W, DESIGN_H } from '../games/results-stage.js';
import { pill, plainLine } from './game-window.js';
import { color as pal } from '../games/assets/palette.js';

/* seconds: from the last one to join until the start (count: the last of them, shown as a countdown); the same with every place taken; and with nobody (or too few) joining, until it starts with whoever is in view */
export const JOIN = { wait: 10, count: 5, full: 0.8, nobody: 30 };
export const HANDS_UP = 'Hands up to play!';
const HANDS = { of: 'wave', arms: [[-165], [165]] }, EMPTY = { colour: 'grey', away: 'grey' };          /* (an empty place: both hands up, what to do) */
const FADE = 0.25;

export class JoinIn {
  constructor({ pose, need = 1, room = 4, lookOf, onJoin = () => {} }){
    Object.assign(this, { pose, need, room: Math.min(room, pose.cap), lookOf, onJoin, here: new Set(), at: [], t: 0, since: 0, left: JOIN.nobody, asked: false, done: false, seats: null, out: 0 });
    pose.openDoor(this.room);
  }
  start(){ this.asked = true; }
  step(dt, howLeft = 0){
    this.t += dt; this.since += dt;
    if (this.done) return false;
    const now = this.pose.joined(), n = now.size;
    for (const i of now) if (!this.here.has(i)){ this.at[i] = this.t; this.since = 0; this.onJoin(i); }
    this.here = now;
    this.left = Math.max(howLeft, (n >= this.room ? JOIN.full : n >= this.need ? JOIN.wait : JOIN.nobody) - this.since);
    if (this.left > 0 && !this.asked) return false;
    this.done = true; this.seats = n >= this.need ? now : null;
    this.pose.closeDoor(this.seats);
    return true;
  }
  get words(){
    if (this.here.size >= this.need && this.left <= JOIN.count) return `Starting in ${Math.max(1, Math.ceil(this.left))}`;
    return this.here.size >= this.room ? "Everyone's in!" : HANDS_UP;
  }
  /* the places in rows of `row`, each s high, the first row standing on y */
  places(c, x, y, s, row){
    for (let i = 0; i < this.room; i++){
      const inRow = Math.min(row, this.room - row * Math.floor(i / row)), px = x + (i % row - (inRow - 1) / 2) * s * 1.02, py = y + Math.floor(i / row) * s * 1.08;
      if (!this.here.has(i)){
        c.save(); c.globalAlpha *= 0.6; body(c, px, py, s * 0.86, EMPTY, 0, HANDS); c.restore();
        continue;
      }
      const age = this.t - this.at[i], pop = 1 + 0.35 * Math.exp(-6 * age) * Math.cos(12 * age), look = this.lookOf(i), p = this.pose.players[i];
      const lm = p.present && standLandmarks(p.clm || p.lm, DESIGN_W, DESIGN_H, px, py, s * 0.84 * pop);
      c.save(); c.fillStyle = pal('fav.' + look.colour); c.globalAlpha *= 0.4; c.beginPath(); c.ellipse(px, py, s * 0.4 * pop, s * 0.09 * pop, 0, 0, 7); c.fill(); c.restore();
      if (lm) figure(c, lm, DESIGN_W, DESIGN_H, look, this.t); else cuboFigure(c, px, py, s * 0.86 * pop, helloWave(this.t), this.t, 'grin', { colour: look.colour, wear: look.wear });
    }
  }
  draw(c, x, y){ pill(c, this.words, x, y, 36); this.places(c, x, y + 190, 168, 2); }
  drawBig(c, W, H, dt){
    if (this.done) this.out += dt;
    const k = Math.min(W / DESIGN_W, H / DESIGN_H), a = 1 - this.out / FADE; if (a <= 0) return;
    c.save(); c.translate((W - DESIGN_W * k) / 2, (H - DESIGN_H * k) / 2); c.scale(k, k); c.globalAlpha = Math.min(a, this.t / FADE);
    plainLine(c, this.words, DESIGN_W / 2, 330, 110, 1600); this.places(c, DESIGN_W / 2, 800, 330, 4);
    c.restore();
  }
}
