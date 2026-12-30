/* The theme starter in 3D (decision 0147; the 2D one is toolbox/theme-starter.js): a 3D game names a theme and gets its whole 3D place, with the theme's painted
   pieces handed in from the game's own pictures. The kit still loads no file (0144): the game passes `pic`, its art-slots lookup, and the starter asks it for the
   theme's pieces by name.

     import { pic } from '../toolbox/art-slots.js';
     const place = startTheme3D('spring', { W, H, dpr, pic });      // createSpring3D's place: place.add(thing); place.render(t); ...
   Options other than pic go to the place (seed, fov, shadows...). house: true stands the painted-picture house (picture-house.js) in the meadow.
   Name the theme in the game's metadata too (theme: 'spring'): a game with no song of its own then plays the theme's default song (audio/songs.js). */
import { createSpring3D } from './spring3d.js';
import { createSummer3D } from './summer3d.js';

export const THEMES_3D = {
  spring: { make: createSpring3D, cloud: ['cloud-puffy', 'cloud-long', 'cloud-small', 'cloud-puffy'], sun: 'sun',
    house: { front: 'house-front', side: 'house-side', back: 'house-back', roof: 'house-roof', gable: 'house-gable' } },
  /* Summer: the Blender beach (summer3d.js); the game hands in world: { meadow: model('summer-beach'), clouds } and stands the Summer things (SUMMER_THINGS) on it */
  summer: { make: createSummer3D, cloud: ['cloud-puffy', 'cloud-long', 'cloud-small', 'cloud-puffy'], sun: 'sun' }
};

/* THE BASE in 3D (0157): the Blender model slot for each base kind that has one (the kinds are toolbox/theme-starter.js's BASE). The slots keep the
   names they were made under; a kind not listed here has no 3D model yet. */
export const BASE_MODELS = {
  bird: 'spring-bluebird', butterfly: 'spring-butterfly', strawberry: 'spring-strawberry', ball: 'base-ball',
  /* the base creatures and things (2026-12-14), tools/blender/play-pieces.py */
  'basket-front': 'base-basket', 'basket-back': 'base-basket', squirrel: 'base-squirrel', raven: 'base-raven', bear: 'base-bear', pear: 'base-pear', apple: 'base-apple', waterfall: 'base-waterfall',
  house: 'spring-cottage', fence: 'spring-fence', hedge: 'spring-hedge', rock: 'spring-rocks', cloud: 'spring-cloud-a', 'cloud-long': 'spring-cloud-b',
  /* the play pieces (2026-12-14): each the 3D twin of its painting (0158), tools/blender/play-pieces.py, model slot base-<kind> */
  ...Object.fromEntries(['star', 'gem', 'egg', 'present', 'orange', 'cherries', 'kickball', 'bubble', 'bell', 'drum', 'log', 'hurdle', 'puddle', 'lowbar',
    'cone', 'stump', 'hoop', 'goal', 'bucket', 'target', 'boat', 'kart', 'sled', 'plane'].map((k) => [k, 'base-' + k]))
};

export function startTheme3D(name, o = {}){
  const t = THEMES_3D[name];
  if (!t) throw new Error('startTheme3D: no 3D place for "' + name + '" yet (3D themes: ' + Object.keys(THEMES_3D).join(', ') + ')');
  const { pic = () => null, house = false, ...rest } = o, get = (id) => pic(id) || null;
  const pics = { cloud: t.cloud.map(get), sun: get(t.sun) };
  if (house && t.house){ const h = {}; for (const [k, id] of Object.entries(t.house)) h[k] = get(id); if (Object.values(h).every(Boolean)) pics.house = h; }
  return t.make({ ...rest, pics });
}
