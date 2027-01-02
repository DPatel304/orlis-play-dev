/* Look sheets (2026-12-13, the owner: keep the 2D and the 3D art in step). Every character, creature or thing that has, or will have, both a 2D and a
   3D version gets a row here: its 2D version(s) and its 3D version(s) side by side, and a verdict on whether they read as the same thing. The pictures
   are drawn by tools/look-sheets.mjs (page: tools/look-sheets.html) into docs/kit3d/look-sheets/<sheet>.jpg; test/look-sheets.test.mjs checks that every
   3D model slot of a creature or thing has a row, so nothing ships in one kit without a look sheet (rule 15 of .claude/skills/new-orlis-game).

   Plain data, no imports (it loads in Node). A tile is a string:
     pic:<slot>              a painted 2D picture (app/src/assets/pictures/, the art slot)
     code:<name>             a 2D picture drawn in code: ball, umbrella (Keep It Up), dino:<id> (ptero-dinos.js, calm pose), theme:<name> (the 2D theme)
     cubo:<pose>             Cubo in 2D (avatar-art.js cuboFigure)
     model:<slot>[@<turn>[,<lift>]]  a Blender model, drawn unlit with its baked light (as the sandboxes and the Summer place draw them); turn in radians, lift how high the camera is (3: from above)
     lit:<slot>[@<turn>]     a Blender model drawn with the kit's light (as Pterry Flight draws its herds)
     cubo3d:<pose>@<face>    Cubo in 3D (character.js); face: front, back, three
     cover:<id>              a game's own cover picture (src/games/<id>/cover.webp), 2D or 3D: for somebody only that game draws
     place:<name>            the theme's 3D place from the game's camera (spring: the Blender meadow; summer: the beach)
   ok: true = reads as the same thing; false = a mismatch, said in `note` (what differs, and which side should change). */

export const SHEETS = {
  cubo: 'Cubo in 2D and 3D',
  dinos: 'The dinosaurs in 2D and 3D',
  spring: 'Spring in 2D and 3D',
  summer: 'Summer in 2D and 3D',
  outer: 'Outer World in 2D and 3D',
  play: 'The base play pieces in 2D and 3D',
  base: 'The base creatures and things in 2D and 3D'
};

export const LOOK_ROWS = [
  /* ---------- Cubo ---------- */
  { sheet: 'cubo', id: 'cubo-stand', name: 'Cubo, standing', two: ['cubo:stand'], three: ['cubo3d:stand@front', 'cubo3d:stand@three', 'cubo3d:stand@back'], ok: true, note: 'Fixed 2026-12-13: the 3D feet are ink now, as in 2D. The 2D sticker edge and shine are 2D-only by design (the 3D look has no ink edges, 0074).' },
  { sheet: 'cubo', id: 'cubo-run', name: 'Cubo, running', two: ['cubo:stomp'], three: ['cubo3d:run@front', 'cubo3d:run@three'], ok: true, note: 'Same stomp at 3 steps a second. Reads as the same run.' },
  { sheet: 'cubo', id: 'cubo-jump', name: 'Cubo, jumping', two: ['cubo:jump'], three: ['cubo3d:jump@front', 'cubo3d:jump@three'], ok: true, note: 'Fixed 2026-12-13: at the top of the jump the 3D Cubo makes the 2D wow face (wide eyes, an open mouth).' },
  { sheet: 'cubo', id: 'cubo-duck', name: 'Cubo, ducking', two: ['cubo:crouch'], three: ['cubo3d:duck@front', 'cubo3d:duck@three'], ok: true, note: 'Fixed 2026-12-13: the 3D duck is the 2D crouch now: short legs with the knees out, a squash, the head sunk and both arms up by the head.' },
  { sheet: 'cubo', id: 'cubo-cheer', name: 'Cubo, cheering', two: ['cubo:cheer'], three: ['cubo3d:cheer@front', 'cubo3d:cheer@three'], ok: true, note: 'Arms up in a V, same face. Matches.' },
  { sheet: 'cubo', id: 'cubo-two-heads', name: 'The Cubo with two heads', two: ['cover:two-headed-cubo-2d'], three: ['cover:two-headed-cubo'], ok: true, note: 'One wide teal shirt with a white stripe, a head, a floppy arm and a leg in each child\'s colour, the same two hats and boots. In 3D each hat and boot is in its owner\'s colour (the owner, 2026-12-29). 2D is out in Autumn, 3D in Spring (the themes the 3D models are made for).' },

  /* ---------- the dinosaurs (Pterry Flight's herds; the Strange Planet's painted dinosaurs) ---------- */
  { sheet: 'dinos', id: 'longneck', name: 'The long-neck', two: ['pic:dino-long'], three: ['lit:pterry-longneck@0', 'lit:pterry-longneck@-0.7'], ok: true, note: "One long-neck now: the 3D model (tools/blender/pterry-dinos.py, 2026-12-13) is the painted lilac one, with its back bumps, spots, pale belly and throat, and a face. (ptero-dinos.js's brown drawing is an unused mock-up.)" },
  { sheet: 'dinos', id: 'trike', name: 'The round horned dinosaur', two: ['pic:dino-round'], three: ['lit:pterry-trike@0', 'lit:pterry-trike@-0.7'], ok: true, note: "The 3D herd's second dinosaur is now the painted golden round one (tools/blender/pterry-dinos.py, 2026-12-13): green horns, blue back plates, teal spots, a pale tummy and a face. Its slot keeps the old name pterry-trike." },

  /* ---------- Spring (the Blender meadow, the Spring sandbox's ten things) ---------- */
  { sheet: 'spring', id: 'spring-meadow', name: 'The meadow', two: ['code:theme:spring'], three: ['place:spring'], ok: true, note: "Fixed 2026-12-13: the 3D lawn and hills are the 2D meadow's soft sage, the background trees are muted toward the horizon, and the front flowers are small white and yellow dots." },
  { sheet: 'spring', id: 'spring-cloud', name: 'Clouds', two: ['pic:cloud-puffy', 'pic:cloud-long'], three: ['model:spring-cloud-a@0', 'model:spring-cloud-b@0'], ok: true, note: 'Fixed 2026-12-13: the puffy 3D cloud is round puffs, as the 2D one (it was one smooth dome). The long cloud matched already.' },
  { sheet: 'spring', id: 'spring-tree', name: 'Round tree', two: ['pic:tree-green'], three: ['model:spring-tree@0', 'model:spring-tree@-0.6'], ok: true, note: "Built from the painting's own lumps (2026-12-21): the same seven rounds and flared trunk." },
  { sheet: 'spring', id: 'spring-tree-wide', name: 'Wide tree', two: ['pic:tree-green-wide'], three: ['model:spring-tree-wide@0', 'model:spring-tree-wide@-0.6'], ok: true, note: "Built from the painting's own lumps (2026-12-21): the same seven rounds and flared trunk." },
  { sheet: 'spring', id: 'spring-hedge', name: 'Hedge', two: ['pic:hedge-clump'], three: ['model:spring-hedge@0', 'model:spring-hedge@-0.6'], ok: true, note: "Fixed 2026-12-13: the deep green of the 2D hedge (the Summer hedge's colours; it was a pale sage)." },
  { sheet: 'spring', id: 'spring-blossom-bush', name: 'Blossom bush', two: ['pic:blossom-bush', 'pic:bush-flower-top'], three: ['model:spring-blossom-bush@0', 'model:spring-blossom-bush@-0.6'], ok: true, note: 'Spring\'s own side-on blossom bush (painted 2026-12-14) and the top-down one; the 3D bush has the same green, white and pink flowers.' },
  { sheet: 'spring', id: 'spring-rocks', name: 'Mossy rocks', two: ['pic:mossy-rock'], three: ['model:spring-rocks@0', 'model:spring-rocks@-0.6'], ok: true, note: 'Fixed 2026-12-13: an olive-grey boulder and a brown one with moss, as in 2D (the big rock was sandy peach).' },
  { sheet: 'spring', id: 'spring-fence', name: 'Fence', two: ['pic:fence-panel', 'pic:fence-top'], three: ['model:spring-fence@0', 'model:spring-fence@-0.6'], ok: true, note: 'Same three posts and two rails, same wood.' },
  { sheet: 'spring', id: 'spring-cottage', name: 'Cottage', two: ['pic:house-front', 'pic:roof-top'], three: ['model:spring-cottage@0', 'model:spring-cottage@-0.6'], ok: true, note: "Same door, windows and flower boxes. Fixed 2026-12-14: the 3D walls are the 2D warm cream (they were greyer)." },
  { sheet: 'spring', id: 'spring-butterfly', name: 'Butterfly', two: ['pic:butterfly'], three: ['model:spring-butterfly@0,3', 'model:spring-butterfly@-0.6,0.8'], ok: true, note: 'Same blue fore wings and lilac hind wings with spots, dark body. Fixed 2026-12-14: the 3D fore wings are the 2D light sky blue (they were deeper).' },
  { sheet: 'spring', id: 'spring-bluebird', name: 'Bluebird', two: ['pic:bluebird-up'], three: ['model:spring-bluebird@0', 'model:spring-bluebird@-0.6'], ok: true, note: 'Same round blue bird, orange breast and beak. Fixed 2026-12-14: the 3D body is the 2D bright sky blue and the orange breast is bigger, as painted.' },
  { sheet: 'spring', id: 'spring-strawberry', name: 'Strawberry', two: ['pic:strawberry'], three: ['model:spring-strawberry@0', 'model:spring-strawberry@-0.6'], ok: true, note: 'Repainted 2026-12-14 without a face or ink edge (0161); the 3D berry lost its face too. Same red, yellow seeds all over, green leaf crown and stalk.' },
  { sheet: 'spring', id: 'spring-pond', name: 'Lily pond', two: ['pic:lily-pad-flower', 'pic:reeds', 'pic:pond-top'], three: ['model:spring-pond@0', 'model:spring-pond@-0.6'], ok: true, note: 'Lily pads, pink flower and reeds, all in one 3D pond.' },

  /* ---------- Summer (the beach and its ten things, PR 145) ---------- */
  { sheet: 'summer', id: 'summer-beach', name: 'The beach', two: ['code:theme:summer'], three: ['place:summer'], ok: true, note: "Fixed 2026-12-13: a bluer 3D sky (it came out grey), lighter sand and a broader white foam line. The 3D picture still has the polish's soft vignette at the corners, by design." },
  { sheet: 'summer', id: 'summer-sandcastle', name: 'Sandcastle', two: ['pic:sandcastle', 'pic:sandcastle-top'], three: ['model:summer-sandcastle@0', 'model:summer-sandcastle@-0.6'], ok: true, note: "Three towers, a door and a flag. The 3D flag is dark red where 2D's is coral, and 2D has an arched gate." },
  { sheet: 'summer', id: 'summer-crab', name: 'Crab', two: ['pic:crab'], three: ['model:summer-crab@0', 'model:summer-crab@-0.6'], ok: true, note: 'Fixed 2026-12-13: small black eyes with a shine on tall stalks, as in 2D (they were big white googly eyes).' },
  { sheet: 'summer', id: 'summer-seagull', name: 'Seagull', two: ['pic:seagull'], three: ['model:summer-seagull@0', 'model:summer-seagull@-0.9'], ok: true, note: "White body, grey wings, orange beak. The 3D gull's body is slimmer." },
  { sheet: 'summer', id: 'summer-dolphin', name: 'Dolphin', two: ['pic:dolphin'], three: ['model:summer-dolphin@0', 'model:summer-dolphin@-0.9'], ok: true, note: 'Fixed 2026-12-13: a broad pale belly from chin to tail, a bigger eye with a shine and a smile along the beak. Its blue is the painted one; the 2D leap is more curved.' },
  { sheet: 'summer', id: 'summer-ball', name: 'Beach ball', two: ['pic:toy-ball'], three: ['model:base-ball@0', 'model:base-ball@-0.6'], ok: true, note: 'One ball everywhere (the owner, 2026-12-14): Summer and Keep It Up use the base toy ball, red, yellow and blue panels with a white cap. The teal and orange ball is retired.' },
  { sheet: 'summer', id: 'summer-umbrella', name: 'Umbrella', two: ['pic:umbrella', 'pic:umbrella-top'], three: ['model:summer-umbrella@0', 'model:summer-umbrella@-0.6'], ok: true, note: 'Pink and white canopy on a thin pole.' },
  { sheet: 'summer', id: 'summer-rock', name: 'Rock', two: ['pic:beach-rock', 'pic:rock-top'], three: ['model:summer-rock@0', 'model:summer-rock@-0.6'], ok: true, note: 'Same grey. 2D is seen from above, 3D from the side.' },
  { sheet: 'summer', id: 'summer-fence', name: 'Bunting fence', two: ['pic:fence-panel-bunting'], three: ['model:summer-fence@0', 'model:summer-fence@-0.6'], ok: true, note: "Fixed 2026-12-13: the flags are the 2D bunting's teal, coral, yellow and orange (no navy, purple or green)." },
  { sheet: 'summer', id: 'summer-hedge', name: 'Hedge', two: ['pic:hedge-clump'], three: ['model:summer-hedge@0', 'model:summer-hedge@-0.6'], ok: true, note: 'Deep green clumps on a dark base, as 2D.' },
  { sheet: 'summer', id: 'summer-stall', name: 'Beach stall', two: ['pic:beach-stall', 'pic:awning-piece'], three: ['model:summer-stall@0', 'model:summer-stall@-0.6'], ok: true, note: "New 2026-12-13, in place of the bucket and spade: a wooden stall under the painted awning's red and white stripes and scalloped edge. 2D has only the awning strip." },
  { sheet: 'summer', id: 'summer-palm', name: 'Palm tree', two: ['pic:palm-tree'], three: ['model:summer-palm@0', 'model:summer-palm@-0.6'], ok: true, note: 'A curved ringed trunk, a crown of drooping green fronds and coconuts. The 3D crown is a little fuller than the painted one.' },
  { sheet: 'summer', id: 'summer-shell', name: 'Shell', two: ['pic:shell'], three: ['model:summer-shell@0', 'model:summer-shell@-0.6'], ok: true, note: 'A peach scallop fan with coral ribs, standing on a small hinge, facing us as painted.' },
  { sheet: 'summer', id: 'summer-starfish', name: 'Starfish', two: ['pic:starfish'], three: ['model:summer-starfish@0', 'model:summer-starfish@-0.6'], ok: true, note: 'A soft coral starfish facing us, pale dots along its arms, no face.' },

  /* ---------- Outer World (Dino Valley and Strange Planet made one, 2026-12-13): Pterry Flight's 3D pieces from the painted Strange Planet ---------- */
  { sheet: 'outer', id: 'outer-mushroom', name: 'Mushroom tree', two: ['pic:mushroom-tree'], three: ['lit:pterry-mushroom-coral@0', 'lit:pterry-mushroom-teal@0'], ok: true, note: "Same tall cream stalk, wide cap and pale spots, in the painted coral; the teal one is the teal of the painted Strange Planet hills' mushrooms. The 3D cap is a little rounder, and the 2D cap's small nub on top is left out." },


  /* ---------- the base creatures and things (2026-12-14, the Base and Spring sign-off): each 3D model matched to its painting (0158) ---------- */
  { sheet: 'base', id: 'base-ball', name: 'Toy ball', two: ['pic:toy-ball'], three: ['model:base-ball@0', 'model:base-ball@-0.6'], ok: true, note: 'Six panels in red, yellow and blue with a white cap, as the painted beach-style toy ball.' },
  { sheet: 'base', id: 'base-basket', name: 'Basket', two: ['pic:basket-front'], three: ['model:base-basket@0', 'model:base-basket@-0.6'], ok: true, note: 'A wide round woven bowl with a rim; the 3D weave is a few darker bands where 2D paints a full weave.' },
  { sheet: 'base', id: 'base-squirrel', name: 'Squirrel', two: ['pic:squirrel-run'], three: ['model:base-squirrel@0', 'model:base-squirrel@-0.6'], ok: true, note: 'Russet runner, cream belly, big curled tail up behind. 2D shows a face in profile; 3D keeps dot eyes and nose.' },
  { sheet: 'base', id: 'base-raven', name: 'Raven', two: ['pic:raven'], three: ['model:base-raven@0', 'model:base-raven@-0.6'], ok: true, note: 'Round dark bird, blue-violet belly, orange beak, white-ringed eye, one wing up.' },
  { sheet: 'base', id: 'base-bear', name: 'Bear', two: ['pic:bear-awake'], three: ['model:base-bear@0', 'model:base-bear@-0.6'], ok: true, note: 'Sitting brown bear, round ears, cream belly, muzzle and feet.' },
  { sheet: 'base', id: 'base-ghost', name: 'Ghost (Boo Who)', two: ['pic:ghost'], three: ['model:base-ghost@0', 'model:base-ghost@-0.6', 'model:base-ghost-wow@0', 'model:base-ghost-giggle@0'], ok: true, note: 'One round white shape, two stubby arms, a scalloped hem, tall dark eyes with a shine and a small smile. The surprised and giggling faces are 3D only.' },
  { sheet: 'base', id: 'base-pear', name: 'Pear', two: ['pic:pear'], three: ['model:base-pear@0', 'model:base-pear@-0.6'], ok: true, note: 'Soft green pear, brown stalk and one leaf, no face.' },
  { sheet: 'base', id: 'base-apple', name: 'Apple', two: ['pic:apple-grey'], three: ['model:base-apple@0', 'model:base-apple@-0.6'], ok: true, note: 'Pale grey so a game can colour it, as the painting; stalk and one leaf, no face.' },
  { sheet: 'base', id: 'base-waterfall', name: 'Waterfall', two: ['pic:waterfall'], three: ['model:base-waterfall@0', 'model:base-waterfall@-0.6'], ok: true, note: 'Grey cliff with a grassy top, a blue fall with white streaks, foam, a round pool and ferns either side.' },
  /* ---------- the base play pieces (2026-12-14): painted first, then each 3D model matched to its painting (0158) ---------- */
  { sheet: 'play', id: 'play-star', name: 'Star', two: ['pic:star'], three: ['model:base-star@0', 'model:base-star@-0.6'], ok: true, note: 'Golden face on a deeper amber edge, soft rounded points. The 2D shine is a painted highlight.' },
  { sheet: 'play', id: 'play-gem', name: 'Gem', two: ['pic:gem'], three: ['model:base-gem@0', 'model:base-gem@-0.6'], ok: true, note: 'Same aqua cut gem with a pointed base; facets catch the light in 3D where 2D paints them.' },
  { sheet: 'play', id: 'play-egg', name: 'Spotted egg', two: ['pic:egg'], three: ['model:base-egg@0', 'model:base-egg@-0.6'], ok: true, note: 'Pale ice-blue shell with big and small blue spots. The 2D blue edge line is 2D-only.' },
  { sheet: 'play', id: 'play-present', name: 'Present', two: ['pic:present'], three: ['model:base-present@0', 'model:base-present@-0.6'], ok: true, note: 'Red box, yellow ribbon both ways, yellow bow on top.' },
  { sheet: 'play', id: 'play-orange', name: 'Orange', two: ['pic:orange'], three: ['model:base-orange@0', 'model:base-orange@-0.6'], ok: true, note: 'Same warm orange with a shine, a dark stalk and a deep green leaf.' },
  { sheet: 'play', id: 'play-cherries', name: 'Cherries', two: ['pic:cherries'], three: ['model:base-cherries@0', 'model:base-cherries@-0.6'], ok: true, note: 'Two red cherries on dark green stems with a leaf, each with a small shine.' },
  { sheet: 'play', id: 'play-kickball', name: 'Kickball', two: ['pic:kickball'], three: ['model:base-kickball@0', 'model:base-kickball@-0.6'], ok: true, note: 'Red ball with two white bands crossing.' },
  { sheet: 'play', id: 'play-bubble', name: 'Bubble', two: ['pic:bubble'], three: ['model:base-bubble@0', 'model:base-bubble@-0.6'], ok: true, note: 'Pale aqua with white shines. The 2D deeper aqua rim is 2D-only.' },
  { sheet: 'play', id: 'play-bell', name: 'Bell', two: ['pic:bell'], three: ['model:base-bell@0', 'model:base-bell@-0.6'], ok: true, note: 'Golden dome with a brown lip, a dark clapper and a red loop.' },
  { sheet: 'play', id: 'play-drum', name: 'Toy drum', two: ['pic:drum'], three: ['model:base-drum@0', 'model:base-drum@-0.6'], ok: true, note: 'Red body, cream skin, golden rims and a golden zig-zag cord, as painted.' },
  { sheet: 'play', id: 'play-log', name: 'Log', two: ['pic:log'], three: ['model:base-log@0', 'model:base-log@-0.6'], ok: true, note: 'Warm red-brown bark, pale wood ends with a ring. 2D has bark cracks.' },
  { sheet: 'play', id: 'play-hurdle', name: 'Hurdle', two: ['pic:hurdle'], three: ['model:base-hurdle@0', 'model:base-hurdle@-0.6'], ok: true, note: 'Orange posts and feet, an orange and white striped bar.' },
  { sheet: 'play', id: 'play-puddle', name: 'Puddle', two: ['pic:puddle'], three: ['model:base-puddle@0', 'model:base-puddle@-0.6'], ok: true, note: 'Flat blue oval with white shines.' },
  { sheet: 'play', id: 'play-lowbar', name: 'Low bar', two: ['pic:lowbar'], three: ['model:base-lowbar@0', 'model:base-lowbar@-0.6'], ok: true, note: 'Wooden posts on flat feet with an orange bar.' },
  { sheet: 'play', id: 'play-cone', name: 'Cone', two: ['pic:cone'], three: ['model:base-cone@0', 'model:base-cone@-0.6'], ok: true, note: 'Orange cone with a white band on a square base.' },
  { sheet: 'play', id: 'play-stump', name: 'Stump', two: ['pic:stump'], three: ['model:base-stump@0', 'model:base-stump@-0.6'], ok: true, note: 'Warm brown bark flaring into roots, a pale top with rings. 2D has deeper bark grooves.' },
  { sheet: 'play', id: 'play-hoop', name: 'Hoop', two: ['pic:hoop'], three: ['model:base-hoop@0', 'model:base-hoop@-0.6'], ok: true, note: 'White board with a lilac edge and an orange square, orange rim and net, lilac pole on a square foot.' },
  { sheet: 'play', id: 'hoops-hoop', name: 'Basketball Shootout hoop', two: ['pic:hoop-front'], three: ['model:hoops-hoop@0', 'model:hoops-net@0'], ok: true, note: 'White board with a lilac edge, an orange square and ring on a purple post. The net is a model of its own, so it can billow.' },
  { sheet: 'play', id: 'hoops-ball', name: 'Basketball', two: ['pic:basketball-hands'], three: ['model:hoops-ball@0', 'model:hoops-ball@-0.6'], ok: true, note: 'The same orange with ink seams (the flat picture is the model held in the hands, for the cover). Drawn here without the light the game gives it.' },
  { sheet: 'play', id: 'play-goal', name: 'Goal', two: ['pic:goal'], three: ['model:base-goal@0', 'model:base-goal@-0.6'], ok: true, note: 'Blue frame with a pale blue net sloping back.' },
  { sheet: 'play', id: 'play-bucket', name: 'Pail', two: ['pic:bucket'], three: ['model:base-bucket@0', 'model:base-bucket@-0.6'], ok: true, note: 'Aqua pail with a deep-sea inside and foot band and a purple handle.' },
  { sheet: 'play', id: 'play-target', name: 'Target', two: ['pic:target'], three: ['model:base-target@0', 'model:base-target@-0.6'], ok: true, note: 'Red and white rings on a wooden easel.' },
  { sheet: 'play', id: 'play-boat', name: 'Rowboat', two: ['pic:boat'], three: ['model:base-boat@0', 'model:base-boat@-0.6'], ok: true, note: 'Wooden hull pointed at both ends, a pale-blue band under a white rim, dark wood inside, seats and oars.' },
  { sheet: 'play', id: 'play-kart', name: 'Kart', two: ['pic:kart'], three: ['model:base-kart@0', 'model:base-kart@-0.6'], ok: true, note: 'Teal kart with a dark seat, a steering wheel, dark wheels with white hubs and white lamps.' },
  { sheet: 'play', id: 'play-sled', name: 'Sled', two: ['pic:sled'], three: ['model:base-sled@0', 'model:base-sled@-0.6'], ok: true, note: 'Wooden slats on red runners that curl up at the front.' },
  { sheet: 'play', id: 'play-plane', name: 'Plane', two: ['pic:plane'], three: ['model:base-plane@0', 'model:base-plane@-0.6'], ok: true, note: 'Orange plane with a light blue canopy, dark propeller and wheels. 2D is side-on; 3D seen from the side reads the same.' },
];

/* model slots that are places or parts, not a creature or thing of their own: no row needed (a part shows in its whole's row) */
<<<<<<< HEAD
export const NO_ROW = ['spring-meadow', 'summer-beach', 'spring-butterfly-wing', 'spring-bluebird-wing', 'pterry-cloud', 'pterry-tree-round', 'pterry-tree-tall', 'pterry-bush', 'pterry-longneck-far', 'pterry-trike-far', 'spring-blossom-bush-far', 'spring-rocks-far', 'spring-cottage-far', 'base-squirrel-far', 'hoops-hand'];
=======
export const NO_ROW = ['spring-meadow', 'summer-beach', 'spring-butterfly-wing', 'spring-bluebird-wing', 'pterry-cloud', 'pterry-tree-round', 'pterry-tree-tall', 'pterry-bush', 'pterry-longneck-far', 'pterry-trike-far', 'spring-blossom-bush-far', 'spring-rocks-far', 'base-squirrel-far', 'hoops-hand'];
>>>>>>> origin/main

/* the model slots a sheet's rows draw */
export function slotsOf(rows = LOOK_ROWS){
  const s = new Set();
  for (const r of rows) for (const t of r.three){ const m = /^(?:model|lit):([^@]+)/.exec(t); if (m) s.add(m[1]); }
  return [...s];
}
