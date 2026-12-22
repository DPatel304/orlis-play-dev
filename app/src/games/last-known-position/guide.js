/* Last Known Position - the move guide: which move to make right now - clapping when someone needs reviving, hands up before the zip line, ducking for a
   branch, hugging in the healing water... The shell shows it on the same move card as every other game (game.js card()).

   guideMove(game) says which move (or null). */
import { RUN } from './art.js';

/* Each move, and the shell's move card that shows it. */
export const CARDS = {
  clap: 'clap', handsup: 'reach', hop: 'jump', duck: 'duck', lean: 'lean', hug: 'hug', roll: 'scrub', run: 'run', freeze: 'freeze', reach: 'reach', wiggle: 'dance', ear: 'wave', pick: 'lean'
};

/* What should the crew be doing, right now? The most urgent first. */
export function guideMove(g){
  const sc = g.scene;
  if (sc){
    if (sc.kind !== 'intro') return null;
    const here = g.here;
    if (sc.stage === 'move') return 'wiggle';
    if (sc.stage === 'call' && here.some(i => !sc.answered[i])) return 'ear';
    return null;
  }
  if (g.over) return null;
  if (g.levelup) return 'pick';
  const crew = g.here.map(i => g.crew[i]);
  /* someone to wake or to pop out of a bubble */
  if (g.fight && !g.fight.done && crew.some(rn => rn.down)) return 'clap';
  /* the tutorial fight: the move of the lesson */
  if (g.fight && g.fight.tutorial && !g.fight.done){ const m = [null, 'hop', 'roll'][Math.min(2, g.fight.wave)]; if (m) return m; }
  const zip = g.zip;
  if (crew.some(rn => rn.bubble) && !(zip && zip.riding)) return 'clap';
  if (zip){
    if (zip.phase === 'ready' || ((zip.phase === 'late' || zip.phase === 'ride') && zip.since < 1.5 && g.here.some(i => !zip.holding(i)))) return 'handsup';
    if (zip.riding) return 'lean';
    return null;
  }
  const ride = g.ride;
  if (ride){
    if (ride.phase === 'chase') return 'run';
    return null;
  }
  if (g.summit) return g.summit.phase === 'climb' ? 'reach' : null;
  if (g.wing) return g.wing.phase === 'climb' ? 'run' : g.wing.phase === 'edge' ? 'hop' : null;
  if (g.rest) return g.rest.phase === 'heal' ? 'hug' : null;
  if (g.trap && !g.trap.done) return g.trap.light === 'green' ? 'run' : 'freeze';
  if (g.treasure && !g.treasure.done) return g.treasure.pool > 0 ? 'hug' : 'reach';
  if (g.leap) return g.leap.phase === 'ready' ? 'hop' : null;
  const seg = g.seg;
  if (seg.kind === 'cross' && seg.choice == null) return 'lean';
  if (seg.kind === 'corridor'){
    /* the next thing coming, if it's close */
    let best = null, near = 0.55;
    for (const th of g.things){
      const ahead = th.d - g.z - RUN;
      if (ahead < -0.02 || ahead > near || th.got) continue;
      const m = th.kind === 'beam' ? 'duck' : th.kind === 'ravine' && !th.taken ? 'hop' : th.kind === 'blocker' || th.kind === 'roller' ? 'lean' : null;
      if (m){ best = m; near = ahead; }
    }
    return best;
  }
  return null;
}
