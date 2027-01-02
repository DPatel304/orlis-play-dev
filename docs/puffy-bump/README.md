# Puffy Bump

One child at a time stands in a swelling bubble on a tipping slab of ice while penguins climb on and bump them about. Whoever stays on longest wins.

**In LABS** (Settings > Testing > Test games) until the owner has played it. Picked on 2027-01-01 from three rough trials, then the look "Ice" from three. It began as everybody on the ice at once; the owner made it
turns against penguins on 2027-01-02 ([0318](../decisions/0318-puffy-bump-takes-turns-against-penguins.md)).

**The funny moment, in one sentence:** a huge bubble with a tiny Cubo in it slides slowly off the end, arms going round, with five penguins leaning on it.

## The Game Brief
- **Type:** a fixed stage in the 3D kit, seen from above, and the Winter song. **Moods:** get moving, head to head. **Players:** 1 to 4, one at a time, one chance each ([0319](../decisions/0319-puffy-bump-gives-one-chance-and-only-a-fall-ends-it.md)). Only falling off the side ends it.
- **Moves:** lean (how far counts) and jump. Nothing is touched (`noHands`). The others' Cubos wait on little floes in front, turn to watch whoever is on, gasp at a hard bump, a teeter or a fall, wave when their child does, and cheer a good go.
- **The score** is how long you lasted, in whole seconds: big at the top while you are on, then small beside your Cubo. A star is with the longest; the same number shares it.
- **Cubo is always one size** (`CUBO`): playing, waiting and swimming (the owner, 2027-01-02). Only the bubble round him changes.
- **The bubble swells** for 15 s: heavier and harder to shift, but the ice tips under it. Then it trembles and lets its air out: small again, and the gust blows every penguin away. Cubo never leaves the ice for it.
- **Penguins take 1.7 s to come aboard** (`CLIMB`): a head comes up beside the ice, then one easy hop over the edge, and half a second before they start pushing.
- **A child who is not seen** holds nobody up: their go starts after 5 s.

- **Seen from above** (`view3d.js`, the owner, 2027-01-02: "more water on the left and right side", "a bit more top down like tower defense game"): about 50 degrees down, real 3D, the ice about 70% of the screen wide with open sea all round it.
  The rules stay on one line along the ice. A device without 3D gets the flat side view.
- **Jumping over a slider is cheered:** Cubo throws his arms up, stars fly and the others jump for joy. Whoever fell in swims round the front of the ice and climbs out onto their floe (`_swim`, `home`).
- **A bump gets a big answer:** a star where they meet, stars and snow flying, the penguin thrown up, and the picture shaking a little with a hard one (`pow`, `_cam`). Between two goes the penguins jump back into the sea by themselves (`leave`).
- **Everybody is about a third bigger on the screen than at first** (2027-01-02, after a fresh look by `docs/before-the-owner-sees-it.md`): a fifth bigger on the ice, and seen from a little closer.
- **The entrance** (`intro.js`, 10.7 s, the owner, 2027-01-02: "a tiny and short round being played so it shows how the game is played"): the first child's Cubo leans at a penguin and bumps it into the sea, hops over a slider, is knocked off the side by
  the next one, and the next child's Cubo hops on. It runs on the real rules (`bump.js`), and a round sign shows the move a child makes. It plays after How to play; Play again skips it.

| Into a go | What comes |
|---|---|
| 0 s | two penguins climb on, one at each end, while the Cubo hops over; one more every 4.5 s, up to six, and they push harder |
| 5 s | sliders: one wiggles at the far end for 0.9 s, then shoots across on its belly. Jump! The first ones only shove you, later ones hit hard |
| every 8 s | a piece breaks off each end of the ice, until little is left |
| 18 s | the bubble lets its air out, and again every 18 s |
| 20 s | the big papa penguin |

## Where it is
- `app/src/games/puffy-bump/`: `bump.js` the ice, the penguins' bodies and the bouncing (no drawing), `intro.js` the entrance, `game.js` the goes and how the penguins come (`crowd`), `view3d.js` the picture from above, `cover.js` the signs over it and the flat picture. Tests: `app/test/puffy-bump.test.mjs`.
- No art or sound files. The 3D penguin, ice and floes are made in code in `view3d.js`; the penguin follows the painted one of Pip's Way Home (`penguin` in the kit), with white round its eyes so they show from up there.
- The playtest rig's brain and probe are `puffy-bump` in `app/tools/playtest/rig.mjs` and `app/tools/playtest.mjs`.

## Does trying pay? (pretend players straight on the rules)
Playing well lasts about twice as long as standing still, which beats waving about; the test holds that order. Through the real lean and jump reading (rig, 6 games, 14 goes): 8 to 33 seconds, the middle one 21.
A game took about 25 s for one child, 50 s for two and 90 s for four. A real hop takes about 0.7 s to be seen, which is why sliders start at the far end and warn first.

## Real children must not bump into each other (the owner asked, 2027-01-02)
- **Nobody walks.** Only the lean and the jump count: a lean is shoulders against hips, so a step sideways does nothing, and a bigger ice asks for no bigger movement.
- **A small lean is full power** (`EASY`): about 20 degrees, by the body's proportions, not the 30 other leaning games ask for. Leaning further gives nothing more.
- **Only one child plays at a time,** so two children moving hard side by side is no longer part of it.
- **Too close, and the ice stops** (`apart.js`): whoever's go it is and a neighbour, hips under about shoulder to shoulder for 0.3 s freezes the ice, and two Cubos step apart on screen until they are. Pretend families were
  stopped 0 to 7% of a game. Never tried with real people, and it cannot see who stands in front of whom: an arm's length of room each is still the family's job.

## Not checked yet
Not played by real people, with a camera, or on the TV. To find out: whether one chance each feels too short when somebody slips early, and whether a small lean is read well in the excitement.
