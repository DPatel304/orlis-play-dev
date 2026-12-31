/* Short recorded cues played over a game's song (decision 0085: Cubo may speak short recorded cues where a song cannot carry them). The computer's voice is never
   used (0082): a cue is always a recording made for it.

   HOW THEY SHIP. Like the songs (songs.js): small Opus .ogg files beside this one (in ./cues/), named with `new URL('../assets/cues/x.ogg', import.meta.url)`, so Vite puts them in
   the build and the dev server serves them - no fetch, no network. songs.js's player plays one as a one-shot over the music (songPlayer.cue).

   LEAF PILE'S COUNTDOWN (owner, 0085): at about 1:17 Cubo shouts "THREE! TWO! ONE! JUUUMP!", one word a second. Two recordings are shipped and the owner has not yet chosen
   between them: Cubo alone (made once with the voice of docs/songs/voices.md, docs/songs/audio/leaf-pile-parts/countdown-cubo.mp3, a little louder to match) and Cubo with a group
   of kids shouting along (countdown-cubo-and-kids.mp3). THE ONE LINE TO CHANGE is COUNTDOWN_CHOICE below. */
import { HOWTO_VOICE } from './howto-voice.js';

export const COUNTDOWN_CHOICE = 'cubo-and-kids';        /* 'cubo' (Cubo alone) or 'cubo-and-kids' (the owner's pick, 2026-12-02) */

export const CUES = {
  'leaf-pile-countdown': { src: new URL('../assets/cues/leaf-pile-countdown.ogg', import.meta.url).href, secs: 5.5 },
  'leaf-pile-countdown-kids': { src: new URL('../assets/cues/leaf-pile-countdown-kids.ogg', import.meta.url).href, secs: 5.5 },
  /* the Orlis launch sting (docs/songs/audio/orlis/launch-sting.mp3): ONE bright strike at STING_STRIKE seconds that rings for about three. Played by ui/loading/launch.js when a game is picked,
     through songPlayer.shot() - the same path, volume and mute as the other cues, but not tied to a round */
  'orlis-launch-sting': { src: new URL('../assets/cues/orlis-launch-sting.ogg', import.meta.url).href, secs: 4.03 }
};
/* where the strike falls in the launch sting (seconds from its start, measured from the file): the logo lands on it */
export const STING_STRIKE = 0.06;
export const COUNTDOWN_CUE = COUNTDOWN_CHOICE === 'cubo-and-kids' ? 'leaf-pile-countdown-kids' : 'leaf-pile-countdown';
/* where each word begins in the recording (seconds from its start; the same in both, to a hundredth: measured from the files): THREE, TWO, ONE, JUMP */
export const COUNTDOWN_WORDS = [0.03, 1.06, 2.08, 3.07];

/* Cubo saying each game's How to play line (0196; recorded by tools/record-howto-voice.mjs): played as one-shots by the shell, by their ids */
const VOICE = Object.fromEntries(Object.values(HOWTO_VOICE).map(v => [v.id, { src: v.src, secs: v.secs }]));
export const cueFor = (id) => Object.hasOwn(CUES, id) ? CUES[id] : Object.hasOwn(VOICE, id) ? VOICE[id] : null;
/* the cues a game plays, so its player can open them ahead of the round */
export const cuesFor = (gameId) => gameId === 'leaf-pile' ? [COUNTDOWN_CUE] : [];
