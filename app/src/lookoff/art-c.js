/* Look-off style C, "3D toy": the playroom as a cel-shaded toy world in three.js (three flat bands, bold hull outlines on the characters and the things to deal with, thin ones on props), chibi cube runners with
   floating mitten hands and feet, a low camera with a slight wide angle, a bright sky with fluffy clouds in the window, ribbon trails on the rolling balls, a bold ring round the ball when it is time to jump,
   haloed treats, soft blob shadows under everything. One offscreen WebGL canvas, copied onto the game's canvas each frame. See 3d/looks.js for its numbers and 3d/art-core.js for the contract. */
import { createArt } from '../kit3d/run-art.js';
import { LOOKS } from './3d/looks.js';

export const style = { id: 'c', name: LOOKS.c.name };
export const art = createArt(LOOKS.c);
export default art;
