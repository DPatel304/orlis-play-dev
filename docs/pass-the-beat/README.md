# Pass the Beat: take turns doing the call before the beat (brief, mockups only)

Status: **brief and look stills for the owner's review. Nothing is built.** (Rule 3 of the `new-orlis-game` skill.)

**Pitch.** A friendly drum hops from child to child on a park bandstand. Whoever has the drum gets the calls: a move card pops up
(Clap!, Jump!, Reach up!) and a ring in their colour closes in on the beat. Do it before the ring closes, the drum plays a happy
note, and the next call comes a little faster. After three calls the drum hops to the next child. Every so often the drum shouts
"Everybody!" and the whole room does one together. A miss is a funny boing, never an out.

**Where the idea came from (0116).** The owner asked for a turn-taking game that "plays like the old school Bop It". We borrow only
the mechanic: a call, a short window to do it, and a pace that speeds up. What is ours: the calls are body moves read by the camera
(no device, no buttons, no twisting or pulling), the thing passed is an on-screen drum character, the calls are shown as Orlis move
cards (no voice, no "___ it!" phrasing, no sounds from the toy), nobody is ever out, and the group "Everybody!" calls.

## The Game Brief
- **Type:** Catch/Pop family (a fixed stage, 2D kit), with turn-taking on top. **Moods:** move, versus. **Players:** 1 to 4. LABS only.
- **Moves (body tracking only, 0116):** clap (main, the existing clap watcher in `tracking/gestures.js`), jump (new at 0:19,
  `tracking/jump.js`), reach up (new at 0:52, `tracking/arms-up.js`). All three already have move cards. No finger or hand shapes.
  A clap is wrists coming together, so it is body points only. `noHands: true` (nothing is touched).
- **Turns:**
  - **1 child:** no passing. The calls come one after another and the speed meter steps up every three calls.
  - **2 to 4 children:** three calls a turn, then the drum hops (about 1 s, a whoosh) to the next seat in order. The child with
    the drum stands forward, bigger, under a spotlight in their colour with a ring on the floor; the drum sits by their head and
    the call card floats over them. The others stand a little smaller and back, still in full colour (grey stays "out of view").
    The next child has a small "Next" tag with a mini drum, so they get ready. Three dots under the active child count the turn.
  - **Everybody!** (a big moment, 0092) at 0:34 and in the finale: every child lights up and does the same call together.
    It keeps waiting children busy and gives everyone equal calls at the end.
  - Turns are planned so every child gets the same number of calls before the finale.
- **The beat and the speed:** the window starts at 2.4 s a call and steps down (a "Faster!" moment at 0:22 and 1:07) to about
  1.4 s in the finale. The speed meter (five little drums under the clock) shows it. The beat is the existing `drumHit` and `tick`
  sounds over the Orlis music; `speedup` marks each step. **No new song** (0116) and no new sound effect.
- **A miss (0013, 0070):** the ring closes, a soft `boing`, the card droops, the drum goes dizzy for a second with a few stars.
  Nothing is taken away, nobody is out, the next call still comes, and that child's next call is a touch slower.
- **Score:** a call done in time = one note, flying up in the child's colour. No numbers in play with 2+ children (0088); a child
  alone keeps their number. `tally()` is notes per child, `winner()` the most notes (-1 for a tie). Results are the shell's (0112).
- **Setting:** a sunny park bandstand: canopy stripes in `earth.clay`, string lights, a wooden stage, meadow hills. The drum is
  `thing.orange` with a `thing.cocoa` cord (gold `ui.gold` in Everybody!). Players' colours only on the players, spotlights and tags.

## Timeline (90 s, `brief-timeline.json`; `node tools/pacing-check.mjs ../docs/pass-the-beat/brief-timeline.json` passes all 11 rules)
| Time | Zone | What happens | New move | Energy |
|---|---|---|---|---|
| 0:00 | Warm-up | Clap only, slow (2.4 s a call). 0:10 the first hop: the drum jumps to the next child. | clap | warm |
| 0:19 | Warm-up | Jump joins the mix. 0:22 "Faster!": the speed meter steps up. | jump | warm |
| 0:25 | Faster | Clap and jump, turns passing. 0:34 **Everybody!** one call for all. 0:45 a golden drum: a double-note turn. | | build |
| 0:50 | Switch | 0:52 Reach up joins. 0:56 "Switch!": the drum passes the other way round. 1:07 "Faster!" again. | reach up | peak |
| 1:15 | Finale | 1:17 **Everybody, fast!** all three calls mixed at top speed, everyone together. 1:27 the drum bursts into confetti. | | finale |

## Open questions for the owner
1. Name: "Pass the Beat" (or "Drum Hop", "Your Turn Drum").
2. Three calls (clap, jump, reach up) like the toy's three, or add a fourth (duck or lean) at about 1:15?
3. One child alone: calls back to back (as mocked), or Cubo takes turns with them?

## Pictures
`mockups/`: cover, solo, two, four (the hop), miss, everybody, and sheet (all six). Drawn by `app/tools/pass-the-beat-mock.mjs`.
