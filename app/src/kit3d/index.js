/* The 3D kit (decision 0074): soft and cute real 3D with three.js, for games that move through a space (Run games: Tiny Dash). One import for the pieces; README.md and docs/kit-3d.md say how a game's art is made from them.
   No outlines, palette colours by name only, no model files, no network, no camera picture. */
export { LOOK, CAM } from './look.js';
export { TIERS, Governor, makeCanvas, makeRenderer, litMaterial, glassMaterial, blobTexture, webglAvailable } from './gl.js';
export { col, pastel, shapes, Parts, starGeo, smoothed, disposeTree } from './geo.js';
export { LP, blocks, teddy, rings, dollhouse, crayonBox, toyBox, train, track, ballGeo, crayonGeo, lump, bridgeGeo, bridgeTrain, starTreat, sweetTreat, SWEET_COLS, STAR_COLS, BRIDGE3 } from './toys.js';
export { buildCharacter, poseCharacter, faceTo, disposeCharacter, setGhost, hatColour, lookKey, PROPORTIONS, POSES, ACCESSORIES } from './character.js';
export { MODELS3D, wearParts } from './accessories3d.js';
export { FLAT, makeCam, project, toScene, layoutOf, laneX, lanesOf, RH_FRAC, FEET_FRAC } from './mapping.js';
export { Director } from './director.js';
export { createArt, dxFor, TUMBLE, LEAP } from './run-art.js';
export { POLISH, POLISH_TIERS, POLISH_SWITCH, createPolish, pictureSize, dprOf, skyFog } from './polish.js';
export { createStudio } from './studio.js';
export { show3D } from '../toolbox/under-stage.js';               /* the last line of a 3D game's draw: show3D(c, canvas, W, H), never drawImage */
export { createBench, BENCH } from './bench.js';
export { createSpring3D, SPRING3D, meadowH } from './spring3d.js';
export { createSummer3D, SUMMER3D, SUMMER_THINGS, beachH, shoreZ } from './summer3d.js';
export { pictureHouse, HOUSE } from './picture-house.js';
export { startTheme3D, THEMES_3D, BASE_MODELS } from './theme-starter-3d.js';
export { flatPicture } from './flat.js';                 /* a still place under a still camera, as one flat picture (2027-01-02) */
export { SUNNY, painted, richer, deeperSky } from './sunny.js';                 /* the sunny painted 3D look (the owner, 2026-12-15) */
export { Board3D, road3D, spaces3D, BOARD3D } from './board-game-3d.js';   /* the board game look in 3D (0216) */
export { crystalCube3D } from './crystal.js';                      /* the rainbow crystal cube, a treasure from Cubo's homeland (Cubo's Board Game's prize, 2026-12-26; any game) */
export { dressMeadow, arrowSign } from './meadow-dress.js';             /* a richer meadow round any board's path: sandy path, soft grass, flowers, bushes, signs (2026-12-26) */
