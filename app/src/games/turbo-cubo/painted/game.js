/* Cubo Kart in painted 3D (LABS; the owner, 2026-12-29, "Try both games on the TV first"): the same race, its picture with brush strokes, ink lines and the sun's shadows (kit3d/painted.js),
   beside the one on Home so the two can be compared on the TV. */
import base, { coverOf, TurboCubo } from '../game.js';

class PaintedKarts extends TurboCubo { get painted(){ return true; } }
const create = (n) => new PaintedKarts(n);
export default { ...base, id: 'turbo-cubo-painted', name: 'Cubo Kart Polished', create, cover: coverOf(create) };
