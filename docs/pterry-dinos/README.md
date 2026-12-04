# Pterry Flight: the dinosaurs (design mock-up for 0104, point 4)

Stills only, for the owner to approve. Nothing is wired into the game: `app/src/games/ptero-dinos.js` is imported by nothing but the still-maker.

## The stills

| file | what it shows |
|---|---|
| `d1-lineup.jpg` | all eight, calm, with their names |
| `d2-reactions.jpg` | all eight in their "as you fly by" reaction, with what each does |
| `d3-in-world.jpg` | a day scene in the real game's world (its own draw, its trees, mountains, lake and Pterry): the long-neck lifting its head, the mother and baby, the napper |
| `d4-in-world.jpg` | a warm sunset: the duck-bill splashing, the baby pterosaurs flying alongside Pterry. The sunset colours are a mock-up (see questions) |
| `d5-in-world.jpg` | a second day scene: the feathered runner racing Pterry, the roarer's squeak, the roller having its tummy tickled |
| `cost.json` | what drawing each one costs (see the end) |

In the world scenes the dinosaurs stand in the game's real depth order (trees pass in front of them), at game scale: the long-neck is about as tall as a big tree, the others are smaller. The game's old green head "dinosaur" is left out of these three scenes; these replace it.

They were made by `node tools/pterry-dinos.mjs` in `app/` (Playwright; a throwaway static server; the scenes are in `tools/pterry-dinos-scenes.mjs`). `--solo id` draws one big (calm and reaction side by side), `--scan d3` shows a scene over eight stretches of the world.

## The eight

All are side-on, standing on the ground like the trees, friendly faces (big eyes, a little blush, no teeth anywhere), flat fills with the shade lower right and a soft highlight upper left, a thin ink edge on the characters only (the tree top, lake and bush they stand in have none: 0041). Colours are palette names, never the four player colours (0078); every base colour is 41 or more delta E from all four (the new ones are checked; the thing colours are 46 to 68).

| # | kind | colour | calm | reaction as you fly by |
|---|---|---|---|---|
| 1 | **The Long-neck** | `thing.purple` (lilac, spots) | head bowed to munch the top of a tree, a leaf in its mouth | the neck stretches straight up out of the leaves, eyes wide, a small "oh", the leaf drops and tumbles; it sways, watching you go |
| 2 | **Mother and Baby** (horned) | `thing.orange`, scalloped frill `earth.peach`; the baby `earth.peach` | she walks, the baby trots behind with quick little steps | she tosses her head up with a happy squint, the baby hops, hearts float up |
| 3 | **The Napper** (spiky back) | `thing.teal`, plates `earth.peach` | asleep on the ground, belly rising and falling, a snore bubble slowly growing from its nose | the bubble swells huge and pops into droplets (it keeps cycling), the tail thumps, one sleepy eye opens a crack and looks at you |
| 4 | **The Little Roarer** | `fur.brown`, tummy `earth.sand` | stands with its tiny arm down, tail swaying, a small smile | head tips back, mouth wide open, fist in the air... and out comes a small round burst with a squiggle (a squeak, no words) |
| 5 | **The Baby Pterosaurs** (flock of five) | body `earth.peach`, wings `earth.clay` (a little like Pterry) | a loose, gliding flock, wings flapping out of step | they bunch up tight, flap together, smile, sparkle; the last one does a loop-the-loop |
| 6 | **The Duck-bill** | `autumn.straw`, crest `autumn.hay` | wading in a lake, ripples round its tummy, a broad flat bill | stomps: a crown of water and droplets thrown up, head flung back, mouth open in a laugh |
| 7 | **The Armoured Roller** (club tail) | `dusk.rose`, studs and club `earth.sand` | sniffing a little orange flower, tail club resting | rolls over onto its back, legs kicking, eyes squeezed shut, giggling, while a clay-coloured feather (Pterry's) drifts over its tummy |
| 8 | **The Feathered Runner** | `sea.sunlit`, white feathers, `thing.orange` beak | stands tall and curious, head cocked, a white plume on its tail | dashes off at a run to race Pterry: body low, legs flying, plume streaming, dust puffs and speed lines |

Distinct at a glance (checked at 480x270, the size of the contact thumbnails): eight different silhouettes (a long neck; a frill and horns; a plated hump; an upright big head; small things in the air; a body in water; a low dome with a club; a long-legged bird-like runner) and eight different colours.

## How the module is built (for when the game uses it)

`app/src/games/ptero-dinos.js` exports one drawer per kind, all `draw<Kind>(c, x, y, size, pose = 0, t = 0, flip = false)`:
`drawLongneck`, `drawTrikes`, `drawNapper`, `drawRoarer`, `drawBabyPteros`, `drawDuckbill`, `drawRoller`, `drawRunner`, and `DINOS`, a list with each kind's id, name, reaction line and size (`h` calm height, `hr` tallest, `w` width, `cx` middle, `air` for the flock) in drawing units (100 units = `size` pixels).

- `(x, y)` is where it stands (the flock: its middle); `pose` 0 is calm, 1 is the reaction, anything between is the way there (ease it in as Pterry comes near); `t` is seconds for the idle motion and the repeating reaction motion; `flip` faces it left.
- Only palette names (`color(name)`, tones by name), no network, no new dependency, no `Math.random`, no raw colour codes (`test/colours.test.mjs` passes).
- Scale in the game: the stills draw a dinosaur at `size = world height x F / distance`, as the trees do (`tools/pterry-dinos.mjs`, `scene`). In these scenes the long-neck is about 2.3 world units tall, the napper and mother 1.5, the roller 1.1.

## Cost

Measured in headless Chromium (software drawing, 200 px dinosaur, median of seven runs of a hundred; only the ratios mean much, the real PC will differ): drawing a dinosaur straight is about **0.06 to 0.25 ms** (the baby flock in its reaction is the dearest at roughly 0.2 to 0.5 ms: five little dinosaurs with two wings each). A copy of a pre-drawn picture is **about 0.003 ms** (two of the runs read 0.01 to 0.02 ms, noise).

So a handful on screen is cheap even drawn live, but the way to stay under Pop Party's cost with lots of scenery (docs/draw-speed.md) is: **bake each pose into a picture** (the kit's `sprite`) and copy it. A calm dinosaur is nearly still, so a few baked frames of its idle will do; a reaction plays for a second or two and only that needs re-baking (or a few baked frames). Not done here: the module draws live so the stills and the maths stay simple.

## Open questions for the owner

1. **The eight.** Is this the right eight? Possible swaps: the Roller (a rolling-over armoured dinosaur is the funniest one, but the legs-in-the-air view is the hardest to read from far); the Runner (more bird than dinosaur; it could be a small "duck" runner instead).
2. **Calm to reaction.** The reaction is triggered when Pterry flies near (say within 6 world units, any height for ground ones; the flock and runner could also follow Pterry for a few seconds). Should a reaction repeat each time you pass, or play once per dinosaur?
3. **Roar and squeak.** The little roarer's squeak should have a sound (one soft "eep"); the napper's pop could be a tiny bubble sound; the splash a splash. A sound package, if yes.
4. **The mother's hearts.** Hearts are in a warm coral (`earth.brick`), not pink (pink is a player colour). `earth.brick` is 38 delta E from player pink (the bar is 40), which is fine for a little floating heart and the open mouths, but it is the one colour here under the bar. OK, or a different colour for hearts?
5. **Where the finds come in.** 0104 point 4 says scenery dinosaurs and found dinosaurs are "clearly different". Suggestion: these eight are the scenery dinosaurs (each as a living background, with a reaction); a found dinosaur is a bigger, golden-ringed version of one of them (or the rare find in point 6), so a family can tell them apart. Say if you want something else.
6. **The sunset in `d4` is a mock-up.** The game's own sunset ground is a khaki green (the 0104 complaint), which shows through my orange wash. Step 1's warm sunset has to change the ground and sky colours themselves; these dinosaurs only need to look right against it (they do: they keep their colours under a warm light).
7. **Scale and numbers.** How many dinosaurs on screen at once, and how often? Suggestion: one to three in view, a kind not repeated twice in a row, the napper and the duck-bill tied to a lake or a clearing.
8. **The tree they stand in.** The long-neck's tree top and bush and the duck-bill's lake are drawn with the dinosaur (no ink edge, as scenery). Fine, or should the game's own trees do that job?
9. **The old green head.** These replace the one scenery "dinosaur" (and the two wonders that use the same picture, "a long-necked dinosaur" and "a big friendly roarer"): the long-neck and the roarer are the natural pictures for those two finds.
