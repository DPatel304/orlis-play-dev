# Look sheets: the same character in 2D and 3D

Every character, creature or thing that has, or will have, both a painted 2D version and a 3D version gets a row on a look sheet: the 2D
version(s) and the 3D version(s) side by side, on the same plain background, with a verdict. Anyone can open the sheet and check that the
two read as the same thing (the owner, 2026-12-13: keep the 2D and 3D art in step).

- **The rows** are data in `app/src/kit3d/look-sheets.js` (`LOOK_ROWS`): the 2D tiles, the 3D tiles, `ok` and a `note` saying what differs.
- **The pictures** are made by `app/tools/look-sheets.mjs` (page `app/tools/look-sheets.html`), into this folder:
  ```
  cd app && npx vite --port 5591 --strictPort &
  DRAW_URL=http://127.0.0.1:5591/ node tools/look-sheets.mjs all        # or cubo, dinos, spring, summer
  ```
- **The check**: `app/test/look-sheets.test.mjs` fails when a 3D model in `app/src/art/models/` has no row (places and parts such as
  `spring-meadow` or a wing are listed in `NO_ROW`), when a mismatch has no note, or when a sheet's picture is missing.
- **The rule** (new-game guide, rule 15): a look sheet row is needed before a 3D or 2D version of a character ships. Fixing a mismatch
  means changing the art, then setting `ok: true`, rewriting the note and making the sheet again in the same pull request.

Lighting, the 2D ink edge and sticker cut, and 2D's painted shine are style differences by design (0074, 0153), not mismatches.
Colour, shape, face and pose are what must agree.

## The first four sheets (2026-12-13): 30 rows, 14 mismatches

### Cubo in 2D and 3D ([cubo.jpg](cubo.jpg))

| | verdict | what to check |
|---|---|---|
| Cubo, standing | **mismatch** | Feet: 2D feet are ink (shade.ink), 3D feet are inkSoft and read grey-brown. Fix the 3D foot colour in character.js. The 3D blue is also a little duller than the 2D sky blue. The 2D sticker edge and shine are 2D-only by design (the 3D look has no ink edges, 0074). |
| Cubo, running | matches | Same stomp at 3 steps a second. Reads as the same run. |
| Cubo, jumping | **mismatch** | Face: 2D jumps with the wow face (wide eyes, open mouth, raised brows); 3D keeps the smile. Give the 3D jump the 2D jump's face. |
| Cubo, ducking | **mismatch** | Different moves: the 2D crouch squashes the whole body down with arms out; the 3D duck bends forward and tips the head. Make the 3D duck a squash like the 2D one (or the 2D like the 3D), so a child sees one move. |
| Cubo, cheering | matches | Arms up in a V, same face. Matches. |

### The dinosaurs in 2D and 3D ([dinos.jpg](dinos.jpg))

| | verdict | what to check |
|---|---|---|
| The long-neck | **mismatch** | Three different long-necks. Pterry's drawn one is brown with spots, the painted one purple with a back ridge, the 3D one plain purple-grey with no ridge, spots or smile. Pick one (the painted purple is closest to 3D) and add the ridge and a face to the 3D model. |
| The trike | **mismatch** | The painted dino-round is not a trike (a yellow spiky dinosaur, no horns or frill), so it has no 3D twin. The 3D trike matches Pterry's drawn trike in colour and shape but has no face, and its frill is plain orange where 2D's is pale. |

### Spring in 2D and 3D ([spring.jpg](spring.jpg))

| | verdict | what to check |
|---|---|---|
| The meadow | **mismatch** | 3D grass is a deep, saturated green with a hard row of red and yellow flowers at the front; 2D is a soft sage meadow in haze. The 3D background trees are not muted toward the horizon as 2D's are. Bring the 3D meadow's grass and haze to the 2D colours. |
| Clouds | **mismatch** | The long cloud matches. The puffy 3D cloud (spring-cloud-a) is one smooth dome; the 2D one is three or four round puffs. Give cloud-a puffs. |
| Round tree | matches | Same round tree. 3D leaves are a little darker and greyer than 2D's fresh green, and 2D shows branches; close enough to read as one tree. |
| Hedge | **mismatch** | Same shape, wrong colour: the 3D Spring hedge is pale sage and smooth; the 2D hedge (and the 3D Summer hedge from the same 2D piece) is deep green with leaf clumps. Use the Summer hedge's colours. |
| Blossom bush | matches | 2D is a top-down piece; the 3D bush has the same green, white and pink flowers. |
| Mossy rocks | **mismatch** | Colour: 2D rocks are grey-olive and brown with green moss; the big 3D rock is sandy peach. Make the big rock grey-olive. |
| Fence | matches | Same three posts and two rails, same wood. |
| Cottage | matches | Same door, windows and flower boxes. The 3D walls are a little greyer than 2D's warm cream. |
| Butterfly | matches | Same blue fore wings and lilac hind wings with spots, dark body. The 3D blue is a little deeper than the 2D sky blue. |
| Bluebird | matches | Same round blue bird, orange breast and beak. 3D blue is a little deeper and its orange breast smaller; reads as the same bird. |
| Strawberry | matches | Same smiling berry, yellow seeds, leaf crown. 3D is rounder than the 2D heart shape. |
| Lily pond | matches | Lily pads, pink flower and reeds, all in one 3D pond. |

### Summer in 2D and 3D ([summer.jpg](summer.jpg))

| | verdict | what to check |
|---|---|---|
| The beach | **mismatch** | 3D sky is greyer and the sand duller and darker than 2D's bright beach; the 3D shore has no white foam line or wet sand edge that 2D has. Lift the 3D sky and sand colours, add the foam line. |
| Sandcastle | matches | Three towers, a door and a flag. The 3D flag is dark red where 2D's is coral, and 2D has an arched gate. |
| Crab | **mismatch** | Eyes: 2D has small black eyes on tall stalks; 3D has big white googly eyes on short stalks. Use 2D's eyes on the 3D crab. |
| Seagull | matches | White body, grey wings, orange beak. The 3D gull's body is slimmer. |
| Dolphin | **mismatch** | Colour and face: the 2D dolphin is a lighter blue with a pale belly, a curved leap, an eye and a smile; the 3D one is darker steel blue, straight, with a thin belly line and no smile. Lighten it and give it the pale belly and a face. |
| Beach ball | matches | Teal, orange and white panels. The 2D ink edge is 2D-only. |
| Umbrella | matches | Pink and white canopy on a thin pole. |
| Rock | matches | Same grey. 2D is seen from above, 3D from the side. |
| Bunting fence | **mismatch** | Bunting colours: 2D flags are teal, yellow, orange and red; the 3D flags add navy, purple and dark green. Use 2D's four colours. |
| Hedge | matches | Deep green clumps on a dark base, as 2D. |
| Bucket and spade | **mismatch** | 3D only: no 2D bucket yet. Paint a 2D bucket and spade before a 2D game uses it. |
