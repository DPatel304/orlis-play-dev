/* Made games playing by themselves, with no camera and no sound: Cubo playing the family's game behind Create's cards (livePreview, 0242), and
   headless(picks, secs): a round with no canvas on a scripted hand, for the tests (what the hand did, and the round). */
import { makePlay } from '../games/play/engine.js';
import { assets } from '../games/assets/index.js';
import { BODY, CUBO_LOOKS, figure } from '../toolbox/avatar-art.js';
import { L } from '../tracking/pose-shared.js';
import { clamp } from '../math.js';
import { build, clean } from './recipe.js';

export const SIZE = { w: 960, h: 540 };
const SILENT = new Proxy({}, { get: () => () => {} });
const hand = () => ({ x: 0.5, y: 0.6, vx: 0, vy: 0, speed: 0 });

/* the scripted player: it chases what it should catch, stack or bat up (the lowest first, a falling ball before it drops) and just waves about
   when nothing is there yet. It does not chase a Dodge thing or a bomb, and it waves from the roomiest spot when Dodge things are about (a hand that never
   did would be hit by nearly every one, and a round of only Dodge things would score nothing), so now and then one still touches it. */
const CHASE = /^(collect|stack|keepup|golden)/, AVOID = /^dodge/;
export function makeHand(){
  const h = hand();
  let t = 0, bx = 0.5, by = 0.6;
  return {
    h,
    step(dt, things){
      t += dt;
      const aim = (things || []).filter(x => !x.dead && x.d && CHASE.test(x.d.name || '') && x.y > 0.12 && x.y < 0.95);
      let tx = 0.5 + 0.34 * Math.sin(t * 0.9), ty = 0.6 + 0.1 * Math.sin(t * 1.6), kind = '';
      if (aim.length){
        /* the lowest one (the one about to be lost) */
        const best = aim.reduce((a, b) => b.y > a.y ? b : a);
        kind = (best.d.name || '').startsWith('keepup') ? 'keepup' : '';
        tx = best.x; ty = kind ? Math.min(0.88, best.y + 0.06) : best.y;
      }
      if (!aim.length){
        /* with Dodge things about, wave from the roomiest spot near the usual wave (the one furthest from them all) */
        const bad = (things || []).filter(x => !x.dead && x.d && AVOID.test(x.d.name || '') && x.y > -0.1 && x.y < 1.1);
        if (bad.length){
          let best = -1e9;
          for (let gx = 0.08; gx <= 0.92; gx += 0.06) for (let gy = 0.3; gy <= 0.85; gy += 0.06){
            const room = Math.min(...bad.map(x => Math.hypot(gx - x.x, (gy - x.y) * 1.2))) - 0.25 * Math.hypot(gx - tx, gy - ty);
            if (room > best){ best = room; bx = gx; by = gy; }
          }
          tx = bx; ty = by;
        }
      }
      const k = Math.min(1, dt * (kind ? 5 : 3)), nx = h.x + (tx - h.x) * k, ny = h.y + (ty - h.y) * k;
      h.vx = (nx - h.x) / (dt || 1); h.vy = (ny - h.y) / (dt || 1); h.speed = Math.hypot(h.vx, h.vy); h.x = nx; h.y = ny;
    }
  };
}

/* The family's own game, playing by itself full screen behind Create's cards (0242): Cubo is its player, with a body the engine reads like anyone's, so things
   come down where he stands and he reaches for them.
     const live = livePreview();  live.set(picks)  live.step(dt, W, H, { x, base, h })  (where he stands and how tall, shares of the picture)  live.draw(c, W, H, t) */
const NO_ORBS = { ...assets, draw: (c, id, ...rest) => { if (id !== 'hand') assets.draw(c, id, ...rest); } };      /* (he has hands of his own) */
/* (what a round keeps for later - the second kind of game, a bomb - is there from the start: a pick shows at once) */
const atOnce = (game) => ({ ...game, things: game.things.map(t => t.name === 'golden' ? t : { ...t, after: 0 }) });
const WARM = 5;                    /* seconds the game has already run when a pick shows it, so it is never an empty screen */
export function livePreview(){
  let play = null, key = '', x = 0.5, home = { x: 0.5, base: 0.8, h: 0.36 }, wave = 0, arm = { l: null, r: null };
  const who = { present: true, lm: null, centre: { x: 0.5, y: 0.6 }, scale: 0.4, hands: { left: hand(), right: hand() } };
  const pose = { players: [who], mouse: { active: false } }, ASPECT = 16 / 9;
  /* his joints (picture shares), standing at x: the arms go straight at what each hand wants, no longer than they are (from the shoulders he is drawn with,
     which are wider than the ones figure() measures him by) */
  function stand(dt){
    const S = home.h / BODY.tot, hipY = home.base - S * BODY.legLen, shY = hipY - S * BODY.bh * 0.9, long = S * (BODY.armLen + BODY.hand / 2), lm = [], put = (i, dx, y) => { lm[i] = { x: x + dx / ASPECT, y, v: 1 }; };
    put(L.NOSE, 0, hipY - S * 0.475); put(L.L_EYE, -S * 0.05, hipY - S * 0.5); put(L.R_EYE, S * 0.05, hipY - S * 0.5);
    for (const [side, sg, sh, el, wr, hip, kn, an, h] of [['l', -1, L.L_SHOULDER, L.L_ELBOW, L.L_WRIST, L.L_HIP, L.L_KNEE, L.L_ANKLE, who.hands.left], ['r', 1, L.R_SHOULDER, L.R_ELBOW, L.R_WRIST, L.R_HIP, L.R_KNEE, L.R_ANKLE, who.hands.right]]){
      put(sh, sg * S * 0.14, shY); put(hip, sg * S * 0.1, hipY); put(kn, sg * S * 0.1, (hipY + home.base) / 2); put(an, sg * S * 0.1, home.base);
      const want = arm[side] || { x: x + sg * S * 0.4 / ASPECT, y: shY - S * (0.05 + 0.05 * Math.sin(wave * 3 + sg)) };
      const sx = x + sg * S * 0.265 / ASPECT, dx = (want.x - sx) * ASPECT, dy = want.y - shY, d = Math.hypot(dx, dy) || 1, k = Math.min(1, dt * 9), far = Math.min(d, long);
      const gx = sx + dx / d * far / ASPECT, gy = shY + dy / d * far, nx = h.x + (gx - h.x) * k, ny = h.y + (gy - h.y) * k;
      h.vx = (nx - h.x) / (dt || 1); h.vy = (ny - h.y) / (dt || 1); h.speed = Math.hypot(h.vx, h.vy); h.x = nx; h.y = ny;
      for (const [i, f] of [[el, 0.5], [wr, 1]]) lm[i] = { x: lm[sh].x + (h.x - sx) * f, y: shY + (h.y - shY) * f, v: 1 };
    }
    who.lm = lm; who.centre = { x, y: hipY };
    return { shY, long };
  }
  /* he walks under the lowest thing he can still catch and reaches for it with the nearer hand */
  function step(dt, W, H, spot = home){
    if (!play) return;
    dt = Math.min(dt, 0.05); home = spot; wave += dt;
    const { shY, long } = stand(dt), near = play.things.filter(t => !t.dead && CHASE.test(t.d.name || '') && Math.abs(t.x - home.x) < 0.13 && t.y > shY - long * 2.6 && t.y < home.base - 0.06);
    const aim = near.reduce((a, b) => !a || b.y > a.y ? b : a, null), side = aim && aim.x < x ? 'l' : 'r', walk = clamp((aim ? aim.x + (side === 'l' ? 0.02 : -0.02) : home.x) - x, -dt * 0.16, dt * 0.16);
    x = clamp(x + walk, home.x - 0.035, home.x + 0.035); arm = { l: null, r: null };
    if (aim) arm[side] = { x: aim.x, y: aim.y + (/^keepup/.test(aim.d.name) ? 0.05 : 0) };
    play.step(dt, W, H);
    if (play.over){ const k = key; key = ''; set(JSON.parse(k)); }      /* (a round that ends starts again) */
  }
  function set(picks){
    const p = clean({ ...picks, name: undefined }), k = JSON.stringify(p);
    if (k === key) return false;
    /* (only the place changed: the same round goes on, there) */
    const rest = (q) => JSON.stringify({ ...q, where: '' });
    if (play && key && rest(JSON.parse(key)) === rest(p)){ key = k; play.spec.scene = p.where; return true; }
    key = k; play = makePlay(atOnce(build(p)), { pose, sfx: SILENT, assets: NO_ORBS, ui: { say(){}, goal(){} }, colors: [assets.color('fav.sky')], max: 4 }).create(1);
    if (play.spec.boss) play.toBoss();
    for (let t = 0; t < WARM; t += 1 / 30) step(1 / 30, 1920, 1080);
    return true;
  }
  return { set, step, get round(){ return play; }, get x(){ return x; }, draw(c, W, H, t = 0){ play.draw(c, W, H); figure(c, who.lm, W, H, CUBO_LOOKS.joy, t); } };
}

/* a small seeded random (mulberry32), so a headless round plays out the same every time */
export function seeded(seed = 1){
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/* No canvas, a recording of what the scripted hand did in `secs` of the round (for the tests). Seeded, so the round is the same every run. */
export function headless(picks, secs = 20, seed = 1){
  const sounds = [], sfx = new Proxy({}, { get: (_, k) => () => sounds.push(k) });
  const none = { scene(){}, draw(){}, text(){} };
  const p = clean(picks), hd = makeHand(), pose = { players: [{ present: true, hands: { left: null, right: hd.h } }], mouse: { active: true } };
  const play = makePlay(build(p), { pose, sfx, assets: none, ui: { say(){}, goal(){} }, colors: ['#3da9ff'], max: 4, random: seeded(seed) }).create(1);
  const dt = 1 / 30;
  for (let t = 0; t < secs; t += dt){ hd.step(dt, play.things); play.step(dt, SIZE.w, SIZE.h); }
  return { round: play, score: play.total, sounds, hand: hd.h };
}
