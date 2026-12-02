/* Songs in games (decision 0080): a game with its own recorded song plays it, and the game follows the song.

   THE REGISTRY. A song is looked up by the game's id: songFor(gameId) gives { src, secs, sections } or null. A game with no entry has no music, as before.
   The lengths and section times are in songs/data.js, made by tools/build-song.mjs from the plan in docs/songs/ (one source of
   truth); the game's schedule reads its stages from `sections` (Pop Party: games/pop-party.js).

   HOW THE FILE SHIPS. The song (Opus, 96 kbps stereo, in an .ogg file) sits beside this file and is named with `new URL('./songs/x.ogg', import.meta.url)`: Vite sees that,
   puts the file in the build with a hashed name and gives back its address - the dev server serves it, the Windows app carries it
   inside client/dist (frontendDist), so it plays with no network and no fetch. Nothing is read or decoded by our code.

   HOW IT PLAYS. A plain <audio> element (soundtrack.js says why: it is the one that always works for a local file in the app's
   WebView), volume set on the element from the app's volume and mute. It starts with the round, pauses when the game pauses and
   stops when the round ends or the player leaves. If it can't play (blocked, missing, can't be decoded) it is simply silent and the
   game runs on. The game's own clock is the master (it already stops for a pause, and a stall in the page just skips frames): the
   player is nudged back into step with follow(), only when it has drifted past DRIFT, so there is no audible seeking in normal play. */
import { SONG_DATA } from './songs/data.js';

export const SONGS = {
  'pop-party': { src: new URL('./songs/pop-party.ogg', import.meta.url).href, ...SONG_DATA['pop-party'] },
  'keep-it-up': { src: new URL('./songs/keep-it-up.ogg', import.meta.url).href, ...SONG_DATA['keep-it-up'] },
  /* Rocket Race: Cubo's countdown, the song and four freezes in one file; its sections are the stages of docs/songs/rocket-race.times.json */
  'rocket-race': { src: new URL('./songs/rocket-race.ogg', import.meta.url).href, ...SONG_DATA['rocket-race'] },
  /* Sky Painter's: no sections (no lyrics, and the music does not follow the gameplay, 0084): the game never reads them */
  'sky-painter': { src: new URL('./songs/sky-painter.ogg', import.meta.url).href, ...SONG_DATA['sky-painter'] }
};

export const songFor = (gameId) => Object.hasOwn(SONGS, gameId) ? SONGS[gameId] : null;
export const hasSong = (gameId) => !!songFor(gameId);

/* How far (seconds) the song may drift from the game's clock before it is moved back in step. */
export const DRIFT = 0.08;
/* The least time (seconds of the game's clock) between two moves of the song. */
export const SETTLE = 0.5;

export function createSongPlayer({ makeAudio = (src) => new Audio(src), listen = true } = {}){
  let el = null, id = null, wanted = false /* start() was asked and not stopped */, paused = false, failed = false;
  let vol = 0.7, muted = false, resyncs = 0, unlock = null, lastSeek = -Infinity;

  const level = () => { if (el){ try { el.volume = muted ? 0 : Math.max(0, Math.min(1, vol)); } catch (e) {} } };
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
  const load = (gameId) => {
    const s = songFor(gameId);
    if (!s) return false;
    if (el && id === gameId) return true;
    drop(); failed = false; id = gameId;
    try {
      el = makeAudio(s.src);
      el.preload = 'auto';
      el.loop = false;
      /* a file that is missing or can't be played: silence, the game goes on */
      el.addEventListener('error', () => { failed = true; });
      level();
      if (el.load) el.load();
    } catch (e) { el = null; failed = true; return false; }
    return true;
  };

  return {
    /* Get a game's song ready (before the round). A game with no song does nothing. */
    prepare(gameId){ load(gameId); },
    /* The round's first moment: the song from its start. */
    start(gameId){
      if (!songFor(gameId)){ this.stop(); return false; }
      if (!el || id !== gameId || failed) load(gameId);
      if (!el) return false;
      wanted = true; paused = false; resyncs = 0; lastSeek = -Infinity;
      try { el.currentTime = 0; } catch (e) {}
      level(); play();
      return true;
    },
    pause(){ if (!wanted || paused) return; paused = true; if (el){ try { el.pause(); } catch (e) {} } },
    resume(){ if (!wanted || !paused) return; paused = false; play(); },
    stop(){ wanted = false; paused = false; resyncs = 0; drop(); id = null; failed = false; },
    /* Called every frame with the game's elapsed time: if the song has drifted from it, move the song. Returns the drift in seconds
       (song minus game), or null when there is nothing to compare (no song, paused, not started yet, failed). */
    follow(t){
      if (!el || !wanted || paused || failed || el.paused || el.ended || !(el.readyState >= 2)) return null;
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
    get playing(){ return !!el && wanted && !paused && !failed && !el.paused; },
    get failed(){ return failed; },
    get current(){ return el; },
    get time(){ return el ? el.currentTime : 0; },
    get resyncs(){ return resyncs; }
  };
}

/* The one the app uses. sound.js hands it the app's volume and mute; main.js starts, pauses and stops it with the round. */
export const songPlayer = createSongPlayer();
