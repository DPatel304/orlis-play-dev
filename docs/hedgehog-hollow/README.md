# Bop the Bears

(The id and folder keep the game's first name, `hedgehog-hollow`, so saved plays and settings carry over. It was Hedgehog Hollow until 2026-12-17.)

**Where it is:** on Home. Code in `app/src/games/hedgehog-hollow/` (`game.js`, `layout.js`, `orlis.json`), the bear in the kit
(`app/src/ui/pop-bear.js`, kit names `popBear`, `bearCrown`, `goldGlow`; 0151, so the cover can draw it), tests in
`app/test/hedgehog-hollow.test.mjs`, the cover in `app/src/ui/covers.js`, and the playtest robot in `app/tools/playtest/rig.mjs`.
Mock-up stills come from `app/tools/hedgehog-hollow-mock.mjs`.

## Pitch
Bear cubs pop up from behind a bank of autumn leaf piles along the bottom of the screen, and slide out from behind big old stumps at
both sides. The children reach out and bop them with a hand. A bopped bear goes dizzy with circling stars. One that nobody bops winks and
ducks away, so nothing is ever lost.

The idea came from the owner's pick of "Mole meadow" from an idea list (2026-12-14). It was first built as hedgehogs behind mossy rocks
in a Spring garden seen from above. On 2026-12-17 the owner disliked that look, liked the idea of the animals popping up at the bottom and
sides of the screen, picked look B ("Autumn stumps") of three mock-ups, and swapped the code-drawn hedgehog for the painted bear cub
(mock-ups in the project files, `orlis/hedgehog-hollow/new-looks/`). Pop-up-and-bop is an old fairground mechanic. Ours is its own:
friendly bear cubs, gentle bops, a golden bear with a crown and a bear party, with no hammer and nothing that hits back.

## Brief
- **Players:** 1 to 4, all playing at once. Each child's bops are their own score: score pills, with no numbers in play when two or more
  play (0088). The results stage shows colours only (0112).
- **Move:** reach (the reach card for the first 8 s, at left-middle, 0159). Body tracking only: any hand near a bear's face bops it. While
  the card shows, bears use the bottom spots only, so the left stump's bear never sits beside the card.
- **Look:** the Autumn theme side-on (`startTheme('autumn', 'side')`), a low sun with a warm haze, two autumn trees at the edges, a big
  stump at each side with a leaf heap at its foot, and a bank of leaf piles in rust, amber and gold along the bottom. A few leaves drift
  down. The bear is the shared painted bear cub (`bear-awake`, and `bear-peek` for the wink), the same pictures Sleepy Bear uses; the
  golden one is the same bear tinted gold, with a crown and a soft glow. No new painted art.
- **Song:** the Autumn song (`theme: 'autumn'`). Existing sounds only: rustle (rising), boing and pop (bop), gold (golden bop), bird,
  chime, squeak, fanfare and hooray.
- **No words in play and no goal bar** (owner). "Bop the bears!" shows only on the shell's How to play screen.
- **Nothing lost:** a missed bear winks and ducks. Nobody is out, and there is no fail screen.
- **A child alone** still has plenty to do: one bear fully up every 3 s, plus the party and the golden ones. The playtest child scores
  28 to 32 bops per round.

## Timeline (90 s, short round, 0079)
| Time | What happens |
|---|---|
| 0:00 | Warm-up: one bear at a time, fully up every 3 s. Each one wiggles its ears above its cover for 2 s first (the cue), then rises (0.3 s) and stays up 2.5 s |
| 0:12 | A bluebird flies across |
| 0:15 | With 2 to 4 children, one extra bear between beats for each child after the first |
| 0:25 | Twins: two bears pop up side by side, or one at each stump |
| 0:37 | A butterfly |
| 0:48 | The golden bear: it wears a crown and stays up 4 s. Every child can bop it once, for 3 points and a sparkle shower |
| 1:00 | A squirrel scampers across the meadow |
| 1:15 | Bear party (finale): two bears at a time (three with 3 or more children), a pop every 2.5 s, each up 1.9 s, with confetti |
| 1:24 | One more golden bear |
| 1:28 | Every bear pops up and waves until the end (the celebration) |

`node tools/pacing-check.mjs hedgehog-hollow` passes all 11 rules. The one warning is that the 1:15 and 1:24 surprises are 9 s apart.

## How the motion is read
`pose.players[i].hands.left/right` (both hands, or the right one with the mouse). A hand within `REACH` (0.42 of the bear's size, at
least 0.075 of the screen's height) of a bear's face bops it, if the bear is at least 45 % out and not cueing or ducking. A winking bear
can still be bopped for its first 0.25 s. Each child can bop a golden bear once. Each normal bear gives one bop, to whoever got there first.

## Layout
Five spots (`layout.js`): three along the bottom (x 0.27, 0.5, 0.73), rising straight up from behind the leaf bank and cut at their feet
line, and one at each side, sliding sideways out from behind its stump. Fully out, the bottom faces sit at 0.71 of the screen's height and
the side faces at 0.42 (x 0.24 and 0.76), inside the reach band the playtest's small child can reach (0.4 to 0.75). While a bear cues, only
its ears show above the leaves (bottom), or an ear and a cheek past the stump (sides).

**The one-by-one review (2026-12-22):** the two big trees behind the stumps are gone (they seemed to grow out of them, under the faces and the clock); the
leaf bank is one calm bank in two colours; the bottom bears stand closer in and the side bears a little further back, so no two overlap; each child's hands show
as they reach; five falling leaves, not twelve, all below the faces.

## Playtest rig (seeds 1 to 3: bops)
| Line-up | Seed 1 | Seed 2 | Seed 3 |
|---|---|---|---|
| 1c | c32 | c30 | c28 |
| 2m | a30 c40 | a20 c38 | a22 c40 |
| 4m | a22 c37 c30 a17 | a17 c36 c35 a20 | a19 c38 c30 a20 |

With four players everyone gets well into double figures (the hedgehog layout had one child at 17 to 19).

## Not checked yet
- Not seen on the real TV, or with real children's reach to the side bears.
- A full round in the real app at pixel ratio 2 (the stills below are from the mock-up tool, which runs the game's own draw code).
- The bear is Sleepy Bear's bear too. If the owner wants Bop the Bears to have a bear of its own (a cub with a different colour, say), that
  would be new painted art (0158).

## Pictures
`stills/look-warm.jpg`, `look-golden.jpg`, `look-party.jpg`, `look-hiding.jpg` (mock-ups from the real draw code) and `stills/cover.jpg`.
