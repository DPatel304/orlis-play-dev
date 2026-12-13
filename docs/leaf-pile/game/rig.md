# Leaf Pile: leaves per player in the 90 s round (playtest rig, 2026-12-02)

The Game Brief (`docs/games/leaf-pile.md`) gives no number for how many leaves a player sweeps in, only that it is each player's own count and that a golden leaf counts 5.
Measured with the playtest rig's Leaf Pile probe (`cd app && node tools/playtest.mjs --leaf [--lineups 1c,1a,2m,3m,4m] [--seeds 1,...,12] [--trace]`; `--leafdebug` prints the lawn
every 5 s). The people are the rig's scripted bodies (hand speed, reach and reaction times as in `tools/playtest/rig.mjs`, its `leaf-pile` brain: pick a leaf in their own reach
band, put the hand out beyond it, swoosh it toward the pile, back, the next; everyone jumps when JUMP IN! comes); 30 fps, the game's own dice and the bodies' dice seeded; 12 seeds.
"Leaves" counts a golden leaf as one; "points" is what the score pill shows (a golden leaf as five; two golden leaves a round, so a player gets at most 10 extra).

| line-up | leaves swept in per player (mean, min-max over 12 rounds) | pile at its biggest |
|---|---|---|
| 1c, one child | 150 (108-194) | 181 |
| 1a, one grown-up | 148 (65-190) | 148 |
| 2m, a grown-up and a child | grown-up 119 (89-150), child 131 (73-179) | 272 |
| 3m, two grown-ups and a child | grown-up 114 (44-150), child 97 (59-143), grown-up 117 (67-167) | 345 |
| 4m, two grown-ups and two children | 115 (81-154), 112 (66-173), 91 (50-138), 81 (42-113) | 424 |

Reading it: a player gets about 80-150 leaves in the 90 s (a lone child in Pop Party is expected to pop at least 150), alone more than in a crowd because the lawn is shared (the leaves coming down scale with
the square root of the people, the lawn at the start with 0.6 + 0.4 per person). A grown-up and a child come out within 10-30 % of each other. The spread within a line-up is the
rig's (its strokes are a model; the weakest rounds are a body that spent a while walking to where the leaves are). Everyone present jumped in about half the rounds; the pile bursts
when they have, or JUMP_WAIT = 3 s after JUMP IN!, whichever comes first (the rounds' bursts: 80.8 to 83.0 s).

What was set while measuring (all in `src/games/leaf-pile/game.js`):
- the leaves coming down (`FALL` 0.4-1.0 s, `SHOWER_FALL` 0.13-0.25 s, quicker in the gust, divided by the square root of the people here), the lawn at the start (46 for one person, more for more);
- `PULL` 0.28 to 0.34 and the new `GLIDE`: a leaf swept to within PULL of the pile glides down into it (half speed, it was a seventh): a grown-up's leaves lie at hip height, 0.2-0.3 of a screen above the pile,
  and with the old rules they only got in once the pile was big (a lone grown-up often got nothing for 40 s);
- the gust never carries a leaf into the sides (`GUST_SIDE`) and only a bounded way (`GUST_FAR`): the first version let leaves pile up against an invisible wall where the rig's people (and children) could not get a hand
  behind them; the lawn also keeps `EDGE` 0.12 clear on both sides now.

What the probe cannot say: how real children sweep (the rig's strokes are one model), and whether a real adult stands where the rig's does. Worth a look with the first family trial.

The stills in this folder (`1-sweep.jpg` ... `7-jump.jpg`) are the real game played by the same rig, in the browser (`tools/leaf-pile-shots.html`, `node tools/leaf-pile-shots.mjs`; a grown-up and a child, seed 3); `card-sweep.jpg` is the new sweep move card, its four drawings
(`node tools/leaf-pile-card.mjs`).
