/* Puffy Bump's entrance, before the first Ready, Set, GO!: a tiny round, played by the children's own Cubos on the real ice, that shows how it goes (the owner, 2027-01-02). The first one leans at a penguin and bumps it into the sea, hops over one that slides,
   does not see the next one coming and is knocked off the side; and the next one hops on. game.js plays it by the rules of bump.js, so it always goes the same. Times in seconds. */
import { lerp } from '../../../kit/index.js';
import { ease, PLAY } from './bump.js';

/* FALLS: from falling off to the next one's hop; SECS: all of it, the last FADE of it going white */
export const STEP = 1 / 60, FALLS = 1.5, SECS = 10.7, FADE = 0.35;
/* the penguins: when each is on its way aboard, for how long still, how long it wiggles, at which end, its kind, how hard it hits */
export const CAST = [{ at: 0, climb: 1.1, side: 1, kind: 'walk' }, { at: 1.7, climb: 0.9, side: -1, kind: 'dive' }, { at: 4.7, climb: 0.7, wiggle: 0.5, side: 1, kind: 'dive', ram: 14 }];
/* what the Cubo does (and the big one beside the ice shows): [from, until, move, which way] */
export const MOVES = [[0.7, 2, 'lean', 1], [2.1, 3.3, 'lean', -1], [3.7, 4.5, 'jump', 0], [4.5, 5.5, 'lean', -1]];
export const moveAt = (u) => { const m = MOVES.find(([a, b]) => u >= a && u < b); return { lean: m?.[2] === 'lean' ? m[3] : 0, jump: m?.[2] === 'jump' && u < m[0] + 0.05 }; };
/* from where we look: close by at first, then back to where play is seen from */
export const look = (u) => { const e = ease(u / 1.3); return { far: lerp(1.5, PLAY.far, e), down: lerp(0.5, PLAY.down, e) }; };
