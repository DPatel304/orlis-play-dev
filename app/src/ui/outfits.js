/* Cubo's outfits: a whole look in one pick (the first outfit pack, the owner's "Cubo outfits", 2026-12-17). An outfit is the accessories it puts on, one for each
   spot it uses (hat, eyes = `face`, neck, back): picking it in the closet puts all of them on at once and takes off what was worn in the spots it does not use,
   so Cubo is dressed exactly as the outfit's tile shows him. The pieces are ordinary accessories (ui/accessories.js, each with its 3D model), so every Cubo in
   every game wears an outfit with no change to any game (0172).

   Outfits come in packs, so a later outfit shop can sell or give a pack at a time: PACKS says which outfits are in which pack. The first pack is every family's
   from the start; the server keeps the same list (server/src/gifts.js OUTFITS) and lets a child wear its pieces without the gifts.

     OUTFITS                 [{ id, name, pack, wear: { hat?, face?, neck?, back? } }]
     PACKS                   [{ id, name, outfits: [id...] }]
     outfitOf(id)            one outfit, or null
     wearingOutfit(wear)     the outfit a child is dressed in exactly (every spot as the outfit has it), or null
     outfitItems()           every accessory id any outfit uses */
import { ACCESSORIES, SPOTS } from './accessories.js';

export const OUTFITS = [
  { id: 'pirate', name: 'pirate', pack: 'dress-up-1', wear: { hat: 'pirate-hat', neck: 'neckerchief', back: 'parrot' } },
  { id: 'superhero', name: 'superhero', pack: 'dress-up-1', wear: { face: 'hero-mask', back: 'cape' } },
  { id: 'space', name: 'space explorer', pack: 'dress-up-1', wear: { hat: 'antenna-boppers', face: 'star-glasses', back: 'jetpack' } },
  { id: 'dino', name: 'dino', pack: 'dress-up-1', wear: { hat: 'dino-hood', back: 'dino-tail' } },
  { id: 'chef', name: 'chef', pack: 'dress-up-1', wear: { hat: 'chef-hat', neck: 'apron' } },
  { id: 'wizard', name: 'wizard', pack: 'dress-up-1', wear: { hat: 'wizard-hat', face: 'round-glasses', neck: 'scarf', back: 'cape' } },
  { id: 'cowboy', name: 'cowboy', pack: 'dress-up-1', wear: { hat: 'cowboy-hat', neck: 'neckerchief' } },
  { id: 'beach', name: 'beach day', pack: 'dress-up-1', wear: { hat: 'sun-hat', face: 'square-shades', neck: 'flower-lei', back: 'shell-backpack' } }
];
export const PACKS = [
  { id: 'dress-up-1', name: 'Dress-up pack', outfits: OUTFITS.filter(o => o.pack === 'dress-up-1').map(o => o.id) }
];

export const outfitOf = (id) => OUTFITS.find(o => o.id === id) || null;
export function wearingOutfit(wear){
  const w = wear || {};
  return OUTFITS.find(o => SPOTS.every(sp => (o.wear[sp] || null) === (w[sp] || null))) || null;
}
export const outfitItems = () => [...new Set(OUTFITS.flatMap(o => Object.values(o.wear)))];
/* (each piece is an accessory, in its own spot: the tests check it) */
export const slotOf = (id) => (ACCESSORIES.find(a => a.id === id) || {}).slot || null;
