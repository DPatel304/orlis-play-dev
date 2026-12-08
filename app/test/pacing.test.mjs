/* The pacing checker (src/games/pacing.js, decision 0070): each rule has a tiny hand-made timeline that passes it and one that breaks it, and the whole of a good 3:00 timeline passes everything. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { PACING, RULES, checkTimeline, formatReport, rulesTable } from '../src/games/pacing.js';

/* a timeline that meets every rule: 180 s, zones of 30 s, a set piece of 8 s, two rests of 20 s, a finale, an action every 4 s, a surprise every 12 s, a cue 2 s before every action */
function good(){
  const zones = [
    { id: 'a', t0: 0, t1: 30, kind: 'zone', energy: 'warm' }, { id: 'b', t0: 30, t1: 60, kind: 'zone', energy: 'build' },
    { id: 'r1', t0: 60, t1: 80, kind: 'rest', energy: 'rest' }, { id: 'c', t0: 80, t1: 112, kind: 'zone', energy: 'peak' },
    { id: 'sp', t0: 112, t1: 120, kind: 'setpiece', energy: 'peak' }, { id: 'r2', t0: 120, t1: 140, kind: 'rest', energy: 'rest' },
    { id: 'd', t0: 140, t1: 165, kind: 'zone', energy: 'peak' }, { id: 'fin', t0: 165, t1: 180, kind: 'finale', energy: 'finale' }
  ];
  const moveAt = (t) => t < 24 ? 'run' : t < 56 ? 'jump' : t < 90 ? 'duck' : 'lean';
  const moments = [];
  const act = (t, move) => moments.push({ t, move, kind: 'action' });
  for (const [s, e] of [[0, 60], [80, 112], [140, 176]]) for (let t = s + 3; t < e; t += 4) act(t, moveAt(t));
  for (const [s, e] of [[62, 80], [122, 140]]) for (let t = s; t < e; t += 2.5) act(t, 'jump');   /* the rests: small things to do */
  for (let t = 6; t < 176; t += 12) moments.push({ t, move: 'surprise', kind: 'surprise' });
  moments.push({ t: 176, move: 'celebrate', kind: 'surprise' });
  moments.sort((a, b) => a.t - b.t);
  const cues = moments.filter(m => m.kind === 'action').map(m => ({ t: m.t - 2, move: m.move }));
  return { secs: 180, zones, moments, moves: { main: 'run', extra: ['jump', 'duck', 'lean'] }, cues };
}
const status = (tl, id) => checkTimeline(tl).rules.find(r => r.id === id).status;
const notes = (tl, id) => checkTimeline(tl).rules.find(r => r.id === id).notes;
const clone = (x) => JSON.parse(JSON.stringify(x));
const acts = (tl) => tl.moments.filter(m => m.kind === 'action');

test('the rules are listed with their numbers, and the table prints', () => {
  assert.equal(RULES.length, 11);
  assert.deepEqual(RULES.map(r => r.id), ['shape', 'length', 'action', 'surprise', 'zones', 'newmove', 'rests', 'deadair', 'cues', 'finale', 'celebrate']);
  const t = rulesTable();
  for (const r of RULES) assert.ok(t.includes(r.name), r.name);
  assert.ok(t.includes('0:50') && t.includes('1:15') && t.includes('2:00') && t.includes('2:25'));
  assert.equal(PACING.LENGTH.target, 180);
});

test('a good 3:00 timeline passes every rule', () => {
  const r = checkTimeline(good());
  assert.deepEqual(r.rules.filter(x => x.status !== 'pass').map(x => x.id + ': ' + x.notes.map(n => n.msg).join('; ')), []);
  assert.equal(r.ok, true); assert.equal(r.fails, 0); assert.equal(r.passes, 11);
  assert.ok(formatReport('good', r).includes('meets 0070'));
});

test('length: 180 passes; 2:00 fails without a reason and warns with one; outside 2:00-4:00 fails', () => {
  assert.equal(status(good(), 'length'), 'pass');
  const t = good(); t.secs = 120; assert.equal(status(t, 'length'), 'fail');
  t.lengthReason = 'a short warm-up game'; assert.equal(status(t, 'length'), 'warn');
  t.secs = 100; assert.equal(status(t, 'length'), 'fail');
  t.secs = 250; assert.equal(status(t, 'length'), 'fail');
  t.secs = 240; assert.equal(status(t, 'length'), 'warn');
});

test('actions: a gap over 5 s while active fails, with its times; a gap inside a rest or a set piece does not', () => {
  const t = good();
  t.moments = t.moments.filter(m => !(m.kind === 'action' && m.t > 90 && m.t < 100));            /* removes 91, 95 and 99: a gap from 87 to 103 */
  const n = notes(t, 'action');
  assert.equal(status(t, 'action'), 'fail');
  assert.ok(n.some(x => x.times[0] === 87 && x.times[1] === 103), JSON.stringify(n));
  /* the rest has no actions at all: no complaint about the action gap */
  const u = good(); u.moments = u.moments.filter(m => !(m.kind === 'action' && m.t >= 60 && m.t < 80)); assert.equal(status(u, 'action'), 'pass');
  /* exactly 5 s apart is fine */
  const v = good(); for (const m of v.moments) if (m.kind === 'action' && m.t === 91) m.t = 92; for (const c of v.cues) if (c.t === 89) c.t = 90; assert.equal(status(v, 'action'), 'pass');
});

test('actions: the first one may come any time up to 5 s after the warm-up; the round up to the celebration must be covered; the zone after a rest must start quickly', () => {
  const t = good(); t.moments = t.moments.filter(m => !(m.kind === 'action' && m.t < 22)); assert.equal(status(t, 'action'), 'pass');       /* the first at 23: 3 s after the warm-up's end */
  const u = good(); u.moments = u.moments.filter(m => !(m.kind === 'action' && m.t < 31)); assert.equal(status(u, 'action'), 'fail');
  const w = good(); w.moments = w.moments.filter(m => !(m.kind === 'action' && m.t > 80 && m.t < 90)); assert.equal(status(w, 'action'), 'fail');     /* nothing for 10 s after the rest */
});

test('actions: two actions less than 2 s apart are crowded', () => {
  const t = good(); t.moments.push({ t: 40.5, move: 'jump', kind: 'action' }, { t: 41.5, move: 'jump', kind: 'action' }); t.moments.sort((a, b) => a.t - b.t);
  t.cues.push({ t: 38.5, move: 'jump' }, { t: 39.5, move: 'jump' });
  const n = notes(t, 'action'); assert.equal(status(t, 'action'), 'fail');
  assert.ok(n.some(x => /crowded/.test(x.msg) && x.times[0] === 40.5 && x.times[1] === 41.5), JSON.stringify(n));
  const u = good(); u.moments.push({ t: 41, move: 'jump', kind: 'action' }); u.cues.push({ t: 39, move: 'jump' }); u.moments.sort((a, b) => a.t - b.t);
  assert.equal(notes(u, 'action').filter(x => /crowded/.test(x.msg)).length, 0);
});

test('surprises: a gap over 15 s fails (the start and the end count); under 10 s only warns', () => {
  const t = good(); t.moments = t.moments.filter(m => !(m.kind === 'surprise' && m.t === 78));
  assert.equal(status(t, 'surprise'), 'fail'); assert.ok(notes(t, 'surprise').some(x => x.times[0] === 66 && x.times[1] === 90));
  const e = good(); e.moments = e.moments.filter(m => !(m.kind === 'surprise' && m.t < 22)); assert.equal(status(e, 'surprise'), 'fail');   /* nothing before 0:30 */
  const l = good(); l.moments = l.moments.filter(m => !(m.kind === 'surprise' && m.t > 150 && m.move !== 'celebrate')); assert.equal(status(l, 'surprise'), 'fail');
  const q = good(); q.moments.push({ t: 40, move: 'surprise', kind: 'surprise' }); q.moments.sort((a, b) => a.t - b.t);
  assert.equal(status(q, 'surprise'), 'warn'); assert.equal(checkTimeline(q).ok, true);
});

test('zones: a zone of 25-35 s passes, 24 and 36 fail; a set piece up to 10 s passes, 11 fails; rests and finales are not measured here', () => {
  assert.equal(status(good(), 'zones'), 'pass');
  for (const len of [24, 36]){ const t = good(); t.zones[1].t1 = 30 + len; t.zones[2].t0 = 30 + len; assert.equal(status(t, 'zones'), 'fail', 'zone of ' + len); }
  for (const len of [25, 35]){ const t = good(); t.zones[1].t1 = 30 + len; t.zones[2].t0 = 30 + len; assert.equal(status(t, 'zones'), 'pass', 'zone of ' + len); }
  const s = good(); s.zones[4].t1 = 123; s.zones[5].t0 = 123; assert.equal(status(s, 'zones'), 'fail');
  const s10 = good(); s10.zones[4].t0 = 110; s10.zones[3].t1 = 110; assert.equal(status(s10, 'zones'), 'pass');
  const s11 = good(); s11.zones[4].t0 = 109; s11.zones[3].t1 = 109; assert.equal(status(s11, 'zones'), 'fail');
});

test('new moves: more than 3 extra, a move in the first 20 s, two new moves under 30 s apart, and an unlisted move all fail', () => {
  assert.equal(status(good(), 'newmove'), 'pass');
  const a = good(); a.moves.extra.push('side'); assert.equal(status(a, 'newmove'), 'fail');
  const b = good(); b.moments.push({ t: 10, move: 'jump', kind: 'action' }); b.cues.push({ t: 8, move: 'jump' }); assert.equal(status(b, 'newmove'), 'fail');
  assert.ok(notes(b, 'newmove').some(x => /first 20 s/.test(x.msg)));
  const c = good(); for (const m of c.moments) if (m.move === 'duck') m.move = 'jump'; for (const q of c.cues) if (q.move === 'duck') q.move = 'jump';       /* now jump at 24, lean at 90: fine */
  assert.equal(status(c, 'newmove'), 'pass');
  const d = good(); d.moments.push({ t: 33, move: 'duck', kind: 'action' }); d.cues.push({ t: 31, move: 'duck' }); d.moments.sort((x, y) => x.t - y.t);   /* duck 33 s next to jump at 24: 9 s */
  assert.equal(status(d, 'newmove'), 'fail'); assert.ok(notes(d, 'newmove').some(x => /apart/.test(x.msg)));
  const e = good(); e.moments.push({ t: 100, move: 'flap', kind: 'action' }); e.cues.push({ t: 98, move: 'flap' }); assert.equal(status(e, 'newmove'), 'fail');
  assert.ok(notes(e, 'newmove').some(x => /flap/.test(x.msg)));
});

test('rests: two of 15-25 s starting in their windows pass; one rest, a long rest, and a late rest fail', () => {
  assert.equal(status(good(), 'rests'), 'pass');
  const one = good(); one.zones[5].kind = 'zone'; assert.equal(status(one, 'rests'), 'fail'); assert.ok(notes(one, 'rests').some(x => /1 rest/.test(x.msg)));
  const none = good(); none.zones = none.zones.map(z => z.kind === 'rest' ? { ...z, kind: 'zone' } : z); assert.ok(notes(none, 'rests').some(x => /0 rests/.test(x.msg)));
  const long = good(); long.zones[2].t1 = 86; long.zones[3].t0 = 86; assert.equal(status(long, 'rests'), 'fail');
  const short = good(); short.zones[2].t1 = 74; short.zones[3].t0 = 74; assert.equal(status(short, 'rests'), 'fail');
  const late = good(); late.zones[2].t0 = 76; late.zones[2].t1 = 96; late.zones[1].t1 = 76; late.zones[3].t0 = 96; assert.equal(status(late, 'rests'), 'fail');
  const early = good(); early.zones[2].t0 = 49; early.zones[2].t1 = 69; early.zones[1].t1 = 49; early.zones[3].t0 = 69; assert.equal(status(early, 'rests'), 'fail');
  const second = good(); second.zones[5].t0 = 146; second.zones[5].t1 = 166; assert.equal(status(second, 'rests'), 'fail');
  const edge = good(); edge.zones[2].t0 = 50; edge.zones[2].t1 = 70; edge.zones[1].t1 = 50; edge.zones[3].t0 = 70; assert.equal(status(edge, 'rests'), 'pass');
});

test('dead air: more than 3 s with nothing to do fails where the main move is not asked; running zones, set pieces and the celebration are exempt', () => {
  assert.equal(status(good(), 'deadair'), 'pass');
  const t = good(); t.moments = t.moments.filter(m => !(m.t > 66 && m.t < 72)); assert.equal(status(t, 'deadair'), 'fail');                      /* the first rest goes quiet from 64.5 to 72.5 */
  assert.ok(notes(t, 'deadair').every(x => x.times[1] - x.times[0] > PACING.DEAD_AIR));
  /* a long moment (a line of stars, 'dur') covers the quiet */
  const u = good(); u.moments = u.moments.filter(m => !(m.t > 66 && m.t < 72)); u.moments.push({ t: 64.5, move: 'jump', kind: 'action', dur: 8 }); assert.equal(status(u, 'deadair'), 'pass');
  /* a quiet running zone is not dead air (running is what they do), but a quiet set piece is not either */
  const w = good(); w.moments = w.moments.filter(m => !(m.t > 84 && m.t < 110 && m.kind === 'surprise')); assert.equal(status(w, 'deadair'), 'pass');
  /* a zone marked main: false is checked like a rest */
  const x = good(); x.zones[3].main = false; x.moments = x.moments.filter(m => !(m.t > 90 && m.t < 100 && m.kind === 'action')); assert.equal(status(x, 'deadair'), 'fail');
  /* nothing needed after the celebration begins */
  const y = good(); y.zones[7].main = false; y.moments.push({ t: 169, move: 'lean', kind: 'action' }); y.cues.push({ t: 167, move: 'lean' }); y.moments.sort((a, b) => a.t - b.t);
  assert.equal(status(y, 'deadair'), 'pass');              /* (an action every 2 s; the celebration at 2:56 needs nothing after it) */
  const z = good(); z.zones[7].main = false; z.zones[7].t0 = 165; z.moments = z.moments.filter(m => !(m.t > 165 && m.t < 176 && m.kind === 'action')); assert.equal(status(z, 'deadair'), 'fail');
});

test('cues: every action needs a cue for its move 1.5-2.5 s ahead', () => {
  assert.equal(status(good(), 'cues'), 'pass');
  for (const lead of [1.5, 2.5]){ const t = good(); t.cues = t.moments.filter(m => m.kind === 'action').map(m => ({ t: m.t - lead, move: m.move })); assert.equal(status(t, 'cues'), 'pass', 'lead ' + lead); }
  for (const lead of [1.4, 2.6, 0]){ const t = good(); t.cues = t.moments.filter(m => m.kind === 'action').map(m => ({ t: m.t - lead, move: m.move })); assert.equal(status(t, 'cues'), 'fail', 'lead ' + lead); }
  const w = good(); w.cues = w.cues.map(c => c.move === 'duck' ? { ...c, move: 'jump' } : c); assert.equal(status(w, 'cues'), 'fail');                  /* the wrong card */
  const m = good(); const first = acts(m)[10]; m.cues = m.cues.filter(c => !(c.t === first.t - 2 && c.move === first.move)); const n = notes(m, 'cues');
  assert.equal(n.length, 1); assert.deepEqual(n[0].times, [first.t]);
});

test('finale: a finale zone inside the last 20 s; earlier or missing fails', () => {
  assert.equal(status(good(), 'finale'), 'pass');
  const t = good(); t.zones[7].t0 = 155; t.zones[6].t1 = 155; assert.equal(status(t, 'finale'), 'fail');
  const n = good(); n.zones[7].kind = 'zone'; n.zones[7].energy = 'peak'; assert.equal(status(n, 'finale'), 'fail');
  const e = good(); e.zones[7].kind = 'zone'; assert.equal(status(e, 'finale'), 'pass');                                         /* (energy 'finale' is enough) */
});

test('celebration: a finale zone to the end, or a celebrate moment in the last 20 s; nothing fails', () => {
  assert.equal(status(good(), 'celebrate'), 'pass');
  const a = good(); a.zones[7].kind = 'zone'; assert.equal(status(a, 'celebrate'), 'pass');                                       /* the celebrate moment at 176 is enough */
  const b = good(); b.zones[7].kind = 'zone'; b.moments = b.moments.filter(m => m.move !== 'celebrate'); assert.equal(status(b, 'celebrate'), 'fail');
  const c = good(); c.moments = c.moments.filter(m => m.move !== 'celebrate'); assert.equal(status(c, 'celebrate'), 'pass');           /* the finale zone runs to the end */
  const d = good(); d.zones[7].kind = 'zone'; d.moments.find(m => m.move === 'celebrate').t = 150; assert.equal(status(d, 'celebrate'), 'fail');
});

test('shape: gaps and overlaps between zones, unknown kinds and a missing end are reported; a broken timeline never throws', () => {
  assert.equal(status(good(), 'shape'), 'pass');
  const g = good(); g.zones[3].t0 = 85; assert.equal(status(g, 'shape'), 'fail');
  const k = good(); k.zones[0].kind = 'level'; assert.equal(status(k, 'shape'), 'fail');
  const e = good(); e.zones[0].energy = 'wild'; assert.equal(status(e, 'shape'), 'fail');
  const s = good(); s.zones[7].t1 = 170; assert.equal(status(s, 'shape'), 'fail');
  const m = good(); m.moments.push({ t: 200, move: 'jump', kind: 'action' }); assert.equal(status(m, 'shape'), 'fail');
  const kk = good(); kk.moments.push({ t: 100, move: 'jump', kind: 'bonus' }); assert.equal(status(kk, 'shape'), 'fail');
  for (const bad of [null, {}, { secs: 180 }, { secs: 'x', zones: 3 }]) assert.doesNotThrow(() => checkTimeline(bad));
  assert.equal(checkTimeline({}).ok, false);
});

test('a report says each rule and its times', () => {
  const t = good(); t.secs = 120; const text = formatReport('x', checkTimeline(t));
  assert.ok(/FAIL\s+Length/.test(text) && /PASS\s+Cues/.test(text));
});

test('busy moments (something to collect or watch that asks for no move: stars drifting into every lane) keep a rest from dead air, but are not actions, surprises or cues', () => {
  const tl = clone(good());
  /* the first rest has no small actions now, only a line of stars every 3 s that need no move */
  tl.moments = tl.moments.filter(m => !(m.kind === 'action' && m.t >= 62 && m.t < 80));
  tl.cues = tl.cues.filter(c => !(c.t >= 60 && c.t < 78));
  assert.equal(status(tl, 'deadair'), 'fail', 'nothing to do for the whole rest');
  for (let t = 62; t < 80; t += 3) tl.moments.push({ t, move: 'stars', kind: 'busy', dur: 0.84 });
  tl.moments.sort((a, b) => a.t - b.t);
  const r = checkTimeline(tl);
  assert.equal(r.rules.find(x => x.id === 'deadair').status, 'pass', JSON.stringify(notes(tl, 'deadair')));
  for (const id of ['shape', 'action', 'surprise', 'newmove', 'cues']) assert.equal(r.rules.find(x => x.id === id).status, 'pass', id);
  const bad = clone(tl); bad.moments.push({ t: 10, move: 'x', kind: 'nonsense' });
  assert.equal(status(bad, 'shape'), 'fail');
});

/* ---------- the short-round profile (0079): `short: true` ---------- */
/* a 90 s round that meets every rule: three zones of 25 s and a 15 s finale, no rests, only the main move, an action every 4 s from 0:16, a surprise every 10-15 s, a cue 2 s before every action */
function shortGood(){
  const zones = [
    { id: 'a', t0: 0, t1: 25, kind: 'zone', energy: 'warm' }, { id: 'b', t0: 25, t1: 50, kind: 'zone', energy: 'build' },
    { id: 'c', t0: 50, t1: 75, kind: 'zone', energy: 'peak' }, { id: 'fin', t0: 75, t1: 90, kind: 'finale', energy: 'finale' }
  ];
  const moments = [], cues = [];
  for (let t = 16; t <= 88; t += 4){ moments.push({ t, move: 'reach', kind: 'action' }); cues.push({ t: t - 2, move: 'reach' }); }
  for (const t of [15, 25, 38, 50, 62, 75, 85]) moments.push({ t, move: 'surprise', kind: 'surprise' });
  moments.sort((a, b) => a.t - b.t);
  return { secs: 90, short: true, zones, moments, moves: { main: 'reach', extra: [] }, cues };
}

test('short rounds: the constants are named, and a good 90 s timeline passes every rule with no rests', () => {
  assert.deepEqual(PACING.SHORT, { LENGTH: { min: 60, max: 120 }, WARMUP: 15, FINALE: 15, RESTS_REQUIRED: false });
  const r = checkTimeline(shortGood());
  assert.deepEqual(r.rules.filter(x => x.status !== 'pass').map(x => x.id + ': ' + x.notes.map(n => n.msg).join('; ')), []);
  assert.equal(r.ok, true); assert.equal(r.short, true);
  assert.ok(formatReport('x', r).includes('short round 0079'));
  assert.ok(rulesTable().includes('short round'));
});

test('short rounds: the same timeline without short: true fails length and rests', () => {
  const t = shortGood(); delete t.short;
  for (const id of ['length', 'rests']) assert.equal(status(t, id), 'fail', id);
  assert.equal(status(shortGood(), 'rests'), 'pass');
});

test('short rounds: 60 to 120 s pass the length rule, outside it fails (with or without a reason)', () => {
  for (const s of [60, 90, 120]){ const t = shortGood(); t.secs = s; assert.equal(status(t, 'length'), 'pass', String(s)); }
  for (const s of [59, 121, 180]){ const t = shortGood(); t.secs = s; assert.equal(status(t, 'length'), 'fail', String(s)); t.lengthReason = 'why'; assert.equal(status(t, 'length'), 'fail', s + ' with a reason'); }
  /* a 3:00 timeline that is not short keeps its old rule */
  assert.equal(status(good(), 'length'), 'pass');
  const g = good(); g.secs = 100; assert.equal(status(g, 'length'), 'fail');
});

test('short rounds: no rests needed, but a rest that is there must still be 15-25 s', () => {
  assert.equal(notes(shortGood(), 'rests').length, 0);
  const t = shortGood(); t.zones[1].kind = 'rest'; t.zones[1].energy = 'rest';                  /* a rest of exactly 25 s: fine */
  assert.equal(status(t, 'rests'), 'pass');
  t.zones[1].t1 = 55; t.zones[2].t0 = 55; assert.equal(status(t, 'rests'), 'fail');            /* 30 s: too long */
});

test('short rounds: the main-move-only warm-up is 15 s, not 20', () => {
  /* (a move first shows at its cue, 2 s before it is asked) a new move cued at 0:15 is allowed in a short round... */
  const t = shortGood(); t.moves.extra = ['jump'];
  t.moments.push({ t: 17, move: 'jump', kind: 'action' }); t.cues.push({ t: 15, move: 'jump' }); t.moments.sort((a, b) => a.t - b.t);
  assert.equal(notes(t, 'newmove').filter(n => /first/.test(n.msg)).length, 0);
  /* ...but not cued at 0:14, and in a 3:00 timeline not cued at 0:15 either */
  const u = shortGood(); u.moves.extra = ['jump']; u.moments.push({ t: 16, move: 'jump', kind: 'action' }); u.cues.push({ t: 14, move: 'jump' });
  assert.ok(notes(u, 'newmove').some(n => /first 15 s/.test(n.msg)));
  const v = good(); v.moments.push({ t: 17, move: 'flap', kind: 'action' }); v.cues.push({ t: 15, move: 'flap' }); v.moves.extra = ['flap'];
  assert.ok(notes(v, 'newmove').some(n => /first 20 s/.test(n.msg)));
  /* the action rule: the first action may come up to 5 s after the warm-up (0:20 here), not later */
  const a = shortGood(); a.moments = a.moments.filter(m => !(m.kind === 'action' && m.t < 20)); a.cues = a.cues.filter(c => c.t >= 18);
  assert.equal(status(a, 'action'), 'pass');
  const b = shortGood(); b.moments = b.moments.filter(m => !(m.kind === 'action' && m.t < 21)); b.cues = b.cues.filter(c => c.t >= 19);
  assert.equal(status(b, 'action'), 'fail');
});

test('short rounds: the finale is the last 15 s, not the last 20', () => {
  assert.equal(status(shortGood(), 'finale'), 'pass');
  const t = shortGood(); t.zones[2].t1 = 74; t.zones[3].t0 = 74; assert.equal(status(t, 'finale'), 'fail');             /* a finale of 16 s */
  /* a 3:00 finale of 16 s is still fine */
  const g = good(); g.zones[6].t1 = 164; g.zones[7].t0 = 164; assert.equal(status(g, 'finale'), 'pass');
  /* the celebration: a celebrate moment must lie in the last 15 s of a short round */
  const c = shortGood(); c.zones[3].kind = 'zone'; c.moments.push({ t: 80, move: 'celebrate', kind: 'surprise' });
  assert.equal(status(c, 'celebrate'), 'pass');
  c.moments.find(m => m.move === 'celebrate').t = 74; assert.equal(status(c, 'celebrate'), 'fail');
});

test('short rounds: every other rule is unchanged (holes in the actions, surprises or cues still fail)', () => {
  const a = shortGood(); a.moments = a.moments.filter(m => !(m.kind === 'action' && m.t > 40 && m.t < 56)); assert.equal(status(a, 'action'), 'fail');
  const s = shortGood(); s.moments = s.moments.filter(m => m.t !== 38 && m.t !== 50); assert.equal(status(s, 'surprise'), 'fail');
  const c = shortGood(); c.cues.pop(); assert.equal(status(c, 'cues'), 'fail');
  const z = shortGood(); z.zones[1].t1 = 60; z.zones[2].t0 = 60; assert.equal(status(z, 'zones'), 'fail');
});

test('the owner\'s exception to the new-move rule (0127): read only with a decision and a reason, never looser than five moves 10 s apart', async () => {
  const { checkTimeline, exceptionOf } = await import('../src/games/pacing.js');
  const tl = { secs: 90, short: true, zones: [{ id: 'a', t0: 0, t1: 30, kind: 'zone', energy: 'warm' }, { id: 'b', t0: 30, t1: 60, kind: 'zone', energy: 'build' }, { id: 'c', t0: 60, t1: 75, kind: 'setpiece', energy: 'peak' }, { id: 'd', t0: 75, t1: 90, kind: 'finale', energy: 'finale' }],
    moments: [], cues: [], moves: { main: 'run', extra: ['jump', 'duck', 'lean', 'reach'] } };
  for (let t = 17, k = 0; t < 88; t += 3, k++){ const move = t < 30 ? 'jump' : t < 44 ? 'duck' : t < 58 ? 'lean' : 'reach'; tl.moments.push({ t, move, kind: 'action' }); tl.cues.push({ t: t - 2, move }); }
  for (const t of [8, 20, 32, 44, 56, 68, 80]) tl.moments.push({ t, move: 'none', kind: 'surprise' });
  tl.moments.push({ t: 89, move: 'celebrate', kind: 'action' }); tl.cues.push({ t: 87, move: 'celebrate' });
  const rule = (x) => checkTimeline(x).rules.find(r => r.id === 'newmove').status;
  assert.equal(rule(tl), 'fail', 'four moves 12-15 s apart break 0070');
  assert.equal(rule({ ...tl, newMoveRule: { extraMax: 5, gap: 12, decision: '0127', reason: 'the owner asked' } }), 'pass');
  assert.equal(rule({ ...tl, newMoveRule: { extraMax: 5, gap: 12 } }), 'fail', 'no decision, no reason: no exception');
  assert.equal(exceptionOf({ newMoveRule: { extraMax: 9, gap: 2, decision: 'x', reason: 'y' } }).extraMax, 5);
  assert.equal(exceptionOf({ newMoveRule: { extraMax: 9, gap: 2, decision: 'x', reason: 'y' } }).gap, 10);
});
