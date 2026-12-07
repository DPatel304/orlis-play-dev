/* The catalogue. A game is a module with metadata plus create(playerCount),
   returning an object with step/draw/hud/tally/winner/value. The shell owns
   the camera, the clock, the HUD, pausing and every screen around the round -
   adding a game means adding a file and a line here. */
import popParty from './pop-party.js';
import lastKnownPosition from './lkp-game.js';
import castleDefense from './castle-defense.js';
import sleepyBear from './sleepy-bear.js';
import leafPile from './leaf-pile.js';
import stackItHigh from './stack-it-high.js';
import skyPainter from './sky-painter.js';
import animalGym from './animal-gym.js';
import keepItUp from './keep-it-up.js';
import rocketRace from './rocket-race.js';
import pteroFlight from './ptero-flight.js';
import saveTheHarvest from './save-the-harvest.js';
import { makeStory } from './story-player.js';
import peekaboo from './peekaboo.js';
import peekabooLab from './labs/peekaboo-lab.js';
import padLab from './labs/pad-lab.js';
import mirrorCubo from './labs/mirror-cubo.js';
import tinyDash from './tiny-dash.js';
import ninjaCourse from './ninja-course.js';
import colourItIn from './colour-it-in.js';
import bunnyBlanket from './bunny-blanket.js';
import rowingRace from './rowing-race.js';
import whiteWater from './white-water.js';
import glowBeats from './glow-beats.js';
import lookOff from '../lookoff/look-off.js';
import cubionsLongWayHome from '../stories/cubions-long-way-home.js';

/* In the Windows app, some games aren't built in: they come from the Store,
   as .orlis files, and join this list when downloaded (ui/library.js).
   Opened any other way - the browser, the tests - they're all built in. */
export const FROM_STORE = new Set([]);
const inApp = typeof window !== 'undefined' && !!(window.__TAURI__ && window.__TAURI__.core);
export const GAMES = [popParty, rocketRace, sleepyBear, leafPile, stackItHigh, skyPainter, animalGym, keepItUp, pteroFlight, saveTheHarvest, makeStory(cubionsLongWayHome), lastKnownPosition, castleDefense, peekaboo]
  .filter(g => !(inApp && FROM_STORE.has(g.id)));
/* Owner-only measurements: in the owner's menu (or ?debug&hidden=1), never in the catalogue the tests walk. */
/* (Tiny Dash is a test game for now - Settings > Testing > Test games - until the owner has played it) */
/* (Look-off: the same short Run game in four graphics styles, switched live with the keys 1 to 4: src/lookoff/README.md) */
/* (Ninja Course, the first Course game, 0103: a test game too: owner-only, never on Home or All games until the owner has played it) */
/* (Colour It In, a calm colouring book painted with the arms: a test game too, until the owner has played it) */
/* (Bunny Blanket, a team-up game (docs/bunny-blanket/README.md): two children hold one blanket between them; a test game until the owner has played it) */
/* (River Row, a paddling race (docs/rowing-race/README.md): a test game to compare with Rocket Race on the TV; not on Home) */
/* (White Water, a team rafting game (docs/white-water/README.md): the whole team in one raft, a paddle each, lean together to turn; a test game to compare with Rocket Race) */
/* (Glow Beats, a move-to-music rhythm game (docs/glow-beats/README.md): glowing pads in each child's colour, tapped on the beat of its own song; a test game until the owner has played it) */
export const LABS = [peekabooLab, padLab, mirrorCubo, tinyDash, ninjaCourse, colourItIn, bunnyBlanket, rowingRace, whiteWater, glowBeats, lookOff];
export const byId = (id) => GAMES.find(g => g.id === id) || LABS.find(g => g.id === id);
/* Waiting for the owner to let you in: these two, built in, to play
   meanwhile. The rest - and the Store, and Create - open once you're in. */
export const STARTER_GAMES = ['pop-party', 'sky-painter'];
