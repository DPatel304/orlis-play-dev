/* The Orlis master palette (decision 0040; the page is docs/palette.html). One list of named colours for both looks, 2D and 2.5D.
   Games ask for a colour by name - assets.color('touch.mint'), assets.color('night.sky') - never by a raw code, so a colour can be
   tuned later in this one file and every game, built-in, store or Create, picks it up. Names never change once published: colours may
   be tuned, new ones added, old ones retired gently. Add a colour here first, then use it. */

export const PALETTE = {
  /* touchables: the brightest objects on screen (balloons, stars, things to catch). Scenery never uses these. */
  touch: { cherry: '#ea5353', tangerine: '#ea9953', sunflower: '#eacb53', mint: '#4dcb77', lagoon: '#29b2c7', skyBlue: '#5392ea', grape: '#9e53ea', bubblegum: '#ea53ab' },
  /* favourites: a child's colour is one of five (blue = sky, green, yellow, pink, purple: 0108), their player colour (pills, hands, lanterns). Red, orange and teal stay here for the colours other code names, but are not player colours */
  fav: { sky: '#3da9ff', orange: '#ff8a3d', green: '#22c55e', purple: '#a855f7', pink: '#ff5d8f', yellow: '#facc15', teal: '#14b8a6', red: '#ef4444',
    grey: '#b4b4bc' },   /* (not a favourite: a player the camera can't see, tracking/away.js) */
  /* object colours (decisions 0078, 0108): what colourable THINGS (a balloon, a prop) use; player colours (fav: blue, green, yellow, pink, purple) are for players only. Each is at least 40 delta E from
     every player colour (test/thing-colours.test.mjs). Purple left this group when it became a player colour (0108); cocoa, a warm chestnut brown, took its place (55 or more from every player colour, 46 from orange). Scarlet joined in 0111: a saturated red (56 from pink, 42 from orange; the softer #ef4444 failed at 34) */
  thing: { orange: '#ff8a3d', teal: '#14b8a6', cocoa: '#803f1e', scarlet: '#ff1a1a' },
  /* the painted sky and light */
  sky: { clear: '#70bbeb', bright: '#b4e2fa', high: '#8fc0e2', mid: '#9fc8e6', low: '#cfe0e6', horizon: '#e9eee6', mist: '#e4ebe6', sun: '#fff4cf', sunGlow: '#ffe2a0', sunFace: '#f2df85' },
  /* the evening sky: the three colours Pop Party's sunset needs beyond the sky and earth groups (high blue, deep blue-violet, rose) */
  dusk: { high: '#8aa8d6', deep: '#6a6fae', rose: '#e3a3a8' },
  /* the autumn meadow Leaf Pile needs: dry-grass hills (straw, hay) and two leaf colours (amber, rust); every other autumn colour is one of these with a tone, or from earth */
  autumn: { straw: '#c8c07c', hay: '#a8a05c', amber: '#e0893b', rust: '#c9503a' },
  /* one green ladder, darkest (near, shaded) to lightest (far, hazy) */
  meadow: { deep: '#5f8a4c', leaf: '#6f9a5e', fresh: '#58b068', grass: '#80ae6a', lawn: '#93bb7c', soft: '#a9c98f', far: '#c9dbb0', haze: '#e3f0cf', shade: '#1f6b5c', sunny: '#64be46', sunlit: '#e4f58c' },
  /* warm earth and calm accents */
  earth: { bark: '#7a6550', path: '#f6d9a8', sand: '#e9c7a8', clay: '#d9895b', brick: '#e07a5f', peach: '#ffc48a', plumRoof: '#8a6f8f', snow: '#ffffff' },
  /* animal coats that the earth colours lack (the raven, the bear; more browns and greys join here when a painted animal needs them) */
  fur: { charcoal: '#3b3a52', brown: '#8a5a3b' },
  /* shade (purple-grey, never black), the thin ink edge, and the interface paper */
  shade: { light: '#c4bce0', mid: '#8a80b0', shadow: '#342860', ink: '#2f2b45', inkSoft: '#6b6680', paper: '#faf6ec', card: '#fffdf8', line: '#e6dcc7' },
  /* interface accents */
  ui: { go: '#e85d8a', gold: '#f5c542' },
  /* the Phase 1 world sets: the colours each world adds (the rest comes from the groups above) */
  night: { sky: '#241c5c', dusk: '#6c4a96', farHills: '#4a3f94', hills: '#3d3480', grass: '#322a6e', shade: '#1d1430', moon: '#fff4cf', star: '#ffffff' },
  space: { deep: '#14123a', glow: '#3b2f7a', nebula: '#e3a3c8', rock: '#a49fc2', dust: '#cfd5e2', shade: '#77729a', planet: '#d9895b', star: '#ffffff' },
  /* the Spring meadow in 3D (tools/blender/spring-meadow.py, 2026-12-13): the 2D Spring strips' own greens, so the 3D meadow matches Pop Party's painted one (lawn, the rolling middle hills, the near and far ridges in the haze) */
  spring: { lawn: '#7aae40', hill: '#70a361', hillFresh: '#62ad5c', ridge: '#8fae86', far: '#9cc8bd',
    rock: '#b4b08e', rockBrown: '#a07a56' },   /* the painted mossy-rock's olive grey and brown (look sheet, 2026-12-13) */
  /* the Summer beach in 3D (tools/blender/summer-beach.py, 2026-12-13): the 2D Summer strips' own sea and sand (layer-sea: pale at the horizon, deeper teal
     near the shore; layer-sand: the foam, the damp line, the dry sand; a step lighter than the 2D colours, so that after the 3D kit's film-like exposure
     the beach comes out as the 2D strips' own), and the painted Summer pieces' colours (crab, dolphin, gull, sandcastle, rock, the
     bunting fence and the hedge), so the 3D beach and its things match the 2D ones */
  summer: { seaFar: '#a2d9d6', sea: '#78c6c4', seaNear: '#57a8b6', foam: '#ffffff', sandWet: '#f1d6a8', sand: '#fde8c2', dune: '#fff3d8', grass: '#9fbf72',
    castle: '#fbdea2', door: '#b07252', flag: '#e8785a', crab: '#d6643a', dolphin: '#5585b5', dolphinBelly: '#a6cfdc', gull: '#e9eef0', gullWing: '#647f92',
    gullMid: '#c4d2d4', rock: '#93a3a4', wood: '#d3a271', hedge: '#3e6e45', hedgeLight: '#62a048', awning: '#db5a4b',
    sky: '#c6eaff', skyLow: '#eef9ff' },   /* the 3D beach sky (kit3d/summer3d.js): a step bluer than beach.sky, so after the polish's exposure it is the 2D sky (look sheet, 2026-12-13) */
  /* Outer World (the owner, 2026-12-13: Dino Valley and Strange Planet as one "Outer World" theme; mock-up OK'd): the painted Strange Planet's own colours,
     sampled from its pictures, for the 3D pieces that match them in Pterry Flight: the mint volcanoes and their rust tops (layer-far@planet), the mushroom
     trees' coral and teal caps, their pale rims and spots and the cream stalk (mushroom-tree) */
  outer: { mint: '#9cc3b4', mintDeep: '#86b0a4', rust: '#c98a63', coral: '#ee9066', coralRim: '#d9b48c', teal: '#5fae9e', tealRim: '#cdbf98', stalk: '#efe0b8', spot: '#fbf0d2' },
  /* Pterry Flight's 3D dinosaurs (tools/blender/pterry-dinos.py, 2026-12-13): the painted Dino Valley dinosaurs' own colours (assets/pictures/dino-long, dino-round), so the
     3D herds are recognisably the same creatures: the lilac long-neck (its body, the deeper spots and back bumps, the pale belly and throat) and the golden round
     horned dinosaur (gold, its pale tummy, a warm shade, blue back plates, teal spots, green horns), and the painted eye's light blue */
  dino: { lilac: '#937cb9', lilacDeep: '#6a539c', lilacBelly: '#c3b2d8', gold: '#f4c93c', goldBelly: '#fae08a', goldDeep: '#eaaa38', plate: '#4372b0', spot: '#3e9e95', horn: '#93c252', iris: '#72ade0' },
  sea: { sunlit: '#8fd8e6', deep: '#2a6f9e', far: '#4f9cc0', shade: '#2f5f86', seaweed: '#6f9a5e', sand: '#f6d9a8', coral: '#ffc48a', bubble: '#ffffff' },
  /* the sunny beach of Keep It Up (look stills: docs/games/keep-it-up.md, docs/keep-it-up/). Pale, calm scenery, lighter and less vivid than every player and object colour (0069, 0078):
     a pale sky, a soft blue-green sea (41 delta E from thing.teal, much lighter), light sand, a pale-coral umbrella; and the two creature colours: the crab (42 from fav.pink) and the
     soft blue-grey of the gull's wing tips and the dolphin (41 from fav.sky). Every one is at least 40 delta E from the four player colours (test/beach-colours.test.mjs) */
  beach: { sky: '#d4efff', skyLow: '#f2fbff', sea: '#c9eaf2', sand: '#fcefd0', sandDeep: '#f3dcaa', umbrella: '#ffd0c4', crab: '#d9482f', gull: '#adbfd1', beak: '#ffbd7a' },
  /* the playroom (Tiny Dash's setting, docs/tiny-dash/playroom/): the calm room (warm wood, wall, a patterned rug, the afternoon light) ... */
  room: { wall: '#f1dcb8', wallLight: '#fbebc8', wallShade: '#dcbf94', woodLight: '#e0b074', wood: '#c58f55', woodDark: '#a06f3f', woodDeep: '#7a5230', rug: '#5e9296', rugDeep: '#46777c', rugCream: '#f0e1bf', rugRust: '#c9755a', rugGold: '#dcb665', glow: '#fff0c0', haze: '#f2dfc2', under: '#3a2d44', fairy: '#fff2b8', slat: '#7a5a46', slatDeep: '#4d382f', dust: '#d9cdd8', daylight: '#fff6dc', page: '#f7efdc' },
  /* ... and the toys (friendly and saturated, but never as vivid as a touchable: scenery stays calmer than what you play with) */
  toy: { red: '#ff4b4b', blue: '#3b82f6', yellow: '#ffd23f', green: '#3ccf6e', orange: '#ff9a3c', purple: '#9b6bff', pink: '#ff6fae', cream: '#fffaf0', teddy: '#d9945a', teddyDeep: '#b8743e', steel: '#c9d3e6' },
  /* the flat look of Tiny Dash in the bright, clean palette (decision 0069, "Nintendo": the brightness of Pop Party; docs/tiny-dash.md). Each zone has two or three clear hues on light,
     clean grounds, and ONE obstacle accent that only the thing to deal with wears; the accents are far from every player colour (fav) and every touchable (at least 40 delta E,
     test/tiny-dash-colours.test.mjs), the floors stay lighter and less vivid than the runners, and catchables use the touch colours alone.
       floor world (start, rug race, train bridge, final dash, toy-box finish): sky-blue walls, a light mint rug, soft wood, red curtains and roofs; accent: slate blue
       block city: bold blue and yellow blocks on a pale sky; accent: slate blue
       under the bed: a royal-blue dark with a warm doorway; accent: white (the blanket's hem, the slat, the sock)
       books (climb, shelf, slide): light mint, sky, lemon and rose books; accent: slate blue (the gaps and the mobile)
       train ride: the floor world's bright room, panning past in flat layers */
  zone: { rugWall: '#d6efff', rugWallLow: '#bfe4fb', rugSky: '#8fd3ff', rugBoard: '#e8a24e', rugWoodFar: '#f6dcb0', rugWood: '#efd2a8', rugRoof: '#e0533f', rugTeal: '#b9ecc8', rugBand: '#b8edc8', rugTealLight: '#d7f7e1', cream: '#fffaf0', rugLight: '#ffffff', rugGold: '#ffd23f', rugSlate: '#5a8dee', curtain: '#ff6b5b', accentRug: '#4f5d75', citySky: '#bfe9ff', cityCream: '#fffaf0', cityFar: '#d6ecff', cityBlue: '#3d8bff', cityLilac: '#ffcf3f', cityWood: '#efd2a8', accentCity: '#4f5d75', bedDark: '#1b2a6b', bedFrame: '#28409a', bedSlat: '#3352b8', bedWall: '#21368a', bedFloor: '#3a5cc7', bedFloorFar: '#5b7fe0', bedGlow: '#fff6c8', bedSpill: '#ffe08a', bedDust: '#a9bff2', accentBed: '#ffffff', bookSage: '#c4f2d4', bookBlue: '#c9e4ff', bookSand: '#fff1b8', bookRose: '#ffd6d6', accentShelf: '#4f5d75' }
};

/* Which groups make up each world (a world picks its sky and colours from these). */
export const WORLDS = {
  meadow: ['sky', 'meadow', 'earth', 'shade'],
  night: ['night', 'meadow', 'earth', 'shade'],
  space: ['space', 'earth', 'shade'],
  sea: ['sea', 'meadow', 'earth', 'shade']
};

/* Shade and highlight by rule (decision 0041): a creator names ONE colour and the other two come from it. Shade is the base mixed toward
   the palette's shadow purple-grey (shade.shadow); light is the base mixed toward white. The mixing is in linear-light RGB, with two fixed
   amounts, tuned against Pop Party's balloons (its shade is the shadow colour at 20% and its highlight white at 80%, as painted on
   screen): the average difference is about 1.7 (shade) and 2.2 (light) in CIE delta E. */
export const TONES = { shade: 0.32, light: 0.68 };
const toLin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const toSrgb = (v) => Math.round(255 * Math.max(0, Math.min(1, v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)));
const rgb = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function mix(hex, toward, k){
  const a = rgb(hex), b = rgb(toward);
  return '#' + a.map((v, i) => toSrgb(toLin(v) * (1 - k) + toLin(b[i]) * k).toString(16).padStart(2, '0')).join('');
}
/* a colour's tone: 'shade' or 'light' (anything else gives the base) */
export function tone(hex, t){
  if (t === 'shade') return mix(hex, PALETTE.shade.shadow, TONES.shade);
  if (t === 'light') return mix(hex, '#ffffff', TONES.light);
  return hex;
}

const FALLBACK = '#8a80b0';
export const unknownColors = new Set();
/* A colour by name ('touch.mint'), with its tone if asked: color('touch.mint', 'shade'), color('touch.mint', 'light'); the tone may also
   be the end of the name ('touch.mint.shade'). An unknown name gives the calm shade colour (never a bright one) and is noted, so a typo is
   visible in the asset viewer and Create's check without breaking the game. */
export function color(name, t){
  const [g, k, t2] = String(name || '').split('.');
  const v = PALETTE[g] && PALETTE[g][k];
  if (!v){ unknownColors.add(String(name).slice(0, 40)); return FALLBACK; }
  return tone(v, t || t2);
}

/* A palette colour with transparency, for the few places that need it as a string (gradient stops, canvas shadows): alpha('shade.shadow', 0.4)
   gives '#342860' plus an alpha byte. Elsewhere draw flat and set c.globalAlpha. */
export function alpha(name, a, t){
  return color(name, t) + Math.round(255 * Math.max(0, Math.min(1, a))).toString(16).padStart(2, '0');
}
