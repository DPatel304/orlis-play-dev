/* Cubo's Create as a state machine (decisions 0060, 0242), with no DOM: what is on the screen, what each hold or remote key does, and what Cubo says.
   The screen (ui/create/cubo-create.js) reads bodies (create/gestures.js), turns them into events, calls reduce(), and draws the state and plays the effects.

     steps       start -> make -> name -> play     (Back goes the other way; from start, or from make on a game being changed, it leaves)
     make        the game is already playing, with four cards round Cubo and the Play button over him. A card opens its fan (open: 'place' | 'things' | 'game'
                 | 'speed' | 'extras' | 'mix' | 'rules' | 'boss'); a pick there changes the running game at once. Things opens on its groups, then a group's things, a page at a time;
                 Extras and Mix two are cards inside Game; with two kinds mixed, Things asks whose things first (kind).
                 Rules, inside Game too: a thing of the game (thing; asked only when there are more), then what a touch does to it; Turns into picks a piece (turning). Boss is inside Extras.
     newFlow({ creation, full, first, opens })     a new game (at start), or the game being changed (at make, with its own picks). first: the family's very first, guided (GUIDE)
                 opens: what Cubo's level has opened (levels.js openAt); what a saved game already has stays open for it
     reduce(state, event)            -> { state, fx }      (never changes the state it is given)
     itemsOf(state)                  everything that can be held now: [{ id, at, ev, ... }]. `at` is its place round Cubo (SPOTS), `ev` what holding it does
     titleFor, hintFor, lineFor      the big words, the line under them, and what Cubo says on arriving

   One gesture does everything: a hand held on a target; the remote's OK is the same on the lit one (state.ix, an index into itemsOf).
   Events (t): ok | back | key (key: left right up down) | open (id) | done | kind (id) | group (id) | more | place (id) | job (id) | mix (id) | ruled (id) | turning | rule (touch) | boss (id) | thing (id) | nudge (key, by) | flip (key) | go
               | title (ix) | full (full) | saved-failed.
   Effects (fx, in order): { say } Cubo says it | { cheer } a pick landed | { full } slots full | { msg } a short line on screen | { play: {...} } save and play | { exit } leave. */
import { choices, clean, setAllJobs, defaultPicks, titlesFor, gameJob, kindsOf, mixIn, unmix, putThing, setTouch, setBoss, bossOn, touchesOf, ruleLine, bombOn, removeThing, pieceInfo } from './recipe.js';
import { ALL_OPEN } from './levels.js';
import { FULL_LINE } from './slots.js';
import { clamp } from '../math.js';

export const STEPS = ['start', 'make', 'name', 'play'];
export const CARDS = [['place', 'Place'], ['things', 'Things'], ['game', 'Game'], ['speed', 'Speed']];
/* the places round Cubo: two columns beside him (L, R), two rows (0, 1), and over his head (T; T0 and T1 side by side). [column, row] for the remote's arrows */
export const SPOTS = { L0: [0, 0], L1: [0, 1], T0: [1, 0], T: [1.5, 0], T1: [2, 0], R0: [3, 0], R1: [3, 1] };
const SIDES = ['L0', 'L1', 'R0', 'R1'], SIDES2 = ['L0', 'R0', 'L1', 'R1'];      /* (SIDES2: a side each, for two) */
/* the family's first game (0243): Cubo asks two things, one after the other, each with only these to pick from; then Play is the one thing left to hold */
export const GUIDE = { place: ['meadow', 'beach'], things: ['apple', 'star', 'beachball'] };
export const PAGE = 4;                         /* things on a page: one at each side place */

const FALLS = { collect: 'What falls down?', dodge: 'What falls down?', keepup: 'What stays up?', stack: 'What do we stack?' };
export const LINES = {
  start: "Let's make a game! Touch me and hold.",
  make: 'Your game is already playing! Hold a card to change it.',
  place: 'Where shall we play?', game: 'What kind of game?', speed: 'How fast? How many?', extras: 'Shall we add some extras?', mix: 'What shall we mix in?',
  first: "That's your game! Hold the green button to play it!",
  name: 'Here are three names! Hold the one you like!',
  play: 'Here we go!'
};
const TITLES = { make: 'Make it yours!', first: 'That’s your game!', place: 'Where shall we play?', game: 'What kind of game?', speed: 'How fast? How many?', extras: 'Add some extras!', mix: 'What shall we mix in?', kinds: 'Which ones?', rules: 'What happens to it?', boss: 'Who is the boss?', name: 'Pick a name!' };
/* the thing whose rule is being made: the only one there is, or the one picked */
const ruledOf = (s) => { const all = s.picks.things.filter(t => touchesOf(t).length); return s.open === 'rules' ? (all.length > 1 ? all.find(t => t.id === s.thing) : all[0]) : null; };
const bossLine = (p) => `Level 1, level 2, then a giant ${pieceInfo(p.boss).label.toLowerCase()}`;
const HINTS = { make: 'Hold a card to change it, or hold Play', first: 'Hold the green button to play it', place: 'Hold one to go there', game: 'Hold one to try it', extras: 'Hold one to change it', mix: 'Two kinds of game at once', boss: 'Two levels, then a giant one', kinds: 'Hold one to pick its things', name: 'Hold one to play it' };
/* the kind whose things are being picked; with two in the game, it is asked first */
const kindOf = (s) => s.kind || gameJob(s.picks);
const asksKind = (s) => s.open === 'things' && !s.kind && kindsOf(s.picks).length > 1;
const at = (s) => s.step !== 'make' ? s.step : asksKind(s) ? 'kinds' : s.open || (s.first ? 'first' : 'make');
export const titleFor = (s) => s.open === 'rules' && !ruledOf(s) ? 'When I touch the…' : s.turning ? 'What does it turn into?' : at(s) === 'things' ? FALLS[kindOf(s)] : TITLES[at(s)] || '';
export const hintFor = (s) => {
  if (s.first && s.open) return 'Hold your hand on one';
  if (s.open === 'rules') return ruledOf(s) ? ruleLine(ruledOf(s)) : 'Hold one to give it a rule';
  if (s.open === 'boss' && s.picks.boss) return bossLine(s.picks);
  if (at(s) === 'things') return s.group ? 'Hold one to add it, or to take it out' : 'Hold one to look inside';
  if (at(s) === 'extras' && s.picks.size !== defaultPicks().size) return choices.rules.size.labels[s.picks.size];
  if (at(s) === 'speed') return ['speed', 'many'].map(k => choices.rules[k].labels[s.picks[k]]).join(', ');
  return HINTS[at(s)] || '';
};
export const lineFor = (s) => ['things', 'rules', 'boss'].includes(s.open) ? titleFor(s) : LINES[at(s)] || '';

const DONE = { id: 'done', label: 'Done', ev: { t: 'done' } };
const groupOf = (id) => choices.what.find(g => g.id === id);
/* what the family's level has opened (0243), with whatever the game being changed came with */
const placesOf = (s) => choices.where.filter(w => s.opens.places.includes(w.id) || w.id === s.kept.where);
const jobsOf = (s) => choices.jobs.filter(j => s.opens.jobs.includes(j.id) || j.id === s.kept.job);
const piecesOf = (s) => groupOf(s.group).pieces.filter((x, i) => (i < s.opens.each || s.kept.things.includes(x.id)) && !(s.turning && x.id === ruledOf(s).id));      /* (a thing does not turn into itself) */
const extrasOf = (s) => s.opens.extras || s.kept.extras;
const mixOf = (s) => s.opens.mix || s.kept.mix;
const rulesOf = (s) => (s.opens.rules || s.kept.rules) && s.picks.things.some(t => touchesOf(t).length);
const bossOf = (s) => (s.opens.boss || s.kept.boss) && bossOn(s.picks);
const INSIDE = { extras: extrasOf, mix: mixOf, rules: rulesOf, boss: bossOf };      /* the cards inside Game's fan, and Extras' (boss) */
const pagesOf = (s) => Math.ceil(piecesOf(s).length / PAGE);
/* the groups, or a page of the one that is open; has: the pieces that are lit, ev: what holding one does */
const pieceCards = (s, has, ev) => !groupOf(s.group)
  ? choices.what.map((c, i) => ({ id: c.id, label: c.label, at: ['L0', 'L1', 'R0', 'R1', 'T0'][i], piece: (c.pieces.find(x => has.includes(x.id)) || c.pieces[0]).id, ev: { t: 'group', id: c.id } })).concat({ ...DONE, at: 'T1' })
  : piecesOf(s).slice(s.page * PAGE, (s.page + 1) * PAGE).map((x, i) => ({ id: x.id, label: x.label, at: SIDES[i], piece: x.id, on: has.includes(x.id), ev: ev(x.id) }))
    .concat(pagesOf(s) > 1 ? { id: 'more', label: 'More', at: 'T0', ev: { t: 'more' } } : [], { ...DONE, at: pagesOf(s) > 1 ? 'T1' : 'T' });
/* what can be held now, in order */
export function itemsOf(s){
  const p = s.picks, has = p.things.filter(t => t.job === kindOf(s)).map(t => t.id), kinds = kindsOf(p);
  if (s.step === 'name') return s.names.map((label, ix) => ({ id: `title-${ix}`, label, at: ['L0', 'T', 'R0'][ix], ev: { t: 'title', ix } }));
  if (s.step !== 'make') return [];
  const play = { id: 'play', label: 'Play', at: 'T', ev: { t: 'go' } };
  if (s.first) return !s.open ? [play] : GUIDE[s.open].map((id, i, all) => ({ id, at: all.length < 3 ? ['L0', 'R0'][i] : ['L0', 'T', 'R0'][i],
    ...(s.open === 'place' ? { label: choices.where.find(w => w.id === id).label, ev: { t: 'place', id } } : { label: pieceInfo(id).label, piece: id, ev: { t: 'thing', id } }) }));
  switch (s.open){
    case 'place': return placesOf(s).map((w, i, all) => ({ id: w.id, label: w.label, at: (all.length < 5 ? ['L0', 'R0', 'L1', 'R1'] : ['L0', 'L1', 'T0', 'T1', 'R0', 'R1'])[i], on: w.id === p.where, ev: { t: 'place', id: w.id } }));
    case 'game': return jobsOf(s).map((j, i, all) => ({ id: j.id, label: j.label, at: (all.length < 3 ? ['L0', 'R0'] : rulesOf(s) ? ['L0', 'T0', 'T1'] : ['L0', 'T', 'R0'])[i], on: kinds.includes(j.id), ev: { t: 'job', id: j.id } }))
      .concat(mixOf(s) ? { id: 'mix', label: 'Mix two', pic: 'mix', at: 'L1', on: kinds.length > 1, ev: { t: 'open', id: 'mix' } } : [])
      .concat(rulesOf(s) ? { id: 'rules', label: 'Rules', pic: 'turn', at: 'R0', on: p.things.some(t => t.touch), ev: { t: 'open', id: 'rules' } } : [])
      .concat(extrasOf(s) ? { id: 'extras', label: 'Extras', pic: 'bomb', at: 'R1', ev: { t: 'open', id: 'extras' } } : []);
    case 'mix': return choices.jobs.filter(j => j.id !== kinds[0]).map((j, i) => ({ id: j.id, label: j.label, at: SIDES2[i], on: kinds.includes(j.id), ev: { t: 'mix', id: j.id } })).concat({ ...DONE, at: 'T' });
    case 'speed': return [['speed', 1, 'Faster', 'rocket', 'L0'], ['speed', -1, 'Slower', 'snail', 'L1'], ['many', 1, 'More', 'lots', 'R0'], ['many', -1, 'Fewer', 'few', 'R1']]
      .map(([key, by, label, pic, spot]) => ({ id: `${key}${by}`, label, pic, at: spot, again: true, ev: { t: 'nudge', key, by } })).concat({ ...DONE, at: 'T' });
    case 'extras': return [
      ...(bombOn(p) ? [{ id: 'bomb', label: 'A bomb', pic: 'bomb', at: 'L0', on: p.bomb, ev: { t: 'flip', key: 'bomb' } }] : []),
      { id: 'versus', label: 'Who wins?', pic: 'versus', at: 'R0', on: p.mode === 'versus', ev: { t: 'flip', key: 'mode' } },
      ...[[1, 'Bigger', 'big', 'L1'], [-1, 'Smaller', 'few', 'R1']].map(([by, label, pic, spot]) => ({ id: `size${by}`, label, pic, at: spot, again: true, ev: { t: 'nudge', key: 'size', by } })),
      ...(bossOf(s) ? [{ id: 'boss', label: 'Boss', at: 'T0', on: !!p.boss, ...(p.boss ? { piece: p.boss } : { pic: 'boss' }), ev: { t: 'open', id: 'boss' } }] : []), { ...DONE, at: bossOf(s) ? 'T1' : 'T' }];
    case 'boss': return pieceCards(s, [p.boss], (id) => ({ t: 'boss', id }));
    case 'things': {
      if (asksKind(s)) return kinds.map((id, i) => ({ id, label: choices.jobs.find(j => j.id === id)?.label || 'Dodge', at: SIDES2[i], ev: { t: 'kind', id } })).concat({ ...DONE, at: 'T' });
      return pieceCards(s, has, (id) => ({ t: 'thing', id }));
    }
    case 'rules': {
      const t = ruledOf(s), all = p.things.filter(x => touchesOf(x).length);
      if (!t) return all.map((x, i) => ({ id: x.id, label: pieceInfo(x.id).label, piece: x.id, at: [...SIDES2, 'T0'][i], on: !!x.touch, ev: { t: 'ruled', id: x.id } })).concat({ ...DONE, at: all.length > 4 ? 'T1' : 'T' });
      if (s.turning) return pieceCards(s, [t.touch], (id) => ({ t: 'rule', touch: id }));
      const turned = !!pieceInfo(t.touch);
      return [{ id: 'turn', label: 'Turns into', at: 'L0', on: turned, ...(turned ? { piece: t.touch } : { pic: 'turn' }), ev: { t: 'turning' } },
        ...touchesOf(t).map((touch, i) => ({ id: touch, label: { grow: 'Gets big', split: 'Splits' }[touch], pic: touch, at: ['R0', 'L1'][i], on: t.touch === touch, ev: { t: 'rule', touch } })), { ...DONE, at: 'T' }];
    }
  }
  return CARDS.map(([id, label], i) => ({ id, label, at: SIDES[i], card: true, ev: { t: 'open', id } })).concat(play);
}
/* the one thing the remote's OK would act on */
export const focusOf = (s) => itemsOf(s)[s.ix] || null;

/* no fan open, and nothing picked on the way into one */
const SHUT = { open: null, kind: null, thing: null, turning: false, group: null, page: 0 };
/* a new flow. creation: a saved game to change (its picks stay; it opens on them, playing). full: the family's slots are all used. */
export function newFlow({ creation = null, full = false, first = false, opens = ALL_OPEN } = {}){
  const step = creation ? 'make' : 'start', c = creation ? clean(creation.picks) : null;
  return {
    opens, kept: c ? { where: c.where, job: gameJob(c), things: c.things.flatMap(t => [t.id, t.touch]).concat(c.boss), mix: kindsOf(c).length > 1, rules: c.things.some(t => t.touch), boss: !!c.boss, extras: !!c.boss || c.bomb || c.mode === 'versus' || c.size !== defaultPicks().size } : { things: [] },
    step, full: !!full && !creation, first: !!first && !creation, picks: c ? clean({ ...c, name: undefined }) : defaultPicks(), editing: creation ? creation.id : null,
    loan: creation ? [] : defaultPicks().things.map(t => t.id),      /* the things the game put in by itself: the first one picked of their kind takes their place */
    ...SHUT, ix: 0, names: [], startName: creation ? (creation.name || creation.picks.name || null) : null,
    say: LINES[step]
  };
}

export function reduce(state, ev){
  const fx = [];
  let s = state;
  const done = () => ({ state: s, fx });
  /* to a step or a fan, with its line said; the remote lights `ix` there */
  const go = (to, ix = 0) => { s = { ...s, ...SHUT, ...to, ix }; s.say = lineFor(s); if (s.say) fx.push({ say: s.say }); };
  /* out of a fan: the card it came from is lit, and Cubo does not say it all again */
  const close = () => { s = { ...s, ix: Math.max(0, CARDS.findIndex(c => c[0] === (INSIDE[s.open] ? 'game' : s.open))), ...SHUT }; };
  const pick = (picks) => { s = { ...s, picks }; fx.push({ cheer: true }); };
  const making = s.step === 'make', fan = making && s.open;

  switch (ev.t){
    case 'ok':
      if (s.step === 'start'){ if (s.full) fx.push({ full: true }, { say: FULL_LINE }); else go({ step: 'make', open: s.first ? 'place' : null }); break; }
      return focusOf(s) ? reduce(s, focusOf(s).ev) : done();
    case 'back':
      if (s.step === 'start' || (making && !s.open && s.editing)) fx.push({ exit: true });
      else if (making && s.first) go(s.open === 'place' ? { step: 'start' } : { open: s.open ? 'place' : 'things' });
      else if (making && !s.open) go({ step: 'start' });
      else if (fan && s.group) s = { ...s, ix: choices.what.findIndex(g => g.id === s.group), group: null, page: 0 };
      else if (s.turning) s = { ...s, turning: false, ix: 0 };
      else if (s.thing) go({ open: 'rules' }, Math.max(0, itemsOf({ ...s, thing: null }).findIndex(i => i.id === s.thing)));
      else if (s.kind){ s = { ...s, kind: null }; s.ix = Math.max(0, itemsOf(s).findIndex(i => i.id === state.kind)); }
      else if (INSIDE[s.open]){ s = { ...s, open: s.open === 'boss' ? 'extras' : 'game' }; s.ix = itemsOf(s).findIndex(i => i.id === state.open); }
      else if (fan) close();
      else if (s.step === 'name') { go({ step: 'make' }); s = { ...s, ix: itemsOf(s).findIndex(i => i.id === 'play') }; }
      break;
    case 'open': if (making && (CARDS.some(c => c[0] === ev.id) || INSIDE[ev.id]?.(s))){ go({ open: ev.id }); s = { ...s, ix: Math.max(0, itemsOf(s).findIndex(i => i.on)) }; } break;
    case 'done': if (fan) close(); break;
    case 'kind': if (asksKind(s) && kindsOf(s.picks).includes(ev.id)) go({ open: 'things', kind: ev.id }); break;
    case 'group': if (((s.open === 'things' && !asksKind(s)) || s.turning || s.open === 'boss') && groupOf(ev.id)) s = { ...s, group: ev.id, page: 0, ix: 0 }; break;
    case 'more': if (s.group){
      s = { ...s, page: (s.page + 1) % pagesOf(s) };
      s = { ...s, ix: itemsOf(s).findIndex(i => i.id === 'more') };      /* (the last page may be a short one: More stays lit) */
    } break;
    case 'place': if (making && placesOf(s).some(w => w.id === ev.id)){ pick(clean({ ...s.picks, where: ev.id })); if (s.first) go({ open: 'things' }); else close(); } break;
    case 'job': if (making && jobsOf(s).some(j => j.id === ev.id)){ pick(setAllJobs(s.picks, ev.id)); close(); } break;
    case 'ruled': if (s.open === 'rules' && s.picks.things.some(t => t.id === ev.id && touchesOf(t).length)) go({ open: 'rules', thing: ev.id }); break;
    case 'turning': if (ruledOf(s)) s = { ...s, turning: true, ix: 0 }; break;
    case 'rule': {                             /* what a touch does; held again, it goes. Cubo says the whole rule */
      const t = ruledOf(s);
      if (!t || (pieceInfo(ev.touch) && ev.touch === t.id)) break;
      pick(setTouch(s.picks, t.id, ev.touch));
      s = { ...s, turning: false, group: null, page: 0, ix: s.turning ? 0 : s.ix };
      if (ruledOf(s).touch) fx.push({ say: ruleLine(ruledOf(s)) + '!' });
      break;
    }
    case 'boss':                               /* the giant at the end; held again, it goes */
      if (s.open !== 'boss' || !pieceInfo(ev.id)) break;
      pick(setBoss(s.picks, ev.id));
      s = { ...s, ...SHUT, open: 'extras' }; s.ix = itemsOf(s).findIndex(i => i.id === 'boss');
      if (s.picks.boss) fx.push({ say: bossLine(s.picks) + '!' });
      break;
    case 'mix': {                              /* a second kind in, in place of the second there was, or out again */
      const kinds = kindsOf(s.picks);
      if (!making || !mixOf(s) || ev.id === kinds[0] || !choices.jobs.some(j => j.id === ev.id)) break;
      if (kinds.includes(ev.id)) pick(unmix(s.picks));
      else { const { id, picks } = mixIn(s.picks, ev.id); pick(picks); s = { ...s, loan: [...s.loan, id] }; }
      close();
      break;
    }
    case 'thing': {
      if (!making || !pieceInfo(ev.id)) break;
      const p = s.picks, job = kindOf(s), ofJob = (j) => p.things.filter(t => t.job === j), loaned = ofJob(job).map(t => t.id).filter(id => s.loan.includes(id));
      const had = p.things.find(t => t.id === ev.id), out = had && had.job === job && !loaned.includes(ev.id);
      if (had && ofJob(had.job).length < 2 && (out || had.job !== job)){ fx.push({ msg: out ? 'A game needs one thing!' : 'That one is in your game already!' }); break; }
      pick(out ? removeThing(p, ev.id) : putThing(p, ev.id, job, loaned));
      s = { ...s, loan: s.first ? [ev.id] : s.loan.filter(id => id !== ev.id && !loaned.includes(id)) };      /* (the first game has the one thing: picked again, it is another one instead) */
      if (s.first) go({});
      break;
    }
    case 'nudge': {
      if (!making || !['speed', 'many', 'size'].includes(ev.key)) break;
      const v = clamp(s.picks[ev.key] + ev.by, 0, choices.rules[ev.key].steps - 1);
      if (v !== s.picks[ev.key]) pick(clean({ ...s.picks, [ev.key]: v }));
      break;
    }
    case 'flip':                               /* a bomb in or out; together or who wins */
      if (making) pick(clean({ ...s.picks, ...(ev.key === 'bomb' ? { bomb: !s.picks.bomb } : { mode: s.picks.mode === 'versus' ? 'together' : 'versus' }) }));
      break;
    case 'go': if (making) go({ step: 'name', names: titlesFor(s.picks, s.startName) }); break;
    case 'title': {                            /* one of the three names: keep it, and play */
      const name = s.names[ev.ix];
      if (s.step !== 'name' || !name) break;
      const picks = clean({ ...s.picks, name });
      go({ step: 'play', picks }); fx.push({ cheer: true }, { play: { id: s.editing, name, picks } });
      break;
    }
    case 'saved-failed': if (s.step === 'play') go({ step: 'name' }); break;
    case 'key': s = { ...s, ix: nextIx(itemsOf(s), s.ix, ev.key) }; break;
    case 'full': s = { ...s, full: !!ev.full && !s.editing }; break;      /* (the family's slots filled or freed while the start screen waits) */
  }
  return done();
}

/* the remote's arrows: the nearest thing that way (a little off to the side counts against it); none: it stays */
const WAY = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
export function nextIx(items, ix, key){
  const [dx, dy] = WAY[key] || [0, 0], from = items[ix] && SPOTS[items[ix].at];
  if (!from) return ix;
  let best = ix, least = Infinity;
  items.forEach((it, i) => {
    const x = SPOTS[it.at][0] - from[0], y = SPOTS[it.at][1] - from[1], along = x * dx + y * dy, off = Math.abs(x * dy) + Math.abs(y * dx), d = along + off * 3;
    if (along > 0 && d < least){ least = d; best = i; }
  });
  return best;
}
