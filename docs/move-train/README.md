# Move Train: copy the growing chain of moves (brief, mockups only)

Status: **approved by the owner (2026-12-07): build it in LABS.** Name chosen by the owner. Owner's answers: the cards stay face up, the driver picks the new move, the train stops at 6 carriages (the default; the owner did not change it). Pass the Beat (the other idea) is dropped.

**Pitch.** A toy train puffs across a meadow, Cubo at the controls. Every carriage carries one move card. Each round a new carriage
rolls in and hooks on the back: Cubo hops down and shows its move, then everyone does the WHOLE train from the front, carriage by
carriage on the beat, from memory. Each move done in time drops a star in your colour onto that carriage as cargo. The train gets
longer and faster. A miss is a wobble and a puff of steam; the train never stops and nobody is out.

**Where the idea came from (0116).** The owner asked for a mix of Bop It and Simon Says with movements. We borrow only the
mechanics: copy what the leader does, a sequence that grows by one each round (a memory game), and a pace that speeds up. Ours:
no device or buttons, no "Simon says" words, no one is ever out or sent back to the start, the sequence is a train you can see,
and the whole family plays it together as one team.

## The Game Brief
- **Type:** Catch/Pop family (a fixed stage, 2D kit). **Moods:** move, team. **Players:** 1 to 4. LABS only.
- **Moves (body tracking only, 0116):** clap (main, `tracking/gestures.js`), jump (new at about 0:21, `tracking/jump.js`),
  reach up (new at about 0:56, `tracking/arms-up.js`). All have move cards. `noHands: true`.
- **A round:** (1) the driver's pick (2 s): the moves on offer float by the driver as cards; whichever of them the driver DOES
  first becomes the new carriage (no extra gesture: the move itself is the pick); if the driver does none, Cubo picks the one that
  glows. A move that is new to the round is offered alone the first time (Cubo shows it), then it joins the choices. The new carriage
  rolls in with a toot;
  (2) everyone does the whole chain from the front: the carriage to do now glows with a beat ring closing on it, then the next.
  The cards stay face up as a memory aid, except in the tunnel. (3) The next carriage hooks on.
- **Turns (2 to 4 children):** each round a different child is the **driver**: their colour flag flies on the engine, they stand
  under a spotlight in their colour, and they pick the new move before everyone copies. A child alone is always the driver.
- **Speed and length:** the chain starts at 1 carriage and grows by one a round to 6; after that the oldest carriage uncouples
  into a siding as a new one hooks on (a surprise), so it never gets too long for small children. The beat is 0.9 s a move at the
  start, 0.8 from 0:25, 0.7 from 0:50, 0.6 in the finale. Thirteen rounds in 90 s.
- **Surprises:** 0:12 a new driver; 0:24 the first tunnel (cards inside show "?": remember them!); 0:36 a golden carriage (double
  stars); 0:48 a cow on the track (a toot, and it ambles off); 0:60 "Faster!"; 0:70 over a bridge; 0:80 **Full steam!** the whole train twice at top speed,
  steam and confetti; 0:87 the celebration toot.
- **A miss (0013, 0070):** that carriage wobbles, a soft puff and `boing`, no star from that child this time. Nothing is taken
  away, the chain does not restart, the train keeps rolling.
- **Score:** a team game. Stars per child are `tally()` (rows `quiet: true`), the stars on the whole train are `teamTotal()`:
  one shared stand and "We did it!" (0088, 0112). No numbers in play with 2+ children; a child alone keeps their count.
- **Sound:** the Orlis music plays. The beat is the existing `drumHit`/`tick`, the new carriage the existing `honk`/`whoosh`,
  a star `twinkle`, a miss `boing`. **No new song** and no voice (0116, 0082).
- **Setting:** a sunny meadow with a toy railway. Carriages in the object colours (orange, teal, cocoa); the engine in toy red and
  blue; player colours only on flags, stars, spotlights and the children.

## Timeline (90 s, `brief-timeline.json`; `node tools/pacing-check.mjs ../docs/move-train/brief-timeline.json` passes all 11 rules)
| Time | Zone | What happens | New move | Energy |
|---|---|---|---|---|
| 0:00 | Station | The train arrives. Clap chains of 1, 2, 3, 4. 0:12 the driver changes. | clap | warm |
| 0:21 | Station | A jump carriage hooks on. 0:24 the first tunnel. | jump | warm |
| 0:25 | Meadow | Chains of 5 and 6, beat 0.8 s. From about 0:35 the oldest carriage uncouples as each new one hooks on. 0:36 a golden carriage. 0:48 a cow on the track. | | build |
| 0:50 | Hills | Beat 0.7 s. A reach-up carriage hooks on. 1:00 "Faster!". 1:10 over a bridge. | reach up | peak |
| 1:15 | Full steam | 1:20 Full steam! the whole train at 0.6 s, twice. 1:27 the celebration toot and confetti. | | finale |

## The owner's answers (2026-12-07)
1. Cards stay face up (only the tunnel hides them).
2. The train stops at 6 carriages.
3. The driver picks the new move.

## Pictures
`mockups/`: cover, solo (Cubo shows the new move), four (everyone copies), miss, tunnel, finale, sheet. Drawn by `app/tools/move-train-mock.mjs`.
