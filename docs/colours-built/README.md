# Colours built (decision 0108)

Stills of the real app after building 0108: each child picks Cubo's colour from five (blue, green, yellow, pink, purple); the profile chosen in "Who's playing?" keeps its colour in a round and the others take the nearest free one; purple leaves the object colours.

Made by `app/tools/colours-built-shots.mjs` (the real app, a temp Orlis Server with a faked family), `app/tools/colours-game-shots.mjs` (real rounds on the page's virtual clock) and `app/tools/colours-page-shot.mjs` with `app/tools/colours-objects.html` (art that is not on screen in a short round). The "before" pictures are the same tools run against a copy of the code at the commit before this work.

## The pick
| still | what |
|---|---|
| `a1-wardrobe-colour-row.jpg` | Customise Cubo (Cubo's face in the profile sheet): the colour row under Cubo, five picture-only swatches; the light is on green and Cubo previews it live; the tick is on blue, Cubo's saved colour |
| `a2-wardrobe-purple-cubo.jpg` | OK on purple: a purple Cubo, the tick has moved, and the server now holds `look.colour = purple` for the profile |
| `a3-five-cubos.jpg` | the five Cubos side by side |
| `a4-how-to-play-purple.jpg`, `a4b-play-purple-pills.jpg` | How to play with the chosen child purple (first of the four along the bottom) and the same round after GO: the pills and the hand orbs agree with it |
| `a5-how-to-play-clash.jpg`, `a5b-play-clash-pills.jpg` | the chosen child is green; the second seat, which is green by default, gives way to the nearest free colour (blue); frozen from GO |

(The big figure in the middle of How to play is the move's demonstration, always Cubo in blue; it is not a player.)

## Before and after: every place an object was purple
| still | what | after |
|---|---|---|
| `d1-keep-it-up-*` | the beach ball (and its burst and counter sparkles) | orange and teal panels (no brown on a ball) |
| `d2-ninja-course-*` | the cushion stacks, the clothes pegs, the buckets, the flag | cocoa |
| `d3-rocket-race-fireworks-*` | the finale's fireworks (one of each firework colour, forced on screen) | orange, teal, white, gold, pink |
| `d4-sky-painter-octopus-*` | Sky Painter's octopus | orange |
| `d5-pterry-longneck-*` | Pterry Flight's long-neck (the art of 0104) | cocoa: a brown dinosaur |
| `d6-gift-wrapping-*` | the weekly gifts' paper | cocoa (kraft brown with the cream ribbon), orange, teal |
| `d7-accessories-*` | all 30 accessories as wardrobe tiles | the party hat and the butterfly are teal, the flower lei teal blossoms; cape, tie, top hat band, heart glasses and the rest cocoa |

## Decided beyond 0108
- **The new object colour is `thing.cocoa`, `#803f1e`, a chestnut brown.** Delta E (the repo's Lab method) from the five player colours: blue 94, green 95, yellow 74, pink 55, purple 109 (never under 55); from orange 46 and teal 83. It is the only choice that is cheerful enough, far from all five and far from orange and teal *and* passes the existing beach rule (scenery lighter and 10 chroma less vivid than every object colour): cream and white fail it (they are lighter than the sand), slate blue is 39 from blue, navy is a second blue, lime sits on green and yellow, red is 25 from pink. It reads well as kraft paper, a dinosaur, wood pegs, a cushion; it is dull on a dark sky, so no firework or sparkle uses it.
- Orange is now the balloon's default colour in the asset library (the order is orange, teal, cocoa).
- `touch.grape` (`#9e53ea`, 5.8 delta E from `fav.purple`) is **not** changed: Pop Party's eight balloon colours and the other `touch` uses are grandfathered by 0078 ("when Pop Party is rebuilt"), as `touch.skyBlue`, `mint`, `sunflower` and `bubblegum` already are against blue, green, yellow and pink. See the report.
- A colour saved on a profile before the five (orange, teal, red) becomes the nearest of them: server migration 20 does it for what is stored, `normalizeLook` for anything that arrives (orange and red become pink, teal becomes green).
