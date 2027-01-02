# Puffy Bump

Everybody stands on one tipping slab of ice inside a bubble that keeps swelling. Lean to run at somebody, jump to land on them, and bump them into the sea.

**In LABS** (Settings > Testing > Test games) until the owner has played it. Picked by the owner on 2027-01-01 from three rough trials (the others: a family photo that
things barge into, a custard balloon to pass on), then the look "Ice" from three. It is the first game made with `docs/fun-guide.md`.

**The funny moment, in one sentence:** the biggest one slides, slowly, arms going round, off their own end, and everybody can see it coming.

## The Game Brief
- **Type:** a fixed stage in the 2D kit, side view, the Winter theme and its song. **Moods:** get moving, head to head. **Players:** 1 to 4, all at once. A child alone has
  two orange Cubos for rivals.
- **Where it comes from:** sumo and bumping games are an old idea (Mario Party has several). Ours is its own: the ice tips under everybody's weight, and the bubbles swell.
- **Moves:** lean (how far counts) and, from the start but shown second, jump. Nothing is touched (`noHands`). Cubo's arms go up when the child's do.
- **Swelling is the whole game.** The longer you stay on, the bigger and heavier you are: hard to shift and a strong bumper, but the ice tips under you. At full size (15 s) the bubble
  trembles for 2.5 s, then bursts, throws its Cubo up and he lands in a small one. So nobody stays ahead by sitting still.
- **Falling in costs 5 s** (the owner, 2027-01-02). Off the end you teeter first (leaning back can save you), splash, and float in a swimming ring in front of the ice while the ring over
  your head fills, then drop back in small. The rim is rough, so hardly anybody slips off alone: falls come from bumps. A burst bubble is not a fall: back at once.
- **The ice is 3 times as big** as in the first version (the owner): 1.7 times as long and as deep, counted in Cubos, so the Cubos are two thirds their old size.
- **Score:** whoever bumped you last, within 4 s, gets 1; 2 in the finale. Slipping off by yourself costs nothing. Whoever is behind grips the ice a little better.

| Time | Stage | What happens |
|---|---|---|
| 0:00 | Wide ice | room to learn the lean; a present at 0:12: whoever gets it is huge at once |
| 0:25 | Smaller | a piece breaks off each end; a present at 0:38 |
| 0:50 | Smallest | two more pieces break off; a present at 1:02 |
| 1:15 | Huge (finale) | everybody swells, every fall is worth two |
| 1:28 | | every bubble bursts and everybody whizzes round the sky |

`node tools/pacing-check.mjs puffy-bump` passes every rule with no warnings.

## Where it is
- `app/src/games/puffy-bump/`: `bump.js` the ice and the bouncing (no drawing), `game.js` the round, `cover.js` the pictures. Tests: `app/test/puffy-bump.test.mjs`.
- New art: the bubble, drawn in code once a colour (`bubble` in `cover.js`), round the regular Cubo. All else is pieces we had: the ice floes, the sea, the present, the swimming ring.
- New sounds: Cubo says "Lean to bump!" and "Jump on top!". The rest are existing effects.
- The playtest rig's brain is `puffy-bump` in `app/tools/playtest/rig.mjs`.

## Does trying pay? (pretend players, 30 rounds each)
| Who plays | Points a round |
|---|---|
| four who go after each other | 3.3, 3.4, 3.7, 4.2 |
| two who go after each other | 2.0, 1.9 |
| one who goes after the other, one who stands still | 9.5, 0.5 |
| one who goes after the other, one who hides in the middle | 1.2, 0.3 |

Through the real lean and jump reading (rig, 4 rounds each): four pretend players fall about 6 times each and score about 20 between them, with two or more on the ice about 80% of the time.
With only two, each falls about 5 times and one is alone on the ice half the time: the thing to watch.

## Real children must not bump into each other (the owner asked, 2027-01-02)
- **Nobody walks.** Only the lean and the jump count: a lean is shoulders against hips, so a step sideways does nothing, and a bigger ice asks for no bigger movement.
- **A small lean is full power** (`EASY`): about 20 degrees, by the body's proportions, not the 30 other leaning games ask for. Leaning further gives nothing more.
- **Too close, and the ice stops** (`apart.js`): hips under about shoulder to shoulder for 0.3 s freezes the ice, and those two Cubos step apart on screen until they are. Pretend families were
  stopped 0 to 8% of a round. Never tried with real people, and it cannot see who stands in front of whom: an arm's length of room each is still the family's job.

## The score sheet (`docs/fun-guide.md`), from watching pretend players
(The first version.) Each other 2, laugh 2, skill 1, undecided 2, hit 1, sofa 2, again 1: 11 of 14. To find out from people: whether it is funny, whether a small lean is read well in the excitement,
and whether four is too busy.

## Not checked yet
Not played by real people, with a camera, or on the TV.
