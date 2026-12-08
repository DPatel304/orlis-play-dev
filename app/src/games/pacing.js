/* The pacing checker (decision 0070): reads a game's TIMELINE (plain data) and reports every rule it breaks. Pure: no canvas, no pose, no clock.
   Run it from the command line with `node tools/pacing-check.mjs <game-id>` (`rules` prints the table of rules); tests: test/pacing.test.mjs; the format and the recipe: docs/game-recipe.md.

   THE TIMELINE (what a game type exports, or what a Game Brief's table becomes). Times are seconds from the start of the round.
     {
       secs: 180,                                   the round's length
       short: true,                                 (optional) a short round of 60-120 s (0079): no rests needed, the first 15 s teach the main move, the finale is the last 15 s
       lengthReason: 'a short warm-up game',        (optional) why the length is not 180; without it any other length fails, with it the length is only a warning (120-240 is the allowed range)
       zones: [ { id, t0, t1, kind, energy, main? } ]
           kind:   'zone' (a place or twist, 25-35 s) | 'setpiece' (a short show-off, at most 10 s) | 'rest' (calm, little effort) | 'finale' (the last 20 s)
           energy: 'warm' | 'build' | 'peak' | 'rest' | 'finale'
           main:   (optional) true when the main move (run, reach...) is what the players do in this zone. Default: true for 'zone' and 'finale', false for 'rest' and 'setpiece'.
                   A zone where the main move is not asked must keep something coming (a moment every 3 s: the dead-air rule).
       moments: [ { t, move, kind, dur? } ]        kind 'action' (a move the players must make: jump, duck, catch...), 'surprise' (something new happens) or 'busy' (something to collect or watch that asks for no move: stars drifting into every lane; it only keeps the dead-air rule). move 'celebrate' marks the celebration.
                                                   dur (optional): how long it keeps the players busy (a line of stars), used by the dead-air rule.
       moves:   { main, extra: [ ... ] }           the main move, and the others the game teaches (each by the name of its move card)
       cues:    [ { t, move } ]                    when Cubo's card and call go up for a move
       newMoveRule: { extraMax, gap, decision, reason }   (optional) an exception to the new-move rule that the OWNER approved, written down as a decision record (`decision`):
                                                   up to `extraMax` moves besides the main one, at least `gap` s apart. Without a decision and a reason it is ignored. (Ninja Course, 0127.)
     }
   Every number below is a named constant, taken from decision 0070. The checker never changes a timeline. */

/* ---------- the numbers (0070) ---------- */
export const PACING = {
  LENGTH: { target: 180, min: 120, max: 240 },       /* a round is 3:00; 2:00 to 4:00 for a stated reason */
  ACTION: { crowded: 2, lo: 3, hi: 5 },              /* an action every 3-5 s while active; gaps over 5 s are flagged, gaps under 2 s are crowded */
  SURPRISE: { lo: 10, hi: 15 },                      /* a surprise every 10-15 s: over 15 s is flagged; under 10 s is only a warning (too busy) */
  ZONE: { lo: 25, hi: 35 },                          /* a zone switch or twist every 25-35 s */
  SETPIECE_MAX: 10,                                  /* a set piece lasts at most 10 s */
  NEW_MOVE: { lo: 30, hi: 45 },                      /* a new move to learn at most every 30-45 s: two new moves never closer than 30 s */
  EXTRA_MAX: 3,                                      /* at most 3 moves besides the main one */
  WARMUP: 20,                                        /* the first 20 s teach the main move only */
  REST: { count: 2, lo: 15, hi: 25, first: [50, 75], second: [120, 145] },   /* two rests of about 20 s; the START of the first is between 0:50 and 1:15, of the second between 2:00 and 2:25 */
  DEAD_AIR: 3,                                       /* never more than 3 s with nothing to do */
  CUE: { lo: 1.5, hi: 2.5 },                         /* Cubo's card and call come 1.5-2.5 s before a move is needed */
  FINALE: 20,                                        /* a finale in the last 20 s */
  /* The short-round profile (0079): used only by a timeline that says `short: true`. A round of 60-120 s passes the length rule; no rests are required;
     the first 15 s teach the main move only; the finale is the last 15 s. Every other rule is the same as for a 3:00 round. */
  SHORT: { LENGTH: { min: 60, max: 120 }, WARMUP: 15, FINALE: 15, RESTS_REQUIRED: false },
  EPS: 1e-6
};
const P = PACING;
export const ZONE_KINDS = ['zone', 'setpiece', 'rest', 'finale'];
export const ENERGIES = ['warm', 'build', 'peak', 'rest', 'finale'];
export const MOMENT_KINDS = ['action', 'surprise', 'busy'];

/* the rules, in the order they are reported: id, short name, and the rule in words */
export const RULES = [
  { id: 'shape',     name: 'Timeline well formed', rule: 'zones run from 0 to the end without gaps; kinds and energies are known; moments lie inside the round', from: 'format' },
  { id: 'length',    name: 'Length',               rule: `${P.LENGTH.target} s; ${P.LENGTH.min}-${P.LENGTH.max} s only with a stated reason (a warning); outside that range it fails. Short round (short: true, 0079): ${P.SHORT.LENGTH.min}-${P.SHORT.LENGTH.max} s passes`, from: '0070 Decision' },
  { id: 'action',    name: 'Action spacing',       rule: `an action every ${P.ACTION.lo}-${P.ACTION.hi} s while active (rests and set pieces excepted): a gap over ${P.ACTION.hi} s fails, under ${P.ACTION.crowded} s is crowded`, from: '0070 Actions' },
  { id: 'surprise',  name: 'Surprises',            rule: `a surprise every ${P.SURPRISE.lo}-${P.SURPRISE.hi} s: a gap over ${P.SURPRISE.hi} s fails, under ${P.SURPRISE.lo} s warns`, from: '0070 Surprise' },
  { id: 'zones',     name: 'Zone lengths',         rule: `a zone lasts ${P.ZONE.lo}-${P.ZONE.hi} s; a set piece at most ${P.SETPIECE_MAX} s`, from: '0070 Zone switch' },
  { id: 'newmove',   name: 'New moves',            rule: `a new move at most every ${P.NEW_MOVE.lo}-${P.NEW_MOVE.hi} s (never two within ${P.NEW_MOVE.lo} s), at most ${P.EXTRA_MAX} besides the main move, only the main move in the first ${P.WARMUP} s (short round: ${P.SHORT.WARMUP} s)`, from: '0070 New move' },
  { id: 'rests',     name: 'Rests',                rule: `two rests of about 20 s (${P.REST.lo}-${P.REST.hi} s); the first starts between ${mmss(P.REST.first[0])} and ${mmss(P.REST.first[1])}, the second between ${mmss(P.REST.second[0])} and ${mmss(P.REST.second[1])} (short round: none required)`, from: '0070 Rest' },
  { id: 'deadair',   name: 'Dead air',             rule: `never more than ${P.DEAD_AIR} s with nothing to do (where the main move is not asked, something must be coming; set pieces and the celebration excepted)`, from: '0070 Dead air' },
  { id: 'cues',      name: 'Cues',                 rule: `every action has a cue for its move ${P.CUE.lo}-${P.CUE.hi} s before it`, from: '0070 Cues' },
  { id: 'finale',    name: 'Finale',               rule: `a finale in the last ${P.FINALE} s (short round: the last ${P.SHORT.FINALE} s)`, from: '0070 Energy curve' },
  { id: 'celebrate', name: 'Celebration',          rule: 'the round ends with a celebration (a finale zone that runs to the end, or a celebrate moment in the finale window)', from: '0070 Finish' }
];

/* ---------- small helpers ---------- */
function mmss(t){
  const x = Math.round(t * 10) / 10, m = Math.floor(x / 60), sec = x - m * 60;
  return m + ':' + (sec < 10 ? '0' : '') + (Number.isInteger(sec) ? sec : sec.toFixed(1));
}
export const fmtTime = mmss;
const r1 = (x) => Math.round(x * 10) / 10;
const num = (x) => typeof x === 'number' && Number.isFinite(x);
const by = (k) => (a, b) => a[k] - b[k];
/* the numbers a timeline is held to: the 3:00 ones, or the short-round ones when it says `short: true` (0079) */
const warmOf = (tl) => tl && tl.short ? P.SHORT.WARMUP : P.WARMUP;
const finaleOf = (tl) => tl && tl.short ? P.SHORT.FINALE : P.FINALE;
const mainOf = (z) => z.main != null ? !!z.main : (z.kind === 'zone' || z.kind === 'finale');

/* one finding: level 'fail' | 'warn', a sentence, and the times (seconds) it is about */
const note = (level, msg, times = []) => ({ level, msg, times });

/* ---------- the checks: each returns a list of notes (empty = pass) ---------- */
const CHECKS = {
  shape(tl){
    const out = [];
    if (!tl || typeof tl !== 'object') return [note('fail', 'there is no timeline')];
    if (!num(tl.secs) || tl.secs <= 0) out.push(note('fail', 'secs must be a positive number'));
    if (!Array.isArray(tl.zones) || !tl.zones.length) out.push(note('fail', 'there are no zones'));
    else {
      const zs = [...tl.zones].sort(by('t0'));
      if (Math.abs(zs[0].t0) > 0.01) out.push(note('fail', `the first zone starts at ${r1(zs[0].t0)} s, not 0`, [zs[0].t0]));
      for (let i = 0; i < zs.length; i++){
        const z = zs[i];
        if (!num(z.t0) || !num(z.t1) || z.t1 <= z.t0) out.push(note('fail', `zone ${z.id} has no length (${z.t0} to ${z.t1})`, [z.t0]));
        if (!ZONE_KINDS.includes(z.kind)) out.push(note('fail', `zone ${z.id}: kind "${z.kind}" is not one of ${ZONE_KINDS.join(', ')}`, [z.t0]));
        if (!ENERGIES.includes(z.energy)) out.push(note('fail', `zone ${z.id}: energy "${z.energy}" is not one of ${ENERGIES.join(', ')}`, [z.t0]));
        if (i + 1 < zs.length && Math.abs(zs[i + 1].t0 - z.t1) > 0.01) out.push(note('fail', `zone ${z.id} ends at ${r1(z.t1)} s but ${zs[i + 1].id} starts at ${r1(zs[i + 1].t0)} s`, [z.t1, zs[i + 1].t0]));
      }
      const last = zs[zs.length - 1];
      if (num(tl.secs) && Math.abs(last.t1 - tl.secs) > 0.01) out.push(note('fail', `the last zone ends at ${r1(last.t1)} s, the round at ${tl.secs} s`, [last.t1]));
    }
    for (const m of tl.moments || []){
      if (!num(m.t) || m.t < 0 || (num(tl.secs) && m.t > tl.secs)) out.push(note('fail', `a moment (${m.move}) at ${m.t} s is outside the round`, [m.t]));
      if (!MOMENT_KINDS.includes(m.kind)) out.push(note('fail', `a moment (${m.move}) at ${m.t} s has kind "${m.kind}", not action, surprise or busy`, [m.t]));
    }
    if (!tl.moves || !tl.moves.main) out.push(note('fail', 'moves.main is missing'));
    return out;
  },

  length(tl){
    const L = P.LENGTH, s = tl.secs;
    if (tl.short){
      const S = P.SHORT.LENGTH;
      return s >= S.min - P.EPS && s <= S.max + P.EPS ? [] : [note('fail', `a short round of ${s} s is outside ${S.min}-${S.max} s (0079)`, [s])];
    }
    if (!(s >= L.min - P.EPS && s <= L.max + P.EPS)) return [note('fail', `a round of ${s} s is outside ${L.min}-${L.max} s`, [s])];
    if (Math.abs(s - L.target) < P.EPS) return [];
    return tl.lengthReason ? [note('warn', `${s} s, not ${L.target} s (reason given: ${tl.lengthReason})`, [s])]
      : [note('fail', `${s} s, not ${L.target} s, and no lengthReason is given (0070: 2:00 to 4:00 only for a stated reason)`, [s])];
  },

  action(tl){
    const out = [], acts = (tl.moments || []).filter(m => m.kind === 'action').sort(by('t'));
    const end = endOfPlay(tl), exempt = exemptSpans(tl);
    /* the active stretches: the round up to the celebration, less the rests and the set pieces */
    const spans = subtract([[0, end]], exempt);
    for (const [s, e] of spans){
      const here = acts.filter(a => a.t >= s - P.EPS && a.t <= e + P.EPS).map(a => a.t);
      /* the first 20 s teach the main move: the first action may come any time up to the warm-up's end, and the gaps inside the warm-up are not measured */
      const WARM = warmOf(tl);
      const from = s === 0 ? Math.min(WARM, e) : s;
      const pts = [...here];
      if (!pts.length || pts[0] > from + P.EPS) pts.unshift(from);
      if (pts[pts.length - 1] < e - P.EPS) pts.push(e);
      for (let i = 0; i + 1 < pts.length; i++){
        const gap = pts[i + 1] - pts[i];
        if (s === 0 && pts[i + 1] <= WARM + P.EPS) continue;
        if (gap > P.ACTION.hi + P.EPS) out.push(note('fail', `${r1(gap)} s with no action (${mmss(pts[i])} to ${mmss(pts[i + 1])}); at most ${P.ACTION.hi} s`, [pts[i], pts[i + 1]]));
      }
    }
    for (let i = 0; i + 1 < acts.length; i++){
      const gap = acts[i + 1].t - acts[i].t;
      if (gap < P.ACTION.crowded - P.EPS) out.push(note('fail', `crowded: ${acts[i].move} at ${mmss(acts[i].t)} and ${acts[i + 1].move} at ${mmss(acts[i + 1].t)} are ${r1(gap)} s apart; at least ${P.ACTION.crowded} s`, [acts[i].t, acts[i + 1].t]));
    }
    return out;
  },

  surprise(tl){
    const out = [], end = endOfPlay(tl);
    const ts = (tl.moments || []).filter(m => m.kind === 'surprise' && m.move !== 'celebrate').map(m => m.t).sort((a, b) => a - b);
    const pts = [0, ...ts.filter(t => t <= end), end];
    for (let i = 0; i + 1 < pts.length; i++){
      const gap = pts[i + 1] - pts[i], edge = i === 0 || i + 2 === pts.length;
      if (gap > P.SURPRISE.hi + P.EPS) out.push(note('fail', `${r1(gap)} s without a surprise (${mmss(pts[i])} to ${mmss(pts[i + 1])}); at most ${P.SURPRISE.hi} s`, [pts[i], pts[i + 1]]));
      else if (!edge && gap < P.SURPRISE.lo - P.EPS) out.push(note('warn', `surprises at ${mmss(pts[i])} and ${mmss(pts[i + 1])} are ${r1(gap)} s apart; aim for ${P.SURPRISE.lo}-${P.SURPRISE.hi} s`, [pts[i], pts[i + 1]]));
    }
    return out;
  },

  zones(tl){
    const out = [];
    for (const z of tl.zones || []){
      const len = z.t1 - z.t0;
      if (z.kind === 'zone' && (len < P.ZONE.lo - P.EPS || len > P.ZONE.hi + P.EPS)) out.push(note('fail', `zone ${z.id} lasts ${r1(len)} s (${mmss(z.t0)} to ${mmss(z.t1)}); ${P.ZONE.lo}-${P.ZONE.hi} s`, [z.t0, z.t1]));
      if (z.kind === 'setpiece' && len > P.SETPIECE_MAX + P.EPS) out.push(note('fail', `set piece ${z.id} lasts ${r1(len)} s (${mmss(z.t0)} to ${mmss(z.t1)}); at most ${P.SETPIECE_MAX} s`, [z.t0, z.t1]));
    }
    return out;
  },

  newmove(tl){
    const out = [], main = tl.moves && tl.moves.main, extra = (tl.moves && tl.moves.extra) || [];
    const ex = exceptionOf(tl), MAX = ex ? ex.extraMax : P.EXTRA_MAX, GAP = ex ? ex.gap : P.NEW_MOVE.lo;
    if (extra.length > MAX) out.push(note('fail', `${extra.length} extra moves (${extra.join(', ')}); at most ${MAX}` + (ex ? ` (the exception of ${ex.decision})` : '')));
    /* when each move first shows (its first cue or its first moment) */
    const first = new Map();
    for (const e of [...(tl.cues || []), ...(tl.moments || []).filter(m => m.kind === 'action')]){
      if (e.move === 'celebrate' || e.move == null) continue;
      if (!first.has(e.move) || e.t < first.get(e.move)) first.set(e.move, e.t);
    }
    for (const [mv, t] of first) if (mv !== main && !extra.includes(mv)) out.push(note('fail', `the move "${mv}" (first at ${mmss(t)}) is neither the main move nor listed in moves.extra`, [t]));
    const news = [...first].filter(([mv]) => mv !== main).sort((a, b) => a[1] - b[1]);
    const WARM = warmOf(tl);
    for (const [mv, t] of news) if (t < WARM - P.EPS) out.push(note('fail', `"${mv}" shows at ${mmss(t)}, in the first ${WARM} s (main move only)`, [t]));
    for (let i = 0; i + 1 < news.length; i++){
      const gap = news[i + 1][1] - news[i][1];
      if (gap < GAP - P.EPS) out.push(note('fail', `new moves "${news[i][0]}" (${mmss(news[i][1])}) and "${news[i + 1][0]}" (${mmss(news[i + 1][1])}) are ${r1(gap)} s apart; at least ${GAP} s` + (ex ? ` (the exception of ${ex.decision})` : ''), [news[i][1], news[i + 1][1]]));
    }
    return out;
  },

  rests(tl){
    const out = [], rests = (tl.zones || []).filter(z => z.kind === 'rest').sort(by('t0')), R = P.REST;
    if (tl.short && !P.SHORT.RESTS_REQUIRED){      /* a short round needs no rests (0079); any it does have must still be 15-25 s */
      for (const r of rests){ const len = r.t1 - r.t0; if (len < R.lo - P.EPS || len > R.hi + P.EPS) out.push(note('fail', `rest ${r.id} lasts ${r1(len)} s (${mmss(r.t0)} to ${mmss(r.t1)}); ${R.lo}-${R.hi} s`, [r.t0, r.t1])); }
      return out;
    }
    if (rests.length !== R.count) out.push(note('fail', `${rests.length} rest${rests.length === 1 ? '' : 's'}${rests.length ? ' (' + rests.map(r => mmss(r.t0)).join(', ') + ')' : ''}; ${R.count} expected`, rests.map(r => r.t0)));
    rests.forEach((r, i) => {
      const len = r.t1 - r.t0;
      if (len < R.lo - P.EPS || len > R.hi + P.EPS) out.push(note('fail', `rest ${r.id} lasts ${r1(len)} s (${mmss(r.t0)} to ${mmss(r.t1)}); ${R.lo}-${R.hi} s`, [r.t0, r.t1]));
      const win = i === 0 ? R.first : i === 1 ? R.second : null;
      if (win && (r.t0 < win[0] - P.EPS || r.t0 > win[1] + P.EPS)) out.push(note('fail', `rest ${i + 1} (${r.id}) starts at ${mmss(r.t0)}; it should start between ${mmss(win[0])} and ${mmss(win[1])}`, [r.t0]));
    });
    return out;
  },

  deadair(tl){
    const out = [], end = endOfPlay(tl);
    const evs = (tl.moments || []).filter(m => m.move !== 'celebrate').map(m => [m.t, m.t + (m.dur || 0)]).sort((a, b) => a[0] - b[0]);
    for (const z of tl.zones || []){
      if (mainOf(z) || z.kind === 'setpiece' || z.t0 >= end) continue;
      const a = z.t0, b = Math.min(z.t1, end);
      let cursor = a;                                   /* the time up to which the players have had something to do */
      for (const [s, e] of evs){
        if (e < a || s > b) continue;
        if (s - cursor > P.DEAD_AIR + P.EPS) out.push(note('fail', `${r1(s - cursor)} s with nothing to do in ${z.id} (${mmss(cursor)} to ${mmss(s)}); at most ${P.DEAD_AIR} s`, [cursor, s]));
        cursor = Math.max(cursor, e);
      }
      if (b - cursor > P.DEAD_AIR + P.EPS) out.push(note('fail', `${r1(b - cursor)} s with nothing to do in ${z.id} (${mmss(cursor)} to ${mmss(b)}); at most ${P.DEAD_AIR} s`, [cursor, b]));
    }
    return out;
  },

  cues(tl){
    const out = [], cues = tl.cues || [];
    for (const a of (tl.moments || []).filter(m => m.kind === 'action').sort(by('t'))){
      const ok = cues.some(c => c.move === a.move && a.t - c.t >= P.CUE.lo - P.EPS && a.t - c.t <= P.CUE.hi + P.EPS);
      if (ok) continue;
      const near = cues.filter(c => c.move === a.move && c.t <= a.t).sort((x, y) => y.t - x.t)[0];
      out.push(note('fail', `${a.move} at ${mmss(a.t)} has no cue ${P.CUE.lo}-${P.CUE.hi} s before it` + (near ? ` (nearest cue is ${r1(a.t - near.t)} s ahead)` : ' (no cue for that move before it)'), [a.t]));
    }
    return out;
  },

  finale(tl){
    const FIN = finaleOf(tl), from = tl.secs - FIN;
    const f = (tl.zones || []).filter(z => z.kind === 'finale' || z.energy === 'finale');
    if (!f.length) return [note('fail', `no finale zone (kind or energy "finale")`)];
    if (!f.some(z => z.t0 >= from - P.EPS)) return [note('fail', `the finale (${f.map(z => z.id + ' from ' + mmss(z.t0)).join(', ')}) does not lie inside the last ${FIN} s (from ${mmss(from)})`, f.map(z => z.t0))];
    return [];
  },

  celebrate(tl){
    const zoneEnd = (tl.zones || []).some(z => z.kind === 'finale' && Math.abs(z.t1 - tl.secs) < 0.01);
    const moment = (tl.moments || []).some(m => m.move === 'celebrate' && m.t >= tl.secs - finaleOf(tl) - P.EPS);
    return zoneEnd || moment ? [] : [note('fail', 'the round does not end with a celebration (a finale zone to the end, or a celebrate moment in the last ' + finaleOf(tl) + ' s)')];
  }
};

/* the owner's exception to the new-move rule, when the timeline has one that names its decision and its reason (else null): never looser than 5 moves or 10 s apart */
export function exceptionOf(tl){
  const e = tl && tl.newMoveRule;
  if (!e || !e.decision || !e.reason || !num(e.extraMax) || !num(e.gap)) return null;
  return { extraMax: Math.min(5, e.extraMax), gap: Math.max(10, e.gap), decision: String(e.decision), reason: String(e.reason) };
}
/* where the playing ends and the celebration begins: the first celebrate moment, else the end of the round */
function endOfPlay(tl){
  const c = (tl.moments || []).filter(m => m.move === 'celebrate').map(m => m.t);
  return c.length ? Math.min(...c) : tl.secs;
}
/* the stretches that are not "active": rests and set pieces */
function exemptSpans(tl){ return (tl.zones || []).filter(z => z.kind === 'rest' || z.kind === 'setpiece').map(z => [z.t0, z.t1]); }
function subtract(spans, cut){
  let out = spans;
  for (const [a, b] of cut.sort((x, y) => x[0] - y[0])){
    out = out.flatMap(([s, e]) => (b <= s || a >= e) ? [[s, e]] : [[s, Math.max(s, a)], [Math.min(e, b), e]].filter(([x, y]) => y - x > P.EPS));
  }
  return out;
}

/* ---------- the report ---------- */
/* checkTimeline(tl) -> { secs, rules: [{ id, name, rule, status: 'pass'|'warn'|'fail', notes }], fails, warns, passes, ok } */
export function checkTimeline(tl){
  const shape = CHECKS.shape(tl);
  const rules = RULES.map(r => {
    let notes;
    if (r.id === 'shape') notes = shape;
    else if (shape.some(n => n.level === 'fail') && (!tl || !Array.isArray(tl.zones) || !tl.zones.length || !num(tl.secs))) notes = [];   /* nothing to go on: the shape says why */
    else { try { notes = CHECKS[r.id](tl); } catch (e) { notes = [note('fail', 'could not be checked: ' + e.message)]; } }
    const status = notes.some(n => n.level === 'fail') ? 'fail' : notes.length ? 'warn' : 'pass';
    return { id: r.id, name: r.name, rule: r.rule, status, notes };
  });
  const count = (s) => rules.filter(r => r.status === s).length;
  return { secs: tl && tl.secs, short: !!(tl && tl.short), exception: exceptionOf(tl), rules, fails: count('fail'), warns: count('warn'), passes: count('pass'), ok: count('fail') === 0 };
}

const TAG = { pass: 'PASS', warn: 'WARN', fail: 'FAIL' };
export function formatReport(name, report, { all = false, max = 8 } = {}){
  const lines = [`Pacing check: ${name} (${mmss(report.secs)} round, decision 0070${report.short ? ', short round 0079' : ''})`, ''];
  for (const r of report.rules){
    lines.push(`${TAG[r.status]}  ${r.name}: ${r.rule}`);
    const shown = all ? r.notes : r.notes.slice(0, max);
    for (const n of shown) lines.push(`        ${n.level === 'warn' ? 'warning' : 'broken'}: ${n.msg}`);
    if (shown.length < r.notes.length) lines.push(`        ... and ${r.notes.length - shown.length} more (--all lists them)`);
  }
  if (report.exception) lines.push('', `Exception (decision ${report.exception.decision}): up to ${report.exception.extraMax} new moves, ${report.exception.gap} s apart. ${report.exception.reason}`);
  lines.push('', `${report.passes} rules pass, ${report.warns} with warnings, ${report.fails} fail.${report.ok ? ' The timeline meets 0070.' : ''}`);
  return lines.join('\n');
}
/* the table of rules, as text */
export function rulesTable(){
  const w = Math.max(...RULES.map(r => r.name.length));
  return ['The pacing rules (decision 0070; numbers are constants in src/games/pacing.js: PACING)', '',
    ...RULES.map((r, i) => `${String(i + 1).padStart(2)}. ${r.name.padEnd(w)}  ${r.rule}   [${r.from}]`)].join('\n');
}
