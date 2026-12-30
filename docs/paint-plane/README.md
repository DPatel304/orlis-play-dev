# Cosmic Cubo (Paint Plane until 2026-12-23)

**Tougher (decision 0274, 2026-12-28):** the first 30 s cost nothing; then waves and sparks grow for each child who is doing well and ease when they are popped; a wave per player; a heart back for everyone at 1:03 and 2:01; the Robot King has to be beaten by 2:55 or he gets away. Rig numbers are in the record. Where a section below says the boss always wakes, or out for the round, this wins.

**Now in space at night, the Glow Beats theme (decision 0226, 2026-12-23):** jellyfish, Gumdrops (little aliens), the Giant Alien halfway and the Robot King (a Block Bot) at the end, in full colour; glowing shots; Outer World's song. Art: `app/src/games/paint-plane/space.js`. The rules and timing are as below; where a section says eraser, crumb, grey or cloud, this wins.

**Now up in the clouds (decision 0214, 2026-12-22):** each child's own Cubo flies face down with arms out like a plane (no pencil, no wings) through a calm sky of painted clouds. The erasers, paint, hearts and rules are as below; where a section says pencil or map, this wins.

**Update (decision 0138, 2026-12-09):** three lives each (hearts beside the pencil); the third pop and that pencil is out for the round; when everyone is out the round ends. Gentler to match: drifting erasers and no fire back for the first 30 s, fewer and slower crumbs, falling crumbs only boing, a thinner pencil to bump.

**Update (decision 0134, 2026-12-09):** painted erasers pop and vanish; erasers weave (minis swoop, erasers zig-zag, chunky ones strafe, golden ones loop, some later waves dive); the crayon star and rainbow drop are replaced by one power-up, a green circle with a white up-arrow, caught at 0:11, 0:43, 1:39 and 2:12: the first makes your pencil fire faster, the second faster still, the third gives three dots at a time; gold pips under the pencil show the step, and it is kept all round.

**Now the desk set, level 1 (decision 0133, 2026-12-09):** coloured pencils over an adventure map in line art that never changes colour; all erasers (mini, eraser, chunky, golden) that flick crumbs back; the Big Eraser halfway boss at 1:28 (stops mid-sky for 20 s); the Eraser King at 2:24; crayon star and rainbow drop gifts. Art: `app/src/games/paint-plane/desk.js`. The sections below describe the earlier grey-town version where they differ.: fly toy planes over a grey town and paint its real colours back (LABS)

Status: **built, in LABS** (Settings > Testing > Test games), replacing Twinkle Sky (decision 0124; the Scroll type, 0121). The owner's
answers (2026-12-08): Paint Plane **replaces** Twinkle Sky, and the paint brings back the town's **real** colours (red roofs, green trees,
blue pond), not the children's own colours; keep the Big Balloon's face; different enough from Sky Painter; planes half the size and
closer to the bottom; more variety below (four places in a round).

**Pitch.** Each child flies a little toy plane up over a sleepy town that has lost its colour, seen from above, at the bottom of
the screen. Step side to side and your plane follows you; it drops paint by itself. Where paint lands, the town gets its real colours
back: a roof turns red, a tree green, the pond blue, with a quick ring of your own colour so you can see it was yours. Grey drizzle
clouds drip slow grey drops that only bounce you with a soft boing. Paint gifts give you triple paint or a buddy plane. Reach up with
both arms for a Rainbow Burst that paints the whole screen at once. Then the Big Balloon drifts in, a giant grey hot-air balloon, sleepy:
everyone's paint fills one shared bar, a stripe of colour comes back at a time, and it wakes up grinning. At the end the camera rises
and the whole town shows in its colours.

**Where the idea came from (0116).** The owner asked for a shmup; this is the same game as Twinkle Sky with a new theme. We borrow
only the genre's mechanics (a scrolling field, a craft that fires by itself, waves, power-ups, a big one at the end). Ours: nothing is
shot or broken, paint only brings colour back; no lives, no game over; the "boss" is a balloon you wake up with colour; steered with the
whole body; up to four children share the sky. No name, plane, level or look from an existing game. **Overlap to note:** Sky Painter
(a starter game) is also about painting to reveal a picture, but there you paint the sky with your arms on one still picture; here you
fly and aim. The menu lines will need to keep them apart.

## The Game Brief
- **Type:** Scroll (0121), `app/src/games/types/scroll.js`, unchanged: the same moves, timing, Super Star rules and rig hooks as
  Twinkle Sky. Mostly new data and new art. **Moods:** move, versus. **Players:** 1 to 4. LABS only.
- **Moves (body tracking only), `noHands: true`:** **side** (main, the plane sits above where you stand, from the hips) and **reach
  up** (both arms up = Rainbow Burst, `tracking/arms-up.js`). Nothing else.
- **Shots:** paint drops in your colour, every ~0.3 s, straight up. Gifts: **Triple paint** (8 s) and **Buddy plane** (10 s).
- **Things to paint (the Scroll type's targets):** houses (one drop), trees and gardens (one), cars (one), the pond and the park (two),
  the golden fountain at 0:21 (worth three). A painted thing shows its real colours from the palette (roofs `earth.brick`, `earth.clay`,
  `earth.plumRoof`, `sea.deep`, `thing.cocoa`; trees `meadow.*`; water `sea.*`; cars `toy.*`) and the ground round it turns green too.
  Roads stay grey (real roads are grey); their lines and kerbs come back.
- **Drizzle clouds:** grey puffs with a pout, two drops to turn them white and smiling; they drip slow grey drops. A bump is a squash,
  `boing!` and three little stars; nothing is lost, the plane keeps flying and keeps its gift.
- **Rainbow Burst (the Super Star):** charged by your own landed paint (a gold ring round your propeller fills), 2-3 a round as the owner
  set for Twinkle Sky, arms up to fire: a rainbow wave rolls up and paints everything on screen; the points are yours.
- **The Big Balloon (0:54-1:16):** a giant grey hot-air balloon, eyes shut, snoring "z". Every drop that lands fills one shared bar; its
  eight stripes come back from the middle out (`thing.scarlet`, `ui.gold`, `thing.teal`, `thing.orange`); its eyes open and it grins.
  The bar always fills by 1:16, however few drops land.
- **Score:** each child's own (as Twinkle Sky was built): `tally()` per child, `winner()` the most; no numbers in play with two or more.
- **Sound:** the Orlis music, no new song; existing effects (a splat or pop for paint, `boing`, `whoosh` for the burst, the fanfare).
- **Grey:** the town is drawn once in colour and shown through a grey filter; paint cuts holes in the grey. One set of art, and the
  colour that comes back is exactly the real one.

## Timeline (90 s, `brief-timeline.json`; `node tools/pacing-check.mjs ../docs/paint-plane/brief-timeline.json` passes all 11 rules)
| Time | Zone | What happens | New move | Energy |
|---|---|---|---|---|
| 0:00 | Town | Houses, shops, trees and cars scroll down; step to line up and paint them. 0:11 Triple paint. 0:21 the golden fountain. | side | warm |
| 0:25 | Park and river | Trees, ponds, flower beds, playgrounds, drizzle clouds in zig-zags. 0:32 a parade of ducklings. About 0:34 the first Rainbow Burst. 0:43 a Buddy plane. | reach up | build |
| 0:50 | Farm | Barns, hay, cows, tractors. 0:54 the Big Balloon drifts in; paint fills the bar a stripe at a time. 1:05 it giggles. | | peak |
| 1:15 | Fairground | 1:16 the balloon is all colour and wakes up; the whole town turns colour; ice-cream carts all over; a last Rainbow Burst; 1:27 hooray. | | finale |

## As built (2026-12-08, second version: decision 0126)
The owner played the first build and asked: smaller shots, paint the things in the air not the ground, the ground brightening as the gloom is
cleared, fewer words, the boss not overlapping things after the fight, and a 3-minute level with no timer.
- **Gloom to paint:** everything flying is grey and glum until painted, then bursts into its real colours, smiles and floats off: balloons (one drop), kites (one, quicker), drizzle clouds (two, they drip slow grey drops that only bounce you), blimps (three, a stripe of colour at a time). Gifts: triple paint, buddy plane, golden balloons (worth three).
- **The ground** is never painted; each run of it (town, park, farm, the river, the fairground) starts grey and lights up as about 24 things are painted over it (8 more per extra child). When the Big Balloon wakes, everything is in colour.
- **Smaller drops:** 0.011 of the picture's height (Twinkle Sky's stars were 0.018).
- **No words in play** (no hints, no captions for the Rainbow Burst or the balloon). The How to play card, the move card and the results are the shell's.
- **The Big Balloon floats up and away** 2.5 s after it wakes; golden balloons then come down.
- **3:00 with no clock** (exception to 0115 for this game, 0126): town 0:00, park 0:30, a calm meadow 1:00 (rest: golden balloons drift by), farm 1:20, a kite festival 1:50, a calm river 2:00, the fairground 2:20 with the Big Balloon from 2:24 (always wakes by 2:46), finale 2:45-3:00. The clock is hidden and there is no countdown; the round ends with Finished! (`finishLine`).
- **Planes** half the size of Twinkle Sky's pods, at 0.92 of the height (owner, first build).
- **Rig** (`node tools/playtest.mjs --games paint-plane --lineups 1c,2m,3m,4m --seeds 1,2,3 --fresh`): each child fired 3-6 Rainbow Bursts, mostly 4-5 (the 2-3 per 90 s the owner set); the balloon woke every run (2:40-2:46); every child scored; the longest stretch with no point 5-9 s (in the calm stretches).
- `node tools/pacing-check.mjs paint-plane` passes all 11 rules of the full 3:00 profile (two rests). Tests: `app/test/paint-plane.test.mjs` (19).

- **Lean to steer** (owner, decision 0128): the move card and How to play show a lean; the rig, leaning toward the next thing, still gives each child 3-6 Rainbow Bursts a round (mostly 4-5).

## How the motion is read
- **The gloom fires back** (owner, 2026-12-09; decision 0132): from 0:15 every grey thing shoots a grey blob at the nearest plane (every 2.2-3.6 s each, at most two aimed blobs per plane on screen, aimed with a capped sideways speed so moving dodges). A plane hit by a blob or a drop, or flying into grey gloom, pops into confetti in its colour and is back 2 s later, blinking safe for 1.5 s, with its score, charge, triple paint and buddy kept. Rig: a solo child is popped about 15-20 times a round, four children about 2-9 each.
- Steering: **lean to steer** (owner, 2026-12-08; decision 0128): `tracking/lean.js` (the shoulders' middle against the hips', in body widths, with a dead zone so standing and swaying do nothing). Upright, the plane stays where it is; stepping sideways without leaning does not steer. **Tuned for the TV** (owner, 2026-12-08: "lean to steer doesn't seem to be working at all"): the first build used lean.js's own scale, which ignores anything under 0.3 body widths and needs 0.85 for full speed (it is wide enough to ignore a runner's sway). A child's ordinary sideways lean of 10-15 degrees is only about 0.25-0.35 body widths, so it read as nothing, and the tests had only checked huge leans. Now the Scroll type reads LeanWatch's raw lean on its own gentler scale (`LEAN` in `types/scroll.js`): nothing under 0.1 body widths (tracking jitter), full speed (1.2 screen widths a second) from 0.4 (about 15 degrees). If the hips drop out of view, the shoulders are read against where the hips were last seen. The tests now lean by 0.02-0.03 of the picture (8-12 degrees) and check that jitter alone does not move the plane. Body points only. (The first builds steered by where the child stood, from the hips; the brief above still says so.)
- Arms up: `tracking/arms-up.js` (both wrists over the head for 0.2 s). No hand orbs (`noHands: true`).

## Where it is
- The game: `app/src/games/paint-plane/game.js`; its art: `app/src/games/paint-plane/art.js`; the type: `app/src/games/types/scroll.js`; the cover in `app/src/toolbox/covers.js`; the rig's player and probe in `app/tools/playtest/rig.mjs` and `app/tools/playtest.mjs`.

## Not checked yet
- The real TV and real children: whether the grey reads as "waiting for paint" and not just dull, how far they lean and whether the glide speed suits them, whether 2-3 Rainbow Bursts feels right.
- The shell's move card (bottom left) covers the leftmost plane while it shows; worse now the planes are lower.
- Whether three minutes without a clock holds a family, and whether the smaller drops are too hard for the youngest (the rig aims well).
- Pixel ratio 2 stills were not taken for this build (the capture tool's long ratio-2 runs timed out for Twinkle Sky); the 960 x 540 round video and 1920 x 1080 stills are at ratio 1.

## Pictures
`stills/`: from the first build (painted ground; superseded). A full round of the second version is in the project files as `orlis/paint-plane/paint-plane-v2-round.mp4`. 

## Mock-ups (before the build)
`mockups/`: cover, solo (one child: step to steer, a roof gets its colour back, their count), four (four planes, splats in real colours
with each child's ring, a buddy gift, triple paint), burst (Rainbow Burst), bump (a grey drop, boing), boss (the Big Balloon half
coloured, the shared bar), finale (the whole town from higher up), sheet. Drawn by `app/tools/paint-plane-mock.mjs` (run from `app/`);
the timeline by `make-timeline.mjs`.

## The owner's answers to the mock-up questions
- The Big Balloon's sleepy face: keep. Sky Painter overlap: different enough.
- The finale's camera rise over the town was not built; instead the whole town turns colour when the balloon wakes.
