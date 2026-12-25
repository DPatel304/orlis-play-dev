/* The picture-built games (decisions 0056, 0059): Create's Phase 1 menus as data, and the pure logic that turns a kid's picks into a game
   in the Orlis.play vocabulary - no AI, no free text, no DOM.

   A game is up to five THINGS (one kind of game, or two mixed: 0253), each with a JOB (Collect, Dodge, Keep up, Stack), in a place (a world), and a few
   rules (speed, how many, size, together or who wins, a golden one, a bomb). Every made game is a 90 s round (ROUND_SECS, decision 0115).

     choices                 the menus the screens show (jobs, what, where, rules)
     defaultPicks()          a first pick, so a game runs from the first second
     clean(picks)            any picks (even half empty, or from before 0059: one thing with a `how`) -> whole, valid picks
     addThing / removeThing / setJob / toggleThing   changing the things (each gives new picks)
     build(picks)            -> a game description for Orlis.play (always passes games/play/validate.js)
     suggestNames(picks)     -> 3 titles of 3 to 5 words, from the things, their jobs, the place and the word bank (words.js)
     sentence(picks)         -> the one line under the preview
     voice(picks, phrase)    -> { picks, changed: ['Faster'] } or { picks, changed: [], unknown: true }; a fixed phrase map
     VOICE_PHRASES           what voice() knows, for the screen to show

   picks = { things: [{ id: 'apple', job: 'collect', touch? }, ...1 to 5], where, speed 0..6, many 0..6, size 0..4, minutes (kept from before 0115, no longer used), mode, golden, bomb, boss?, name? }
   Before 0059 a game was { how, what, ... }: clean() turns that into one thing with the matching job (and its 5-stop speed and how many onto the 7 stops), so old creations still open and play.
   touch (0257): what a touch does to a thing, besides scoring: 'grow', 'split', or the piece it turns into ('bunny'). None: the job's own way.
   boss (0258): the piece whose giant comes at the end, after level 1 and level 2. None: the usual round.
   There is no move to pick: how you play is the job's (moveOf). */
import { LIMITS } from '../games/play/vocabulary.js';
import { SCENES } from '../games/assets/scenes.js';
import { badWords } from '../../kit/creator/words.js';
import { MOODS, TASTY, PLACES, DOING, EVENTS, OPENERS } from './words.js';
import { clamp } from '../math.js';

const lim = (key, v) => clamp(v, LIMITS[key][0], LIMITS[key][1]);
const round3 = (v) => Math.round(v * 1000) / 1000;

export const MAX_THINGS = 5;
/* the longest a game's name can be (3 to 5 words) */
export const NAME_MAX = 40;

/* ---------- the menus ---------- */
/* the four jobs a thing can have. `word`: in a name; `done`: what the results card says of it */
const JOBS = [
  { id: 'collect', label: 'Collect', line: 'Touch it to score', word: 'Catch', icon: 'collect', done: 'caught' },
  { id: 'dodge', label: 'Dodge', line: 'Keep away from it', word: 'Dodge', icon: 'dodge', done: 'dodged' },
  { id: 'keepup', label: 'Keep up', line: "Don't let it drop", word: 'Keep-Up', icon: 'keepup', done: 'bounces' },
  { id: 'stack', label: 'Stack', line: 'Build a tower', word: 'Stack', icon: 'stack', done: 'stacked' }
];
const job = (id) => JOBS.find(j => j.id === id);
/* the old recipes (before 0059) and the job each one is now */
const OLD_HOW = { catch: 'collect', pop: 'collect', collect: 'collect', dodge: 'dodge', keepup: 'keepup' };

/* [id, singular, plural]: pieces that look right falling, floating or bouncing; all from the library, all kid-friendly */
const P = (id, one, many) => ({ id, label: one || id[0].toUpperCase() + id.slice(1), plural: many || (one || id).toLowerCase() + 's' });
const WHAT = [
  { id: 'food', label: 'Food', pieces: [P('apple'), P('pear'), P('strawberry', 'Strawberry', 'strawberries'), P('banana'), P('orange'), P('cherry', 'Cherry', 'cherries'), P('cupcake'), P('cookie'), P('lollipop'), P('icecream', 'Ice cream', 'ice creams')] },
  { id: 'animals', label: 'Animals', pieces: [P('bee'), P('butterfly', 'Butterfly', 'butterflies'), P('bird'), P('ladybug'), P('fish', 'Fish', 'fish'), P('frog'), P('duck'), P('bunny', 'Bunny', 'bunnies')] },
  { id: 'sky', label: 'Sky', pieces: [P('star'), P('glowstar', 'Glow star', 'glow stars'), P('moon'), P('sun'), P('cloud'), P('snowflake'), P('raindrop'), P('feather'), P('kite')] },
  { id: 'toys', label: 'Toys', pieces: [P('balloon'), P('beachball', 'Beach ball', 'beach balls'), P('soccerball', 'Soccer ball', 'soccer balls'), P('basketball', 'Basketball'), P('volleyball', 'Volleyball'), P('teddy', 'Teddy', 'teddies'), P('block'), P('dice', 'Dice', 'dice'), P('gift'), P('heart')] },
  { id: 'nature', label: 'Nature', pieces: [P('mapleleaf', 'Maple leaf', 'maple leaves'), P('leaf', 'Leaf', 'leaves'), P('flower'), P('sunflower'), P('tulip'), P('mushroom'), P('shell'), P('egg'), P('seedling')] }
];
const PIECES = WHAT.flatMap(c => c.pieces.map(p => ({ ...p, category: c.id })));
const piece = (id) => PIECES.find(p => p.id === id);
/* the ones that look right floating in from below rather than falling (a Collect thing) */
const FLOATERS = new Set(['balloon', 'butterfly', 'bee', 'bumblebee', 'bird', 'kite', 'feather', 'ladybug', 'cloud']);

const WORLD_WORDS = {   /* the sentence's name for the place */
  meadow: 'sunny meadow', sunset: 'evening sky', autumn: 'autumn afternoon', night: 'starry night', snow: 'snowy hills', beach: 'sunny beach'
};
const WHERE = ['meadow', 'night', 'beach', 'snow', 'sunset', 'autumn'].map(id => ({ id, label: SCENES[id].name, palette: !SCENES[id].legacy }));

/* how you play is the job's: the move card the game shows, and how the sentence says it (Collect: reach and touch; Dodge: lean away; Keep up: bat it up; Stack: touch it to send it to the tower) */
const JOB_MOVE = { collect: ['reach', 'reaching up'], dodge: ['lean', 'leaning away'], keepup: ['reach', 'batting it up'], stack: ['reach', 'reaching up'] };

/* the rules' stops: speed and how many are 7 (0 to 6, the middle one the usual), size 5 */
const STOPS = { speed: 7, many: 7, size: 5 };
export const choices = {
  jobs: JOBS.filter(j => j.id !== 'dodge').map(({ id, label, line, icon }) => ({ id, label, line, icon })),      /* (no new Dodge games, 0241; the ones already made still play) */
  maxThings: MAX_THINGS,
  what: WHAT.map(c => ({ id: c.id, label: c.label, pieces: c.pieces.map(p => ({ ...p })) })),
  where: WHERE,
  /* the rules: speed and how many are 7 steps, size 5 (the round is always ROUND_SECS: no length to pick, 0115) */
  rules: {
    speed: { steps: STOPS.speed, labels: ['Snail', 'Very slow', 'Slow', 'Medium', 'Quick', 'Fast', 'Rocket'], icons: ['snail', 'rocket'] },
    many: { steps: STOPS.many, labels: ['One', 'A couple', 'A few', 'Some', 'Lots', 'Loads', 'A storm'], icons: ['few', 'lots'] },
    size: { steps: STOPS.size, labels: ['Tiny', 'Small', 'Medium', 'Big', 'Huge'], voiceOnly: true },
    mode: [{ id: 'together', label: 'Together', icon: 'together' }, { id: 'versus', label: 'Who wins?', icon: 'versus' }],
    specials: [{ id: 'golden', label: 'Golden one', line: 'worth 5', icon: 'golden' }, { id: 'bomb', label: 'A bomb', line: 'to avoid', icon: 'bomb' }]
  }
};
/* a piece's words ({ id, label, plural, category }), or null */
export const pieceInfo = (id) => { const p = piece(id); return p ? { ...p } : null; };

/* ---------- picks ---------- */
/* every made game is a 90 s round, like every Orlis game (decision 0115) */
export const ROUND_SECS = 90, WARM_SECS = 15;        /* (WARM_SECS: engine.js SHAPE.warm of the round: only the main thing comes before it) */
export const defaultPicks = () => ({ things: [{ id: 'apple', job: 'collect' }], where: 'meadow', speed: 3, many: 3, size: 2, minutes: 1, mode: 'together', golden: true, bomb: false });
const step = (v, d, key) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? clamp(n, 0, STOPS[key] - 1) : d; };
/* (a game from before 0059 had 5 stops of speed and how many; they land on the same places on the 7) */
const fromOld = (v) => Number.isFinite(Number(v)) ? Math.round(clamp(Number(v), 0, 4) * 6 / 4) : v;
/* the things of any picks: from a list, or from before 0059 (one `what` with a `how`); never empty, never more than five, each piece once */
/* pieces taken out of the picker, and what an old saved game's pick becomes (owner, 2026-11-25: Bumblebee drawn the same as Bee) */
const RETIRED = { bumblebee: 'bee' };
/* what a touch can do to a thing: a ball is kept up, so it does not split; a thing to dodge has no rule */
const TOUCH = { collect: ['grow', 'split'], stack: ['grow', 'split'], keepup: ['grow'] };
export const touchesOf = (t) => TOUCH[t.job] || [];
const canTouch = (t, touch) => touchesOf(t).includes(touch) || (!!TOUCH[t.job] && typeof touch === 'string' && !!piece(touch) && touch !== t.id);
function thingsOf(p){
  let list = [];
  if (Array.isArray(p.things)) list = p.things;
  else if (p.what !== undefined || p.how !== undefined) list = [{ id: p.what, job: OLD_HOW[p.how] || 'collect' }];
  const out = [];
  for (const t of list){
    const raw = t && typeof t === 'object' ? t.id : t, id = RETIRED[raw] || raw;
    if (!piece(id) || out.some(o => o.id === id) || out.length >= MAX_THINGS) continue;
    const own = { id, job: t && job(t.job) ? t.job : 'collect' };
    out.push(canTouch(own, t && t.touch) ? { ...own, touch: t.touch } : own);
  }
  return out.length ? out : defaultPicks().things;
}
/* any picks (even half empty or wrong) -> whole, valid picks */
export function clean(p = {}){
  p = p && typeof p === 'object' ? p : {};
  const d = defaultPicks(), old = !Array.isArray(p.things);
  return {
    things: thingsOf(p), where: WHERE.some(w => w.id === p.where) ? p.where : d.where,
    speed: step(old ? fromOld(p.speed) : p.speed, d.speed, 'speed'), many: step(old ? fromOld(p.many) : p.many, d.many, 'many'), size: step(p.size, d.size, 'size'),
    minutes: [1, 2, 3].includes(p.minutes) ? p.minutes : d.minutes, mode: p.mode === 'versus' ? 'versus' : 'together', golden: p.golden === undefined ? d.golden : !!p.golden, bomb: p.bomb === undefined ? d.bomb : !!p.bomb,
    ...(typeof p.boss === 'string' && piece(p.boss) ? { boss: p.boss } : {}),
    ...(typeof p.name === 'string' && p.name.trim() ? { name: p.name.trim().replace(/\s+/g, ' ').slice(0, NAME_MAX) } : {})
  };
}
/* changing the things */
export const hasThing = (picks, id) => clean(picks).things.some(t => t.id === id);
export function addThing(picks, id, jobId){
  const p = clean(picks);
  jobId = job(jobId) ? jobId : p.things[0].job;
  if (!piece(id) || p.things.some(t => t.id === id) || p.things.length >= MAX_THINGS) return p;
  return clean({ ...p, things: [...p.things, { id, job: jobId }] });
}
/* (the last one stays: a game needs a thing) */
export function removeThing(picks, id){
  const p = clean(picks);
  return p.things.length > 1 ? clean({ ...p, things: p.things.filter(t => t.id !== id) }) : p;
}
export const toggleThing = (picks, id) => hasThing(picks, id) ? removeThing(picks, id) : addThing(picks, id);
/* the job of the game (the first thing's), and one job for every thing: what the builder asks for */
export const gameJob = (picks) => clean(picks).things[0].job;
export const setAllJobs = (picks, jobId) => { const p = clean(picks); return job(jobId) ? clean({ ...p, things: p.things.map(t => ({ ...t, job: jobId })) }) : p; };
/* the kinds of game in it, the main one first; mixIn: a second kind joins, with a thing of its own (its thing's id comes back too), or takes the place of the second one there was */
export const kindsOf = (picks) => [...new Set(clean(picks).things.map(t => t.job))];
const STARTERS = { collect: ['star', 'apple'], keepup: ['beachball', 'balloon'], stack: ['block', 'gift'] };
export function mixIn(picks, jobId){
  const p = unmix(picks), id = STARTERS[jobId].find(x => !hasThing(p, x));
  return { id, picks: putThing(p, id, jobId) };
}
/* only the main kind is left */
export const unmix = (picks) => { const p = clean(picks); return clean({ ...p, things: p.things.filter(t => t.job === p.things[0].job) }); };
/* a thing put in with a job (taking the place of the ones in `instead`). With five in, the oldest that is not the last of its kind makes room; the main kind stays first */
export function putThing(picks, id, jobId, instead = []){
  const p = clean(picks), main = p.things[0].job, rest = p.things.filter(t => t.id !== id && !instead.includes(t.id));
  if (rest.length >= MAX_THINGS) rest.splice(rest.findIndex(t => rest.filter(o => o.job === t.job).length > 1), 1);
  const things = [...rest, { id, job: jobId }];
  return clean({ ...p, things: [...things.filter(t => t.job === main), ...things.filter(t => t.job !== main)] });
}
/* a thing's rule: put in, or taken out again if it is the one it has */
export function setTouch(picks, id, touch){
  const p = clean(picks);
  return clean({ ...p, things: p.things.map(t => t.id === id ? { ...t, touch: t.touch === touch ? undefined : touch } : t) });
}
/* the boss: picked, or taken out again if it is the one there is. (A game of only things to dodge has no points, so no boss) */
export const setBoss = (picks, id) => clean({ ...picks, boss: clean(picks).boss === id ? undefined : id });
export const bossOn = (picks) => jobsOf(clean(picks)).some(j => j !== 'dodge');
/* a thing's rule in words: "When I touch the star, it turns into a bunny" (it ends in "it…" with no rule yet) */
const an = (w) => (/^[aeiou]/.test(w) ? 'an ' : 'a ') + w;
export const ruleLine = (t, I = 'I') => `When ${I} touch the ${piece(t.id).label.toLowerCase()}, it${!t.touch ? '…' : { grow: ' gets big', split: ' splits in two' }[t.touch] || ` turns into ${an(piece(t.touch).label.toLowerCase())}`}`;
/* the move card the game shows (the job's), and how to say it */
export const moveOf = (picks) => JOB_MOVE[gameJob(picks)][0];
export const setJob = (picks, id, jobId) => { const p = clean(picks); return job(jobId) ? clean({ ...p, things: p.things.map(t => t.id === id ? { ...t, job: jobId } : t) }) : p; };

/* the rules that only make sense with some jobs: a golden one is a Collect thing worth 5; a bomb is something to avoid, so it needs things
   that move about (not only a ball to keep up) */
const jobsOf = (p) => p.things.map(t => t.job);
export const goldenOn = (picks) => jobsOf(clean(picks)).includes('collect');
export const bombOn = (picks) => jobsOf(clean(picks)).some(j => j !== 'keepup');

/* ---------- names and the sentence ---------- */
const title = (s) => s.replace(/\b[a-z]/g, c => c.toUpperCase());
const wordCount = (s) => s.trim().split(/\s+/).filter(Boolean).length;
const hash = (s) => { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };

/* {O} an opener, {A} a describing word, {T} the first thing, {Tp} its plural, {U} the second thing, {J} its job's word, {E} an event, {P} the place (words.js) */
const NAMES = {
  collect: ['{O} {A} {T} {J}', '{A} {T} {J}', 'Catch That {A} {T}', 'The {A} {T} {J}'],
  dodge: ['{O} {A} {T} {J}', '{A} {T} {J}', 'Dodge The {A} {Tp}', 'Tiptoe Past The {Tp}'],
  keepup: ['{O} {A} {T} {J}', '{A} {T} {J}', 'Keep That {A} {T} Up', 'The {A} {T} {J}'],
  stack: ['{O} {A} {T} {J}', '{A} {T} {J}', 'Stack That {A} {T}', 'The {A} {T} {J}']
};
const MIX = ['{A} {T} And {U} {E}', 'The {T} And {U} {E}', '{O} {T} {U} {E}', 'The {A} {T} {U} {E}'];
const ALONE = ['The {A} {T} {E}', '{O} {A} {T} {E}', '{A} {Tp} On Parade', 'Here Come The {Tp}'];
const PLACE = ['{P} {T} {J}', '{O} {P} {T} {J}', 'The {P} {T} {E}', '{P} {Tp} At Play'];

/* a name that can be shown: 3 to 5 words, no longer than NAME_MAX, nothing left unfilled, and no word that is not for children (the creator kit's list) */
export function isGoodName(s){ const w = wordCount(s); return w >= 3 && w <= 5 && s.length <= NAME_MAX && !/[{}]/.test(s) && !badWords(s).length; }

/* three names of 3 to 5 words, the same for the same picks: one by the first thing's job, one mixing the things (or a general one), one by the place;
   each has its describing word from another mood */
export function suggestNames(picks){
  const p = clean({ ...picks, name: undefined }), first = p.things[0], second = p.things[1], it = piece(first.id), jb = job(first.job), seed = JSON.stringify(p);
  const from = (list, salt) => list[(hash(salt + seed) >>> 9) % list.length];
  const moods = [...Object.values(MOODS), ...(it.category === 'food' ? [TASTY] : [])], mood0 = hash(seed) % moods.length;
  const out = [];
  [NAMES[first.job], second ? MIX : ALONE, PLACE].forEach((tpls, k) => {
    for (let i = 0; i < 40; i++){
      const salt = `${k}:${i}:`, words = {
        O: from(OPENERS, salt + 'O'), A: from(moods[(mood0 + k) % moods.length], salt + 'A'), J: from(DOING[first.job], salt + 'J'), E: from(EVENTS, salt + 'E'), P: from(PLACES[p.where], salt + 'P'),
        T: title(it.label), Tp: title(it.plural), U: second ? title(piece(second.id).label) : ''
      };
      const name = from(tpls, salt).replace(/{(\w+)}/g, (_, w) => words[w]);
      if (isGoodName(name) && !out.includes(name)) return void out.push(name);
    }
    out.push(`${title(it.label)} ${jb.word} ${['Party', 'Show', 'Time'][k]}`);      /* (every try was too long: a plain name) */
  });
  return out;
}
/* every word a title Orlis offers can have; bankTitle(s): is it made only of them (a title typed before there was a word bank is not) */
const TITLE_WORDS = new Set([MOODS, PLACES, DOING, NAMES].flatMap(o => Object.values(o)).concat(TASTY, EVENTS, OPENERS, MIX, ALONE, PLACE, PIECES.flatMap(p => [title(p.label), title(p.plural)]), JOBS.map(j => j.word), 'Party Show Time')
  .flat().flatMap(s => s.replace(/{\w+}/g, ' ').split(/\s+/)));
export const bankTitle = (s) => String(s).split(' ').every(w => w && TITLE_WORDS.has(w));
/* the three titles a family picks from: a game being changed keeps its own as the first */
export const titlesFor = (picks, own = null) => [...new Set([...(own && isGoodName(own) ? [own] : []), ...suggestNames(picks)])].slice(0, 3);

const listOf = (a) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
export function sentence(picks){
  const p = clean(picks), world = WORLD_WORDS[p.where], by = JOB_MOVE[p.things[0].job][1];
  const of = (j) => p.things.filter(t => t.job === j).map(t => piece(t.id));
  const parts = [];
  if (of('collect').length) parts.push(`catch the ${listOf(of('collect').map(x => x.plural.toLowerCase()))}`);
  if (of('dodge').length) parts.push(`dodge the ${listOf(of('dodge').map(x => x.plural.toLowerCase()))}`);
  if (of('keepup').length) parts.push(`keep the ${listOf(of('keepup').map(x => x.label.toLowerCase()))} up`);
  if (of('stack').length) parts.push(`stack the ${listOf(of('stack').map(x => x.plural.toLowerCase()))}`);
  const lead = listOf(parts).replace(/^./, c => c.toUpperCase());
  const g = p.golden && goldenOn(p), b = p.bomb && bombOn(p);
  const extra = g && b ? ', with a golden one worth 5, and a bomb to avoid' : g ? ', with a golden one worth 5' : b ? ', with a bomb to avoid' : '';
  const ruled = p.things.find(t => t.touch);
  return `${lead} in the ${world} by ${by}${extra}. ${ruled ? ruleLine(ruled, 'you') + '. ' : ''}${p.boss && bossOn(p) ? `Two levels, then a giant ${piece(p.boss).label.toLowerCase()}. ` : ''}${p.mode === 'together' ? 'Play together.' : 'Who gets the most?'}`;
}

/* ---------- build: picks -> an Orlis.play description ---------- */
/* what each step means for each job (all inside the vocabulary's LIMITS) */
/* speed: the usual speed of each way of moving (screen heights a second) times 0.3x to 3x over the 7 stops; how many: about how many things are on the
   screen at once, from one at a time to a storm (shared by the things in the game: each comes as often as it takes to keep that many about) */
const BASE = { fall: 0.11, rise: 0.11, drift: 0.12, seek: 0.09 };
export const SPEED_X = [0.3, 0.45, 0.7, 1, 1.45, 2.1, 3];
export const ON_SCREEN = [1, 2, 4, 7, 12, 18, 25];
const CROSS = 1.15;                        /* screens to cross, so a thing is about CROSS / speed seconds on it */
export const HEALTH_EVERY = 3;           /* dodge with a health bar (0064): things come this much less often, so ten hits last about a round (tuned with the playtest rig) */
const SIZE = [0.06, 0.075, 0.095, 0.12, 0.15];
const BALLS = [1, 1, 1, 1, 2, 3, 3];       /* keep up: how many balls each player has (how many) */
const BALL_SIZE = [1.3, 1.2, 1.1, 1, 0.9, 0.8, 0.7]; /* keep up: a faster game is a smaller ball (speed) */
export const FLOAT_BACK = 1;               /* keep up: seconds before a popped ball floats back in */
export const TOWER = 6;                    /* stack: blocks in a full tower */
/* the one plain line of what to do, said the same on How to play and at the start of play (up to four words: 0070): from the first thing's job and how many things share it */
export function hintOf(picks){
  const p = clean(picks), job0 = p.things[0].job, same = p.things.filter(t => t.job === job0), plural = (t) => piece(t.id).plural.toLowerCase(), n = same.length;
  const kinds = kindsOf(p).map(j => ({ collect: 'catch', keepup: 'keep up', stack: 'stack' }[j]));
  if (kinds.length === 2 && kinds.every(Boolean)) return kinds.sort((a, b) => (a === 'keep up') - (b === 'keep up')).join(' and ').replace(/^./, c => c.toUpperCase()) + '!';
  if (job0 === 'keepup') return 'Keep it up!';
  if (job0 === 'dodge') return n === 1 ? `Dodge the ${plural(same[0])}!` : 'Dodge them all!';
  if (job0 === 'stack') return n === 1 ? `Stack the ${plural(same[0])}!` : 'Stack them up!';
  if (n === 1) return `Catch the ${plural(same[0])}!`;
  const two = `Catch ${plural(same[0])} and ${plural(same[1])}!`;
  return n === 2 && wordCount(two) <= 4 ? two : n === 2 ? 'Catch them both!' : 'Catch them all!';
}
/* the shape of a round (0079, 0115; engine.js SHAPE): the surprise (at 35 s and again at 55 s) and what it says, by the game's job */
const SURPRISE = { collect: ['rush', 'Golden rush!'], stack: ['rush', 'Here they come!'], dodge: ['wave', 'Watch out!'], keepup: ['extra', 'Another one!'] };
const NEXT_SIZE = { grow: 2, split: 0.7 };      /* a rule card's next thing, against the first one's size */
const FROM = { fall: 'top', rise: 'bottom', drift: undefined };
const MOVE_OF = (t) => t.job === 'dodge' ? 'seek' : t.job === 'keepup' ? 'bounce' : t.job === 'stack' ? 'fall' : FLOATERS.has(t.id) ? 'rise' : 'fall';

export function build(picks){
  const p = clean(picks), size = SIZE[p.size], n = p.things.length, first = p.things[0], firstPiece = piece(first.id);
  const names = suggestNames(p);
  /* the things share the screen: each comes as often as keeps its share about (one of each kind of game at least), and no more than its share at once */
  const share = Math.max(ON_SCREEN[p.many], kindsOf(p).length) / n, most = Math.max(1, Math.ceil(share)), rate = (move) => lim('every', round3(CROSS / (BASE[move] * SPEED_X[p.speed]) / share));
  /* a game of Dodge things only has no score: each player has a health bar (decisions 0063 and 0064: an empty bar puts that player out); with other jobs mixed in, a Dodge thing costs a point */
  const health = p.things.every(t => t.job === 'dodge');
  const game = {
    title: p.name || names[0], secs: ROUND_SECS, scene: p.where, ...(health ? { health: true } : {}),
    hint: hintOf(p), hintIcon: first.id, hintFor: 6, card: moveOf(p), cardFor: 8,
    ...(p.boss && bossOn(p) ? { boss: p.boss } : {}), ...(p.mode === 'together' ? { team: true } : {}), things: []
  };
  /* the round has a shape (engine.js SHAPE): the same rate all through the middle (the engine speeds it up at the end), a surprise twice in the middle, and only the main thing in the warm-up */
  const [surprise, say] = SURPRISE[first.job], gold = p.golden && goldenOn(p), warm = WARM_SECS;
  game.shape = { surprise, say: surprise === 'rush' && first.job === 'collect' && !gold ? 'Here they come!' : say, finale: 'Last bit!', ...(p.speed <= 1 ? { gentle: true } : {}) };
  const late = (t) => t.job !== first.job ? { after: warm } : {};
  const appears = (e, m, from, extra = {}) => ({ every: lim('every', round3(e)), everyEnd: lim('every', round3(e)), max: lim('max', m), ...(from ? { from } : {}), ...extra });
  const moving = (move, extra) => ({
    ...extra, size: lim('size', round3(extra.size ?? size)), moves: move, speed: lim('speed', round3(BASE[move] * SPEED_X[p.speed])), ...(move === 'fall' || move === 'rise' ? { sway: 0.02 } : {})
  });
  const keepers = p.things.filter(t => t.job === 'keepup').length;

  for (const t of p.things){
    const name = `${t.job}-${t.id}`, move = MOVE_OF(t);
    if (t.job === 'keepup'){
      /* a ball for each player (each: it floats in their own part of the screen, only they can bat it, and it goes up only as high as they can reach:
         fair for a child beside a grown-up); each touch bats it up; one that drops pops, and a new one floats in a moment later */
      const balls = keepers > 1 ? 1 : BALLS[p.many], s = lim('size', round3(size * BALL_SIZE[p.speed]));
      game.things.push({
        name, piece: t.id, size: s, moves: 'bounce', spins: true, each: true, ...late(t), appears: { every: 1, everyEnd: 1, max: balls, from: 'anywhere', wait: FLOAT_BACK },
        rules: [{ when: 'touched', then: ['kickUp', 'score', { sound: 'pop' }, ...(t.touch === 'grow' ? [{ grow: 1.15 }] : t.touch ? [{ become: t.touch }] : [])] }, { when: 'lands', then: ['pop', { sound: 'plop' }, 'vanish'] }]
      });
      continue;
    }
    const e = rate(move) * (health && t.job === 'dodge' ? HEALTH_EVERY : 1), m = most;
    const rules = {
      collect: [{ when: 'touched', then: ['sparkle', 'score', { sound: 'twinkle' }, 'vanish'] }],
      /* dodge: things steer toward the players; one that touches you takes a chunk off your health bar, with a flash, a wobble and an ouch (and a thing
         you let go by is nothing: standing still must not win). With other jobs in the game there are points, and it costs one. */
      dodge: [{ when: 'touched', then: health ? ['pop', { hurt: 1 }, 'vanish'] : ['pop', { score: -1 }, { sound: 'ouch' }, 'wobble', 'vanish'] }],
      stack: [{ when: 'touched', then: [{ stack: TOWER }, 'score', { sound: 'whoosh' }, 'vanish'] }]
    }[t.job];
    /* a rule card (0257): the first touch brings the bigger one, the two small ones or the other piece, which is then touched the job's own way */
    const next = `${name}-next`, first2 = [{ when: 'touched', then: ['sparkle', 'pop', 'score', { sound: 'spring' }, ...Array(t.touch === 'split' ? 2 : 1).fill(0).map(() => ({ spawn: next })), 'vanish'] }];
    game.things.push(moving(move, { name, piece: t.id, ...late(t), appears: appears(e, m, FROM[move]), rules: t.touch ? first2 : rules }));
    if (t.touch) game.things.push(moving(move, { name: next, piece: touchesOf(t).includes(t.touch) ? t.id : t.touch, spawned: true, size: size * (NEXT_SIZE[t.touch] || 1.1), rules }));
  }

  /* specials: a golden one (a Collect thing worth 5), a bomb to avoid */
  if (p.golden && goldenOn(p)){
    const t = p.things.find(x => x.job === 'collect'), move = MOVE_OF(t), e = rate(move) * 4, m = most;
    game.things.push(moving(move, { name: 'golden', piece: t.id, color: 'gold', size: size * 1.25, spins: true, after: warm, rush: 3, appears: appears(e, Math.max(1, Math.round(m / 6)), FROM[move]),
      rules: [{ when: 'touched', then: ['sparkle', 'pop', { score: 5 }, { sound: 'gold' }, 'vanish'] }] }));
  }
  if (p.bomb && bombOn(p)){
    const e = rate('fall') * 2.5, m = most;
    game.things.push(moving('fall', { name: 'bomb', piece: 'bomb', after: warm, appears: appears(e, Math.max(1, Math.round(m / 3)), 'top'),
      rules: [{ when: 'touched', then: health ? ['pop', { hurt: 2 }, 'vanish'] : ['pop', { score: -3 }, { sound: 'plop' }, 'wobble', 'vanish'] }] }));
  }
  return game;
}

/* ---------- voice: a fixed phrase map, no AI ---------- */
const stem = (w) => w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w;
const has = (toks, ...words) => words.some(w => toks.includes(w));
const NEG = ['no', 'not', 'without', 'remove', 'dont', 'off', 'away', 'delete', 'nothing', 'never', 'rid', 'stop', 'cancel'];
const at = (toks, words) => { const i = toks.findIndex(t => words.includes(t)); return i < 0 ? Infinity : i; };
const nudge = (key, d, label) => (p) => { const v = p[key] + d; return v < 0 || v > STOPS[key] - 1 ? null : { ...p, [key]: v, __label: label }; };
const setKey = (key, val, label) => (p) => ({ ...p, [key]: val, __label: label });

/* each command: the words that trigger it (when), and what it does to one setting. earlier words in the sentence win. */
const COMMANDS = [
  { say: 'faster', keys: ['faster', 'quicker', 'quick', 'fast', 'speed', 'rocket', 'zoom', 'hurry', 'rapid'], label: 'Faster', does: nudge('speed', +1, 'Faster'), when: (t) => !has(t, 'slower', 'slow') },
  { say: 'slower', keys: ['slower', 'slow', 'snail', 'gentle', 'gently', 'calm'], label: 'Slower', does: nudge('speed', -1, 'Slower') },
  { say: 'more', keys: ['more', 'lots', 'many', 'extra', 'plenty', 'loads'], label: 'More', does: nudge('many', +1, 'More'), when: (t) => !has(t, 'golden', 'gold', 'bomb') },
  { say: 'fewer', keys: ['fewer', 'less', 'few', 'lower'], label: 'Fewer', does: nudge('many', -1, 'Fewer'), when: (t) => !has(t, 'golden', 'gold', 'bomb') },
  { say: 'bigger', keys: ['bigger', 'big', 'larger', 'large', 'huge', 'giant', 'grow'], label: 'Bigger', does: nudge('size', +1, 'Bigger') },
  { say: 'smaller', keys: ['smaller', 'small', 'tiny', 'shrink', 'smallest'], label: 'Smaller', does: nudge('size', -1, 'Smaller') },
  { say: 'make it night', keys: ['night', 'dark', 'starry', 'bedtime', 'moonlit'], label: 'Night', does: setKey('where', 'night', 'Night') },
  { say: 'make it snowy', keys: ['snowy', 'snow', 'winter', 'cold', 'icy'], label: 'Snowy', does: setKey('where', 'snow', 'Snowy') },
  { say: 'make it a beach', keys: ['beach', 'sea', 'seaside', 'summer', 'sandy', 'seashore'], label: 'Beach', does: setKey('where', 'beach', 'Beach') },
  { say: 'make it evening', keys: ['evening', 'sunset', 'dusk', 'twilight'], label: 'Evening', does: setKey('where', 'sunset', 'Evening') },
  { say: 'make it autumn', keys: ['autumn'], label: 'Autumn', does: setKey('where', 'autumn', 'Autumn') },
  { say: 'make it day', keys: ['day', 'daytime', 'sunny', 'bright', 'morning', 'meadow'], label: 'Day', does: setKey('where', 'meadow', 'Day') },
  { say: 'no golden one', keys: ['golden', 'gold', 'special'], label: 'No golden one', when: (t) => has(t, ...NEG), does: (p) => p.golden ? { ...p, golden: false, __label: 'No golden one' } : null },
  { say: 'add a golden one', keys: ['golden', 'gold', 'special'], label: 'Golden one', when: (t) => !has(t, ...NEG), does: (p) => p.golden ? null : { ...p, golden: true, __label: 'Golden one' } },
  { say: 'no bomb', keys: ['bomb', 'bombs', 'boom'], label: 'No bomb', when: (t) => has(t, ...NEG), does: (p) => p.bomb ? { ...p, bomb: false, __label: 'No bomb' } : null },
  { say: 'add a bomb', keys: ['bomb', 'bombs', 'boom'], label: 'Bomb', when: (t) => !has(t, ...NEG), does: (p) => p.bomb ? null : { ...p, bomb: true, __label: 'Bomb' } },
  { say: 'together', keys: ['together', 'team', 'friends', 'everyone', 'share', 'coop'], label: 'Together', when: (t) => !has(t, ...NEG), does: (p) => p.mode === 'together' ? null : { ...p, mode: 'together', __label: 'Together' } },
  { say: 'race / who wins', keys: ['race', 'versus', 'vs', 'against', 'wins', 'win', 'winner', 'compete', 'who', 'battle'], label: 'Who wins?', when: (t) => !has(t, ...NEG), does: (p) => p.mode === 'versus' ? null : { ...p, mode: 'versus', __label: 'Who wins?' } }
];
/* a job word gives every thing that job; a thing's name adds it (with "Collect", the usual) - only when no command above was said ("more apples" is "more") */
const JOB_WORDS = { collect: ['catch', 'catching', 'pop', 'popping', 'collect', 'gather', 'collecting'], keepup: ['keepup', 'bounce', 'juggle', 'keepy'], stack: ['stack', 'stacking', 'tower', 'build'] };
const thingWords = (pc) => { const one = pc.label.toLowerCase(), pl = pc.plural.toLowerCase(); return [...new Set([one, pl, pc.id, pc.id + 's', stem(pc.id)])]; };

export const VOICE_PHRASES = [
  { group: 'Speed', say: ['faster', 'slower'] },
  { group: 'How many', say: ['more', 'fewer'] },
  { group: 'Size', say: ['bigger', 'smaller'] },
  { group: 'World', say: ['make it night', 'make it snowy', 'make it a beach', 'make it evening', 'make it autumn', 'make it day'] },
  { group: 'Specials', say: ['add a golden one', 'no golden one', 'add a bomb', 'no bomb'] },
  { group: 'Players', say: ['together', 'race', 'who wins'] },
  { group: 'The job', say: ['catch', 'keep it up', 'stack'] },
  { group: 'Add a thing', say: ['apples', 'bees', 'stars', 'balloons', 'fish', '...and any other picture name'] }
];

const norm = (phrase) => String(phrase ?? '').toLowerCase().replace(/[’']/g, '').replace(/keep it up|keep up/g, ' keepup ').replace(/ice cream/g, 'icecream').replace(/glow star/g, 'glowstar').replace(/beach ball/g, 'beachball').replace(/soccer ball/g, 'soccerball').replace(/maple leaf/g, 'mapleleaf')
  .replace(/more time|longer time|extra time|less time|shorter time|\blonger\b|\bshorter\b/g, ' ')    /* (every round is 90 s, 0115: asking for a longer one changes nothing) */
  .replace(/get rid of/g, ' remove ').replace(/take away/g, ' remove ').replace(/turn off/g, ' remove ').replace(/speed up/g, ' faster ').replace(/slow down/g, ' slower ')
  .replace(/[^a-z0-9 ]+/g, ' ').trim();

export function voice(picks, phrase){
  const p = clean(picks), toks = norm(phrase).split(/\s+/).filter(Boolean), unknown = { picks: p, changed: [], unknown: true };
  if (!toks.length) return unknown;
  const st = toks.map(stem), all = [...new Set([...toks, ...st])];
  /* the earliest command word in the sentence wins; one command changes one setting by one step */
  let best = null;
  for (const c of COMMANDS){
    if (c.when && !c.when(all)) continue;
    const j = Math.min(at(toks, c.keys), at(st, c.keys));
    if (j !== Infinity && (!best || j < best.i)) best = { i: j, c };
  }
  if (best){
    if (best.c.say.includes('golden') && !goldenOn(p)) return unknown;
    if (best.c.say.includes('bomb') && !bombOn(p)) return unknown;
    const r = best.c.does(p);
    if (!r) return { picks: p, changed: [], atLimit: best.c.label };
    const { __label, ...next } = r;
    return { picks: clean(next), changed: [__label] };
  }
  for (const [id, words] of Object.entries(JOB_WORDS)) if (has(all, ...words)){
    return p.things.every(t => t.job === id) ? { picks: p, changed: [], atLimit: job(id).label } : { picks: setAllJobs(p, id), changed: [job(id).label] };
  }
  /* a thing: the longest name wins ("glow star" over "star") */
  let found = null;
  for (const pc of PIECES) for (const w of thingWords(pc)) if ((all.includes(w) || (w.includes(' ') && toks.join(' ').includes(w))) && (!found || w.length > found.w.length)) found = { pc, w };
  if (found){
    if (hasThing(p, found.pc.id)) return { picks: p, changed: [], atLimit: found.pc.label };
    if (p.things.length >= MAX_THINGS) return { picks: p, changed: [], atLimit: 'Five things' };
    return { picks: addThing(p, found.pc.id), changed: [title(found.pc.plural)] };
  }
  return unknown;
}
