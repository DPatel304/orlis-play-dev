/* Cubo Kart in painted 3D (LABS; the owner, 2026-12-29, "Try both games on the TV first"): the same race, its picture with brush strokes, ink lines and the sun's shadows (kit3d/painted.js),
   beside the one on Home so the two can be compared on the TV. Since 2026-12-30 also what the owner picked from Wild Spark Rush: calmer colours, a Cubo leaning at each bend, a comic word on a boost,
   the track from the air before the race, and the next race after dark. */
import base, { COUNT, coverOf, TurboCubo } from '../game.js';
import { FLY } from '../track.js';
import { TIMES } from '../level.js';

const times = Object.values(TIMES); let races = 0;                 /* how many are done: they take turns, sunset first */
class PaintedKarts extends TurboCubo {
  constructor(n){ super(n); this.painted = times[races % times.length]; this.count = COUNT + FLY; }
  finish(W, H){ super.finish(W, H); races++; }
}
const create = (n) => new PaintedKarts(n);
export default { ...base, id: 'turbo-cubo-painted', kind: 'race',
  blurb: 'The dinosaur jungle race with painted colours and ink lines: hands out to go, lean to steer!',
  icon: { cols: ['outer.coral', 'dusk.high'], glyph: 'sprint' },
  name: 'Cubo Kart Polished', lead: FLY, create, cover: coverOf(create) };
