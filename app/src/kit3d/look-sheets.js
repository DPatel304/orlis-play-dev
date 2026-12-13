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
  summer: 'Summer in 2D and 3D',
  outer: 'Outer World in 2D and 3D'
};

export const LOOK_ROWS = [
  /* ---------- Cubo ---------- */
  { sheet: 'cubo', id: 'cubo-stand', name: 'Cubo, standing', two: ['cubo:stand'], three: ['cubo3d:stand@front', 'cubo3d:stand@three', 'cubo3d:stand@back'], ok: true, note: 'Fixed 2026-12-13: the 3D feet are ink now, as in 2D. The 2D sticker edge and shine are 2D-only by design (the 3D look has no ink edges, 0074).' },
  { sheet: 'cubo', id: 'cubo-run', name: 'Cubo, running', two: ['cubo:stomp'], three: ['cubo3d:run@front', 'cubo3d:run@three'], ok: true, note: 'Same stomp at 3 steps a second. Reads as the same run.' },
  { sheet: 'cubo', id: 'cubo-jump', name: 'Cubo, jumping', two: ['cubo:jump'], three: ['cubo3d:jump@front', 'cubo3d:jump@three'], ok: true, note: 'Fixed 2026-12-13: at the top of the jump the 3D Cubo makes the 2D wow face (wide eyes, an open mouth).' },
  { sheet: 'cubo', id: 'cubo-duck', name: 'Cubo, ducking', two: ['cubo:crouch'], three: ['cubo3d:duck@front', 'cubo3d:duck@three'], ok: true, note: 'Fixed 2026-12-13: the 3D duck is the 2D crouch now: short legs with the knees out, a squash, the head sunk and both arms up by the head.' },
  { sheet: 'cubo', id: 'cubo-cheer', name: 'Cubo, cheering', two: ['cubo:cheer'], three: ['cubo3d:cheer@front', 'cubo3d:cheer@three'], ok: true, note: 'Arms up in a V, same face. Matches.' },

  /* ---------- the dinosaurs (Pterry Flight's herds; the Strange Planet's painted dinosaurs) ---------- */
  { sheet: 'dinos', id: 'longneck', name: 'The long-neck', two: ['code:dino:longneck', 'pic:dino-long'], three: ['lit:pterry-longneck@0', 'lit:pterry-longneck@-0.7'], ok: false, note: "Three different long-necks. Pterry's drawn one is brown with spots, the painted one purple with a back ridge, the 3D one plain purple-grey with no ridge, spots or smile. Pick one (the painted purple is closest to 3D) and add the ridge and a face to the 3D model." },
  { sheet: 'dinos', id: 'trike', name: 'The trike', two: ['code:dino:trikes', 'pic:dino-round'], three: ['lit:pterry-trike@0', 'lit:pterry-trike@-0.7'], ok: false, note: "The painted dino-round is not a trike (a yellow spiky dinosaur, no horns or frill), so it has no 3D twin. The 3D trike matches Pterry's drawn trike in colour and shape but has no face, and its frill is plain orange where 2D's is pale." },

  /* ---------- Spring (Pop Party 3D's meadow, the Spring sandbox's ten things) ---------- */
  { sheet: 'spring', id: 'spring-meadow', name: 'The meadow', two: ['code:theme:spring'], three: ['place:spring'], ok: true, note: "Fixed 2026-12-13: the 3D lawn and hills are the 2D meadow's soft sage, the background trees are muted toward the horizon, and the front flowers are small white and yellow dots." },
  { sheet: 'spring', id: 'spring-cloud', name: 'Clouds', two: ['pic:cloud-puffy', 'pic:cloud-long'], three: ['model:spring-cloud-a@0', 'model:spring-cloud-b@0'], ok: true, note: 'Fixed 2026-12-13: the puffy 3D cloud is round puffs, as the 2D one (it was one smooth dome). The long cloud matched already.' },
  { sheet: 'spring', id: 'spring-tree', name: 'Round tree', two: ['pic:tree-green'], three: ['model:spring-tree@0', 'model:spring-tree@-0.6'], ok: true, note: "Same round tree. 3D leaves are a little darker and greyer than 2D's fresh green, and 2D shows branches; close enough to read as one tree." },
  { sheet: 'spring', id: 'spring-hedge', name: 'Hedge', two: ['pic:hedge-clump'], three: ['model:spring-hedge@0', 'model:spring-hedge@-0.6'], ok: true, note: "Fixed 2026-12-13: the deep green of the 2D hedge (the Summer hedge's colours; it was a pale sage)." },
  { sheet: 'spring', id: 'spring-blossom-bush', name: 'Blossom bush', two: ['pic:bush-flower-top'], three: ['model:spring-blossom-bush@0', 'model:spring-blossom-bush@-0.6'], ok: true, note: '2D is a top-down piece; the 3D bush has the same green, white and pink flowers.' },
  { sheet: 'spring', id: 'spring-rocks', name: 'Mossy rocks', two: ['pic:mossy-rock'], three: ['model:spring-rocks@0', 'model:spring-rocks@-0.6'], ok: true, note: 'Fixed 2026-12-13: an olive-grey boulder and a brown one with moss, as in 2D (the big rock was sandy peach).' },
  { sheet: 'spring', id: 'spring-fence', name: 'Fence', two: ['pic:fence-panel'], three: ['model:spring-fence@0', 'model:spring-fence@-0.6'], ok: true, note: 'Same three posts and two rails, same wood.' },
  { sheet: 'spring', id: 'spring-cottage', name: 'Cottage', two: ['pic:house-front'], three: ['model:spring-cottage@0', 'model:spring-cottage@-0.6'], ok: true, note: "Same door, windows and flower boxes. The 3D walls are a little greyer than 2D's warm cream." },
  { sheet: 'spring', id: 'spring-butterfly', name: 'Butterfly', two: ['pic:butterfly'], three: ['model:spring-butterfly@0,3', 'model:spring-butterfly@-0.6,0.8'], ok: true, note: 'Same blue fore wings and lilac hind wings with spots, dark body. The 3D blue is a little deeper than the 2D sky blue.' },
  { sheet: 'spring', id: 'spring-bluebird', name: 'Bluebird', two: ['pic:bluebird-up'], three: ['model:spring-bluebird@0', 'model:spring-bluebird@-0.6'], ok: true, note: 'Same round blue bird, orange breast and beak. 3D blue is a little deeper and its orange breast smaller; reads as the same bird.' },
  { sheet: 'spring', id: 'spring-strawberry', name: 'Strawberry', two: ['pic:strawberry'], three: ['model:spring-strawberry@0', 'model:spring-strawberry@-0.6'], ok: true, note: 'Same smiling berry, yellow seeds, leaf crown. 3D is rounder than the 2D heart shape.' },
  { sheet: 'spring', id: 'spring-pond', name: 'Lily pond', two: ['pic:lily-pad-flower', 'pic:reeds'], three: ['model:spring-pond@0', 'model:spring-pond@-0.6'], ok: true, note: 'Lily pads, pink flower and reeds, all in one 3D pond.' },

  /* ---------- Summer (the beach and its ten things, PR 145) ---------- */
  { sheet: 'summer', id: 'summer-beach', name: 'The beach', two: ['code:theme:summer'], three: ['place:summer'], ok: true, note: "Fixed 2026-12-13: a bluer 3D sky (it came out grey), lighter sand and a broader white foam line. The 3D picture still has the polish's soft vignette at the corners, by design." },
  { sheet: 'summer', id: 'summer-sandcastle', name: 'Sandcastle', two: ['pic:sandcastle'], three: ['model:summer-sandcastle@0', 'model:summer-sandcastle@-0.6'], ok: true, note: "Three towers, a door and a flag. The 3D flag is dark red where 2D's is coral, and 2D has an arched gate." },
  { sheet: 'summer', id: 'summer-crab', name: 'Crab', two: ['pic:crab'], three: ['model:summer-crab@0', 'model:summer-crab@-0.6'], ok: true, note: 'Fixed 2026-12-13: small black eyes with a shine on tall stalks, as in 2D (they were big white googly eyes).' },
  { sheet: 'summer', id: 'summer-seagull', name: 'Seagull', two: ['pic:seagull'], three: ['model:summer-seagull@0', 'model:summer-seagull@-0.9'], ok: true, note: "White body, grey wings, orange beak. The 3D gull's body is slimmer." },
  { sheet: 'summer', id: 'summer-dolphin', name: 'Dolphin', two: ['pic:dolphin'], three: ['model:summer-dolphin@0', 'model:summer-dolphin@-0.9'], ok: true, note: 'Fixed 2026-12-13: a broad pale belly from chin to tail, a bigger eye with a shine and a smile along the beak. Its blue is the painted one; the 2D leap is more curved.' },
  { sheet: 'summer', id: 'summer-ball', name: 'Beach ball', two: ['code:ball'], three: ['model:summer-ball@0', 'model:summer-ball@-0.6'], ok: true, note: 'Teal, orange and white panels. The 2D ink edge is 2D-only.' },
  { sheet: 'summer', id: 'summer-umbrella', name: 'Umbrella', two: ['code:umbrella'], three: ['model:summer-umbrella@0', 'model:summer-umbrella@-0.6'], ok: true, note: 'Pink and white canopy on a thin pole.' },
  { sheet: 'summer', id: 'summer-rock', name: 'Rock', two: ['pic:rock-top'], three: ['model:summer-rock@0', 'model:summer-rock@-0.6'], ok: true, note: 'Same grey. 2D is seen from above, 3D from the side.' },
  { sheet: 'summer', id: 'summer-fence', name: 'Bunting fence', two: ['pic:fence-panel-bunting'], three: ['model:summer-fence@0', 'model:summer-fence@-0.6'], ok: true, note: "Fixed 2026-12-13: the flags are the 2D bunting's teal, coral, yellow and orange (no navy, purple or green)." },
  { sheet: 'summer', id: 'summer-hedge', name: 'Hedge', two: ['pic:hedge-clump'], three: ['model:summer-hedge@0', 'model:summer-hedge@-0.6'], ok: true, note: 'Deep green clumps on a dark base, as 2D.' },
  { sheet: 'summer', id: 'summer-stall', name: 'Beach stall', two: ['pic:awning-piece'], three: ['model:summer-stall@0', 'model:summer-stall@-0.6'], ok: true, note: "New 2026-12-13, in place of the bucket and spade: a wooden stall under the painted awning's red and white stripes and scalloped edge. 2D has only the awning strip." },

  /* ---------- Outer World (Dino Valley and Strange Planet made one, 2026-12-13): Pterry Flight's 3D pieces from the painted Strange Planet ---------- */
  { sheet: 'outer', id: 'outer-mushroom', name: 'Mushroom tree', two: ['pic:mushroom-tree'], three: ['lit:pterry-mushroom-coral@0', 'lit:pterry-mushroom-teal@0'], ok: true, note: "Same tall cream stalk, wide cap and pale spots, in the painted coral; the teal one is the teal of the painted Strange Planet hills' mushrooms. The 3D cap is a little rounder, and the 2D cap's small nub on top is left out." },
];

/* model slots that are places or parts, not a creature or thing of their own: no row needed (a part shows in its whole's row) */
export const NO_ROW = ['spring-meadow', 'summer-beach', 'spring-butterfly-wing', 'spring-bluebird-wing', 'pterry-cloud', 'pterry-tree-round', 'pterry-tree-tall', 'pterry-bush'];

/* the model slots a sheet's rows draw */
export function slotsOf(rows = LOOK_ROWS){
  const s = new Set();
  for (const r of rows) for (const t of r.three){ const m = /^(?:model|lit):([^@]+)/.exec(t); if (m) s.add(m[1]); }
  return [...s];
}
