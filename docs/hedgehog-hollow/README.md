# Bop the Bears

(The id and folder keep the game's first name, `hedgehog-hollow`, so saved plays and settings carry over. It was Hedgehog Hollow until 2026-12-17.)

**Where it is:** on Home. Code in `app/src/games/hedgehog-hollow/` (`game.js`, `layout.js`, `orlis.json`), the bear in the kit
(`app/src/toolbox/pop-bear.js`, kit names `popBear`, `bearCrown`, `goldGlow`; 0151, so the cover can draw it), tests in
`app/test/hedgehog-hollow.test.mjs`, the cover in `app/src/toolbox/covers.js`, and the playtest robot in `app/tools/playtest/rig.mjs`.
Mock-up stills come from `app/tools/hedgehog-hollow-mock.mjs`.

## Pitch
Bear cubs pop up, with no warning, from behind the stumps of an autumn meadow, and slide out from behind the big stumps at both sides. The
children reach out and bop them with a hand. A bopped bear is squashed and gone at once, and the next one is on its way. One that nobody bops
winks and ducks away, so nothing is ever lost.

The idea came from the owner's pick of "Mole meadow" from an idea list (2026-12-14). It was first built as hedgehogs behind mossy rocks
in a Spring garden seen from above. On 2026-12-17 the owner disliked that look, liked the idea of the animals popping up at the bottom and
sides of the screen, picked look B ("Autumn stumps") of three mock-ups, and swapped the code-drawn hedgehog for the painted bear cub
(mock-ups in the project files, `orlis/hedgehog-hollow/new-looks/`). Pop-up-and-bop is an old fairground mechanic. Ours is its own:
friendly bear cubs, gentle bops, a golden bear with a crown and a bear party, with no hammer and nothing that hits back.

## Brief
- **Players:** 1 to 4, all playing at once. Each child's bops are their own score: score pills, with no numbers in play when two or more
  play (0088). The results stage shows colours only (0112).
- **Move:** reach (the reach card for the first 8 s, at left-middle, 0159). Body tracking only: any hand near a bear's face bops it. While
  the card shows, bears use the meadow stumps only, so the left stump's bear never sits beside the card.
- **Look:** the Autumn theme side-on (`startTheme('autumn', 'side')`), a sun with a warm haze, small far trees, seven stumps (a big one
  at each side, two further back, three in front) and a few faint leaves lying on the ground. No leaf piles. A few leaves drift down. The bear is the shared painted bear cub (`bear-awake`, and `bear-peek` for the wink), the same pictures Sleepy Bear uses; the
  golden one is the same bear tinted gold, with a crown and a soft glow. No new painted art.
- **Song:** the Autumn song (`theme: 'autumn'`). Existing sounds only: rustle (rising), boing and pop (bop), gold (golden bop), bird,
  chime, squeak, fanfare and hooray.
- **No words in play and no goal bar** (owner). "Bop the bears!" shows only on the shell's How to play screen.
- **Nothing lost:** a missed bear winks and ducks. Nobody is out, and there is no fail screen.
- **A child alone** still has plenty to do: a bear every 3 s and another soon after each bop. The playtest child scores 42 to 45 a round.

## Timeline (90 s, short round, 0079)
| Time | What happens |
|---|---|
| 0:00 | Warm-up: a bear every 3 s, up in 0.15 s with no warning, staying 2.5 s. A bopped bear is gone in about 0.3 s and calls the next one 0.7 s later, while fewer bears are out than children |
| 0:12 | A bluebird flies across |
| 0:15 | With 2 to 4 children, one extra bear between beats for each child after the first |
| 0:25 | Twins: two bears pop up side by side, or one at each stump |
| 0:37 | A butterfly |
| 0:48 | The golden bear: it wears a crown and stays up 4 s. Every child can bop it once, for 3 points and a sparkle shower |
| 1:00 | A squirrel scampers across the meadow |
| 1:15 | Bear party (finale): two bears at a time (three with 3 or more children), a pop every 2.5 s, each up 1.9 s, with confetti |
| 1:24 | One more golden bear |
| 1:28 | Every bear pops up and waves until the end (the celebration) |

`node tools/pacing-check.mjs hedgehog-hollow` passes all 11 rules (the bear being up is the cue, and the move is needed by the time it hides).
The one warning is that the 1:15 and 1:24 surprises are 9 s apart.

## How the motion is read
`pose.players[i].hands.left/right` (both hands, or the right one with the mouse). A hand within `REACH` (0.42 of the bear's size, at
least 0.075 of the screen's height) of a bear's face bops it, if the bear is at least 45 % out and not ducking. A winking bear
can still be bopped for its first 0.25 s. Each child can bop a golden bear once, and it hides once every child has. Each normal bear gives one bop, to whoever got there first.

## Layout
Seven spots (`layout.js`): one at each side, sliding sideways out from behind its stump, two in a back row (x 0.38, 0.62) and three in a front row
(x 0.26, 0.5, 0.74), rising straight up behind their stumps. Fully out, the faces sit at 0.49 to 0.66 of the screen's height, inside the reach band
the playtest's small child can reach (0.4 to 0.75). No two bears overlap, all seven up included.

**The owner's rework (2026-12-23):** the leaf piles floated and are gone; no ears-first warning; everything is 1.5 times smaller (zoomed out) with
seven spots instead of five; a bopped bear hides at once (it stayed dizzy for 0.9 s).

## Playtest rig (seeds 1 to 3: bops)
| Line-up | Seed 1 | Seed 2 | Seed 3 |
|---|---|---|---|
| 1c | c42 | c44 | c45 |
| 2m | a43 c73 | a52 c68 | a50 c66 |
| 4m | a93 c118 c126 a84 | a107 c130 c129 a97 | a99 c134 c121 a93 |

The rig's hands are quicker than real children's: read these against each other, not as scores to expect.

## Not checked yet
- Not seen on the real TV, or with real children's reach to the side bears, or whether a pop with no warning is quick but fair for the youngest.
- The bear is Sleepy Bear's bear too. If the owner wants Bop the Bears to have a bear of its own (a cub with a different colour, say), that
  would be new painted art (0158).

## Pictures
`stills/look-warm.jpg`, `look-golden.jpg`, `look-party.jpg`, `look-hiding.jpg` (mock-ups from the real draw code) and `stills/cover.jpg`.
