/* Save the Harvest: a co-op board game, in the spirit of the children's classic Orchard. Everyone works together: the family
   picks the fruit off the tree before a cheeky raven hops across the sky to the orchard.

   A round: the wheel spins and lands on apple, pear, strawberry or a raven's feather. For fruit, everyone does the move that
   picks it - reach up for apples, hop for pears, squat for strawberries - and when enough tries are in, two fruits fly into
   the basket. For the raven, everyone flaps to shoo him: he hops two steps closer, and the shooing sends him one step back.
   There is nothing to lose. If the raven reaches the tree he nibbles one fruit back onto the tree and hops home to start
   again (no game over, no telling-off); the game ends when the basket is full, and the raven gets the last apple as a treat.
   It also ends, warmly, when TIME_LIMIT is up: "You saved N fruit!" (so a round is about two to two and a half minutes, however it goes).

   Waiting is short: the wheel spins for a second, the cheer is over in a second and a bit, and the next move starts. The pear's
   hop relies on the jump detector, so if no try has come in HOP_FALLBACK seconds a reach up counts as well (and the words say so).

   Moves are the body's, from the camera's landmarks, counted by tries.js (with no landmarks - the mouse,
   in testing - a fast hand is a try). A try is a try: anyone's counts toward the same bar. */
import {
  color, alpha, assets, Juice, tuned, Avatars, vband, aiOn, drawPic, drawRecoloured, drawSun, drawTheme, themeOn, pose, PLAYER_COLORS,
  MAX_PLAYERS, sfx, JumpWatch, HOP, popBehind, drawPop
} from '../../../kit/index.js';

import { triesOf } from './tries.js';
import { cover } from './cover.js';
import { drawRaven } from './raven.js';

export const FRUIT_EACH = 4, PER_PICK = 2, RAVEN_STEPS = 6, RAVEN_START = 1;
/* tries a round needs: this many per player present, and never fewer than the least */
export const TRIES_EACH = 3, TRIES_LEAST = 4;
/* how long the wheel stays after it stops, while the move starts, so everyone sees where it landed */
const WHEEL_STAYS = 0.7;
export const SPIN = 0.9, MOVE_MAX = 9, RESULT = 1, END = 5;
/* the whole game's time limit (seconds): the round is over at the next gap after it, with the fruit saved so far */
export const TIME_LIMIT = 130;
/* a pear round with no try yet after this long: reaching up counts too */
export const HOP_FALLBACK = 3.5;
/* which move picks what */
export const KINDS = {
  apple: { e: 'apple', move: 'reach', text: 'Reach for apples!' },
  pear:  { e: 'pear', move: 'jump',  text: 'Hop for pears!' },
  berry: { e: 'strawberry', move: 'squat', text: 'Squat for berries!' },
  raven: { e: 'feather', move: 'flap',  text: 'Flap! Shoo him!' }
};
const WHEEL = ['apple', 'pear', 'berry', 'raven', 'apple', 'raven'];
/* the tree's leaves: one green, and its shade by the rule */
const LEAF = color('meadow.fresh'), LEAF_SHADE = color('meadow.fresh', 'shade');
const WHEEL_COL = [color('touch.cherry', 'light'), color('touch.sunflower', 'light'), color('touch.bubblegum', 'light'), color('touch.grape', 'light'), color('touch.cherry', 'light'), color('touch.grape', 'light')];

export default {
  id: 'save-the-harvest', moods: ['team'], unit: 'fruit', name: 'Save the Harvest', stars: 1, accent: color('earth.brick'), secs: 150, endless: true,
  layoutAllow: [['raven', 'pear']],   /* (the raven lands on the tree to nibble) */
  theme: 'spring',   /* its theme (toolbox/themes.js): with no song of its own, it plays the theme's (audio/songs.js) */
  moves: ['reach', 'jump', 'squat', 'flap'], keepSitters: true,
  cover,
  create(n){ return new SaveTheHarvest(n); }
};

/* the world is drawn 1280 by 720 and scaled to fit */
export const VW = 1280, VH = 720;
export const TREE = [560, 450], BASKET = [1040, 610];
/* where the trunk meets the front grass */
const FOOT = 678;
const RAVEN = [[1200, 120], [1100, 165], [1000, 125], [900, 185], [820, 150], [760, 205], [760, 225]];     /* 0 .. RAVEN_STEPS: the last is the tree */
/* where each kind hangs: apples high, pears in the middle of the crown, strawberries in the grass */
const SLOTS = {
  apple: [[-170, -170], [-55, -245], [75, -225], [180, -140]],
  pear: [[-205, -45], [-80, -110], [50, -80], [175, -10]],
  berry: [[-250, 205], [-140, 215], [130, 213], [235, 200]]
};
/* how big it hangs and flies (the owner, 2026-12-24: much bigger fruit, 0244) */
const SIZE = { apple: 88, pear: 88, berry: 78 };
/* the last apple, left on the grass for the raven (the basket stays full: the harvest is saved) */
const TREAT = [725, 622];
const ease = (k) => k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/* the painted tree with its crown over where the fruit hangs; its long trunk is cut to a rounded foot, so it stands on the front grass (the cover draws it too) */
export function plantedTree(c){
  c.fillStyle = alpha('shade.shadow', 0.2); c.beginPath(); c.ellipse(TREE[0], FOOT, 150, 15, 0, 0, 7); c.fill();
  c.save(); c.beginPath(); c.rect(0, 0, VW, FOOT - 4); c.ellipse(TREE[0], FOOT - 4, 60, 9, 0, 0, 7); c.clip();
  drawPic(c, 'tree-green', TREE[0], 425, 860, { w: 700 }); c.restore();
}

/* the strawberry plant a berry grows on: seven leaves in a fan, their tips over the berry's top */
function leaves(c, x, y){
  for (let i = 0; i < 7; i++){
    c.save(); c.translate(x, y + 34); c.rotate((i - 3) * 0.48); c.fillStyle = i % 2 ? LEAF : LEAF_SHADE;
    c.beginPath(); c.ellipse(0, -42, 15, 36, 0, 0, 7); c.fill(); c.restore();
  }
}

class SaveTheHarvest {
  constructor(players){
    this.k = tuned('save-the-harvest');           /* (the owner's tuning sliders, Settings > Tuning: read once a round; the defaults are the numbers this file always had) */
    this.players = players;
    this.score = Array.from({ length: MAX_PLAYERS }, () => 0);
    this.t = 0; this.over = false;
    this.picked = { apple: 0, pear: 0, berry: 0 };      /* in the basket */
    this.taken = { apple: 0, pear: 0, berry: 0 };       /* off the tree (some still flying) */
    this.flights = [];
    this.raven = RAVEN_START; this.ravenShown = RAVEN_START;
    this.kind = null; this.last = null; this.phase = 'spin'; this.pt = 0;
    this.tries = 0; this.need = TRIES_LEAST; this.win = false; this.snack = 0;
    this.st = Array.from({ length: MAX_PLAYERS }, () => ({}));
    this.jw = new JumpWatch(HOP);
    this.j = new Juice();
    this.avatars = new Avatars();
    this.reachOk = false;      /* a pear round where reaching up counts too (the hop wasn't seen) */
    this.say = { icon: 'apple', text: 'Pick the fruit together!', t: 0 };   /* ("Spin the wheel!" until the playtest, 2026-12-16: the wheel spins itself, nobody spins it) */
    this._spin();
  }

  /* what the wheel lands on: a kind that still has fruit, or the raven - never the raven twice running */
  _spin(){
    const open = ['apple', 'pear', 'berry'].filter(k => this.taken[k] < FRUIT_EACH);
    const pool = [...open, ...open, ...(this.last === 'raven' ? [] : ['raven', ...(open.length > 1 ? ['raven'] : [])])];
    this.kind = pool[Math.floor(Math.random() * pool.length)];
    this.last = this.kind;
    this.sector = WHEEL.map((k, i) => k === this.kind ? i : -1).filter(i => i >= 0);
    this.sector = this.sector[Math.floor(Math.random() * this.sector.length)];
    this.phase = 'spin'; this.pt = 0; this.tries = 0; this.fill = 0; this.reachOk = false;
    if (!this.t) this._say('Watch the wheel!', 'dice');      /* (said once; after that the wheel says it) */
  }
  _say(text, icon = ''){ this.say = { icon, text, t: 0 }; }
  _present(){ return pose.players.slice(0, this.players).filter(p => p && p.present).length; }

  step(dt, W, H){
    this.t += dt; this.pt += dt; this.say.t += dt;
    this.j.step(dt);
    /* the raven and the fruit move smoothly towards where they should be */
    this.ravenShown += (this.raven - this.ravenShown) * Math.min(1, dt * 3);
    for (const f of this.flights) f.age += dt;
    for (const f of this.flights.filter(f => f.age >= f.len)){ this.picked[f.kind] = Math.min(FRUIT_EACH, this.picked[f.kind] + 1); sfx.pop?.(0.8); }
    this.flights = this.flights.filter(f => f.age < f.len);

    if (this.phase === 'spin' && this.pt >= this.k.spin){
      this.phase = 'move'; this.pt = 0; this.tries = 0; this.fill = 0;
      this.need = Math.max(TRIES_LEAST, TRIES_EACH * this._present());
      this.st.forEach(s => { for (const k of Object.keys(s)) delete s[k]; });
      this._say(KINDS[this.kind].text, KINDS[this.kind].e);
      if (this.kind === 'raven'){ this.raven = Math.min(RAVEN_STEPS, this.raven + 2); sfx.startle?.(); }
      sfx.whoosh?.();
    }
    else if (this.phase === 'move') this._move(dt, W, H);
    else if (this.phase === 'result' && this.pt >= RESULT) this._after();
    else if (this.phase === 'snack' && this.pt >= 1.8) this._after(true);
    else if (this.phase === 'end' && this.pt >= END) this.over = true;
    this.avatars.step(dt, this.players);
  }
  /* "Finished!": nothing scores now, but the world stays alive */
  holdStep(dt){ this.t += dt; this.j.step(dt); }

  /* everyone does the move: every try, by anyone, fills the same bar */
  _move(dt, W, H){
    const move = KINDS[this.kind].move, present = this._present();
    const jumpers = move === 'jump' ? this.jw.step(dt, pose.players, this.players) : [];
    /* the pear: the hop is the move, but if it isn't being seen, a reach up does as well */
    if (move === 'jump' && !this.reachOk && this.pt >= this.k.hop && this.fill < 1){
      this.reachOk = true; this._say('Hop or reach up high!', KINDS.pear.e);
    }
    for (let i = 0; i < this.players; i++){
      const p = pose.players[i];
      let n = move === 'jump' ? (jumpers.includes(i) ? 1 : 0) : triesOf(move, p, this.st[i], dt);
      if (move === 'jump' && p && p.present && !p.lm) n = triesOf('jump', p, this.st[i], dt);   /* (with no landmarks a jump is a fast hand) */
      else if (move === 'jump' && this.reachOk) n += triesOf('reach', p, this.st[i].reach || (this.st[i].reach = {}), dt);
      if (!n) continue;
      this.score[i] += n; this.tries += n;
      const c = p.centre || { x: 0.5, y: 0.5 };
      this.j.pop(c.x * W, (c.y - 0.15) * H, '+1', PLAYER_COLORS[i]);
      this.avatars.hit(c.x, c.y - 0.15, i);
      sfx.pop?.(0.5 + this.fill * 0.6);
    }
    this.fill = clamp(this.tries / this.need);
    if (this.fill >= 1 || this.pt >= MOVE_MAX) this._result(present);
  }

  /* the move's done (or the time's up): what happened */
  _result(){
    const ok = this.fill >= 0.5;                         /* a good effort is enough; a whole lot of nothing tries again */
    this.phase = 'result'; this.pt = 0; this.ok = ok;
    if (this.kind === 'raven'){
      if (ok){ this.raven = Math.max(RAVEN_START, this.raven - 1); sfx.whoosh?.(); this._say('Shoo! He hops back', 'wind'); }
      else this._say('He’s coming closer!', 'raven');
      return;
    }
    if (!ok){ this._say('Let’s try again!', 'sparkles'); return; }
    const k = this.kind, left = FRUIT_EACH - this.taken[k], n = Math.min(PER_PICK, left);
    for (let i = 0; i < n; i++) this.flights.push({ kind: k, slot: this.taken[k] + i, age: -i * 0.18, len: 1.1 });
    this.taken[k] += n;
    this.j.kick(4); sfx.hooray?.();
    this._say('');      /* (the fruit flying shows it; a sign stood over it) */
  }

  _after(snacked = false){
    if (this.taken.apple + this.taken.pear + this.taken.berry >= FRUIT_EACH * 3 && !this.flights.length && !this.win){
      this.win = true; this.phase = 'end'; this.pt = 0; this._say('Harvest saved!', 'confetti'); sfx.fanfare?.(); return;
    }
    /* time's up: no more spins; say what the family saved */
    if (this.t >= this.k.time && !this.win){
      const n = this.value();
      this.phase = 'end'; this.pt = 0;
      this._say(n > 0 ? `You saved ${n} fruit!` : 'What a team!', 'confetti'); sfx.fanfare?.(); return;
    }
    /* the raven made it to the tree: he nibbles one fruit back on, then hops home to try again */
    if (!snacked && this.raven >= RAVEN_STEPS){
      const have = ['apple', 'pear', 'berry'].filter(k => this.taken[k] > 0 && this.picked[k] > 0);
      if (have.length){ const k = have[Math.floor(Math.random() * have.length)]; this.taken[k]--; this.picked[k]--; }
      this.phase = 'snack'; this.pt = 0; this._say('The raven took a nibble!', 'raven'); sfx.uhoh?.(); return;
    }
    if (snacked) this.raven = RAVEN_START;
    this._spin();
  }

  /* ---------- the picture ---------- */
  draw(c, W, H){
    const s = Math.min(W / VW, H / VH), ox = (W - VW * s) / 2, oy = (H - VH * s) / 2;
    /* sky and meadow fill the whole screen: Spring as a farm late in the day (toolbox/themes.js PLACES),
       else the code's own (the old orchard picture, its trees painted in, went with 0146) */
    if (drawTheme(c, W, H, 'farm', { t: this.t })){ /* drawn */ }
    else {
    const stops = [[0, color('sky.high')], [0.3, color('sky.low')], [0.31, color('meadow.lawn')], [1, color('meadow.fresh')]];
    if (!vband(c, 0, 0, W, H, 0, H, stops)){      /* (a gradient over the whole screen: baked once, see toolbox/draw-cache.js) */
      const gr = c.createLinearGradient(0, 0, 0, H);
      for (const [o, col] of stops) gr.addColorStop(o, col);
      c.fillStyle = gr; c.fillRect(0, 0, W, H);
    }
    }
    const shook = this.j.applyShake ? this.j.applyShake(c) : false;
    c.save(); c.translate(ox, oy); c.scale(s, s);
    this._world(c);
    c.restore();
    /* the players' hands, so everyone sees where they are */
    this.avatars.drawMitts(c, W, H, this.players);
    this.j.draw(c, H);
    if (shook) c.restore();
  }

  /* a painted library icon (e is its id) at a size, turned and faded */
  _emoji(c, e, x, y, size, rot = 0, a = 1, back = true){
    /* the apple is the painted one when the art is on (Apple Catch's grey apple, in red); pear, strawberry and feather wait for theirs */
    /* things to touch pop (the kit's touch-pop: a soft glow behind, a soft shadow under, richer colours) */
    if (e === 'apple' && aiOn('apple-grey')){ if (back) popBehind(c, x, y, size * 0.95, size * 0.9, { alpha: a }); if (drawRecoloured(c, 'apple-grey', color('thing.scarlet'), x, y, size * 0.95, { rot, alpha: a })) return; }
    if ((e === 'pear' || e === 'strawberry') && aiOn(e)){ drawPop(c, e, x, y, size * (e === 'pear' ? 1.15 : 0.95), { rot, alpha: a, back }); return; }
    assets.draw(c, e, x, y, size, { rotate: rot, alpha: a });
  }

  _world(c){
    const t = this.t, painted = themeOn('spring');
    /* the shared sun (Pop Party's meadow sun), high on the left, out of the raven's way */
    c.save(); c.translate(150, 185); drawSun(c, 44, { spin: t * 0.08 }); c.restore();
    /* (the painted backgrounds have their own clouds and meadow) */
    if (!painted){
      c.fillStyle = alpha('earth.snow', 0.55);
      for (let i = 0; i < 3; i++){ const x = (i * 470 + t * 7) % 1500 - 100; c.beginPath(); c.roundRect(x, 60 + i * 16, 150, 34, 17); c.fill(); }
      c.fillStyle = color('meadow.fresh'); c.beginPath(); c.moveTo(-40, 330);
      for (let x = -40; x <= VW + 40; x += 20) c.lineTo(x, 290 + 26 * Math.sin(x / 180 + 1));
      c.lineTo(VW + 40, VH + 40); c.lineTo(-40, VH + 40); c.fill();
    }
    /* the tree: the painted bushy green tree (the owner's pick from the style set); or the drawn one */
    if (aiOn('tree-green')) plantedTree(c);
    else {
    c.fillStyle = color('fur.brown'); c.beginPath();
    c.moveTo(TREE[0] - 34, 640); c.quadraticCurveTo(TREE[0] - 18, 540, TREE[0] - 24, TREE[1]); c.lineTo(TREE[0] + 26, TREE[1]); c.quadraticCurveTo(TREE[0] + 22, 540, TREE[0] + 40, 640); c.closePath(); c.fill();
    for (const [dx, dy, r, col] of [[-120, -60, 120, LEAF_SHADE], [130, -60, 115, LEAF], [0, -130, 125, LEAF], [-10, -10, 130, LEAF], [-150, 40, 90, LEAF_SHADE], [150, 40, 92, LEAF_SHADE]]){
      const x = TREE[0] + dx, y = TREE[1] + dy;
      c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
      /* the painted light (the art rollout): each clump lit from the upper left and shaded lower right, so the tree sits in the painted orchard
         (its own painted picture comes from the owner's computer later: the bushy green tree of the style set) */
      if (c.createRadialGradient){
        const g = c.createRadialGradient(x - r * 0.4, y - r * 0.45, r * 0.1, x, y, r * 1.05);
        g.addColorStop(0, alpha('earth.snow', 0.32)); g.addColorStop(0.45, alpha('earth.snow', 0)); g.addColorStop(0.75, alpha('shade.shadow', 0)); g.addColorStop(1, alpha('shade.shadow', 0.22));
        c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
      }
    }
    c.fillStyle = alpha('shade.shadow', 0.2); c.beginPath(); c.ellipse(TREE[0], 650, 200, 28, 0, 0, 7); c.fill();
    }
    /* the fruit still on the tree - the kind being picked trembles */
    for (const k of ['apple', 'pear', 'berry']){
      SLOTS[k].forEach((p, i) => {
        if (k === 'berry') leaves(c, TREE[0] + p[0], TREE[1] + p[1]);
        if (i < this.taken[k]) return;
        const shake = this.phase === 'move' && this.kind === k ? Math.sin(t * 10 + i) * (3 + 7 * this.fill) : 0;      /* (looser with every try) */
        const bob = k === 'berry' ? 0 : Math.sin(t * 2 + i + k.length) * 3;
        this._emoji(c, KINDS[k].e, TREE[0] + p[0] + shake, TREE[1] + p[1] + bob, SIZE[k], 0, 1, false);
      });
      /* ...and the ones in the air, on their way to the basket */
      for (const f of this.flights){
        if (f.kind !== k || f.age < 0) continue;
        const p = SLOTS[k][f.slot % 4], x0 = TREE[0] + p[0], y0 = TREE[1] + p[1], q = ease(clamp(f.age / f.len));
        this._emoji(c, KINDS[k].e, x0 + (BASKET[0] - x0) * q, y0 + (BASKET[1] - 30 - y0) * q - Math.sin(q * Math.PI) * 90, SIZE[k]);
      }
    }
    /* the basket, with what's in it: the painted wicker basket (Apple Catch's back and front, the fruit between them) when the art is on */
    c.save(); c.translate(BASKET[0], BASKET[1]);
    const wicker = aiOn('basket-back') && aiOn('basket-front');
    if (wicker){ c.fillStyle = alpha('shade.shadow', 0.18); c.beginPath(); c.ellipse(0, 66, 105, 12, 0, 0, 7); c.fill(); drawPic(c, 'basket-back', 0, -28, 60, { w: 232 }); }
    else { c.fillStyle = color('earth.clay'); c.beginPath(); c.moveTo(-90, -20); c.lineTo(-70, 60); c.quadraticCurveTo(0, 80, 70, 60); c.lineTo(90, -20); c.closePath(); c.fill(); }
    let n = 0;
    for (const k of ['apple', 'pear', 'berry']) for (let i = 0; i < this.picked[k]; i++){ this._emoji(c, KINDS[k].e, -62 + (n % 6) * 25, -42 - Math.floor(n / 6) * 24 - (n % 2) * 6, 52); n++; }
    if (wicker) drawPic(c, 'basket-front', 0, 22, 92, { w: 232 });
    else { c.fillStyle = color('earth.clay'); c.beginPath(); c.roundRect(-100, -34, 200, 24, 12); c.fill(); }
    c.restore();
    this._raven(c);
    if (this.phase === 'spin' || (this.phase === 'move' && this.pt < WHEEL_STAYS)) this._wheel(c, this.phase === 'spin' ? this.pt : this.k.spin + this.pt);
  }

  /* the raven: flat, friendly, a big eye; he hops along his stones, flaps harder when he's being shooed, and at the end flies down for the last apple */
  _raven(c){
    const t = this.t, rs = clamp(this.ravenShown, 0, RAVEN_STEPS), i = Math.min(RAVEN_STEPS - 1, Math.floor(rs)), f = rs - i;
    let x = RAVEN[i][0] + (RAVEN[i + 1][0] - RAVEN[i][0]) * f, y = RAVEN[i][1] + (RAVEN[i + 1][1] - RAVEN[i][1]) * f + Math.sin(t * 6) * 5;
    let flap = Math.sin(t * (this.phase === 'move' && this.kind === 'raven' ? 16 : 7)) * 0.5 + 0.5;
    if (this.phase === 'end' && this.win){ const k = ease(clamp(this.pt / 2.6)); x += (TREAT[0] + 118 - x) * k; y += (TREAT[1] - 50 - y) * k; flap = Math.sin(t * 14) * 0.5 + 0.5; }
    if (this.phase === 'snack'){ x = TREE[0] + 90; y = TREE[1] - 150 + Math.sin(t * 8) * 4; flap = Math.sin(t * 12) * 0.5 + 0.5; }
    const down = this.phase === 'end' && this.win && this.pt > 2.6;
    if (down){ c.fillStyle = alpha('shade.shadow', 0.18); c.beginPath(); c.ellipse(x - 10, TREAT[1] + 34, 80, 10, 0, 0, 7); c.fill(); }
    if (drawRaven(c, x, y - 6, 190, flap, down)){ /* drawn: his wings beat, and fold once he stands by his apple */ }
    else {
    c.save(); c.translate(x, y); c.scale(0.9, 0.9); c.lineJoin = 'round'; c.strokeStyle = color('shade.ink'); c.lineWidth = 5; c.fillStyle = color('fur.charcoal');
    c.beginPath(); c.ellipse(0, 0, 44, 30, 0, 0, 7); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-6, -8); c.quadraticCurveTo(6, -46 - flap * 30, 58, -26 - flap * 30); c.quadraticCurveTo(28, -10, 10, 2); c.closePath(); c.fillStyle = color('shade.inkSoft'); c.fill(); c.stroke();
    c.beginPath(); c.arc(-34, -18, 20, 0, 7); c.fillStyle = color('fur.charcoal'); c.fill(); c.stroke();
    c.fillStyle = color('earth.peach'); c.beginPath(); c.moveTo(-52, -18); c.lineTo(-72, -10); c.lineTo(-52, -8); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(-38, -24, 7, 0, 7); c.fill(); c.fillStyle = color('shade.ink'); c.beginPath(); c.arc(-40, -24, 3.5, 0, 7); c.fill();
    c.restore();
    }
    if (this.phase === 'end' && this.win) this._emoji(c, KINDS.apple.e, TREAT[0], TREAT[1], 64);
  }

  _wheel(c, pt){
    const R = 130, cx = 1010, cy = 405, a = clamp((this.k.spin + WHEEL_STAYS - pt) / 0.25);
    const rest = -Math.PI / 2 - (this.sector + 0.5) * (Math.PI * 2 / 6), ang = rest - (1 - ease(clamp(pt / (this.k.spin * 0.85)))) * Math.PI * 6;
    c.save(); c.globalAlpha = Math.max(0, a); c.translate(cx, cy);
    c.fillStyle = alpha('shade.shadow', 0.18); c.beginPath(); c.arc(0, 8, R + 16, 0, 7); c.fill(); c.fillStyle = color('earth.snow'); c.beginPath(); c.arc(0, 0, R + 14, 0, 7); c.fill();
    c.rotate(ang);
    WHEEL.forEach((kind, i) => {
      const a0 = i * Math.PI * 2 / 6, a1 = (i + 1) * Math.PI * 2 / 6;
      c.fillStyle = WHEEL_COL[i]; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R, a0, a1); c.closePath(); c.fill(); c.strokeStyle = color('shade.ink'); c.lineWidth = 4; c.stroke();
      c.save(); c.rotate((a0 + a1) / 2); this._emoji(c, KINDS[kind].e, R * 0.62, 0, 50, Math.PI / 2); c.restore();
    });
    c.restore();
    c.save(); c.globalAlpha = Math.max(0, a); c.fillStyle = color('shade.ink'); c.beginPath(); c.moveTo(cx, cy - R - 30); c.lineTo(cx - 18, cy - R - 2); c.lineTo(cx + 18, cy - R - 2); c.closePath(); c.fill(); c.restore();
  }

  howTo(){ const steps = Object.values(KINDS).map(({ move, text }) => ({ move, text, secs: 2 })); return { ...steps[0], steps }; }
  /* the loading screen's moments (0298): each thing the wheel can land on, and what everybody does for it; two tries are enough there */
  teach(n){ this.kind = Object.keys(KINDS)[n]; Object.assign(this, { phase: 'move', pt: 0, tries: 0, fill: 0, need: 2 }); this.st = this.st.map(() => ({})); return n > 0; }
  needs(){ return this.phase === 'move' ? KINDS[this.kind].move : null; }
  /* the left meter: how close the raven is (full when he's at the tree) */
  hud(){
    return { score: this.score, showLives: false, scoreStyle: 'faces', hideClock: true,
      goal: (this.picked.apple + this.picked.pear + this.picked.berry) / (FRUIT_EACH * 3), words: this.say,
      left: { icon: 'raven', fill: clamp((this.ravenShown - RAVEN_START) / (RAVEN_STEPS - RAVEN_START)), color: 'rose' } };
  }
  tally(){
    const rows = [];
    for (let i = 0; i < this.players; i++){
      if (!this.score[i] && !pose.players[i].present) continue;
      rows.push({ label: `Player ${i + 1}`, value: this.score[i], color: PLAYER_COLORS[i] });
    }
    return rows;
  }
  /* a team game: nobody wins against anybody */
  winner(){ return this.players >= 2 ? 0 : null; }
  value(){ return this.picked.apple + this.picked.pear + this.picked.berry; }
  /* one team number: the results stage (0088) gives everyone one shared stand and "We did it!" */
  teamTotal(){ return this.value(); }
  summary(){ return this.win ? 'You saved the whole harvest together!' : this.phase === 'end' && this.value() > 0 ? `You saved ${this.value()} fruit!` : null; }
}
