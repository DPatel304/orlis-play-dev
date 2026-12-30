/* Two-Headed Cubo 3D in painted 3D (LABS; the owner, 2026-12-29, "Try both games on the TV first"): the same game, its picture with brush strokes and ink lines (kit3d/painted.js),
   beside the plain 3D one so the two can be compared on the TV. */
import base, { coverOf, TwoHeaded3D } from '../3d/game.js';

class PaintedHouse extends TwoHeaded3D { get painted(){ return true; } }
const create = (n) => new PaintedHouse(n);
export default { ...base, id: 'two-headed-cubo-painted', kind: 'adventure',
  blurb: 'The 3D morning with painted colours and ink lines: one arm and one leg each!',
  icon: { cols: ['thing.teal', 'spring.leaf'], glyph: 'ball' },
  name: 'Two-Headed Cubo Polished', create, cover: coverOf(create) };
