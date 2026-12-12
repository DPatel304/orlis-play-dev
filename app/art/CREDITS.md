# Art credits

One line per picture the app ships that was not drawn in code. Tool, model, licence, date, and who cleaned it up.

## AI art pilot (2026-12-10): app/src/art/pilot/

Made with ComfyUI on the owner's PC (Stability Matrix install), model Juggernaut XL Ragnarok (an SDXL fine-tune, published under
the CreativeML Open RAIL++-M licence, which allows commercial use of outputs: **confirm on the model's page before anything ships
switched on**). Text prompts, some started from a rough drawn layout (img2img). Seeds, samplers and prompts: `art/pilot/log.jsonl`
(the last entry for a file is the one used). Cleaned up by Claude with `art/pilot/clean.py`: the colour-key fringe pulled in, trimmed,
resized, WebP; the squirrel's ground shadow and the basket's white rim band taken out; stray red dots painted out of the backdrop's sky;

| File | From | Notes |
|---|---|---|
| apple-grey | feedback batch 1 (2026-12-11), try 1 | one grey apple, recoloured red, gold and orange in the game (replaces apple@red, @golden, @orange); reshaped by Claude into an apple's outline (a dip at the stem, fuller shoulders, narrower base: the owner, "the apples are too circular"), `art/pilot/apple-shape.py` |
| basket-back, basket-front | round 3: basket-back_5, basket-front_6 (the owner's pick in the Art picker) | woven; img2img from a drawn layout at 0.6 / 0.78 |
| squirrel-run | feedback batch 1, try 4 (less realistic, the owner 2026-12-11) | its ground shadow taken out (squirrel-sit removed, 2026-12-11) |
| bluebird-up, bluebird-down | round 3: side-up_4, side-down_4 | side-on, a 2-frame flap; img2img from a drawn layout at 0.65 |
| autumn-tree | round 3: autumn-tree_7 (the owner's pick in the Art picker) | Leaf Pile's big tree; img2img at 0.8 |
| butterfly | feedback batch 1, try 1 | sky blue and lilac (the owner asked for new colours, 2026-12-11) |
| (cloud-1, cloud-2) | | removed 2026-12-11, never used |
| tree-green, tree-green~2 | batch 2 (2026-12-11): try 0 (the owner's bushy tree #1 from the style set, seed 608001) and try 2 | Save the Harvest's tree; a white gap by the trunk taken out |
| pear, strawberry, raven | batch 2, tries 1, 3, 3 | Save the Harvest's fruit and raven |
| bear-sleep, bear-awake, bear-peek, bear-cave | batch 2: bear-sleep_4, bear-peek_4, bear-cave_4 | Sleepy Bear; the sleeping bear's ground shadow taken out; bear-peek is bear-awake with its left eye painted shut by Claude (every try had both eyes open) |
| meadow-backdrop, meadow-backdrop~2 | batch 2, tries 2 and 4 | the meadow of Pop Party, Sleepy Bear and Stack It High; its sky and clouds made clear (the games paint their own sky, sun and clouds through the day) |
| beach-backdrop | batch 3 (2026-12-11), try 2 | Keep It Up's sea and sand; its sky and clouds made clear (the game paints its own sky, sun and clouds) |
| seagull, crab, dolphin, sandcastle | batch 3, tries 2, 1, 4, 2 | the seagull's dangling legs taken out; the sandcastle's orange base cropped off |
| leaf, leaf-pile | tries 1, 3 | grey, tinted in the game |
| (removed 2026-12-12) orchard-backdrop, orchard-backdrop@autumn | feedback batch 1, try 1 | deleted: whole pictures with their trees painted in (0146: backgrounds are simple layers of shared pieces); Apple Catch, Save the Harvest and Leaf Pile use their themes |
| canopy-top, canopy-top~2 | feedback batch 1, tries 2 and 4 | leaves only along the top (replaces canopy-and-trunks: the side trunks looked too intentional); its own apples, their leaves and strings painted out by filling from the leaves around them |
| cloud-puffy, cloud-long, cloud-small (and ~2 for puffy and long) | clouds batch (2026-12-11), tries 8, 7, 6 (spares 6, 8) | the shared painted clouds (the owner: "Are the clouds an asset? If not, I'd like them to be"); trimmed and resized |
| sun (and ~2) | sun batch (2026-12-11), sun-face-4 (spare sun-plain-3, no face) | the shared painted sun (the owner: "lets make the sun an asset", picked "Sun 4"); drawSun draws it when the art is on; 512x512 cutout |
| layer-far@autumn, layer-mid@autumn, layer-near@autumn | recoloured copies of layer-far, layer-mid, layer-near (2026-12-11) | the Autumn theme (the owner: "then an autumn theme and leaf pile will be in that one"); greens turned straw, ochre and gold in code, nothing new generated |
| layer-sea, layer-sand (and ~2 for each) | summer batch (2026-12-11), tries sea-1, sand-1 (spares sea-4, sand-2); the wet-sand band of sand-1 softened to a pale tan (the owner) | the Summer theme (the owner: "next we need a summer theme and keep it up can be in that one"); 2560x320 strips |
| pine-snow (and ~2) | winter-v2 batch (2026-12-11), tries pine-snow-round-1 (spare round-4): round clumps in tree-green's greens, snow like the clouds | the Winter theme's pines (the owner: "pips way home and snowman rescue are winter themes"; v2 because "winters look diverges a lot from spring and summer and autumn") |
| layer-far@winter, layer-mid@winter, layer-near@winter | winter-v2 batch (2026-12-11), set 2 (far-2, mid-2, near-2): painted snow on the same hill shapes as the Spring layers, resized to 2560x320 | the Winter theme (v2: to match Spring, Summer and Autumn) |
| grass-top (~2), sand-top, tree-top, bush-top (~2), bush-flower-top (~2), rock-top (~2) | spring-top-down batch (2026-12-11), tries grass 3 (spare 1), sand 4, tree 4, bush 4 (spare 2), bush-flower 3 (spare 4), rock 3 (spare 1); tiles made seamless by a half-shift blend, all resized to 512 | Spring seen from above (the owner: Rapid Riders on Spring though it's top-down; a theme shouldn't lock a game to one camera angle) |
| house-front (~2), house-side (~2), house-back, house-roof, house-gable | house-box batch (2026-12-12), tries front-1 (spare 3), side-1 (spare 3), back-2, roof-1 (a seamless tile), gable-2 (cut out on a clear background); resized to 512 wide | the test house of painted pictures on a 3D box (the owner: "a 3d cube, and then put a 2d house image on each side"), kit3d/picture-house.js |
| layer-far@neon, layer-mid@neon, layer-near@neon (and ~2 each), moon (~2), wisp (~2), neon-tree (~2) | neon-night batch (2026-12-12), set 2 strips (spare set 4), moon-2 (spare 4), wisp-3 (spare 2), neon-tree-4 (spare 3); strips resized to 2560x320, the rest trimmed | the Neon Night theme (the owner: "Glow beats should be its own theme", "Neon night it is"): Spring's hill shapes at night with glowing edges |
| wall-playroom, floor-playroom, window-playroom, shelf-toys, rug-round, toy-rings, toy-blocks, toy-train, toy-horse, toy-ball, toy-drum | playroom batch (2026-12-12), room 1 (the owner: "Playroom room 1: wall 1, floor 1, window 1, shelf 1, rug 1, all toys"); wall resized to 1024x512, floor to 512, cut-outs trimmed | the Playroom theme: Toy Works (strike-a-pose) draws its hall as a long playroom |
| lily-pad, lily-pad-flower, reeds | leftovers batch (2026-12-12): lily-pad 1, lily-pad 2 (with a flower), reeds 2; trimmed | the river kit's lily pads and reeds seen from above (White Water, River Row), beside Spring's top-down banks (the owner: "Banks plus lily pads, reeds") |
| ice-shelf, sea-strip, ice-floe-big, ice-floe-small, ice-floe-half-left, ice-floe-half-right | leftovers batch (2026-12-12): ice-shelf 1, sea-strip 2, floes big 3, small 2, halves 3; floes trimmed | Pip's Way Home's sea, far ice shelf, floes, and the iceberg that cracks off (the owner: "Paint ice, sea and floes") |
| awning-piece, curtain-side, stage-floor, mirror-arch | leftovers batch (2026-12-12): awning 1, curtain 2, stage floor 1, arch 1; curtain and arch trimmed | Mirror Me's stage set (awning, side curtains, floor) and each child's mirror frame (the owner: "Paint the arches too") |
| track-piece, fence-panel | leftovers batch (2026-12-12): track-piece 1, fence-panel 1; the white between the rails cleared to see-through | Move Train's track and the low fence along the near grass, each one piece repeated and sliding by (the owner: "Track piece + shared fence") |
| fence-panel-bunting, hedge-clump | leftovers batch (2026-12-12): fence-panel-bunting 2, hedge-clump 2; the white between the fence's rails cleared to see-through, the clump trimmed | Big Swing's outfield fence (one panel repeated round the arc) and the hedge's clipped top (the owner: "paint a small fence and repeat it") |
| snow-cottage-a, snow-cottage-b | snow-cottage-a redo (2026-12-12, on green so the cut-out left no pink specks) try 3; leftovers batch snow-cottage-b try 1; trimmed | Snowman Rescue's village houses (the owner: "Paint two snowy cottages") |
| paper-sketch, tree-sketch, house-sketch | sketchbook batch (2026-12-12), set 1 (the owner: "Sketchbook 1"); ink cut-outs trimmed | the Sketchbook theme: Paint Plane's map is drawn on sketchbook paper with ink trees and houses |
| layer-far@candy, layer-mid@candy, layer-near@candy, ground-top@candy, lollipop-tree, cotton-candy-tree, candy-cane, gumdrop-bush | candy-town batch (2026-12-12): far 1, middle 3, near 1, ground 2, lollipop 2, cotton candy 3, cane 2, gumdrop bush 1; cut-outs trimmed | the Candy Town theme: Tumble Town's hills all round, meadow candy (billboards) and cookie town square |
| layer-far@dino, layer-mid@dino, layer-near@dino, ground-top@dino, cycad-tree, tall-fern-tree, fern-bush, mossy-rock, dino-egg-nest, volcano, waterfall | dino-valley batch (2026-12-12), try 3 of each (the owner: "Dino valley scene 3 is the winner"), waterfall try 1 (try 3 had a pink cut-out halo); cut-outs trimmed | the Dino Valley theme (the owner: "Dino valley for pterry flight"); Pterry Flight 3D wears the far strip, the ground tile (its detail in grey) and the two trees on crossed cards |
| layer-far, layer-mid, layer-near (and ~2 each) | layers batch 2 (2026-12-11, calmer: one ridge each, few flowers), tries 1, 3, 3 (spares 3, 1, 1); the middle strip recoloured all its darker green and the near strip all its lighter green by Claude (the owner's ask), `art/pilot/recolour-layers.py` | the shared background strips: sky-free, mirrored so they repeat left to right (the owner: "the sky is the background ... a hill layer on top, and a seperate other hill layer on top of that"); resized to 2560x320 |

Round 3 (same day): prompts said "2D flat vector illustration, children's game art" (round 2's "painted wooden toy" came out as toy photos);
the Remote Control session's background-removed cutouts were trimmed and resized to WebP. Its log: `art/pilot/log-round3.jsonl`.
Feedback batch 1 (2026-12-11, the owner's asset review): the Remote Control session's cutouts, trimmed and resized the same way; its log: `art/pilot/log-feedback1.jsonl`.
Batch 2 (2026-12-11, the art rollout): same tools and cleaning (`art/pilot/log-batch2.jsonl`). Batch 3: `art/pilot/log-batch3.jsonl`. Layers: `art/pilot/log-layers.jsonl`, `art/pilot/log-layers2.jsonl`. Clouds: `art/pilot/log-clouds.jsonl`. Sun: `art/pilot/log-sun.jsonl`. Summer: `art/pilot/log-summer.jsonl`. Winter: `art/pilot/log-winter.jsonl`, `art/pilot/log-winter-v2.jsonl`. Spring from above: `art/pilot/log-spring-top-down.jsonl`. Neon Night: `art/pilot/log-neon-night.jsonl`. Playroom: `art/pilot/log-playroom.jsonl`. Leftovers: `art/pilot/log-leftovers.jsonl`, `art/pilot/log-snow-cottage-a.jsonl`. Candy Town: `art/pilot/log-candy-town.jsonl`. Sketchbook: `art/pilot/log-sketchbook.jsonl`. House box: `art/pilot/log-house-box.jsonl`.

Spare versions (the Art picker's choices, `<slot>~<n>`, round 3 cutouts, same tools): autumn-tree~2 and ~3 (tries 8 and 5; 8 had a white gap by the trunk taken out), basket-front~2 (try 7),
bluebird-up~2 and bluebird-down~2 (tries 2 and 3).
