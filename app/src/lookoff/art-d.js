/* Look-off style D, "3D soft and cute": the same playroom, softer and rounder: pillowy rounded blocks and spheres with many segments, pastel-bright tones, a soft hemisphere light with a warm key and a gentle back
   light, a fresnel rim glow, soft shadows, fog for a little air in the distance, squishy runners (a spring in the head, squash and stretch) with straight block arms and legs. Inspired by soft cartoon
   toy worlds in general, copying none. See 3d/looks.js for its numbers and 3d/art-core.js for the contract. */
import { createArt } from '../kit3d/run-art.js';
import { LOOKS } from './3d/looks.js';

export const style = { id: 'd', name: LOOKS.d.name };
export const art = createArt(LOOKS.d);
export default art;
