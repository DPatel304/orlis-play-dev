# Hedgehog Hollow

**Where it is:** LABS (Settings > Testing > Test games). Code in `app/src/games/hedgehog-hollow/` (`game.js`, `layout.js`,
`orlis.json`), its hedgehog and garden art in the kit (`app/src/ui/hedgehog.js`, kit names `hedgehog`, `hedgehogPaws`, `dizzyStars`, `burrow`, `dugEarth`, `hedgehogGarden`; 0151, so the cover can draw it), tests in `app/test/hedgehog-hollow.test.mjs`, the cover in `app/src/ui/covers.js`, and the playtest robot in
`app/tools/playtest/rig.mjs`. Mock-up stills come from `app/tools/hedgehog-hollow-mock.mjs`.

## Pitch
Hedgehogs pop up from behind mossy rocks in a garden clearing, and the children reach out and bop them with a hand. A bopped hedgehog goes
dizzy with circling stars. One that nobody bops giggles and ducks away, so nothing is ever lost.

The idea came from the owner's pick of "Mole meadow" from an idea list (2026-12-14). The owner chose existing pieces over painting a mole, so
the moles became hedgehogs. Pop-up-and-bop is an old fairground mechanic. Ours is its own: friendly hedgehogs, gentle bops, a golden hedgehog
with a crown and a hedgehog party, with no hammer and nothing that hits back.

## Brief
- **Players:** 1 to 4, all playing at once. Each child's bops are their own score: score pills, with no numbers in play when two or more
  play (0088). The results stage shows colours only (0112).
- **Move:** reach (the reach card for the first 8 s, at left-middle, 0159). Body tracking only: any hand near a hedgehog's face bops it.
- **Look:** the Spring theme seen from above, with ground only and no sky (owner). The meadow is laid from the theme's own top-down pieces
  (0146, 0147): the grass tile, a sandy clearing (the sand tile), the fence along the top, trees in the corners, the lily pond, and bushes and
  flower bushes. The five rocks are the Base mossy rock, each on a patch of dug earth with crumbs so it stands out from the ground (owner). The
  hedgehog is drawn in code in the kit's coat recipe (fur.brown spines, earth.peach face, thin ink edge). No new painted art.
- **Song:** the Spring song (`theme: 'spring'`). Existing sounds only: rustle (rising), boing and pop (bop), gold (golden bop), bird,
  chime, squeak, fanfare and hooray.
- **No words in play and no goal bar** (owner: "Too many captions, let's get rid of all of them", "The progress bar isn't needed"). "Bop
  the hedgehogs!" shows only on the shell's How to play screen.
- **Nothing lost:** a missed hedgehog giggles and ducks. Nobody is out, and there is no fail screen.
- **A child alone** still has plenty to do: one hedgehog fully up every 3 s, plus the party and the golden ones. The playtest child scores
  32 to 38 bops per round.

## Timeline (90 s, short round, 0079)
| Time | What happens |
|---|---|
| 0:00 | Warm-up: one hedgehog at a time, fully up every 3 s. Each one wiggles its spine tips above its rock for 2 s first (the cue), then rises (0.3 s) and stays up 2.5 s |
| 0:12 | A bluebird flies across |
| 0:15 | With 2 to 4 children, one extra hedgehog between beats for each child after the first |
| 0:25 | Twins: two hedgehogs pop up side by side |
| 0:37 | A butterfly |
| 0:48 | The golden hedgehog: it wears a crown and stays up 4 s. Every child can bop it once, for 3 points and a sparkle shower |
| 1:00 | A squirrel scampers across the clearing |
| 1:15 | Hedgehog party (finale): two hedgehogs at a time (three with 3 or more children), a pop every 2.5 s, each up 1.9 s, with confetti |
| 1:24 | One more golden hedgehog |
| 1:28 | Every hedgehog pops up and waves until the end (the celebration) |

`node tools/pacing-check.mjs hedgehog-hollow` passes all 11 rules. The one warning is that the 1:15 and 1:24 surprises are 9 s apart.

## How the motion is read
`pose.players[i].hands.left/right` (both hands, or the right one with the mouse). A hand within `REACH` (0.42 of the hedgehog's height, at
least 0.075 of the screen's height) of a hedgehog's face bops it, if the hedgehog is at least 45 % up and not cueing or ducking. A giggling
hedgehog can still be bopped for its first 0.25 s. Each child can bop a golden hedgehog once. Each normal hedgehog gives one bop, to
whoever got there first.

## Layout
Five rocks in a staggered W: three upper (x 0.22, 0.5, 0.78) and two lower (x 0.36, 0.64). They are spaced out, clear of both sides, and
placed low enough that the faces sit between 0.42 and 0.74 of the screen's height, which the playtest's small child at the back can reach.
Each rock is mirrored so its big boulder faces the middle. The hedgehog lives behind the big boulder and is narrower than it, so nothing of
it shows past the rock's edges while it hides. A clip line hides everything below the boulder's top.

## Playtest rig (seeds 1 to 3: score / first bop / longest gap without a bop, in seconds)
| Line-up | Seed 1 | Seed 2 | Seed 3 |
|---|---|---|---|
| 1c | c38 / 3.5 / 7.2 | c36 / 3.3 / 5.6 | c32 / 3.5 / 6.8 |
| 2m | a35 c32 | a32 c32 | a36 c33 |
| 4m | a28 c17 c25 a26 | a31 c19 c24 a18 | a22 c30 c30 a18 |

With four players, one child's first bop comes at about 16 s, because the warm-up is one hedgehog at a time.

## Not checked yet
- Not seen on the real TV, or with real children's reach.
- The 4-player warm-up: one child can wait about 16 s for a first bop. If that feels long on the TV, the extras could start sooner.
- The hedgehog is code art. If the owner wants a painted one later, it would follow 0158: paint in 2D first, then match in 3D.

## Pictures
`stills/look-warm.jpg`, `look-golden.jpg`, `look-party.jpg`, `look-hiding.jpg` (mock-ups from the real draw code), and
`round-2m-dpr2-t45.jpg` and `results-2m.jpg` (a whole round in the real app at pixel ratio 2, with no transform drift).
