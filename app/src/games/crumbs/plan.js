/* The round's plan (Crumbs, docs/crumbs/README.md): how thick the crumbs fall, and what the giants get up to when. */
export const ROUND = 90, FINALE = 75, BURP = 87.5;
/* each stage: from when, crumbs a second for each child, s between one bite and the next */
export const STAGES = [{ from: 0, rate: 1.5, bite: 2.2 }, { from: 25, rate: 2.4, bite: 1.9 }, { from: 50, rate: 3.2, bite: 1.6 }, { from: FINALE, rate: 4.2, bite: 1.1 }];
export const stageAt = (t) => STAGES.findLast(s => t >= s.from);
/* what happens, when, and which giant (0 left, 1 right). `lands`: s from its start until the children have to have done something about it */
export const LANDS = { sneeze: 2.4, slam: 1.6, dunk: 1.3, notice: 2.4 };
export const EVENTS = [
  { at: 11, kind: 'chips', who: 1 }, { at: 18, kind: 'sneeze', who: 0 }, { at: 29, kind: 'dunk', who: 1 }, { at: 36, kind: 'cookie', who: 0 },
  { at: 48.5, kind: 'notice', who: 1 }, { at: 58, kind: 'slam', who: 0 }, { at: 66, kind: 'sneeze', who: 1 },
  { at: FINALE, kind: 'cake', who: 0 }, { at: 80, kind: 'slice', who: 1 }, { at: BURP, kind: 'burp', who: 0 }
];

/* the pacing checker's timeline (src/games/pacing.js): sweeping all the way through, with a duck for the sneezes and a freeze when a giant looks */
export function timeline(){
  const acts = [], cue = (t, move) => acts.push({ t, move, kind: 'action' });
  const asks = EVENTS.filter(e => e.kind === 'sneeze' || e.kind === 'notice').map(e => ({ t: e.at + LANDS[e.kind], move: e.kind === 'sneeze' ? 'duck' : 'freeze' }));
  for (let t = 3; t < BURP; t += 3) if (!asks.some(a => Math.abs(a.t - t) < 2)) cue(t, 'sweep');
  asks.forEach(a => cue(a.t, a.move)); acts.sort((a, b) => a.t - b.t);
  return {
    secs: ROUND, short: true,
    zones: [['polite', 0, 25, 'warm'], ['messy', 25, 50, 'build'], ['greedy', 50, FINALE, 'peak'], ['cake', FINALE, ROUND, 'finale']].map(([id, t0, t1, energy]) => ({ id, t0, t1, kind: energy === 'finale' ? 'finale' : 'zone', energy })),
    moments: [...acts, ...EVENTS.map(e => ({ t: e.at, move: e.kind === 'burp' ? 'celebrate' : e.kind, kind: 'surprise' }))].sort((a, b) => a.t - b.t),
    moves: { main: 'sweep', extra: ['duck', 'freeze'] },
    cues: acts.map(({ t, move }) => ({ t: t - 2, move }))
  };
}
