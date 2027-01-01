# Puffy Bump

Everybody stands on one tipping slab of ice in a suit that keeps swelling. Lean to run at somebody, jump to land on them, and bump them into the sea.

**In LABS** (Settings > Testing > Test games) until the owner has played it. Picked by the owner on 2027-01-01 from three rough trials (the others: a family photo that
things barge into, a custard balloon to pass on), then the look "Ice" from three. It is the first game made with `docs/fun-guide.md`.

**The funny moment, in one sentence:** the biggest one slides, slowly, arms going round, off their own end, and everybody can see it coming.

## The Game Brief
- **Type:** a fixed stage in the 2D kit, side view, the Winter theme and its song. **Moods:** get moving, head to head. **Players:** 1 to 4, all at once. A child alone has
  two orange Cubos for rivals.
- **Where it comes from:** sumo and bumping games are an old idea (Mario Party has several). Ours is its own: the ice tips under everybody's weight, and the suits swell.
- **Moves:** lean (how far counts) and, from the start but shown second, jump. Nothing is touched (`noHands`). The suit's arms go up when the child's do.
- **Swelling is the whole game.** The longer you stay on, the bigger and heavier you are: hard to shift and a strong bumper, but the ice tips under you. At full size (15 s) the suit
  trembles for 2.5 s, its stopper pops out and you whizz off. So nobody stays ahead by sitting still.
- **Nobody is out.** Off the end you teeter first (leaning back can save you), splash, and drop back in small after 1.5 s.
- **Score:** whoever bumped you last, within 4 s, gets 1; 2 in the finale. Slipping off by yourself costs nothing. Whoever is behind grips the ice a little better.

| Time | Stage | What happens |
|---|---|---|
| 0:00 | Wide ice | room to learn the lean; a present at 0:12: whoever gets it is huge at once |
| 0:25 | Smaller | a piece breaks off each end; a present at 0:38 |
| 0:50 | Smallest | two more pieces break off; a present at 1:02 |
| 1:15 | Huge (finale) | everybody swells, every fall is worth two |
| 1:28 | | every stopper pops out and everybody whizzes round the sky |

`node tools/pacing-check.mjs puffy-bump` passes every rule with no warnings.

## Where it is
- `app/src/games/puffy-bump/`: `bump.js` the ice and the bouncing (no drawing), `game.js` the round, `cover.js` the pictures. Tests: `app/test/puffy-bump.test.mjs`.
- New art: the puffy suit, drawn in code once a colour (`puffy` in `cover.js`), with Cubo's own head. All else is pieces we had: the big and small ice floes, the sea, the present.
- New sounds: Cubo says "Lean to bump!" and "Jump on top!". The rest are existing effects.
- The playtest rig's brain is `puffy-bump` in `app/tools/playtest/rig.mjs`.

## Does trying pay? (pretend players, 60 rounds each)
| Who plays | Points a round |
|---|---|
| four who go after each other | 10.5, 10.8, 11.0, 10.7 |
| one who goes after the other, one who stands still | 19.3, 2.7 |
| one who goes after the other, one who hides in the middle | 6.4, 1.9 |

Before the suits popped at full size, hiding in the middle won by more than two to one. Each player is on the ice about 80% of the time; with four, somebody falls about every 2 s.

Playtest rig, through the real lean and jump reading (seeds 1, 2, 3): one child 12, 14, 11; two (grown-up, child) 10 and 8, 8 and 7, 7 and 9.

## The score sheet (`docs/fun-guide.md`), from watching pretend players
Each other 2, laugh 2, skill 1, undecided 2, hit 1, sofa 2, again 1: 11 of 14. To find out from people: whether it is funny, whether a small lean is read well in the excitement,
and whether four is too busy.

## Not checked yet
Not played by real people, with a camera, or on the TV.
