# Move Train: copy the growing chain of moves (brief, mockups only)

Status: **built in LABS (2026-12-08), not yet seen on a real TV.** Approved by the owner 2026-12-07. Name chosen by the owner. Owner's answers: the cards stay face up, the driver picks the new move, the train stops at 6 carriages (the default; the owner did not change it). Pass the Beat (the other idea) is dropped.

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
- **Setting:** a sunny meadow with a toy railway. Each carriage is the colour of its move (see the look update below); the engine in toy
  blue with a red chimney; player colours only on flags, stars, spotlights and the children.

## Timeline (as built, 90 s; `timeline()` in `app/src/games/move-train.js`, checked by `node tools/pacing-check.mjs move-train`)
Eleven rounds of pick, roll in, copy and hook on, then the Full steam round (the whole train twice) and the celebration. The surprises are tied to round starts, so they sit a little off the brief's round numbers.
| Time | Zone | What happens | New move | Energy |
|---|---|---|---|---|
| 0:00 | Station | The train arrives. Clap chains of 1, 2, 3, 4. 0:11.7 the driver changes. | clap | warm |
| 0:21 | Station | The jump carriage is offered alone (round 3, the pick ends 0:21.0). | jump | warm |
| 0:25 | Meadow | Beat 0.8 s. 0:29 the first tunnel ("?" cards, "Tunnel!"). 0:37.6 a golden carriage (double stars). 0:46.9 the first uncoupling (round 6, the chain is at the cap of 6). 0:48 a cow on the track. | | build |
| 0:50 | Hills | Beat 0.7 s. 0:54 to 0:56 the reach-up carriage is offered alone (round 7). 1:00 "Faster!". 1:10 over a bridge (5.5 s). | reach up | peak |
| 1:20 | Full steam | "Full steam!" the whole train twice at 0.6 s. 1:27.8 the celebration (confetti, hooray). | | finale |

## The look update (owner, 2026-12-09: MT1 and MT2)
From the first full-round video the owner asked for cards you can read from the sofa and a bigger train closer to the children.
- **MT1, the move cards.** Move Train now draws its own cards (`moveCard`/`moveIcon` in `move-train-art.js`; the shared `drawCard` in `figure.js` is untouched and still draws the shell's card). Each card is as wide as its carriage (176 design units against 128 before; on screen about 1.6 times as wide with the full train, 2.4 times with a short one) and every move has its own strong object colour, on the card's thick rim, its picture AND the whole carriage: **clap scarlet** (two big mittens meeting with a burst), **jump teal** (a little cube figure in the air, legs tucked, arms flung wide, two fat up-arrows under him), **reach orange** (the figure standing tall, both arms straight up to a gold star). The lit card moves (the hands clap, the jumper bounces, the arms stretch). The "?" tunnel card is the same card with a grey rim. The engine's cab turned blue so a red clap carriage never reads as part of the engine. The pick cards are the same cards, bigger (about 200 units), floating in a paper bubble just over the driver's head with its tail pointing at them, so they stand apart from the train's own cards behind.
- **MT2, the train.** The rail moved from half the height to 0.66 of it, just above the children's heads, so the children stand in front of and below the train. The train is drawn at its own scale (`layout(W, H, n)`, `trainScale`): as big as fits the picture for its length, at most 1.55 times the old size for a short train, shrinking smoothly as carriages hook on, about 1.12 at the full six (the cap stays 6; it fits at 16:9 and 4:3). The tunnel mouth, the hill, the bridge's water, the siding, the speed lines and the chimney steam follow the train's size and the lower rail; the cow crosses the near grass in front of the train, behind the children; the fence moved down beside the track.
- Tests added: the longest train fits (16:9, 4:3), cards at least 1.5 times the old size (twice for a short train), the train never grows as it lengthens, the children stand below it; every move a different object colour on card and carriage; the pick cards are big, on the picture and above the driver's head.
- Not checked: on the real TV from a sofa; whether children connect "the red carriage" with clapping without being told; the pick bubble briefly covers the lower half of the train's cards behind it (2 s, the train is not being copied then).

## The owner's answers (2026-12-07)
1. Cards stay face up (only the tunnel hides them).
2. The train stops at 6 carriages.
3. The driver picks the new move.

## How the motion is read
- **Existing detectors only, nothing new in the engine.** Clap: `ClapWatch` per seat (hands together, as in the Clap games). Jump: one `JumpWatch` for the room, set to the HOP size, so a small child's hop counts and a stray hop costs nothing (a move is only ever credited, never punished). Reach up: one `ArmsUpWatch` for the room; it counts if the arms are held up while the carriage is lit. A `CrankWatch` per seat is read too, so a child waving a clap-ish motion is not lost.
- **Pick phase (2 s):** the first offered move the DRIVER does becomes the carriage; otherwise Cubo picks the glowing default. The driver is the child in seat order among those present at GO; a child alone is always the driver.
- **Copy phase:** each carriage lights one per beat from the front with a beat ring. A matching move by a child, from `0.15 s` before the beat to `0.15 s` after the ring closes (plus a `0.1 s` tracking delay), takes the nearest unclaimed matching carriage window and drops a star in that child's colour. A miss is one wobble, a puff and `boing`; nothing is taken away and the chain never restarts.
- **Mouse stand-in:** one click is a clap, a quick up-flick a jump, held high an arm raise, so the game can be played without a camera.

## Where it is
- The game `app/src/games/move-train.js` (schedule `build()`/`SCHED`, `phaseAt`, `timeline()`); the art `app/src/games/move-train-art.js` (2D kit, palette names only); tests `app/test/move-train.test.mjs` (21);
  the rig's brain `app/tools/playtest/rig.mjs` (`move-train`: a queue of timed moves on the game's own `asks()`, recall 0.9 child / 0.97 adult minus 0.025 per carriage beyond 3) and `PROBES['move-train']` in `app/tools/playtest.mjs`; the cover in `app/src/ui/covers.js`; the tile and blurb in `app/src/ui/menu.js`; registered in `LABS` only in `app/src/games/index.js`.
- `app/test/no-purple-no-hand-dots.test.mjs`: the `noHands` allow-list now lists `move-train` as well (the brief requires `noHands: true`).
- `node tools/playtest.mjs --games move-train --lineups 1c,2m,4m --seeds 1 --out /tmp/move-train.json`

## Not checked yet
- **On the real TV with real children and a camera.** The rig claps cleanly (about 70 to 80 % detected) and jumps (about 90 %); real small children may clap off the beat, hop low, or not raise their arms high enough for the arms-up reading.
- Whether 2.0 s is enough for a driver to choose by doing; whether children understand that doing a move is the pick.
- Whether four children standing close can be told apart by the clap detector; the credit goes to the nearest unclaimed carriage window, not to a specific seat.
- Memory load: a chain of 6 at 0.6 s a beat in the finale may be a lot for the youngest; the cards stay face up except in the tunnel.
- Sound: nothing was listened to on a speaker (honk, twinkle, boing, hooray are the existing sfx). Frame rate on the TV (headless timings mean nothing).
- The pacing check passes with three "too busy" warnings on surprise gaps (0:11.7, 0:21, 0:29.1, 0:37.6 are close together), a deliberate choice for the early build-up.
- The cow crosses on the grass in front of the train, behind the children; not seen on a real screen.

## Pictures
`stills/`: 1 one child picking, Cubo shows a new move (pixel ratio 2), 2 four children copying (new driver), 3 a miss (the orange carriage wobbles and puffs), 4 the tunnel ("?" cards), 5 Full steam (speed lines), 6 the results. Transform drift: 0 frames in every run (1x and dpr 2).
`mockups/`: cover, solo (Cubo shows the new move), four (everyone copies), miss, tunnel, finale, sheet. Drawn by `app/tools/move-train-mock.mjs`.
