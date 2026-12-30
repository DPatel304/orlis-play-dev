/* The 2D kit (decision 0074): the one entry point for the painted 2D look, for games on a fixed stage (Pop Party, Sleepy Bear, Sky Painter...).
   Nothing is moved or rewritten here. Every name below is the very same object as in the file it lives in (app/test/kit2d.test.mjs checks that),
   so a game that imports from here and a game that imports from the old place draw exactly the same thing.
   The guide is docs/kit-2d.md. Colours are palette names only (`color('touch.sunflower')`); no raw colour codes in this file or in a game. */

/* ---------- 1. The palette (0040, 0069, 0073): colours by name ---------- */
export { PALETTE, WORLDS, TONES, tone, color, alpha } from '../games/assets/palette.js';

/* ---------- 2. The cube character (0042, 0073): looks, the four crew looks, and the drawers ---------- */
export { PARTS, FAVS, CUBO, CUBO_PLAYS, CUBO_COLOUR, cubo, normalizeLook, storable, isPaletteName, nearestFav, surprise } from '../toolbox/look.js';
export { GENERIC, genericLook, makeCrew, crew } from '../toolbox/crew.js';
export { installPaperCut } from '../toolbox/paper-cut.js';                /* the thin paper edge and soft shadow round characters; call once at start-up */
export { setPaperCut, head, body, sideBody, portrait, figure, cuboFigure, poseBounds, paintedLight, limb as cuboLimb, stompRig, STOMP_RATE, blinkAt } from '../toolbox/avatar-art.js';

/* ---------- 3. Juice: motion and effects (docs/juice.md) ---------- */
export {
  clamp01, easeOutQuad, easeOutCubic, easeInOutCubic, easeOutBack, easeOutElastic, spring, createTweens,   /* easing and tweens */
  jumpPose, landSquash, boing,                                                                              /* squash and stretch */
  CAPS as FX_CAPS, createFx,                                                                                /* particles: sparkle, dust, confetti, lines, trail */
  createFlyUps, pillBump,                                                                                   /* a "+1" flying to the score pill */
  HITSTOP, createHitStop, CAMERA, createCameraLife,                                                         /* hit-stop and a gentle camera */
  hashId, idleOf, cardBounce, clockPulse, starLand                                                          /* idle life and small UI motion */
} from '../toolbox/juice.js';

/* ---------- 4. Speed: bake once, copy many times (docs/draw-speed.md) ---------- */
export { sprite, peek, again, clearSprites, spriteStats, vband, vbandIn, scaledTo } from '../toolbox/draw-cache.js';

/* ---------- 5. Flat props (the playroom's toys and their blocks), and the baked-picture helpers ---------- */
export { TOY_NAMES, toySprite, putXY, footprint, warmToy, bake, isBaked, spritePic, cube, stackOf, Playroom } from '../toolbox/playroom.js';

/* ---------- 6. Pop Party's painted scene and its balloon animals ---------- */
export { Scene, lighting, skyTop } from '../games/pop-party-scene.js';
export { ANIMALS, animalParts, touches, animalCol, drawAnimal } from '../games/pop-party-animals.js';

/* ---------- 7. Hand glow orbs (0062) ---------- */
export { FEEL, Orb, Bursts, HandFeel, drawOrb, drawTrail } from '../toolbox/handfeel.js';

/* ---------- 8. The HUD (shared with the 3D kit) ---------- */
export {
  hud, drawShellHud, spoken, HINT_SECS, hudZones, clearOf, underHud,                                       /* the shell draws; a game answers hud() */
  scorePill, healthPill, chip, statusBar, meter, badge, goalBar, clockPill, sayBubble, noticePortrait       /* the six piece types, drawable alone */
} from '../games/hud.js';

/* ---------- 9. Cubo's move cards (shared with the 3D kit) ---------- */
/* the art slots (pictures by name, with the code art as the fallback; the Art picker, ?artpick): docs/kit-2d.md, "Art slots" */
export { SLOTS, FILES, chosen, picksNow, setPick, aiOn, pic, drawPic, treeAt, tinted, drawTinted, recoloured, drawRecoloured } from '../toolbox/art-slots.js';
export { moonlit, litCloud } from '../toolbox/sunlight.js';
export { layersOn, drawLayer, ridgeAt } from '../toolbox/layered-ground.js';
export { THEMES, themeOn, drawTheme } from '../toolbox/themes.js';
export { winterLand, snowPine } from '../toolbox/winter-land.js';
export { startTheme, themePieces, THEME_KIT, VIEWS, BASE, BASE_GROUPS, baseFor } from '../toolbox/theme-starter.js';
export { CARD, MOTION, POSES, POSE_NAMES, FACES, FACE_NAMES, frameAt, drawCard, drawHelper, figureCard, CARD_HOLD, cardTucker } from '../games/figure.js';
export { drawPad, drawCue, cueStep, hexPath, PAD_R, SNAP_BEATS, CUE_FAR } from '../toolbox/glow-pad.js';   /* the glow pad: one hexagon drum pad, any colour (moved from Glow Beats, 2026-12-14) */
export { drawPop, popBehind } from '../toolbox/touch-pop.js';
export { BOARD_TILT, SEASONS, ringSpots, boardGround, boardRoad, boardSpace } from '../toolbox/board-game.js';
export { flower, drop as rainDrop, splash as rainSplash, rainCloud, petal, STAGE_H as FLOWER_STAGE_H } from '../toolbox/garden.js';   /* the garden pieces: a flower in three stages (painted, recoloured), rain, a rain cloud, a petal (Garden Grow, 2026-12-14) */
/* ---------- 10. The hedgehog behind a rock, and its garden clearing seen from above (Hedgehog Hollow; moved to the kit for its cover, 0151) ---------- */
export { hedgehog, paws as hedgehogPaws, dizzyStars, burrow, dugEarth, garden as hedgehogGarden, CLEARING, GARDEN } from '../toolbox/hedgehog.js';
/* ---------- 11. The bear cub popping up from behind cover (Bop the Bears, 2026-12-17; in the kit for its cover, 0151) ---------- */
export { popBear, bearCrown, goldGlow, BEAR_TALL, FACE_AT } from '../toolbox/pop-bear.js';
/* ---------- 12. The rainbow crystal cube, a treasure from Cubo's homeland (Cubo's Board Game's prize, 2026-12-26; any game; 3D twin in kit3d) ---------- */
export { crystalCube } from '../toolbox/crystal.js';
/* ---------- 13. The hearts a child has left, in a row at their feet (Cosmic Cubo, Ninja Course) ---------- */
export { hearts } from '../toolbox/lives.js';
