# Twinkle Sky: fly up the sky, pop balloons with stars and cheer up a grumpy cloud (brief, mockups only)

Status: **brief and look stills for the owner's review. Nothing is built.** (Rule 3 of the `new-orlis-game` skill.) "Twinkle Sky" is a working name.

**Pitch.** Each child rides a little star-pod up a sunny sky, seen from behind at the bottom of the screen. Step side to side and
your pod follows you; it fires stars by itself. Stars pop drifting balloons and turn grumpy little rain clouds into smiling white
ones. Gift stars give you a triple shot or a star buddy. Reach up with both arms for a Super Star that cheers up the whole screen.
At the end comes Grumbles, a big pouty storm cloud: everyone's stars fill one cheer-up bar, a clap sends a big cheer, and Grumbles
beams, the sun comes out and a rainbow ends the round. A raindrop only bounces you with a soft boing.

**Where the idea came from (0116).** The owner asked for a shmup (a "shoot 'em up"). We borrow only the genre's mechanics:
a scrolling playfield, a craft that fires by itself, waves of things in patterns, power-ups and a big one at the end. Ours: nothing
is shot or destroyed (stars pop balloons and cheer clouds up), no lives, no game over, no bullets to dodge (only slow, soft
raindrops), the "boss" is a sad cloud you make happy, it is steered with the whole body, and up to four children share the sky.
No name, ship, enemy, level or look from any existing game.

## The Game Brief
- **Type:** fixed-stage 2D kit, closest to **Catch/Pop** (things come to you; you line up under them). Vertical: the sky scrolls
  down, the pods stay along the bottom. **This may count as a new game type** (a scrolling stage with automatic shots);
  see the questions. **Moods:** move, team. **Players:** 1 to 4. LABS only.
- **Moves (body tracking only, 0116), `noHands: true`:**
  - **side** (main): your pod sits above where you stand, read from the hips' position across the picture (body points only, as Pop Party reads hands; `tracking/side-step.js` and `lean.js` are the fall-backs). Step or lean and it follows.
  - **reach up** (new at 0:22): both arms up = Super Star (`tracking/arms-up.js`). Charged by popping; about every 12 s.
  - **clap** (new at 0:58): the big cheer at Grumbles (`tracking/gestures.js`).
- **Shots:** stars in your colour, every ~0.3 s, straight up. Gift stars (a power-up floats down; fly into it): **Triple star**
  (three at once, 8 s) and **Star buddy** (a little star friend flies beside you and fires too, 10 s).
- **Things in the sky (object colours only):** Pop Party's patterned balloons (pop with one star), grump clouds (two stars; they
  turn white, smile and float off), raindrops (slow, big; a bump is a squash, a `boing` and three little stars round your head,
  nothing taken away). Waves come in shapes: lines, a V, a zig-zag, a balloon snake, a ring.
- **Grumbles (the finale, 0:54-1:30):** a big storm cloud with a pout. Every star that lands fills one shared cheer-up bar (no
  per-child numbers). His face eases from pout to wobbly to beaming as it fills. The bar always fills by 1:16, however few
  stars land: nobody can fail to cheer him up.
- **A bump (0013, 0070):** soft bounce only; the pod keeps flying, keeps its power-up, nobody is out, nothing restarts.
- **Score:** a team game as planned: popped balloons and cheered clouds per child are `tally()` (rows `quiet: true`), the total is
  `teamTotal()`: one shared stand and "We did it!" (0088, 0112). No numbers in play with 2+ children; a child alone keeps their count.
- **Sound:** the Orlis music plays; **no new song** (0116). Existing effects: a pop for balloons, `twinkle` for a cheered cloud,
  `boing` for a bump, `whoosh` for Super Star, a fanfare for Grumbles beaming. No voice (0082).
- **Setting:** a bright day sky, the sun upper left, soft clouds sliding down past you with speed streaks; darker toward
  Grumbles, then the sun and a rainbow (object colours and gold, never a player colour).

## Timeline (90 s, `brief-timeline.json`; `node tools/pacing-check.mjs ../docs/twinkle-sky/brief-timeline.json` passes all 11 rules)
| Time | Zone | What happens | New move | Energy |
|---|---|---|---|---|
| 0:00 | Sunny sky | Balloons drift down in lines and V's; step to line up under them. 0:11 a Triple star. 0:21 the Super Star glows. | side | warm |
| 0:22 | Sunny sky | Reach up: the first Super Star. | reach up | warm |
| 0:25 | Cloud bank | Grump clouds in zig-zags drop slow raindrops; balloons in between. 0:32 a balloon snake. 0:43 a Star buddy. | | build |
| 0:50 | Grumbles | 0:54 Grumbles rolls in; stars fill the cheer-up bar. 0:58 Clap to cheer! 1:05 he giggles. | clap | peak |
| 1:15 | Rainbow | 1:16 Grumbles beams; the sun comes out; a last Super Star together, confetti, 1:27 the rainbow arch. | | finale |

## Questions for the owner
1. **How four children share the sky:** (a) free: each pod sits above where its child stands, so they spread out by themselves
   and can cross (as mocked), or (b) four lanes, each child steering only inside their own quarter.
2. **Team or own score:** one shared total and "We did it!" (as planned), or each child's own count with a winner at the end?
3. **Game type:** a scrolling stage with automatic shots is new. Build it as its own small game type (reusable for other
   scrollers), or as a one-off Catch/Pop game?
4. **The special move:** arms up for Super Star and a clap for Grumbles (as planned), or arms up only?

## Pictures
`mockups/`: cover, solo (one child, a V of balloons), four (grump zig-zag, power-ups), super (arms up: Super Star), bump (a raindrop boing),
boss (Grumbles and the cheer-up bar), finale (rainbow), sheet. Drawn by `app/tools/twinkle-sky-mock.mjs`; the timeline by `make-timeline.mjs`.
