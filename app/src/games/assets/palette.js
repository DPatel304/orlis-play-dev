/* The Orlis master palette (decision 0040; the page is docs/palette.html). One list of named colours for both looks, 2D and 2.5D.
   Games ask for a colour by name - assets.color('touch.mint'), assets.color('night.sky') - never by a raw code, so a colour can be
   tuned later in this one file and every game, built-in, store or Create, picks it up. Names never change once published: colours may
   be tuned, new ones added, old ones retired gently. Add a colour here first, then use it. */

export const PALETTE = {
  /* touchables: the brightest objects on screen (balloons, stars, things to catch). Scenery never uses these. */
  touch: { cherry: '#ea5353', tangerine: '#ea9953', sunflower: '#eacb53', mint: '#4dcb77', lagoon: '#29b2c7', skyBlue: '#5392ea', grape: '#9e53ea', bubblegum: '#ea53ab' },
  /* favourites: what a child picks in the avatar maker, and their player colour (pills, hands, lanterns) */
  fav: { sky: '#3da9ff', orange: '#ff8a3d', green: '#22c55e', purple: '#a855f7', pink: '#ff5d8f', yellow: '#facc15', teal: '#14b8a6', red: '#ef4444' },
  /* the painted sky and light */
  sky: { high: '#8fc0e2', mid: '#9fc8e6', low: '#cfe0e6', horizon: '#e9eee6', mist: '#e4ebe6', sun: '#fff4cf', sunGlow: '#ffe2a0' },
  /* the evening sky: the three colours Pop Party's sunset needs beyond the sky and earth groups (high blue, deep blue-violet, rose) */
  dusk: { high: '#8aa8d6', deep: '#6a6fae', rose: '#e3a3a8' },
  /* the autumn meadow Leaf Pile needs: dry-grass hills (straw, hay) and two leaf colours (amber, rust); every other autumn colour is one of these with a tone, or from earth */
  autumn: { straw: '#c8c07c', hay: '#a8a05c', amber: '#e0893b', rust: '#c9503a' },
  /* one green ladder, darkest (near, shaded) to lightest (far, hazy) */
  meadow: { deep: '#5f8a4c', leaf: '#6f9a5e', fresh: '#58b068', grass: '#80ae6a', lawn: '#93bb7c', soft: '#a9c98f', far: '#c9dbb0', haze: '#e3f0cf' },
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
  sea: { sunlit: '#8fd8e6', deep: '#2a6f9e', far: '#4f9cc0', shade: '#2f5f86', seaweed: '#6f9a5e', sand: '#f6d9a8', coral: '#ffc48a', bubble: '#ffffff' },
  /* the playroom (Tiny Dash's setting, docs/tiny-dash/playroom/): the calm room (warm wood, wall, a patterned rug, the afternoon light) ... */
  room: { wall: '#f1dcb8', wallLight: '#fbebc8', wallShade: '#dcbf94', woodLight: '#e0b074', wood: '#c58f55', woodDark: '#a06f3f', woodDeep: '#7a5230', rug: '#5e9296', rugDeep: '#46777c', rugCream: '#f0e1bf', rugRust: '#c9755a', rugGold: '#dcb665', glow: '#fff0c0', haze: '#f2dfc2', under: '#3a2d44', fairy: '#fff2b8', slat: '#7a5a46', slatDeep: '#4d382f', dust: '#d9cdd8', daylight: '#fff6dc', page: '#f7efdc' },
  /* ... and the toys (friendly and saturated, but never as vivid as a touchable: scenery stays calmer than what you play with) */
  toy: { red: '#d4685a', blue: '#5b8fd1', yellow: '#dcbf6a', green: '#62ad72', orange: '#d99a62', purple: '#8e6fc4', pink: '#dc7fa8', cream: '#f6ead0', teddy: '#b98558', teddyDeep: '#9a6a44', steel: '#a9aec4' },
  /* the flat look of Tiny Dash (decisions 0038 to 0041; docs/tiny-dash.md has the colour plan of every zone). Each zone has two or three calm hues, neutrals, and ONE obstacle accent that only the thing to
     deal with wears (a ball, a tower, a fringe, a gap). Scenery is muted and sits on a calm mid-value floor; the accents are deep or pale tones that are far from every player colour (fav) and every
     touchable (test/tiny-dash-route.test.mjs keeps the distance: at least 40 delta E); catchables use the touch colours and nothing else does.
       floor world (start, rug race, train bridge, final dash, toy-box finish): sage-teal rug, cream, warm wood, dusty blue and terracotta curtains; accent: deep cocoa
       block city: slate blue, lilac and wood on a pale sky; accent: deep maroon
       under the bed: blue-violet dark with a warm doorway; accent: ivory (the blanket's hem, the slat, the sock)
       books (climb, shelf, slide): sage, dusty blue, sand and rose books; accent: deep indigo (the gaps and the mobile)
       train ride: the floor world's warm room, panning past in flat layers */
  zone: {
    rugWall: '#efe4cf', rugWallLow: '#e4d4b8', rugSky: '#bfd6df', rugBoard: '#b58b5d', rugWoodFar: '#ddc39c', rugWood: '#c49a6c', rugRoof: '#a87c52', rugTeal: '#4a8184', rugBand: '#548d90', rugTealLight: '#8fbfbc',
    cream: '#efe3c8', rugLight: '#f6ead0', rugGold: '#dcc07a', rugSlate: '#7d93b8', curtain: '#d9a57e', accentRug: '#5a3527',
    citySky: '#c9dde7', cityCream: '#efe6d2', cityFar: '#d0d3e6', cityBlue: '#6f93bf', cityLilac: '#9a88c4', cityWood: '#d1a872', accentCity: '#6e2038',
    bedDark: '#221b45', bedFrame: '#352c6a', bedSlat: '#43397d', bedWall: '#2b2358', bedFloor: '#4a4084', bedFloorFar: '#6a5c9c', bedGlow: '#fff0c8', bedSpill: '#f3d49a', bedDust: '#9a90bd', accentBed: '#efe6cf',
    bookSage: '#8fae94', bookBlue: '#7f99bd', bookSand: '#d9bf8f', bookRose: '#cf9f9c', accentShelf: '#2e2a63'
  }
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
