# Look sheets: the same character in 2D and 3D

Every character, creature or thing that has, or will have, both a painted 2D version and a 3D version gets a row on a look sheet: the 2D
version(s) and the 3D version(s) side by side, on the same plain background, with a verdict. Anyone can open the sheet and check that the
two read as the same thing (the owner, 2026-12-13: keep the 2D and 3D art in step).

- **The rows** are data in `app/src/kit3d/look-sheets.js` (`LOOK_ROWS`): the 2D tiles, the 3D tiles, `ok` and a `note` saying what differs.
- **The pictures** are made by `app/tools/look-sheets.mjs` (page `app/tools/look-sheets.html`), into this folder:
  ```
  cd app && npx vite --port 5591 --strictPort &
  DRAW_URL=http://127.0.0.1:5591/ node tools/look-sheets.mjs all        # or cubo, dinos, spring, summer, play, base
  ```
- **The check**: `app/test/look-sheets.test.mjs` fails when a 3D model in `app/src/assets/models/` has no row (places and parts such as
  `spring-meadow` or a wing are listed in `NO_ROW`), when a mismatch has no note, or when a sheet's picture is missing.
- **The rule** (new-game guide, rule 15): a look sheet row is needed before a 3D or 2D version of a character ships. Fixing a mismatch
  means changing the art, then setting `ok: true`, rewriting the note and making the sheet again in the same pull request.

Lighting, the 2D ink edge and sticker cut, and 2D's painted shine are style differences by design (0074, 0153), not mismatches.
Colour, shape, face and pose are what must agree.

## The sheets now (2026-12-13): 30 rows, all match

The first look (30 rows) found 14 mismatches. The painted 2D versions are the reference, so the 3D side was changed to match, the same day:
Cubo's feet, jump face and duck; the Spring meadow, hedge, puffy cloud and rocks; the Summer crab, dolphin, bunting and beach. The Summer
bucket and spade had no 2D piece and was dropped (painted pieces are made on the owner's PC, ComfyUI). The two dinosaurs were remade
in Blender (tools/blender/pterry-dinos.py) to be the painted ones.

### Cubo in 2D and 3D ([cubo.jpg](cubo.jpg))

| | verdict | what to check |
|---|---|---|
| Cubo, standing | matches | Fixed 2026-12-13: the 3D feet are ink now, as in 2D. The 2D sticker edge and shine are 2D-only by design (the 3D look has no ink edges, 0074). |
| Cubo, running | matches | Same stomp at 3 steps a second. Reads as the same run. |
| Cubo, jumping | matches | Fixed 2026-12-13: at the top of the jump the 3D Cubo makes the 2D wow face (wide eyes, an open mouth). |
| Cubo, ducking | matches | Fixed 2026-12-13: the 3D duck is the 2D crouch now: short legs with the knees out, a squash, the head sunk and both arms up by the head. |
| Cubo, cheering | matches | Arms up in a V, same face. Matches. |

### The dinosaurs in 2D and 3D ([dinos.jpg](dinos.jpg))

| | verdict | what to check |
|---|---|---|
| The long-neck | matches | One long-neck now: the 3D model is the painted lilac one, with its back bumps, spots, pale belly and throat, and a face. (ptero-dinos.js's brown drawing is an unused mock-up.) |
| The round horned dinosaur | matches | The 3D herd's second dinosaur is now the painted golden round one: green horns, blue back plates, teal spots, a pale tummy and a face. Its slot keeps the old name pterry-trike. |

### Spring in 2D and 3D ([spring.jpg](spring.jpg))

| | verdict | what to check |
|---|---|---|
| The meadow | matches | Fixed 2026-12-13: the 3D lawn and hills are the 2D meadow's soft sage, the background trees are muted toward the horizon, and the front flowers are small white and yellow dots. |
| Clouds | matches | Fixed 2026-12-13: the puffy 3D cloud is round puffs, as the 2D one (it was one smooth dome). The long cloud matched already. |
| Round tree | matches | Same round tree. 3D leaves are a little darker and greyer than 2D's fresh green, and 2D shows branches; close enough to read as one tree. |
| Hedge | matches | Fixed 2026-12-13: the deep green of the 2D hedge (the Summer hedge's colours; it was a pale sage). |
| Blossom bush | matches | 2D is a top-down piece; the 3D bush has the same green, white and pink flowers. |
| Mossy rocks | matches | Fixed 2026-12-13: an olive-grey boulder and a brown one with moss, as in 2D (the big rock was sandy peach). |
| Fence | matches | Same three posts and two rails, same wood. |
| Cottage | matches | Same door, windows and flower boxes. Fixed 2026-12-14: the 3D walls are the 2D warm cream (they were greyer). |
| Butterfly | matches | Same blue fore wings and lilac hind wings with spots, dark body. Fixed 2026-12-14: the 3D fore wings are the 2D light sky blue (they were deeper). |
| Bluebird | matches | Same round blue bird, orange breast and beak. Fixed 2026-12-14: the 3D body is the 2D bright sky blue and the orange breast is bigger, as painted. |
| Strawberry | matches | Repainted 2026-12-14 without a face or ink edge (0161); the 3D berry lost its face too. Same red, yellow seeds all over, green leaf crown and stalk. |
| Lily pond | matches | Lily pads, pink flower and reeds, all in one 3D pond. |

### Summer in 2D and 3D ([summer.jpg](summer.jpg))

| | verdict | what to check |
|---|---|---|
| The beach | matches | Fixed 2026-12-13: a bluer 3D sky (it came out grey), lighter sand and a broader white foam line. The 3D picture still has the polish's soft vignette at the corners, by design. |
| Sandcastle | matches | Three towers, a door and a flag. The 3D flag is dark red where 2D's is coral, and 2D has an arched gate. |
| Crab | matches | Fixed 2026-12-13: small black eyes with a shine on tall stalks, as in 2D (they were big white googly eyes). |
| Seagull | matches | White body, grey wings, orange beak. The 3D gull's body is slimmer. |
| Dolphin | matches | Fixed 2026-12-13: a broad pale belly from chin to tail, a bigger eye with a shine and a smile along the beak. Its blue is the painted one; the 2D leap is more curved. |
| Beach ball | matches | One ball everywhere (the owner, 2026-12-14): Summer and Keep It Up use the base toy ball, red, yellow and blue panels with a white cap. The teal and orange ball is retired. |
| Umbrella | matches | Pink and white canopy on a thin pole. |
| Rock | matches | Same grey. 2D is seen from above, 3D from the side. |
| Bunting fence | matches | Fixed 2026-12-13: the flags are the 2D bunting's teal, coral, yellow and orange (no navy, purple or green). |
| Hedge | matches | Deep green clumps on a dark base, as 2D. |
| Palm tree | matches | A curved ringed trunk, a crown of drooping green fronds and coconuts. The 3D crown is a little fuller than the painted one. |
| Shell | matches | A peach scallop fan with coral ribs, standing on a small hinge, facing us as painted. |
| Starfish | matches | A soft coral starfish facing us, pale dots along its arms, no face. |

### Outer World in 2D and 3D ([outer.jpg](outer.jpg))

| | verdict | what to check |
|---|---|---|
| Mushroom tree | matches | Same tall cream stalk, wide cap and pale spots, in the painted coral; the teal one is the teal of the painted Strange Planet hills' mushrooms. The 3D cap is a little rounder, and the 2D cap's small nub on top is left out. |

### The base play pieces in 2D and 3D ([play.jpg](play.jpg))

| | verdict | what to check |
|---|---|---|
| Star | matches | Golden face on a deeper amber edge, soft rounded points. The 2D shine is a painted highlight. |
| Gem | matches | Same aqua cut gem with a pointed base; facets catch the light in 3D where 2D paints them. |
| Spotted egg | matches | Pale ice-blue shell with big and small blue spots. The 2D blue edge line is 2D-only. |
| Present | matches | Red box, yellow ribbon both ways, yellow bow on top. |
| Orange | matches | Same warm orange with a shine, a dark stalk and a deep green leaf. |
| Cherries | matches | Two red cherries on dark green stems with a leaf, each with a small shine. |
| Kickball | matches | Red ball with two white bands crossing. |
| Bubble | matches | Pale aqua with white shines. The 2D deeper aqua rim is 2D-only. |
| Bell | matches | Golden dome with a brown lip, a dark clapper and a red loop. |
| Toy drum | matches | Red body, cream skin, golden rims and a golden zig-zag cord, as painted. |
| Log | matches | Warm red-brown bark, pale wood ends with a ring. 2D has bark cracks. |
| Hurdle | matches | Orange posts and feet, an orange and white striped bar. |
| Puddle | matches | Flat blue oval with white shines. |
| Low bar | matches | Wooden posts on flat feet with an orange bar. |
| Cone | matches | Orange cone with a white band on a square base. |
| Stump | matches | Warm brown bark flaring into roots, a pale top with rings. 2D has deeper bark grooves. |
| Hoop | matches | White board with a lilac edge and an orange square, orange rim and net, lilac pole on a square foot. |
| Goal | matches | Blue frame with a pale blue net sloping back. |
| Pail | matches | Aqua pail with a deep-sea inside and foot band and a purple handle. |
| Target | matches | Red and white rings on a wooden easel. |
| Rowboat | matches | Wooden hull pointed at both ends, a pale-blue band under a white rim, dark wood inside, seats and oars. |
| Kart | matches | Teal kart with a dark seat, a steering wheel, dark wheels with white hubs and white lamps. |
| Sled | matches | Wooden slats on red runners that curl up at the front. |
| Plane | matches | Orange plane with a light blue canopy, dark propeller and wheels. 2D is side-on; 3D seen from the side reads the same. |

### The base creatures and things in 2D and 3D ([base.jpg](base.jpg))

| | verdict | what to check |
|---|---|---|
| Toy ball | matches | Six panels in red, yellow and blue with a white cap, as the painted beach-style toy ball. |
| Basket | matches | A wide round woven bowl with a rim; the 3D weave is a few darker bands where 2D paints a full weave. |
| Squirrel | matches | Russet runner, cream belly, big curled tail up behind. 2D shows a face in profile; 3D keeps dot eyes and nose. |
| Raven | matches | Round dark bird, blue-violet belly, orange beak, white-ringed eye, one wing up. |
| Bear | matches | Sitting brown bear, round ears, cream belly, muzzle and feet. |
| Pear | matches | Soft green pear, brown stalk and one leaf, no face. |
| Apple | matches | Pale grey so a game can colour it, as the painting; stalk and one leaf, no face. |
| Waterfall | matches | Grey cliff with a grassy top, a blue fall with white streaks, foam, a round pool and ferns either side. |
