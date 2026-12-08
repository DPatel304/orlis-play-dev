# Paint Plane: fly toy planes over a grey town and paint its real colours back (mock-up stage)

Status: **brief and look stills only, not built.** The owner's answers (2026-12-08): Paint Plane **replaces** Twinkle Sky (same
Scroll type, decision 0121), and the paint brings back the town's **real** colours (red roofs, green trees, blue pond), not the
children's own colours. Build nothing until the owner says yes to these stills.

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
| 0:00 | Grey streets | Rows of grey houses scroll down; step to line up and paint them. 0:11 Triple paint. 0:21 the golden fountain. | side | warm |
| 0:25 | Park and pond | Trees, the pond, gardens, drizzle clouds in zig-zags. 0:32 a parade of grey cars. 0:34 the first Rainbow Burst. 0:43 a Buddy plane. | reach up | build |
| 0:50 | Big Balloon | 0:54 the Big Balloon drifts in; paint fills the bar a stripe at a time. 0:58 a Rainbow Burst on it. 1:05 it giggles. | | peak |
| 1:15 | Painted town | 1:16 the balloon is all colour and wakes up; a last Rainbow Burst; 1:27 the camera rises over the whole painted town. | | finale |

## Mock-ups
`mockups/`: cover, solo (one child: step to steer, a roof gets its colour back, their count), four (four planes, splats in real colours
with each child's ring, a buddy gift, triple paint), burst (Rainbow Burst), bump (a grey drop, boing), boss (the Big Balloon half
coloured, the shared bar), finale (the whole town from higher up), sheet. Drawn by `app/tools/paint-plane-mock.mjs` (run from `app/`);
the timeline by `make-timeline.mjs`.

## When it is built
Twinkle Sky leaves LABS in the same change (its game and art files go; the Scroll type stays), with a new decision record for the replacement.

## Open questions for the owner
- The Big Balloon has a sleepy face that wakes up. Keep the face, or a plain balloon?
- The finale shows the whole town from higher up, under the shell's Finished! and results. Fine as the last 3 s?
