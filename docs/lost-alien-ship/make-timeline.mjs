/* Lost Alien Ship: the brief's timeline as data (node make-timeline.mjs > brief-timeline.json), checked with
   node tools/pacing-check.mjs ../docs/lost-alien-ship/brief-timeline.json (from app/). */
const A = (t, move) => ({ t, move, kind: 'action' });
const S = (t, move = 'watch') => ({ t, move, kind: 'surprise' });
const actions = [
  /* room 1, the wires (reach): a plug lights by each child, touch it, the wire sparks across */
  A(2, 'reach'), A(5.5, 'reach'), A(9, 'reach'), A(12.5, 'reach'), A(16, 'reach'), A(19.5, 'reach'), A(23, 'reach'),
  /* room 2, the fuel pumps (jump joins at 0:27) */
  A(27, 'jump'), A(30.5, 'jump'), A(34, 'reach'), A(37.5, 'jump'), A(41, 'jump'), A(44.5, 'reach'), A(48, 'jump'),
  /* room 3, the antenna (lean joins at 0:57): everyone leans together to swing the dish onto home */
  A(52.5, 'reach'), A(57, 'lean'), A(61, 'lean'), A(64.5, 'reach'), A(68, 'lean'), A(72, 'lean'),
  /* finale, blast off */
  A(75.5, 'jump'), A(79, 'reach'), A(82.5, 'jump'), A(86, 'jump'),
];
const timeline = {
  secs: 90, short: true,
  zones: [
    { id: 'wires', t0: 0, t1: 25, kind: 'zone', energy: 'warm' },
    { id: 'fuel', t0: 25, t1: 50, kind: 'zone', energy: 'build' },
    { id: 'antenna', t0: 50, t1: 75, kind: 'zone', energy: 'peak' },
    { id: 'blast-off', t0: 75, t1: 90, kind: 'finale', energy: 'finale' },
  ],
  moments: [
    ...actions,
    S(8), S(20), S(32), S(44), S(55), S(66), S(78),
    { t: 87, move: 'celebrate', kind: 'surprise' },
  ].sort((a, b) => a.t - b.t),
  moves: { main: 'reach', extra: ['jump', 'lean'] },
  cues: actions.map(a => ({ t: a.t - 2, move: a.move })),
};
console.log(JSON.stringify(timeline, null, 1));
