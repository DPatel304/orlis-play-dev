/* The weekly gifts (decisions 0106 and 0107): three accessories a week, two tied to the week's featured games and one for any game.

   ITEMS is the library, in the ORDER the rotation takes them in (hat, eyes and neck pieces mixed, so three in a row are usually three different spots). The server cannot import the
   app, so this is the one copy it keeps; app/test/gifts-items.test.mjs checks it against app/src/toolbox/accessories.js (a spot is 'hat', 'face' (the eyes), 'neck' or 'back').

   The week's three are the first three items in the rotation (it moves on by three every Monday) that the family did not already have BEFORE this week: a gift missed in an earlier
   week is simply still unowned, so it comes round again; and what the family opens this week stays one of this week's three (it is only "owned" for the weeks after). Nobody is
   handed the same item twice and no item appears twice in a week. */
export const ITEMS = [
  { id: 'party-hat', slot: 'hat' }, { id: 'round-glasses', slot: 'face' }, { id: 'bow-tie', slot: 'neck' },
  { id: 'sun-hat', slot: 'hat' }, { id: 'star-glasses', slot: 'face' }, { id: 'cape', slot: 'back' },
  { id: 'leaf-crown', slot: 'hat' }, { id: 'heart-glasses', slot: 'face' }, { id: 'scarf', slot: 'neck' },
  { id: 'beanie', slot: 'hat' }, { id: 'cowboy-hat', slot: 'hat' }, { id: 'chef-hat', slot: 'hat' },
  /* the second library (18 more, weeks 5 to 10): three a week, mixed spots again */
  { id: 'pirate-hat', slot: 'hat' }, { id: 'snorkel-mask', slot: 'face' }, { id: 'tie', slot: 'neck' },
  { id: 'butterfly-wings', slot: 'back' }, { id: 'wizard-hat', slot: 'hat' }, { id: 'cat-eye-glasses', slot: 'face' },
  { id: 'propeller-cap', slot: 'hat' }, { id: 'medal', slot: 'neck' }, { id: 'bunny-ears', slot: 'hat' },
  { id: 'ski-goggles', slot: 'face' }, { id: 'viking-helmet', slot: 'hat' }, { id: 'jetpack', slot: 'back' },
  { id: 'top-hat', slot: 'hat' }, { id: 'flower-lei', slot: 'neck' }, { id: 'headphones', slot: 'hat' },
  { id: 'dino-hood', slot: 'hat' }, { id: 'square-shades', slot: 'face' }, { id: 'shell-backpack', slot: 'back' },
  /* the first outfit pack's own pieces (app/src/ui/closet/outfits.js): six more */
  { id: 'antenna-boppers', slot: 'hat' }, { id: 'hero-mask', slot: 'face' }, { id: 'neckerchief', slot: 'neck' },
  { id: 'apron', slot: 'neck' }, { id: 'parrot', slot: 'back' }, { id: 'dino-tail', slot: 'back' }
];
/* the closet's hats (0175): every family has these (all fourteen hats) from the start, gifts or not; the same list as app/src/ui/closet/closet.js CLOSET_HATS */
export const CLOSET_HATS = ['party-hat', 'pirate-hat', 'wizard-hat', 'propeller-cap', 'dino-hood', 'sun-hat', 'leaf-crown', 'beanie', 'cowboy-hat', 'chef-hat', 'bunny-ears', 'viking-helmet', 'top-hat', 'headphones', 'antenna-boppers'];
/* the outfit packs (app/src/ui/closet/outfits.js OUTFITS: the same outfits, each with the same pieces): every family's from the start, so a child can wear an
   outfit's pieces without the gifts, as the closet's hats */
export const OUTFITS = {
  pirate: ['pirate-hat', 'neckerchief', 'parrot'], superhero: ['hero-mask', 'cape'], space: ['antenna-boppers', 'star-glasses', 'jetpack'], dino: ['dino-hood', 'dino-tail'],
  chef: ['chef-hat', 'apron'], wizard: ['wizard-hat', 'round-glasses', 'scarf', 'cape'], cowboy: ['cowboy-hat', 'neckerchief'], beach: ['sun-hat', 'square-shades', 'flower-lei', 'shell-backpack'],
  /* the second pack */
  party: ['party-hat', 'heart-glasses', 'bow-tie'], fairy: ['leaf-crown', 'butterfly-wings'], viking: ['viking-helmet', 'medal', 'cape'], snow: ['beanie', 'scarf'],
  diver: ['snorkel-mask', 'shell-backpack'], magician: ['top-hat', 'bow-tie', 'cape'], dj: ['headphones', 'square-shades', 'medal'], inventor: ['propeller-cap', 'round-glasses', 'tie']
};
/* what every family can wear from the start: the closet's hats and every outfit's pieces */
export const CLOSET_FREE = [...new Set([...CLOSET_HATS, ...Object.values(OUTFITS).flat()])];
export const SPOTS = ['hat', 'face', 'neck', 'back'];
export const GIFTS = 3;          /* a week's gifts */
export const GAME_GIFTS = 2;     /* of which tied to a featured game (the rest are for any game) */
export const itemOf = (id) => ITEMS.find(i => i.id === id) || null;

/* This week's items: before: the Set of item ids the family had before this week; weekIdx: a number per week (weekly.js weekIndex) */
export function weekItems(weekIdx, before = new Set(), n = GIFTS){
  const start = ((weekIdx * GIFTS) % ITEMS.length + ITEMS.length) % ITEMS.length;
  const order = ITEMS.slice(start).concat(ITEMS.slice(0, start));
  return order.filter(i => !before.has(i.id)).slice(0, n).map(i => i.id);
}

/* The week's gifts: [{ n: 1.., item, slot (the spot), game: a featured game's id | null (any game) }]. featured: the ids of this week's featured games, in order (fewer than two are fine:
   the other gifts are for any game). */
export function weekGifts({ weekIdx, before = new Set(), featured = [] } = {}){
  return weekItems(weekIdx, before).map((item, k) => ({ n: k + 1, item, slot: itemOf(item).slot, game: k < GAME_GIFTS && featured[k] ? featured[k] : null }));
}

/* a worn set as given (from the app), checked: { hat, face, neck, back } each an item of that spot or null/missing; own: the Set of ids the family may wear. Throws a string (the reason) on a bad one. */
export function wearOf(v, own = null){
  if (v === null || v === undefined) return {};
  if (typeof v !== 'object' || Array.isArray(v)) throw 'bad_wear';
  const out = {};
  for (const k of Object.keys(v)){
    if (!SPOTS.includes(k)) throw 'bad_wear';
    const id = v[k];
    if (id === null || id === undefined || id === '') continue;
    const it = itemOf(id);
    if (!it || it.slot !== k) throw 'bad_wear';
    if (own && !own.has(id)) throw 'not_owned';
    out[k] = id;
  }
  return out;
}
