/* Look sheets (2026-12-13, the owner: keep the 2D and the 3D art in step). Every character, creature or thing that has, or will have, both a 2D and a
   3D version gets a row here: its 2D version(s) and its 3D version(s) side by side, and a verdict on whether they read as the same thing. The pictures
   are drawn by tools/look-sheets.mjs (page: tools/look-sheets.html) into docs/kit3d/look-sheets/<sheet>.jpg; test/look-sheets.test.mjs checks that every
   3D model slot of a creature or thing has a row, so nothing ships in one kit without a look sheet (rule 15 of .claude/skills/new-orlis-game).

   Plain data, no imports (it loads in Node). A tile is a string:
     pic:<slot>              a painted 2D picture (app/src/art/pilot/, the art slot)
     code:<name>             a 2D picture drawn in code: ball, umbrella (Keep It Up), dino:<id> (ptero-dinos.js, calm pose), theme:<name> (the 2D theme)
     cubo:<pose>             Cubo in 2D (avatar-art.js cuboFigure)
     model:<slot>[@<turn>[,<lift>]]  a Blender model, drawn unlit with its baked light (as the sandboxes and the Summer place draw them); turn in radians, lift how high the camera is (3: from above)
     lit:<slot>[@<turn>]     a Blender model drawn with the kit's light (as Pterry Flight draws its herds)
     cubo3d:<pose>@<face>    Cubo in 3D (character.js); face: front, back, three
     place:<name>            the theme's 3D place from the game's camera (spring: Pop Party 3D's meadow; summer: the beach)
   ok: true = reads as the same thing; false = a mismatch, said in `note` (what differs, and which side should change). */

export const SHEETS = {
  cubo: 'Cubo in 2D and 3D',
  dinos: 'The dinosaurs in 2D and 3D',
  spring: 'Spring in 2D and 3D',
  summer: 'Summer in 2D and 3D'
};

export const LOOK_ROWS = [
  /* ---------- Cubo ---------- */
  { sheet: 'cubo', id: 'cubo-stand', name: 'Cubo, standing', two: ['cubo:stand'], three: ['cubo3d:stand@front', 'cubo3d:stand@three', 'cubo3d:stand@back'], ok: false, note: 'Feet: 2D feet are ink (shade.ink), 3D feet are inkSoft and read grey-brown. Fix the 3D foot colour in character.js. The 3D blue is also a little duller than the 2D sky blue. The 2D sticker edge and shine are 2D-only by design (the 3D look has no ink edges, 0074).' },
  { sheet: 'cubo', id: 'cubo-run', name: 'Cubo, running', two: ['cubo:stomp'], three: ['cubo3d:run@front', 'cubo3d:run@three'], ok: true, note: 'Same stomp at 3 steps a second. Reads as the same run.' },
  { sheet: 'cubo', id: 'cubo-jump', name: 'Cubo, jumping', two: ['cubo:jump'], three: ['cubo3d:jump@front', 'cubo3d:jump@three'], ok: false, note: "Face: 2D jumps with the wow face (wide eyes, open mouth, raised brows); 3D keeps the smile. Give the 3D jump the 2D jump's face." },
  { sheet: 'cubo', id: 'cubo-duck', name: 'Cubo, ducking', two: ['cubo:crouch'], three: ['cubo3d:duck@front', 'cubo3d:duck@three'], ok: false, note: 'Different moves: the 2D crouch squashes the whole body down with arms out; the 3D duck bends forward and tips the head. Make the 3D duck a squash like the 2D one (or the 2D like the 3D), so a child sees one move.' },
  { sheet: 'cubo', id: 'cubo-cheer', name: 'Cubo, cheering', two: ['cubo:cheer'], three: ['cubo3d:cheer@front', 'cubo3d:cheer@three'], ok: true, note: 'Arms up in a V, same face. Matches.' },

  /* ---------- the dinosaurs (Pterry Flight's herds; the Strange Planet's painted dinosaurs) ---------- */
  { sheet: 'dinos', id: 'longneck', name: 'The long-neck', two: ['code:dino:longneck', 'pic:dino-long'], three: ['lit:pterry-longneck@0', 'lit:pterry-longneck@-0.7'], ok: false, note: "Three different long-necks. Pterry's drawn one is brown with spots, the painted one purple with a back ridge, the 3D one plain purple-grey with no ridge, spots or smile. Pick one (the painted purple is closest to 3D) and add the ridge and a face to the 3D model." },
  { sheet: 'dinos', id: 'trike', name: 'The trike', two: ['code:dino:trikes', 'pic:dino-round'], three: ['lit:pterry-trike@0', 'lit:pterry-trike@-0.7'], ok: false, note: "The painted dino-round is not a trike (a yellow spiky dinosaur, no horns or frill), so it has no 3D twin. The 3D trike matches Pterry's drawn trike in colour and shape but has no face, and its frill is plain orange where 2D's is pale." },

  /* ---------- Spring (Pop Party 3D's meadow, the Spring sandbox's ten things) ---------- */
  { sheet: 'spring', id: 'spring-meadow', name: 'The meadow', two: ['code:theme:spring'], three: ['place:spring'], ok: false, note: "3D grass is a deep, saturated green with a hard row of red and yellow flowers at the front; 2D is a soft sage meadow in haze. The 3D background trees are not muted toward the horizon as 2D's are. Bring the 3D meadow's grass and haze to the 2D colours." },
  { sheet: 'spring', id: 'spring-cloud', name: 'Clouds', two: ['pic:cloud-puffy', 'pic:cloud-long'], three: ['model:spring-cloud-a@0', 'model:spring-cloud-b@0'], ok: false, note: 'The long cloud matches. The puffy 3D cloud (spring-cloud-a) is one smooth dome; the 2D one is three or four round puffs. Give cloud-a puffs.' },
  { sheet: 'spring', id: 'spring-tree', name: 'Round tree', two: ['pic:tree-green'], three: ['model:spring-tree@0', 'model:spring-tree@-0.6'], ok: true, note: "Same round tree. 3D leaves are a little darker and greyer than 2D's fresh green, and 2D shows branches; close enough to read as one tree." },
  { sheet: 'spring', id: 'spring-hedge', name: 'Hedge', two: ['pic:hedge-clump'], three: ['model:spring-hedge@0', 'model:spring-hedge@-0.6'], ok: false, note: "Same shape, wrong colour: the 3D Spring hedge is pale sage and smooth; the 2D hedge (and the 3D Summer hedge from the same 2D piece) is deep green with leaf clumps. Use the Summer hedge's colours." },
  { sheet: 'spring', id: 'spring-blossom-bush', name: 'Blossom bush', two: ['pic:bush-flower-top'], three: ['model:spring-blossom-bush@0', 'model:spring-blossom-bush@-0.6'], ok: true, note: '2D is a top-down piece; the 3D bush has the same green, white and pink flowers.' },
  { sheet: 'spring', id: 'spring-rocks', name: 'Mossy rocks', two: ['pic:mossy-rock'], three: ['model:spring-rocks@0', 'model:spring-rocks@-0.6'], ok: false, note: 'Colour: 2D rocks are grey-olive and brown with green moss; the big 3D rock is sandy peach. Make the big rock grey-olive.' },
  { sheet: 'spring', id: 'spring-fence', name: 'Fence', two: ['pic:fence-panel'], three: ['model:spring-fence@0', 'model:spring-fence@-0.6'], ok: true, note: 'Same three posts and two rails, same wood.' },
  { sheet: 'spring', id: 'spring-cottage', name: 'Cottage', two: ['pic:house-front'], three: ['model:spring-cottage@0', 'model:spring-cottage@-0.6'], ok: true, note: "Same door, windows and flower boxes. The 3D walls are a little greyer than 2D's warm cream." },
  { sheet: 'spring', id: 'spring-butterfly', name: 'Butterfly', two: ['pic:butterfly'], three: ['model:spring-butterfly@0,3', 'model:spring-butterfly@-0.6,0.8'], ok: true, note: 'Same blue fore wings and lilac hind wings with spots, dark body. The 3D blue is a little deeper than the 2D sky blue.' },
  { sheet: 'spring', id: 'spring-bluebird', name: 'Bluebird', two: ['pic:bluebird-up'], three: ['model:spring-bluebird@0', 'model:spring-bluebird@-0.6'], ok: true, note: 'Same round blue bird, orange breast and beak. 3D blue is a little deeper and its orange breast smaller; reads as the same bird.' },
  { sheet: 'spring', id: 'spring-strawberry', name: 'Strawberry', two: ['pic:strawberry'], three: ['model:spring-strawberry@0', 'model:spring-strawberry@-0.6'], ok: true, note: 'Same smiling berry, yellow seeds, leaf crown. 3D is rounder than the 2D heart shape.' },
  { sheet: 'spring', id: 'spring-pond', name: 'Lily pond', two: ['pic:lily-pad-flower', 'pic:reeds'], three: ['model:spring-pond@0', 'model:spring-pond@-0.6'], ok: true, note: 'Lily pads, pink flower and reeds, all in one 3D pond.' },

  /* ---------- Summer (the beach and its ten things, PR 145) ---------- */
  { sheet: 'summer', id: 'summer-beach', name: 'The beach', two: ['code:theme:summer'], three: ['place:summer'], ok: false, note: "3D sky is greyer and the sand duller and darker than 2D's bright beach; the 3D shore has no white foam line or wet sand edge that 2D has. Lift the 3D sky and sand colours, add the foam line." },
  { sheet: 'summer', id: 'summer-sandcastle', name: 'Sandcastle', two: ['pic:sandcastle'], three: ['model:summer-sandcastle@0', 'model:summer-sandcastle@-0.6'], ok: true, note: "Three towers, a door and a flag. The 3D flag is dark red where 2D's is coral, and 2D has an arched gate." },
  { sheet: 'summer', id: 'summer-crab', name: 'Crab', two: ['pic:crab'], three: ['model:summer-crab@0', 'model:summer-crab@-0.6'], ok: false, note: "Eyes: 2D has small black eyes on tall stalks; 3D has big white googly eyes on short stalks. Use 2D's eyes on the 3D crab." },
  { sheet: 'summer', id: 'summer-seagull', name: 'Seagull', two: ['pic:seagull'], three: ['model:summer-seagull@0', 'model:summer-seagull@-0.9'], ok: true, note: "White body, grey wings, orange beak. The 3D gull's body is slimmer." },
  { sheet: 'summer', id: 'summer-dolphin', name: 'Dolphin', two: ['pic:dolphin'], three: ['model:summer-dolphin@0', 'model:summer-dolphin@-0.9'], ok: false, note: 'Colour and face: the 2D dolphin is a lighter blue with a pale belly, a curved leap, an eye and a smile; the 3D one is darker steel blue, straight, with a thin belly line and no smile. Lighten it and give it the pale belly and a face.' },
  { sheet: 'summer', id: 'summer-ball', name: 'Beach ball', two: ['code:ball'], three: ['model:summer-ball@0', 'model:summer-ball@-0.6'], ok: true, note: 'Teal, orange and white panels. The 2D ink edge is 2D-only.' },
  { sheet: 'summer', id: 'summer-umbrella', name: 'Umbrella', two: ['code:umbrella'], three: ['model:summer-umbrella@0', 'model:summer-umbrella@-0.6'], ok: true, note: 'Pink and white canopy on a thin pole.' },
  { sheet: 'summer', id: 'summer-rock', name: 'Rock', two: ['pic:rock-top'], three: ['model:summer-rock@0', 'model:summer-rock@-0.6'], ok: true, note: 'Same grey. 2D is seen from above, 3D from the side.' },
  { sheet: 'summer', id: 'summer-fence', name: 'Bunting fence', two: ['pic:fence-panel-bunting'], three: ['model:summer-fence@0', 'model:summer-fence@-0.6'], ok: false, note: "Bunting colours: 2D flags are teal, yellow, orange and red; the 3D flags add navy, purple and dark green. Use 2D's four colours." },
  { sheet: 'summer', id: 'summer-hedge', name: 'Hedge', two: ['pic:hedge-clump'], three: ['model:summer-hedge@0', 'model:summer-hedge@-0.6'], ok: true, note: 'Deep green clumps on a dark base, as 2D.' },
  { sheet: 'summer', id: 'summer-bucket', name: 'Bucket and spade', two: [], three: ['model:summer-bucket@0', 'model:summer-bucket@-0.6'], ok: false, note: '3D only: no 2D bucket yet. Paint a 2D bucket and spade before a 2D game uses it.' }
];

/* model slots that are places or parts, not a creature or thing of their own: no row needed (a part shows in its whole's row) */
export const NO_ROW = ['spring-meadow', 'summer-beach', 'spring-butterfly-wing', 'spring-bluebird-wing', 'pterry-cloud', 'pterry-tree-round', 'pterry-tree-tall', 'pterry-bush'];

/* the model slots a sheet's rows draw */
export function slotsOf(rows = LOOK_ROWS){
  const s = new Set();
  for (const r of rows) for (const t of r.three){ const m = /^(?:model|lit):([^@]+)/.exec(t); if (m) s.add(m[1]); }
  return [...s];
}
