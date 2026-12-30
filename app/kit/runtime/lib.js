/* The shared kit library (kit 3): the whole game kit (kit/index.js) and the sandbox runtime, built once and shipped with the app.

   A Store game built for kit 3 carries only its own code. Where it imports the kit, it reads this instead, and the app puts this
   script in front of the game's code in the sandbox (src/services/sandbox.js). So a download is just the game, not a copy of Cubo,
   the avatars, the palette and the rest (Pop Party: 56 KB packed before, about 12 KB after).

   It is built with the same stand-ins as a game (kit/build-orlis.mjs), so inside the sandbox it reaches no camera and no sound
   engine. The kit's rule holds here too (0140): names are added, never removed, so a game built against an older library runs on
   a newer one. */
import * as kit from '../index.js';
import { run } from './main.js';

self.__orlisKit = Object.freeze({ kit, run });
