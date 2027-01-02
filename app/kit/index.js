/* The Orlis game kit (0140): the one thing a game imports from the platform.

   Every game - ours on Home and in LABS, and later outside creators' - is built against this list and nothing else in
   app/src. A game that needs something not listed here gets it added here first (an owner's OK: this is a shared system).

   The rules (0140):
   - Names are added, never removed or changed in a way that breaks a game. An old name is marked deprecated in its comment,
     keeps working, and points to the new one.
   - Every name is the very same object as in the module it comes from (app/test/game-kit.test.mjs checks it), so moving a
     game onto the kit changes nothing it draws or does.
   - 3D is its own entry, kit/3d.js, so a 2D game never loads three.js.
   - Inside the Store's sandbox the camera and sound engines are stand-ins (kit/runtime/, kit/build-orlis.mjs): a game
     gets the players' body points and asks for sounds; it never reaches the camera, network or storage.

   The reference, part by part, is docs/game-kit.md. */

/* ---------- 1. Drawing in 2D: the whole 2D kit (palette, the cube character and crew, juice, sprites, hand orbs, HUD, move cards; docs/kit-2d.md) ---------- */
export * from '../src/kit2d/index.js';

/* ---------- 2. The players and their moves ---------- */
export { pose, BONES, MAX_PLAYERS, headOf } from '../src/tracking/pose.js';    /* pose.players(): each seat's body points */
export { L, PLAYER_COLORS, PLAYER_FAVS } from '../src/tracking/pose-shared.js'; /* landmark numbers and the four player colours */
export { tuned } from '../src/tracking/tuning.js';
export { JumpWatch, HOP } from '../src/tracking/jump.js';
export { LeanWatch } from '../src/tracking/lean.js';
export { ArmsUpWatch, armsUpOf } from '../src/tracking/arms-up.js';
export { ArmsOutWatch } from '../src/tracking/arms-out.js';
export { DuckWatch } from '../src/tracking/duck.js';
export { WaveWatch, handsFrom } from '../src/tracking/wave.js';
export { RunWatch } from '../src/tracking/run-in-place.js';
export { StepWatch } from '../src/tracking/side-step.js';
export { ClimbWatch } from '../src/tracking/climb.js';
export { ClapWatch, CrankWatch, HugWatch, MarchWatch, MoveWatch } from '../src/tracking/gestures.js';
export { Reach, reaches, measure } from '../src/games/reach.js';             /* how far each child can reach, from their own body */

/* ---------- 3. Sound and music ---------- */
export { sfx, music } from '../src/audio/sound.js';
export { SOFT, accentPulse, beatAt, pulseOf, secsPerBeat } from '../src/audio/beat.js';
export { BeatClock, AUDIO_OUT } from '../src/audio/beat-clock.js';
export { songFor, songPlayer, songById, pickedSong } from '../src/audio/songs.js';
export { COUNTDOWN_CUE, COUNTDOWN_WORDS } from '../src/audio/cues.js';
export { voice, lineTime } from '../src/audio/voice.js';
export { SONG_DATA } from '../src/audio/songs/data.js';                       /* the songs' notes and beats, for a game that moves to its song */

/* ---------- 4. A round: scores, moments, the results stage, the picture library ---------- */
export { scores, fxState, POP_FONT, POP, popText, popLook, drawScorePop, Juice, clamp, lerp, skipTo, spreadOut } from '../src/games/common.js';
export { rgbOf } from '../src/games/pop-party-scene.js';                       /* a palette colour as [r, g, b] */
export { BURST_SECS } from '../src/games/round-end.js';                        /* how long the end-of-round burst lasts */
export { MOMENT, momentLife, cleanMoment, MomentRun, momentStamp, MomentSlot } from '../src/games/moments.js';
export { ResultsStage, DESIGN_W, DESIGN_H, FONT, lettering, standLandmarks } from '../src/games/results-stage.js';
export { layoutDocks } from '../src/games/hud.js';                            /* (the rest of the HUD comes with the 2D kit) */
export { gridOf, slot } from '../src/games/grid.js';
export { PACING } from '../src/games/pacing.js';
export { FRAME, FPS_DEFAULT } from '../src/toolbox/frame-rate.js';            /* how often the app means to draw (FRAME.ms): 30 a second unless a game says fps: 60 */
export { assets, lock, unwrap } from '../src/games/assets/index.js';
export { drawSun, sunPainted, SUN_EYES } from '../src/games/assets/props.js';                    /* the painted sun every outdoor game shares */

/* ---------- 5. Avatars and the screen around a game ---------- */
export { Avatars } from '../src/toolbox/avatars.js';
export { awaySign } from '../src/toolbox/avatar-art.js';
export { shown, unseen, seatColour } from '../src/tracking/away.js';                /* a player the camera can't see: still on screen? grey yet? their colour (0279) */
export { KID_SKINS, drawKid } from '../src/toolbox/kids.js';
export { hatHeight, wornOf, drawBackLayer, drawTorsoFront, drawHeadFront } from '../src/toolbox/accessories.js';   /* what a child wears, for a game that draws its own Cubo (Ninja Course) */
export { handsMode } from '../src/toolbox/handsmode.js';
export { PAGE_S } from '../src/toolbox/transition.js';

/* ---------- 6. Game types: a game written as data plus its art, the engine runs the round ---------- */
export { createScrollGame } from '../src/games/types/scroll.js';                     /* Scroll: a side-scrolling flyer (Cosmic Cubo) */
export { createRunGame } from '../src/games/types/run.js';                         /* Run: a runner game down a route of zones (Tiny Dash) */
export { makeRoute, M, speedOf, steerRange, lanesFor, LANE, WAGON, WORLD, RUN_JUMP } from '../src/games/types/run-route.js';

/* ---------- 7. Object looks: what a balloon, an apple or a toy wears (pattern and colours) ---------- */
export { lookFor, randomLook, lookOfColour, drawLook, paintRainbow, lookBit, objectColours, OBJECT, PATTERN } from '../src/games/balloon-look.js';

/* ---------- 8. The river set (Rapid Riders, Big Swing, Apple Catch, Pip's Way Home, Tumble Town): rowing and leaning, the river and its things ---------- */
export { hearKeys } from '../src/tracking/keys.js';   /* a game's testing keys */
export { newPaddler, paddleStep, swingOf, readFlow, shoulders, handsMid, ramp, STROKE, GLIDE, FLOW_SHARE, SIDE, ANY } from '../src/tracking/paddle.js';   /* reading a paddle stroke */
export { torsoLean, leanUnit, leanOf as riderLeanOf } from '../src/tracking/rider-lean.js';   /* a child's lean, -1..1 (riderLeanOf: with the shoulders' drift and the mouse; not tracking's leanOf) */
export { riverWorld, fishJump, dock, mist, splash, lilyPad, reeds } from '../src/kit2d/rowing.js';
export { raft, seatsFor, bladeNow, raftWake, noseWave, gem, coin, rubberDuck, buoy, gateLine, log, boulder, fallLip, plunge, ring, gateStar, rushLines, beachBall, swimRing, barrel, bumper, crocodile } from '../src/kit2d/raft.js';
export { bird } from '../src/kit2d/rocket.js';
export { penguin } from '../src/kit2d/penguin.js';   /* the penguin of Pip's Way Home */

/* ---------- 9. Body angles: a body's limbs as angles, compared with a shape (Toy Works, Dance Like Cubo, the tracking test) ---------- */
export { limbAngles, angleDiff, visOf, SEEN } from '../src/tracking/body-angles.js';

/* ---------- 10. The cube kid: the shapes a child can make, matching a body to one, and the cube kid drawn in a pose (Toy Works, Dance Like Cubo) ---------- */
export { CubeKid } from '../src/toolbox/cube-kid.js';

/* ---------- 11. A canvas to paint on (2026-12-17): the page's own, or an OffscreenCanvas in a downloaded game's sealed worker, so a game that bakes
   a picture of its own (a sprite, a texture, a still) does it the same way built in and downloaded. null where there is no canvas (Node). ---------- */
export { newCanvas } from '../src/toolbox/draw-cache.js';
