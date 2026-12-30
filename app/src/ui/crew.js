/* Who's who: which of the family is which player on camera, so each child
   is their own avatar in every game.

   The line-up (lineup.js) asks once a session - "Ellie, wave!" - and the
   one who waves is Ellie. After that the camera's tracking keeps each
   avatar on its body. When someone steps out of view their place is
   forgotten (the tracker may give them another one when they're back), so
   they're remembered as away; with only one child away, whoever walks in
   next is simply them, and their name pops up: "Ellie's back!". With two or
   more away it can't tell (it never looks at the picture, only at the body's
   points), so they stay guests until the pause screen's Who's who? sorts it.

   Nothing here is saved anywhere: it lasts as long as the app is open.

   crew.step(dt, present)           each frame: present[i] - is player i here
   crew.set(i, id) / crew.clear()   the line-up's answers
   crew.of(i)                       player i's profile id, or null
   crew.popped()                    names to show: [{ i, id }] (taken) */
import { MAX_PLAYERS } from '../tracking/pose-shared.js';
import { setPlayerColours, resolveColours } from '../tracking/player-colours.js';
import { color } from '../games/assets/palette.js';
import { normalizeLook } from './look.js';
import { unseen } from '../tracking/away.js';

/* The generic crew characters, one per player, while making your own is off (avatar-maker.js MAKING): the same cube character,
   told apart at a glance by colour (the player's colour) and what they wear. */
export const GENERIC = [   /* Phase 1: four players, four colours that match the wristbands (decision 0073): blue, green, yellow, pink - hues far apart and far from skin.
                               No accessories (decision 0075): players are told apart by colour; the accessories return with the avatar maker in Phase 2 */
  { colour: 'sky', face: { eyes: 'dot', mouth: 'smile' }, top: 'none', outfit: 'plain', outfitColour: 'shade.card', extra: 'none' },
  { colour: 'green', face: { eyes: 'happy', mouth: 'grin' }, top: 'none', outfit: 'plain', outfitColour: 'shade.card', extra: 'none' },
  { colour: 'yellow', face: { eyes: 'dot', mouth: 'smile' }, top: 'none', outfit: 'plain', outfitColour: 'shade.card', extra: 'none' },
  { colour: 'pink', face: { eyes: 'wink', mouth: 'grin' }, top: 'none', outfit: 'plain', outfitColour: 'shade.card', extra: 'none' }
];

/* generic player i's Cubo (a cover's, a picture's), whoever is playing */
export const genericLook = (i) => normalizeLook(GENERIC[i % GENERIC.length]);

export function makeCrew(n = MAX_PLAYERS){
  const crew = {
    seat: Array(n).fill(null),       /* profile id per player */
    was: Array(n).fill(false),
    away: new Set(),                 /* profile ids stepped out */
    pops: [],
    lined: false,                    /* the line-up's been done this session */

    profiles: [],                    /* the family's profiles (the app sets them) */

    of(i){ return this.seat[i]; },
    /* player i's profile, look, name and colour - or nulls for a guest */
    profileOf(i){ const id = this.seat[i]; return id == null ? null : this.profiles.find(p => p.id === id) || null; },
    /* player i's avatar: their own, if avatars are made (personal), else the
       generic one for their place */
    personal: false,
    lookOf(i){ const look = this.ownLook(i); return unseen(i) ? { ...look, colour: 'grey', away: look.colour, face: { eyes: 'sleepy', mouth: 'smile' } } : look; },   /* (away: the colour of the sign over them) */
    ownLook(i){
      /* (one source of truth for a seat's colour: colourNames(), which a round freezes at GO, 0092) */
      /* what the child wears (0106, 0107) is on their profile, whoever's seat this is known to be: a child the camera cannot tell (a guest) wears nothing. The wear is the same object
         from frame to frame, so a drawing that is kept by its look keeps it. */
      const p = this.profileOf(i), wear = p && p.wear ? p.wear : null;
      if (!this.personal) return { ...genericLook(i), colour: this.colourNames()[i], ...(wear ? { wear } : {}) };
      /* a profile with no look is Cubo; a guest is Cubo in the next free favourite (so guests are told apart) */
      /* (and a child who clashed on a colour is drawn in the one they play in, so the pill and the character match) */
      return { ...normalizeLook(p && p.look), colour: this.colourNames()[i], ...(wear ? { wear } : {}) };
    },
    /* the favourite (by name) player i asked for with their avatar: null for a guest */
    wantedOf(i){
      /* 0108: the profile chosen in "Who's playing?" plays in the colour its child picked (Cubo's own blue until they pick); everyone else asks for their seat's colour and takes the nearest free one on a clash */
      if (i === this.chosenSeat()){ const me = this.profiles.find(p => p.id === this.chosen); return normalizeLook(me && me.look).colour; }
      const p = this.personal && this.profileOf(i); return p ? normalizeLook(p.look).colour : (this.personal ? null : GENERIC[i % GENERIC.length].colour);
    },
    /* the profile picked in "Who's playing?" (the app sets it; null with nobody signed in) and the seat it plays in: the seat the camera has put it in; before the camera can say (nobody is lined up, 0073),
       the first seat that has someone in it and nobody's name on it, else the first seat nobody holds */
    chosen: null,
    chosenSeat(){
      if (this.chosen == null || !this.profiles.some(p => p.id === this.chosen)) return -1;
      const at = this.seat.indexOf(this.chosen);
      if (at >= 0) return at;
      const here = this.seat.findIndex((id, i) => id == null && this.was[i]);
      return here >= 0 ? here : this.seat.findIndex(id => id == null);
    },
    setChosen(id){ this.chosen = id == null ? null : id; this.sync(); },
    nameOf(i){ const p = this.profileOf(i); return p ? p.name : null; },
    /* U8: who is playing decides every player's colour; only the app's own crew pushes it to PLAYER_COLORS (see sync) */
    colourNames(){ return this.frozen ? this.frozen.slice() : resolveColours(Array.from({ length: n }, (_, i) => this.wantedOf(i)), n, this.chosenSeat()); },
    colorOf(i, fallback = null){ const nm = this.colourNames()[i]; return nm ? color('fav.' + nm) : fallback; },
    pushes: false,
    /* 0092: a child keeps one colour for the whole round. At GO the shell freezes the seats' colours (freezeColours): a child who steps out, or whose seat the
       camera re-sorts, changes nobody's colour until the round is over (thawColours, as the next round or Home begins). */
    frozen: null,
    freezeColours(){ this.frozen = null; this.sync(); this.frozen = this.colourNames(); return this.frozen.slice(); },
    thawColours(){ if (!this.frozen) return; this.frozen = null; this.sync(); },
    sync(){ if (this.pushes && !this.frozen) setPlayerColours(Array.from({ length: n }, (_, i) => this.wantedOf(i)), this.chosenSeat()); },
    playerOf(id){ const i = this.seat.indexOf(id); return i < 0 ? null : i; },
    set(i, id){
      if (id != null){ const j = this.seat.indexOf(id); if (j >= 0 && j !== i) this.seat[j] = null; this.away.delete(id); }
      this.seat[i] = id; this.sync();
    },
    clear(){ this.seat.fill(null); this.away.clear(); this.pops = []; this.sync(); },
    popped(){ const p = this.pops; this.pops = []; return p; },

    step(dt, present){
      for (let i = 0; i < n; i++){
        const here = !!present[i];
        if (here && !this.was[i]) this._arrive(i);
        else if (!here && this.was[i]) this._leave(i);
        this.was[i] = here;
      }
    },
    _leave(i){
      if (this.seat[i] != null) this.away.add(this.seat[i]);
      this.seat[i] = null; this.sync();
    },
    _arrive(i){
      if (this.seat[i] != null || this.away.size !== 1) return;
      const id = [...this.away][0];
      this.set(i, id);
      this.pops.push({ i, id });
    }
  };
  return crew;
}

/* The one for the app. */
export const crew = makeCrew();
crew.pushes = true;
