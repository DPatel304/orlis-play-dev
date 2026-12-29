#!/usr/bin/env node
/* The layout check (the owner, 2026-12-17: no overlapping pieces or odd placement in a finished game). Plays a whole round of a 2D game on
   the real page in headless Chromium, with the painted pictures, logs where every painted piece and every thing to touch lands a few times a
   second (ui/draw-log.js), and judges it (ui/layout-check.js): pieces mostly off the screen or stacked on each other, things to touch
   under the score chips, the clock, the badge or the move card, at the very edge, piled on each other or covered by another piece.

   Usage (from app/):
     node tools/layout-check.mjs <id>[,<id>...] [--secs 90] [--every 0.25] [--size 1280x720] [--json out.json] [--shots <folder>]
       --shots: for a game with a problem, the round is played again (it is the same every time: a stopped clock, seeded randomness) and a
       picture is kept at each problem's moment, <folder>/<id>-<n>-<rule>.png, so a person can see it
     node tools/layout-check.mjs --all          every 2D game in GAMES and LABS (a report; 3D games are skipped: they draw no painted pieces)
   Exit 1 when a game has a problem. A new game must pass it before it lands (.claude/skills/new-orlis-game, rule 16).
   A pair a game overlaps on purpose goes in its metadata: layoutAllow: [['bear-peek', 'stump']] (prefixes of the pictures' names). */
import fs from 'node:fs';
import path from 'node:path';
import { startCuboRig } from '../test/harness/cubo-rig.mjs';
import { checkLayout, hudShares } from '../src/ui/layout-check.js';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const first = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : '';
const ALL = process.argv.includes('--all');
const EVERY = Number(arg('every', 0.25));
const [W, H] = arg('size', '1280x720').split('x').map(Number);
const SECS = arg('secs', null);
const JSON_OUT = arg('json', null);
const SHOTS = arg('shots', null);
if (!first && !ALL){ console.error('usage: node tools/layout-check.mjs <id>[,<id>] | --all'); process.exit(2); }

const in3d = (id) => { const d = path.join('src', 'games', id); return id.endsWith('-3d') || fs.existsSync(d) && fs.readdirSync(d).some(f => f.endsWith('.js') && /from ['"]three['"]|kit\/3d|kit3d/.test(fs.readFileSync(path.join(d, f), 'utf8'))); };

const rig = await startCuboRig();
const results = [];
/* a page on the game, at GO */
async function toGo(g){
  const s = await rig.open({ stayHome: true, clock: true, w: W, h: H });
  for (let t = 0; t < 30000 && !(await s.page.evaluate(() => window.__mode && window.__mode() === 'menu')); t += 100) await s.run(100);
  await s.page.evaluate(async (id) => { const m = await import('/src/games/index.js'); window.__go.toGame(m.byId(id)); }, g.id);
  let reached = false;
  for (let t = 0; t < 60000 && !reached; t += 100){ reached = await s.page.evaluate(() => { if (window.__mode() === 'songs'){ const sc = window.__scene(); if (sc && sc.pick) sc.pick(); } const st = window.__start(); if (st && st.t >= (st.waitAt ?? Infinity)) window.__join()?.start(); return window.__mode() === 'play' && !!window.__round() && !window.__start(); });   /* (a song picker: its first song, as a child would; nobody is there to put a hand up: OK, once How to play is over) */ if (!reached) await s.run(100); }
  if (!reached){ await s.ctx.close().catch(() => {}); throw new Error('never got past How to play and GO'); }
  return s;
}
/* the same round again, a picture at each problem's moment */
async function shots(g, problems){
  fs.mkdirSync(SHOTS, { recursive: true });
  const s = await toGo(g);
  try {
    const todo = problems.map((p, i) => ({ ...p, i })).sort((a, b) => a.t - b.t);
    let now = 0;
    for (const p of todo){
      for (; now < p.t; now += EVERY) await s.run(EVERY * 1000);
      const file = path.join(SHOTS, `${g.id}-${p.i + 1}-${p.rule}.png`);
      await s.page.screenshot({ path: file }); p.shot = file;
    }
  } finally { await s.ctx.close().catch(() => {}); }
}
async function one(g){
  const errors = [];
  let s = null;
  try {
    s = await toGo(g);
    await s.page.evaluate(async () => { const { drawLog } = await import('/src/ui/draw-log.js'); drawLog.on = true; window.__drawLog = drawLog; });
    const secs = Number(SECS || g.secs || 90);
    const frames = [];
    for (let t = 0; t <= secs; t += EVERY){
      await s.run(EVERY * 1000);
      const f = await s.page.evaluate(async (card) => {
        const { hudZones } = await import('/src/games/hud.js');
        const cv = document.querySelector('canvas'), W = cv ? cv.clientWidth : innerWidth, H = cv ? cv.clientHeight : innerHeight;
        const r = window.__round && window.__round();
        const cardOn = !!(r && typeof r.card === 'function' && r.card());
        return { pieces: window.__drawLog.pieces.slice(), targets: window.__drawLog.targets.slice(), shell: { ...window.__drawLog.hudRects }, zones: hudZones(W, H), W, H, card: cardOn, mode: window.__mode() };
      });
      if (f.mode !== 'play') break;                                  /* (the round is over: Finished! and the results are the shell's) */
      /* (what the shell drew this frame, and the move card's place while it shows) */
      frames.push({ t: Math.round(t * 100) / 100, pieces: f.pieces, targets: f.targets, hud: { ...f.shell, ...(f.card ? hudShares(f.zones, f.W, f.H, { only: ['card'] }) : {}) } });
    }
    const r = checkLayout(frames, { aspect: W / H, allow: g.layoutAllow || [] });
    errors.push(...s.errors.map(e => e.split('\n')[0]));
    await s.ctx.close().catch(() => {}); s = null;
    if (SHOTS && r.problems.length) await shots(g, r.problems);
    return { id: g.id, name: g.name, frames: frames.length, ...r, errors };
  } catch (e){
    return { id: g.id, name: g.name, frames: 0, ok: false, problems: [{ rule: 'could-not-play', what: String(e.message || e).split('\n')[0], t: 0 }], errors };
  } finally { if (s) await s.ctx.close().catch(() => {}); }
}

try {
  const s = await rig.open({ stayHome: true });
  const games = await s.page.evaluate(async () => { const m = await import('/src/games/index.js'); return [...m.GAMES, ...m.LABS].map(g => ({ id: g.id, name: g.name, secs: g.secs, layoutAllow: g.layoutAllow || null })); });
  await s.ctx.close();
  const want = ALL ? games.filter(g => !in3d(g.id)) : first.split(',').map(id => games.find(g => g.id === id) || { id, name: id, missing: true });
  for (const g of want){
    if (g.missing){ results.push({ id: g.id, ok: false, problems: [{ rule: 'missing', what: 'no game with this id in GAMES or LABS', t: 0 }] }); continue; }
    if (in3d(g.id)){ console.log(`skip ${g.id}: a 3D game (no painted pieces to judge)`); continue; }
    const r = await one(g);
    results.push(r);
    console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${g.id.padEnd(22)} ${r.frames} frames, ${r.judged ? `${r.judged.pieces} still pieces, ${r.judged.touchables} things to touch` : ''}`);
    for (const p of r.problems) console.log(`       ${p.rule.padEnd(13)} ${p.t.toFixed(1).padStart(5)} s  ${p.what}`);
  }
} finally {
  if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify(results, null, 1));
  await rig.close();
}
const bad = results.filter(r => !r.ok);
console.log(`${results.length - bad.length} of ${results.length} laid out cleanly${bad.length ? '; problems: ' + bad.map(r => r.id).join(', ') : ''}`);
process.exit(bad.length ? 1 : 0);
