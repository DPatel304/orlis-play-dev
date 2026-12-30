/* Cubo's levels (decision 0243): the more the family really plays, the more of Create is open. One level for the whole family, one set ladder.

   Everything about the ladder is this one table, read with one number (the family's minutes of play). To change what earns a level, change the number
   (services/family-level.js); to change the steps or what they open, change the rows.

     mins      minutes of play that reach it. Level 1 is the guided first game (cubo-flow.js GUIDE): making it opens level 2, whatever the minutes
     jobs      the kinds of game             places    how many places (in PLACES' order)
     each      how many things in each group  extras   the Extras card: a bomb, sizes, Who wins
     mix       two kinds of game in one       rules    Rules cards: what a touch does       boss     two levels, then a boss
     cards     what the surprise present shows, coming out of the box: a label with a piece or a picture (pictures.js) */
const PLACES = ['meadow', 'beach', 'snow', 'night', 'sunset', 'autumn'];
export const LEVELS = [
  { mins: 0, jobs: ['collect'], places: 2, each: 1, cards: [] },
  { mins: 0, jobs: ['collect', 'keepup'], places: 2, each: 3, cards: [{ label: 'Keep up', piece: 'beachball' }, { label: 'Fast and slow', pic: 'rocket' }, { label: 'More things', piece: 'cookie' }] },
  { mins: 10, jobs: ['collect', 'keepup', 'stack'], places: 4, each: 5, cards: [{ label: 'Stack', piece: 'block' }, { label: 'Snow and stars', piece: 'snowflake' }, { label: 'More things', piece: 'frog' }] },
  { mins: 30, jobs: ['collect', 'keepup', 'stack'], places: 4, each: 7, extras: true, cards: [{ label: 'Bombs', pic: 'bomb' }, { label: 'Big and small', pic: 'big' }, { label: 'Who wins?', pic: 'versus' }] },
  { mins: 60, jobs: ['collect', 'keepup', 'stack'], places: 6, each: Infinity, extras: true, cards: [{ label: 'Sunset and autumn', piece: 'mapleleaf' }, { label: 'Every thing', piece: 'kite' }] },
  { mins: 90, jobs: ['collect', 'keepup', 'stack'], places: 6, each: Infinity, extras: true, mix: true, cards: [{ label: 'Mix two games', pic: 'mix' }] },
  { mins: 150, jobs: ['collect', 'keepup', 'stack'], places: 6, each: Infinity, extras: true, mix: true, rules: true, cards: [{ label: 'It turns into…', pic: 'turn' }, { label: 'It gets big', pic: 'grow' }, { label: 'It splits in two', pic: 'split' }] },
  { mins: 210, jobs: ['collect', 'keepup', 'stack'], places: 6, each: Infinity, extras: true, mix: true, rules: true, boss: true, cards: [{ label: 'Level 1, level 2…', pic: 'levels' }, { label: 'A giant boss', pic: 'boss' }] }
];
export const TOP = LEVELS.length;
/* the week's Family challenge, finished: worth this much play */
export const BOOST_MINS = 15;

/* the level reached. made: the family has made its first game */
export const levelOf = (mins, made = true) => made ? LEVELS.findLastIndex(l => mins >= l.mins) + 1 : 1;
/* what is open at a level: { jobs, places (ids), each, extras, mix, rules, boss } */
export function openAt(level){
  const { jobs, places, each, extras = false, mix = false, rules = false, boss = false } = LEVELS[Math.min(TOP, Math.max(1, level)) - 1];
  return { jobs, places: PLACES.slice(0, places), each, extras, mix, rules, boss };
}
export const ALL_OPEN = openAt(TOP);
/* what the present shows for going from one level to another (a family that jumps several sees the newest of them) */
export function newCards(from, to){
  const seen = new Set();
  return LEVELS.slice(from, to).flatMap(l => l.cards).reverse().filter(c => !seen.has(c.label) && seen.add(c.label)).slice(0, 4).reverse();
}
