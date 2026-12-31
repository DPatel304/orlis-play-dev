/* Songs in games (decision 0080): a game with its own recorded song plays it, and the game follows the song.

   THE REGISTRY. A song is looked up by the game's id: songFor(gameId) gives { src, secs, sections } or null. A game with no entry has no music, as before.
   The lengths and section times are in songs/data.js, made by tools/build-song.mjs from the plan in docs/songs/ (one source of
   truth); the game's schedule reads its stages from `sections` (Pop Party: games/pop-party.js).

   HOW THE FILE SHIPS. The song (Opus, 64 kbps stereo, in an .ogg file) sits beside this file and is named with `new URL('../assets/songs/x.ogg', import.meta.url)`: Vite sees that,
   puts the file in the build with a hashed name and gives back its address - the dev server serves it, the Windows app carries it
   inside client/dist (frontendDist), so it plays with no network and no fetch. Nothing is read or decoded by our code.

   HOW IT PLAYS. A plain <audio> element (soundtrack.js says why: it is the one that always works for a local file in the app's
   WebView), volume set on the element from the app's volume and mute. It starts with the round, pauses when the game pauses and
   stops when the round ends or the player leaves. If it can't play (blocked, missing, can't be decoded) it is simply silent and the
   game runs on. The game's own clock is the master (it already stops for a pause, and a stall in the page just skips frames): the
   player is nudged back into step with follow(), only when it has drifted past DRIFT, so there is no audible seeking in normal play. */
import { SONG_DATA } from './songs/data.js';
import { cueFor, cuesFor } from './cues.js';
import { loopAudio } from './loop-audio.js';

export const SONGS = {
  'pop-party': { src: new URL('../assets/songs/pop-party.ogg', import.meta.url).href, ...SONG_DATA['pop-party'] },
  'keep-it-up': { src: new URL('../assets/songs/keep-it-up.ogg', import.meta.url).href, ...SONG_DATA['keep-it-up'] },
  /* (Rocket Race's song left the app with the game, the owner's asset review, 2026-12-11; its master and grid stay in docs/songs and data.js) */
  /* Sky Painter's: no sections (no lyrics, and the music does not follow the gameplay, 0084): the game never reads them */
  'sky-painter': { src: new URL('../assets/songs/sky-painter.ogg', import.meta.url).href, ...SONG_DATA['sky-painter'] },
  /* Leaf Pile's: a cozy autumn instrumental, no sections, no beat sync (0084); Cubo's countdown plays over it as a cue (cues.js) */
  'leaf-pile': { src: new URL('../assets/songs/leaf-pile.ogg', import.meta.url).href, ...SONG_DATA['leaf-pile'] },
  /* Glow Beats' (a Labs rhythm game): an original kids' dance-pop song, 120 bpm, sections Intro / Hook / Build / Drop / Breakdown / Build 2 / Final drop / Ending; the game's chart lands on its beat grid */
  'glow-beats': { src: new URL('../games/glow-beats/song.ogg', import.meta.url).href, ...SONG_DATA['glow-beats'] },
  /* Glow Beats' two more (the owner, 2026-12-17: "Can you create 2 more songs for me?"): the same 90 s, 120 bpm and eight sections as 'glow-beats', so its dance lands on them beat for beat.
     Sky High: euphoric piano house, a female lead. Moon Bounce: bouncy electro house, a male lead (docs/songs/glow-*.plan.json). They play only when picked in Glow Beats' song picker. */
  'glow-sky-high': { src: new URL('../assets/songs/glow-sky-high.ogg', import.meta.url).href, ...SONG_DATA['glow-sky-high'] },
  'glow-moon-bounce': { src: new URL('../assets/songs/glow-moon-bounce.ogg', import.meta.url).href, ...SONG_DATA['glow-moon-bounce'] },
  /* Ninja Course's: three minutes of jungle drums and marimba, no words, no sections, no beat sync (as Leaf Pile, 0084). The course has no end, so it loops, and `seamless` plays it with no gap (loop-audio.js) */
  'ninja-course': { src: new URL('../games/ninja-course/song.ogg', import.meta.url).href, ...SONG_DATA['ninja-course'], loop: true, seamless: true },
  /* Cubo Kart's: racing brass and slap bass, no words, no sections. Its first 6 s are the game's countdown and it lasts as long as the longest race */
  'turbo-cubo': { src: new URL('../assets/songs/turbo-cubo.ogg', import.meta.url).href, ...SONG_DATA['turbo-cubo'] },
  /* The themes' own songs (below): cozy instrumentals, no lyrics, no sections, no beat sync (as Leaf Pile, 0084) */
  'theme-summer': { src: new URL('../assets/songs/theme-summer.ogg', import.meta.url).href, ...SONG_DATA['theme-summer'] },
  'theme-winter': { src: new URL('../assets/songs/theme-winter.ogg', import.meta.url).href, ...SONG_DATA['theme-winter'] },
  'theme-neon': { src: new URL('../assets/songs/theme-neon.ogg', import.meta.url).href, ...SONG_DATA['theme-neon'] }
};

/* A game may play another game's song (it has no plan or file of its own): Apple Catch plays Leaf Pile's cozy instrumental (the owner,
   2026-12-11: "can we use the same music as leaf pile"; both are 90 s, no sections, no beat sync).
   Dance Like Cubo (a dancing game since 2026-12-23) dances to Moon Bounce: 90 s at 120 bpm, so its 8 s turns are four bars each.
   Telephone Dance dances to Sky High, on the same 90 s and 120 bpm.
   Pop Party 2.5D is Pop Party drawn another way, on the same schedule, so it plays its song too. */
export const BORROWED = { 'apple-catch': 'leaf-pile', 'mirror-me': 'glow-moon-bounce', 'telephone-dance': 'glow-sky-high', 'turbo-cubo-painted': 'turbo-cubo' };

/* EACH THEME'S DEFAULT SONG (the owner, 2026-12-12: "each theme should have one default song. Any game that doesn't already have a song should use
   the default, but if a song is already in place we should use what is in place"). A game names its theme in its metadata (theme: 'spring', the same
   name it hands the theme starter, toolbox/theme-starter.js); with no song of its own or borrowed, it plays its theme's. Spring has Sky Painter's lazy
   ukulele, Autumn Leaf Pile's (the owner), and Summer, Winter and Neon Night their own (docs/songs/theme-*.plan.json). A theme with no song here
   leaves its games silent, as before. A theme's song loops and is not held to the game's clock (a round may run past it: Snowman Rescue has no timer). */
export const THEME_SONGS = { spring: 'sky-painter', summer: 'theme-summer', autumn: 'leaf-pile', winter: 'theme-winter', outer: 'theme-neon' };   /* (Outer World took Neon Night's song when Glow Beats moved there, 2026-12-14) */
const THEMED = Object.fromEntries(Object.entries(THEME_SONGS).map(([th, id]) => [th, { ...SONGS[id], theme: th, loop: true }]));
/* a song this app does not carry, downloaded with the game that plays it (services/game-files.js); song: what this file would say of it */
export function giveSong(id, src, song){
  Object.assign(SONGS[id] ||= { ...song }, { src });
  for (const [th, from] of Object.entries(THEME_SONGS)) if (from === id) THEMED[th].src = src;
}
export const themeSong = (theme) => theme && Object.hasOwn(THEMED, theme) ? THEMED[theme] : null;

/* The games that had no music (the audit, 2026-12-22): their art picks its own world, so they name no theme with a song; each plays the theme song that suits it. */
export const PLAYS_THEME = { 'ptero-flight': 'spring', 'paint-plane': 'outer', 'strike-a-pose': 'summer', 'tiny-dash': 'summer', 'tumble-town': 'summer', 'lost-alien-ship': 'outer', 'last-known-position': 'outer', 'cubo-boxing': 'winter' };

/* A game's song: its own, else one it borrows, else its theme's (theme: the game's `theme`, optional). */
/* A SONG PICKED for a game (the owner, 2026-12-17: "When I select glow beats, it should bring me to a menu where I can pick different songs"). A game that lists `songs` in its metadata
   gets the song picker (ui/loading/song-picker.js) before its round; the shell records the pick here, so the song player opens and starts the picked song, and the game reads it (pickedSong) when it is made.
   A pick is any registered song (SONGS); an unknown id is ignored. clearPick goes back to the game's own song. */
const PICKS = new Map();
export function pickSong(gameId, songId){ if (Object.hasOwn(SONGS, songId)) PICKS.set(gameId, songId); else PICKS.delete(gameId); return PICKS.get(gameId) || null; }
export const pickedSong = (gameId) => PICKS.get(gameId) || null;
export const clearPick = (gameId) => { PICKS.delete(gameId); };
/* a song by its own id (a game that plays several songs reads each one's grid) */
export const songById = (songId) => Object.hasOwn(SONGS, songId) ? SONGS[songId] : null;
export const songFor = (gameId, theme) => PICKS.has(gameId) ? SONGS[PICKS.get(gameId)] : Object.hasOwn(SONGS, gameId) ? SONGS[gameId] : Object.hasOwn(BORROWED, gameId) ? SONGS[BORROWED[gameId]] : themeSong(Object.hasOwn(PLAYS_THEME, gameId) ? PLAYS_THEME[gameId] : theme);
export const hasSong = (gameId, theme) => !!songFor(gameId, theme);

/* How far (seconds) the song may drift from the game's clock before it is moved back in step. */
export const DRIFT = 0.08;
/* The least time (seconds of the game's clock) between two moves of the song. */
export const SETTLE = 0.5;

/* How far the song is turned down while a cue speaks over it (a share of its level), and how far a cue may drift from the game's clock before it is moved back. */
export const DUCK = 0.5, CUE_DRIFT = 0.2;
/* the song picker's preview plays a little under the app's volume */
export const PREVIEW_LEVEL = 0.8;

export function createSongPlayer({ makeAudio = (src, loopSecs) => loopSecs ? loopAudio(src, loopSecs) : new Audio(src), listen = true } = {}){
  let el = null, id = null, song = null /* the song loaded */, wanted = false /* start() was asked and not stopped */, paused = false, failed = false;
  let vol = 0.7, muted = false, resyncs = 0, unlock = null, lastSeek = -Infinity;
  /* a cue (a short recorded line over the song): the elements opened ahead by id, the one playing now, and the game's time it began (so follow() can keep it in step) */
  const cues = new Map();
  let cueNow = null, cueT0 = 0;
  /* one-shots (the launch sting): short recordings played on their own, not tied to a round or a song; a song stopping or loading does not touch them */
  const shots = new Map();

  const level = () => {
    const k = muted ? 0 : Math.max(0, Math.min(1, vol));
    if (el){ try { el.volume = cueNow ? k * DUCK : k; } catch (e) {} }          /* (the music is turned down under a cue) */
    for (const c of cues.values()){ try { c.volume = k; } catch (e) {} }
    for (const c of shots.values()){ try { c.volume = k; } catch (e) {} }
    if (pv){ try { pv.volume = k * PREVIEW_LEVEL; } catch (e) {} }
  };
  /* a song's preview on the song picker (ui/loading/song-picker.js): a few seconds of its hook, on its own element, at the app's volume a little down; never tied to a round */
  let pv = null;
  const dropCues = () => {
    for (const c of cues.values()){ try { c.pause(); } catch (e) {} }
    cues.clear(); cueNow = null;
  };
  /* a cue's element, opened (never throws: a cue that can't be made is simply not played) */
  const loadCue = (cueId) => {
    const q = cueFor(cueId);
    if (!q) return null;
    if (cues.has(cueId)) return cues.get(cueId);
    try {
      const a = makeAudio(q.src);
      a.preload = 'auto'; a.loop = false;
      a.addEventListener('error', () => { cues.delete(cueId); if (cueNow === a) cueNow = null; level(); });
      a.addEventListener('ended', () => { if (cueNow === a){ cueNow = null; level(); } });      /* (the music comes back up) */
      cues.set(cueId, a); level();
      if (a.load) a.load();
      return a;
    } catch (e) { return null; }
  };
  /* a one-shot's element, opened (never throws) */
  const loadShot = (cueId) => {
    const q = cueFor(cueId);
    if (!q) return null;
    if (shots.has(cueId)) return shots.get(cueId);
    try {
      const a = makeAudio(q.src);
      a.preload = 'auto'; a.loop = false;
      a.addEventListener('error', () => { shots.delete(cueId); });
      shots.set(cueId, a); level();
      if (a.load) a.load();
      return a;
    } catch (e) { return null; }
  };
  const drop = () => {
    if (unlock && typeof removeEventListener === 'function'){ removeEventListener('pointerdown', unlock); removeEventListener('keydown', unlock); }
    unlock = null;
    if (el){ try { el.pause(); } catch (e) {} el = null; }
  };
  const play = () => {
    if (!el || paused || failed || !wanted) return;
    let p; try { p = el.play(); } catch (e) { failed = true; return; }
    /* Autoplay blocked: the first click or key lets it start (follow() then puts it in step); until then, silence. */
    if (p && p.catch) p.catch(() => {
      if (!listen || typeof addEventListener !== 'function' || unlock) return;
      unlock = () => { removeEventListener('pointerdown', unlock); removeEventListener('keydown', unlock); unlock = null; play(); };
      addEventListener('pointerdown', unlock); addEventListener('keydown', unlock);
    });
  };
  /* Opens the file ahead of the round, so the start has no wait. Never throws. */
  const load = (gameId, theme) => {
    const s = songFor(gameId, theme);
    if (!s) return false;
    if (el && id === gameId && song === s) return true;
    drop(); dropCues(); failed = false; id = gameId; song = s;
    for (const cid of cuesFor(gameId)) loadCue(cid);                        /* (its cues open now too, so they play on time) */
    try {
      el = makeAudio(s.src, s.seamless && s.secs);
      el.preload = 'auto';
      el.loop = !!s.loop;                                                    /* (a theme's song goes round again) */
      /* a file that is missing or can't be played: silence, the game goes on */
      el.addEventListener('error', () => { failed = true; });
      level();
      if (el.load) el.load();
    } catch (e) { el = null; failed = true; return false; }
    return true;
  };

  return {
    /* Get a game's song ready (before the round). A game with no song does nothing. theme: the game's theme, for its default song. */
    prepare(gameId, theme){ load(gameId, theme); },
    /* The round's first moment: the song from its start. */
    start(gameId, theme){
      const s = songFor(gameId, theme);
      if (!s){ this.stop(); return false; }
      if (!el || id !== gameId || song !== s || failed) load(gameId, theme);
      if (!el) return false;
      wanted = true; paused = false; resyncs = 0; lastSeek = -Infinity;
      try { el.currentTime = 0; } catch (e) {}
      level(); play();
      return true;
    },
    /* A one-shot cue over the song, now (the game calls it at its moment, `at` is the game's time then, in seconds). Needs the round to be running (start() was asked): a game
       playing itself in a trailer, a test or the playtest makes no sound. Silent and harmless when it can't play. Returns true when it began. */
    cue(cueId, at = 0){
      if (!wanted || paused) return false;
      try {
        const a = loadCue(cueId);
        if (!a) return false;
        try { a.currentTime = 0; } catch (e) {}
        cueNow = a; cueT0 = at; level();
        const p = a.play();
        if (p && p.catch) p.catch(() => { if (cueNow === a){ cueNow = null; level(); } });
        return true;
      } catch (e) { cueNow = null; level(); return false; }
    },
    /* A one-shot recording, opened ahead (so it plays on time) and played now from its start, at the app's volume and mute. Needs no round. Silent and harmless when it can't play.
       Returns true when it began. */
    prepareShot(cueId){ loadShot(cueId); },
    shot(cueId){
      try {
        const a = loadShot(cueId);
        if (!a) return false;
        try { a.currentTime = 0; } catch (e) {}
        level();
        const p = a.play();
        if (p && p.catch) p.catch(() => {});
        return true;
      } catch (e) { return false; }
    },
    /* The song picker's preview: the song `songId` from `from` seconds (its hook), now. The one before stops. Silent and harmless when it can't play. */
    preview(songId, from = 8){
      this.stopPreview();
      const s = songById(songId);
      if (!s) return false;
      try {
        const a = makeAudio(s.src);
        a.preload = 'auto'; a.loop = false; pv = a; level();
        const seek = () => { try { if (a.currentTime < from - 0.5) a.currentTime = from; } catch (e) {} };
        a.addEventListener('loadedmetadata', seek); seek();
        const p = a.play();
        if (p && p.catch) p.catch(() => {});
        return true;
      } catch (e) { pv = null; return false; }
    },
    stopPreview(){ if (pv){ try { pv.pause(); } catch (e) {} pv = null; } },
    get previewing(){ return !!pv; },
    pause(){ if (!wanted || paused) return; paused = true; if (el){ try { el.pause(); } catch (e) {} } if (cueNow){ try { cueNow.pause(); } catch (e) {} } },
    resume(){ if (!wanted || !paused) return; paused = false; play(); if (cueNow){ try { const p = cueNow.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {} } },
    stop(){ wanted = false; paused = false; resyncs = 0; drop(); dropCues(); id = null; song = null; failed = false; },
    /* Called every frame with the game's elapsed time: if the song has drifted from it, move the song. Returns the drift in seconds
       (song minus game), or null when there is nothing to compare (no song, paused, not started yet, failed). */
    follow(t){
      /* a cue is kept in step with the game's clock too (it is only a few seconds long: a drift past CUE_DRIFT moves it) */
      if (cueNow && !paused && !cueNow.paused && !cueNow.ended){
        const w = t - cueT0, dc = cueNow.currentTime - w;
        if (w >= 0 && Math.abs(dc) > CUE_DRIFT && !cueNow.seeking){ try { cueNow.currentTime = Math.max(0, w); } catch (e) {} }
      }
      if (!el || !wanted || paused || failed || el.paused || el.ended || !(el.readyState >= 2)) return null;
      if (song && song.loop) return null;                                    /* (a theme's song just plays: nothing in the game follows it) */
      const d = el.currentTime - t;
      /* (not while a move is still landing, and not more than twice a second: a file that is still opening would be shoved about) */
      if (Math.abs(d) > DRIFT && !el.seeking && t - lastSeek >= SETTLE){ lastSeek = t; try { el.currentTime = Math.max(0, Math.min(t, (el.duration || Infinity) - 0.05)); resyncs++; } catch (e) {} }
      return d;
    },
    /* The app's volume (0..1) and mute. */
    setVolume(v, isMuted){ vol = v; muted = !!isMuted; level(); },
    /* start() was asked and stop() has not been (true even when the file can't play) */
    get started(){ return wanted; },
    get active(){ return wanted && !failed; },
    get cueing(){ return !!cueNow; },
    get playing(){ return !!el && wanted && !paused && !failed && !el.paused; },
    get failed(){ return failed; },
    get current(){ return el; },
    get time(){ return el ? el.currentTime : 0; },
    /* The position of the song AS IT IS RUNNING (seconds), for a game that puts things on its beat (Glow Beats' beat clock, audio/beat-clock.js); null whenever it is not really running: no song, not started,
       paused, failed, not decoded enough yet, ended, or in the middle of a seek. A game then falls back on its own clock. Reading it changes nothing. */
    get heard(){ return el && wanted && !paused && !failed && !el.paused && !el.ended && el.readyState >= 2 && !el.seeking && Number.isFinite(el.currentTime) ? el.currentTime : null; },
    get resyncs(){ return resyncs; }
  };
}

/* The one the app uses. sound.js hands it the app's volume and mute; main.js starts, pauses and stops it with the round. */
export const songPlayer = createSongPlayer();
