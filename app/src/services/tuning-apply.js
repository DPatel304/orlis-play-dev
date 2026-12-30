/* The hand sliders (Settings > Tuning) that move numbers in the glow orb's feel (handfeel.js FEEL): the trail's length and the pull's reach.
   Set once at start and again whenever a slider moves; at their defaults they write the numbers FEEL already has. (The tracker's own smoothing and
   Calm hands read their sliders in pose.js and calm.js.) */
import { FEEL } from '../toolbox/handfeel.js';
import { tune, onTune } from '../tracking/tuning.js';

export function applyHandTuning(){
  FEEL.trailLife = tune('hands.trail');
  FEEL.pullAdd = tune('hands.pull');
}
applyHandTuning();
onTune(applyHandTuning);
