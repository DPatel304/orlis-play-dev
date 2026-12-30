import './old-names.js';   /* (first: the old Astra Park settings, moved to their Orlis names) */
import './toolbox/paper-cut.js';   /* (the character's paper-cut edge; see avatar-art.js) */
import { week } from './services/week.js';
import { countRound } from './services/family-challenge.js';
import { level } from './services/family-level.js';
import { launch } from './ui/loading/launch.js';
import { WindowShow } from './ui/loading/game-window.js';
import { calmerMotion } from './toolbox/motion.js';
/* Calmer motion has no switch any more (the owner, 2026-12-16: "Remove it, keep full motion"): one turned on before is turned off */
try { localStorage.removeItem('orlis_calmer_motion'); } catch {}
import { fadeOutLayer, OVERLAY_S, PAGE_MS } from './toolbox/transition.js';
import { toast } from './toolbox/toast.js';
import { shortRound, handsUpOn } from './services/testing.js';
import { JoinIn } from './ui/loading/join-in.js';
import { crashLog } from './services/crash.js';
import { pose } from './tracking/pose.js';
import { shown, unseen } from './tracking/away.js';
import { saveRound, autoRecordOn } from './tracking/recorder.js';
import { appMode } from './services/mode.js';
import { FLAGS } from './flags.js';
import { watchTests } from './services/tvwatch.js';
import { hud, drawShellHud } from './games/hud.js';
import { RoundEnd, finishedStamp, RESULTS_FADE, roundEndFrame } from './games/round-end.js';
import { MomentRun, quietHud } from './games/moments.js';
import { Helper } from './session/helper.js';
import { StartRun, START, howOf, linesOf, lineAt, lineFrom, Opening, drawStartWorld, drawStartOver, backdropPainter } from './games/round-start.js';
import { figureCard, cardTucker } from './games/figure.js';
import { renderScale, detectLaptop } from './tracking/budget.js';
import { FRAME, FPS_DEFAULT, drawGap } from './toolbox/frame-rate.js';
import { switchOn } from './tracking/switches.js';
import './services/tuning-apply.js';
import { placement } from './tracking/placement.js';
import { cursor, inFront } from './toolbox/cursor.js';
import { cycleHands, handsName } from './services/handshow.js';
import { toggleFullscreen, appWindow } from './services/app-window.js';
import { played as playedLately } from './services/shown-games.js';
import { openCloset } from './ui/closet/closet.js';
import { doors } from './services/doors.js';
import { openProfileSheet, openSettings, testingHooks } from './ui/profiles/settings.js';
import { blurbOf } from './toolbox/game-icon.js';
import { placeTwoScreen } from './ui/loading/place-two.js';
import { menu, discoverPage, hooks as homeHooks } from './ui/home.js';
import { allGamesPage } from './ui/all-games.js';
import { PAPER } from './toolbox/brand.js';
import { remote, typing } from './toolbox/remote.js';
import { installGamepad } from './toolbox/gamepad.js';
import { account } from './services/account.js';
import { welcome } from './ui/profiles/welcome.js';
import { rememberRound } from './services/smoothness.js';
/* ?artpick opens the Art picker over the app (ui/art-picker/art-picker.js): every art slot and its versions, pick one per slot on this screen */
if (/[?&]artpick\b/.test(location.search)) import('./ui/art-picker/art-picker.js').then(m => (document.body ? m.openArtPicker() : addEventListener('DOMContentLoaded', m.openArtPicker)));
import { buildReport, gpuName } from './toolbox/perfreport.js';
import { installTitlebar, titlebarPlaying } from './ui/titlebar/titlebar.js';
import { library } from './services/library.js';
import { loadOwn } from './services/own-games.js';
import { watchLive, sayArrived } from './services/live-games.js';
import { createPage } from './ui/create/create.js';
import { claudeChecklist } from './ui/create/connect-claude.js';
import { boot as bootShow } from './ui/intro/intro.js';
import { introArrive } from './ui/intro/arrival.js';
import { idleUpdates, quietStart } from './services/idle-updates.js';
import { calibration, drawSkeletons } from './ui/loading/calibration.js';
import { results, resultsStage } from './ui/results/results.js';
import { pauseOverlay, stillOverlay, quitOverlay } from './ui/pause/pause.js';
import { clearUI } from './toolbox/page.js';
import { planFrom } from './games/results-stage.js';
import { audio, music, sfx, ambience } from './audio/sound.js';
import { songPlayer, songById, pickSong, pickedSong } from './audio/songs.js';
import { howtoVoice } from './audio/howto-voice.js';
/* (0194) when Cubo says How to play's line: as it appears (the line fades in from 1.0 s) */
import { songPicker } from './ui/loading/song-picker.js';
import { voice } from './audio/voice.js';
import { scores, fxState } from './games/common.js';
import { byId, GAMES, loadGame } from './games/index.js';
import { loadArt } from './toolbox/art-slots.js';
import { PLAYER_COLORS, MAX_PLAYERS } from './tracking/pose.js';
import { crew } from './toolbox/crew.js';
import { lineUp, whoRow, namePop } from './ui/loading/lineup.js';
import { MAKING } from './toolbox/faces.js';
import { countText } from './toolbox/units.js';
import { usesPads, createPads, padHub, peopleFrom, skipJoinCard, growTrackedSeats } from './session/pads.js';
import { joinCard } from './ui/loading/join-card.js';
import { framingCheck } from './ui/loading/framing-check.js';
import { screenLight } from './toolbox/screenlight.js';
import { padWaitPill } from './ui/pause/pause-pill.js';
import { IdleWatch } from './session/idle.js';
import { normalizeLook } from './toolbox/look.js';
import { GiftRun, giftAllowed } from './games/gift-present.js';
import { presentFor, unlock, wear as saveWear, profileById, flushPending } from './services/gifts.js';
import { normWear, slotOf } from './services/gift-rules.js';
import { showUnwrap } from './ui/results/unwrap.js';
import { keepOut } from './toolbox/keepout.js';

/* what one part opens of another (services/doors.js) */
Object.assign(doors, { into: (o) => launch.begin(o), arrive: introArrive, framingCheck, profileSheet: openProfileSheet, settings: openSettings, closet: openCloset, claudeChecklist });

const stage = document.getElementById('stage');
const c = stage.getContext('2d');
const video = document.getElementById('cam');
const over = document.getElementById('over');
const oc = over.getContext('2d');

let W = 0, H = 0, dpr = 1;
function resize(){
  W = innerWidth; H = innerHeight;
  dpr = renderScale(W, H, devicePixelRatio || 1);
  stage.width = Math.round(W * dpr); stage.height = Math.round(H * dpr);
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  over.width = stage.width; over.height = stage.height;
  oc.setTransform(dpr, 0, 0, dpr, 0, 0);
  stageKey = '';      /* (a resized canvas is blank: paint it again) */
}
let stageKey = '', ovDirty = false;   /* what the stage canvas holds when nothing on it will change: the page's name, or 'pause' (see frame) */
addEventListener('resize', resize); resize();
detectLaptop().then(l => l && resize());      /* (a laptop draws a smaller picture: budget.js) */

/* ---------- router ---------- */
let scene = null, mode = 'boot';
let game = null, inst = null, players = 1, roundLeft = 0, played = 0;
let shortPlan = null;      /* (this round's Short rounds plan, services/testing.js: null in every family round) */
let paused = null, lost = null, handsUp = 0, empty = 0, joined = new Set();
/* The standard start of a round (0091): `start` is the run of How to play / Ready, Set, GO! (null once it is over, and outside a round); `opening` keeps the first move card and hint
   from covering the opening of play when How to play showed them; joinLocked is true from GO on (a child who walks in later waits for the next round); playAgain: this round
   is a Play again (no How to play); againNext is set by the buttons that mean it, and read by toGame. */
let show = null, previewOf = null, previewed = false;                      /* (0230) the window on the game a fresh round starts in, and what plays the game in it (ui/loading/preview.js, loaded with the game); previewed: it did, for this game (kept for Play again) */
let start = null, opening = null, joinLocked = false, playAgain = false, againNext = false;
/* The weekly gifts (0106, 0107): this round's present (at most one, services/gift-rules.js presentFor says which; the shell floats it in over any game: games/gift-present.js), what was popped (kept for the unwrap
   after the results), and the unwrap while it is up (ui/results/unwrap.js). */
let giftRun = null, giftPop = null, pendingUnwrap = null, unwrapUp = null, resultsT = 0;
let askLevel = false;        /* a round is over: a new level of Create (0243) is celebrated the same way, when no gift is being unwrapped */
account.beforeRefresh = () => Promise.all([flushPending(), level.flush()]);      /* (what a child did while the server was out of reach goes up before the family is read again) */
const startBackdrop = backdropPainter();
let quitUp = null;        /* the "Quit Orlis?" card, on Home (below) */
let stillUp = false;      /* the "Still there?" card is what `lost` holds (it goes when someone moves, not just when someone is seen) */
const idle = new IdleWatch();
/* real play (0243): the seconds of this round with somebody moving in it; told to the family's level when the round is over or left (go) */
const moving = new IdleWatch(), STILL_AFTER = 10;
let active = 0;
/* Phones (S1): the session for a game that uses them, this round's handle on it for the game, and the "Waiting for <name>'s phone" pill */
let padsRt = null, roundPads = null, padWait = null;
const DEV = !!(import.meta.env && import.meta.env.DEV);

/* The camera's on only where it's used: a game, its scores (a wave picks
   "again"), and the camera check. On Home and its pages it stays on in
   standby (the owner, 2026-12-21: a small, slow picture and no tracker, so a
   game starts without waiting for the camera). The intro: off. */
const CAMERA = new Set(['starting', 'lineup', 'songs', 'framing', 'join', 'play', 'outro', 'results', 'calibrate', 'create', 'placetwo']);
/* Create is Cubo's Create, made with the body (decision 0060): its camera is on and read each frame, though it still draws at the calm pace, and the
   hands point there (the ring that shows where yours is). */
const BODY_PAGES = new Set(['create']);
/* The pages that are the mouse's and the keyboard's: Home, the Store,
   Create, and signing in. */
const HOMEY = new Set(['menu', 'store', 'all', 'create', 'pro', 'who']);

/* The pages that crossfade into each other (and the results page, which fades out over the old one as before) */
const FADEY = new Set(['menu', 'store', 'all', 'create', 'pro', 'who', 'results', 'calibrate']);
/* Every full page changes the same way (toolbox/transition.js, 0.3 s ease-out): the old page is held whole under the new one, which fades in over it, then the old one goes. Never the paper behind them */
const PAGES = new Set(['menu', 'store', 'all', 'create', 'pro', 'who', 'calibrate']);
/* (a page that is a veil over the painted world, not a page of its own, cannot hold the old one under it: it would show through; there the old page fades out as the veil comes in) */
const VEIL_PAGE = new Set(['who', 'calibrate']);
const INTO_GAME = new Set(['starting', 'lineup', 'songs', 'framing', 'join', 'play']);
/* (?fx=0 turns the page fades off - the rehearsals read the page, and two pages at once would confuse them) */
const NOFX = /[?&]fx=0\b/.test(location.search);
const SCROLL_MS = 600;                    /* (Home to All games below it and back: style.css #ui.scroll-down) */
/* The "step in the frame" camera check before a round is OFF (owner, 2026-12-01): games start straight away. It is kept for testing
   with ?framing=1 (and Cubo's Create still uses its own). The rehearsals and rigs (fx=0) never get it. */
const NOFRAMING = NOFX || !/[?&]framing=1\b/.test(location.search);
/* The song picker (ui/loading/song-picker.js) for a game that lists `songs` (Glow Beats, owner 2026-12-17). The rehearsals and rigs (fx=0, or a game opened straight from the address with ?game=) go straight on
   with the song picked before (or the game's own), as with the camera check; ?songpick=1 shows it there too. */
const NOSONGPICK = (NOFX || /[?&]game=/.test(location.search)) && !/[?&]songpick=1\b/.test(location.search);
let songPicked = false;
/* Hands up to play (0285): join is the places on the loading screen (null in a round without them), inRound who plays (a Set of places; null: whoever was in view). keepSeats: this round is played by the
   same ones with no hands up: the Board Game and its games, after the song picker, and Play again while nobody has come or gone since the round ended (stayed). The rigs (as above) join nobody. */
const NOJOIN = (NOFX || /[?&]game=/.test(location.search)) && !/[?&]join=1\b/.test(location.search);
let join = null, inRound = null, keepSeats = false, stayed = false;
const joins = () => !NOJOIN && handsUpOn() && pose.on && !pose.mouse.active && !pose.scripted && !game.passive && !usesPads(game);
function stepJoin(dt){
  if (!join.step(dt, start.waitAt == null ? 0 : start.waitAt - start.t)) return;
  inRound = join.seats; start.open();
}
let pickAfterHow = false;   /* (this round shows How to play, then the song picker, then Ready, Set, GO!: owner 2026-12-17, "I meant how to play before the song") */
let fromPicker = false;     /* (this round's way in came through the song picker: How to play goes straight over the game's own world, owner 2026-12-17) */
function go(next, build){
  /* (looking for everyone again, except in a round, which looks for its players) */
  if (next !== 'play'){ pose.look(); pose.admit = null; start = show = null; opening = null; join = pose.door = null; }      /* (a round's start and its doors close with the round, 0091) */
  /* (a page with something to tidy away first - the Store's previews) */
  if (scene && scene.leave) scene.leave();
  if (next !== 'results'){ pendingUnwrap = null; if (unwrapUp) unwrapUp.close(); }
  if (next !== 'play'){ giftRun = null; pauseVeil = 0; }
  level.add(active); active = 0; moving.reset(); moving.still = STILL_AFTER;      /* (nothing counts until somebody moves) */
  quitUp = null;                             /* (the page goes, and "Quit Orlis?" with it) */
  const was = mode;
  /* (the game is drawn with its players again, unless this is the results stage's own page: 0088) */
  showPlayers();
  /* the old page stays a moment, fading out under the new one fading in */
  const ui = document.getElementById('ui');
  const held = PAGES.has(was) && PAGES.has(next) && was !== next && !VEIL_PAGE.has(next);
  const ghosts = ui && !NOFX && FADEY.has(was) && FADEY.has(next) && was !== next ? [...ui.children] : [];
  /* Home and All games below it: a scroll, not a fade (scrollWay, set by toAll and toMenuFromAll) */
  const way = scrollWay; scrollWay = null;
  const scrolls = !!way && ghosts.length > 0;
  /* leaving a page that is a veil over the painted world (Who's playing?): the world is on the stage canvas, which Home is about to repaint, so the held page takes a copy of it with it (else it goes pale under its veil) */
  if (ghosts.length && VEIL_PAGE.has(was)){
    try {
      const st = document.getElementById('stage'), top = ghosts[ghosts.length - 1];
      if (st && st.width && top){ const cv = document.createElement('canvas'); cv.width = st.width; cv.height = st.height; cv.className = 'ghostworld'; const cx = cv.getContext('2d'); if (cx){ cx.drawImage(st, 0, 0); cx.fillStyle = getComputedStyle(top).backgroundColor; cx.fillRect(0, 0, cv.width, cv.height); top.style.background = 'transparent'; top.insertBefore(cv, top.firstChild); } }
    } catch {}
  }
  if (!INTO_GAME.has(next)) launch.release(true);
  mode = next;
  /* (phones stay for the rounds of one game - starting, the join card, playing, the scores - and go with anything else) */
  dropWait();
  if (!PADS_KEEP.has(next)) stopPads();
  /* (a passive game - a story - never turns the camera on: nobody has to do anything) */
  if (CAMERA.has(next)) pose.wake(); else if (HOMEY.has(next)) pose.standby(); else pose.sleep();
  if (game && game.passive && (INTO_GAME.has(next) || next === 'results')) pose.sleep();
  if (HOMEY.has(next)){ window.orlisApp?.works?.(); }   /* (works: the app keeps an update that got this far, client web.rs) */
  library.roundEnded();                      /* (a downloaded game waiting to be swapped for its newer version, 0081: it goes in once its round is over) */
  clearUI();
  cursor.reset();
  /* For now the home screen (and signing in) is the mouse's and the
     keyboard's: hands don't point there. The games still play by moving. */
  cursor.enabled = !HOMEY.has(next) || BODY_PAGES.has(next);
  titlebarPlaying(next === 'play' || next === 'outro');
  /* (a page can move straight on while it's being made - "Who's playing?"
     with one profile goes on to Home - and then the newer page is the one) */
  const made = build ? build() : null;
  if (mode === next) scene = made;
  if (ghosts.length && ui){
    ghosts.forEach(g => g.classList.add('ghost', ...(held ? ['hold'] : [])));
    ui.prepend(...ghosts);
    ui.classList.add('paging'); if (scrolls) ui.classList.add('scroll-' + way);
    const ms = scrolls ? SCROLL_MS : PAGE_MS + (held ? 60 : 30);   /* (a held page goes only when the new one is whole) */
    setTimeout(() => {
      ghosts.forEach(g => g.remove());
      /* (a scrolled-in page keeps no entrance once the scroll is done, or it would start again from nothing: style.css .scrollheld; not .scrolled, which is Home's own class for below the box) */
      if (scrolls) [...ui.children].forEach(c => { if (!ghosts.includes(c)) c.classList.add('scrollheld'); });
      ui.classList.remove('paging', 'scroll-down', 'scroll-up');
    }, ms);
  }
}

/* The results stage (0088) hides the game's own players behind the blurred backdrop (the children stand on the stands): a shared flag the shared hand orbs and
   bodies honour, and the game's own hook for a figure it draws itself (Rocket Race's rockets). Anything that leaves the stage puts them back. */
function hidePlayers(){ fxState.hidePlayers = true; try { inst && inst.resultsView && inst.resultsView(true); } catch {} }
function showPlayers(){ if (!fxState.hidePlayers) return; fxState.hidePlayers = false; try { inst && inst.resultsView && inst.resultsView(false); } catch {} }

/* The way out of a game (0117), the same for every game: the screen fades straight into the next one, built beneath it (0228). Home's button on the
   results stage, the pause card and "Still there?" goes Home; a game made in Create goes back to Create the same way. */
function leaveGame(to){
  const snap = game && (mode === 'results' || mode === 'play' || mode === 'outro') ? launch.snapshot() : null;
  to();
  launch.cover(snap); launch.reveal();
}
function toHomeFromGame(){ leaveGame(() => toMenu(false)); }
/* Home, or (a game made in Create) back to Create */
/* a round left before its end (Home from the pause card, or nobody there): told to the server as left early, the owner's sign of a game kids walk away from */
function leftEarly(){ if (mode === 'play' && game && !game.back && !game.trial && !game.passive && !game.made && played >= 5) week.played({ gameId: game.id, secs: Math.round(played), players: Math.max(1, joined.size), left: true }); }
function exitGame(){ leftEarly(); const back = game && game.back; if (back && game.fromBoard) back(); else if (back) leaveGame(back); else toHomeFromGame(); }   /* (a game from the board goes back to it the Play-again way, 0171) */
/* The menus are quiet: music belongs to playing, so it starts when a game is
   picked and fades away on the way back out. */
function toMenu(arrive = false){
  /* (the Creator app has no Play: it starts on Create Pro) */
  if (appMode.creator()) return toStart();
  music.stop();
  crew.thawColours();                                  /* (a child's colour is theirs for a whole round, 0092: Home lets it go) */
  /* and anything still being said - Nova mid-sentence, lines waiting their
     turn - stops too: the game's over, its voice goes with it */
  voice.hush();
  if (mode === 'results' || mode === 'play' || mode === 'outro') sfx.back();
  pose.keepSitters = false;
  go('menu', () => menu({ onPlay: toGame, onRecalibrate: toCalibration, onWho: () => toWho(false), onQuit: quitAction(() => {}), nav: tabs(), arrive,
    /* (this week's featured games and gifts came in, or changed: shown) */
    onFresh: () => { if (mode === 'menu') toMenu(false); } }));
}
/* Where the Play and Create tabs, the Discover tile and the pages' Home buttons go. */
function tabs(){ return { home: () => toMenu(false), store: toStore, all: toAll, create: () => toCreate(), ...(FLAGS.CREATE_PRO ? { pro: toPro } : {}) }; }
/* All games (0098): every game the family can play, by mood. Back (its pill, the remote's Back) is Home with its All games tile focused. */
/* only: a Home world door's group (2026-12-15): the page shows that group alone, and Back is Home with that door lit */
/* below: reached by scrolling down from Home (the owner, 2026-12-15: "we should seamlessly transition downward"): Home slides up and away as the page slides up into view,
   the page has an up arrow above its rows in place of the Home pill, and going back slides the other way */
let allOnly = null, allBelow = false, scrollWay = null;
function toAll(only = null, { below = false } = {}){
  if (appMode.creator()) return toStart();
  music.stop(); voice.hush();
  allOnly = typeof only === 'string' ? only : null;
  allBelow = !allOnly && !!below;
  scrollWay = allBelow && !calmerMotion() ? 'down' : null;     /* (Calmer motion: the usual fade) */
  go('all', () => allGamesPage({ only: allOnly, below: allBelow, onPlay: toGame, onRecalibrate: toCalibration, onWho: () => toWho(false), onBack: toMenuFromAll }));
}
function toMenuFromAll(){ homeHooks.backFromAll(allOnly); scrollWay = allBelow && !calmerMotion() ? 'up' : null; allBelow = false; toMenu(false); }
function toStore(){
  if (appMode.creator()) return toStart();
  music.stop(); voice.hush();
  /* Discover: the app store, in Home's own look (0055) */
  go('store', () => discoverPage({ onPlay: toGame, onRecalibrate: toCalibration, onWho: () => toWho(false), nav: tabs(), onFresh: () => { if (mode === 'store') toStore(); } }));
}
/* Waiting to be let in (playing the starter games meanwhile): every so
   often, are they in yet? Once they are, it says so, and on a page with
   tabs, that page comes back with everything open. (Mid-game, it waits for
   the next page.) */
setInterval(() => { if (account.waiting) account.refresh(); }, 15000);
addEventListener('orlisletin', () => {
  sfx.gold?.();
  toast('You’re in! Discover and Create are open.', { ms: 5000 });
  if (mode === 'menu') toMenu(false); else if (mode === 'store') toStore(); else if (mode === 'create') toCreate(); else if (mode === 'pro') toPro();
});

/* the Creator app's first page: Create Pro (for a grown-up creator), else Create */
function toStart(){
  if (FLAGS.CREATE_PRO && account.signedIn && !account.isKid && ['creator', 'owner'].includes(account.role)) toPro(); else toCreate();
}
/* Create (decision 0057): everyone makes games from pictures here; opts.edit is the id of a game to change (from its results) */
function toCreate(opts = {}){
  /* (a child whose grown-up has switched "Can make games" off has no Create: back to Home, 0099) */
  if (!account.canMake) return mode === 'menu' ? undefined : toMenu(false);
  go('create', () => createPage({ edit: opts && opts.edit || null, nav: tabs(), onPlay: toGame, onWho: () => toWho(false), onRecalibrate: toCalibration }));
}
/* the mode was switched (Settings, in a testing build): that mode's first page */
addEventListener('orlismode', (e) => {
  if (e.detail === 'creator') toStart(); else toMenu(false);
  toast(e.detail === 'creator' ? 'Creator app' : 'Player app', { ms: 2500 });
});
/* Home's season changed (Settings > Screen > Home season): Home again, dressed the new way */
addEventListener('orlisseason', () => { if (mode === 'menu') toMenu(false); });
/* the owner turned test games on or off (Settings > Testing): My library again, without or with them */
addEventListener('orlistesting', (e) => {
  if (mode === 'menu') toMenu(false);
  toast(e.detail ? 'Test games are on' : 'Test games are off', { ms: 2500 });
});
/* a grown-up chose which games show (Settings > Games > Choose games): Home again, with the games as chosen */
addEventListener('orlishidden', () => { if (mode === 'menu') toMenu(false); });
/* Create Pro: making games with Claude Code */
function toPro(){
  /* (hidden while Create Pro is off, 0099: whatever asked for it - an old link, a kept page - gets Create) */
  if (!FLAGS.CREATE_PRO) return toCreate();
  go('pro', () => createPage({ pro: true, nav: tabs(), onPlay: toGame, onWho: () => toWho(false), onRecalibrate: toCalibration }));
}

/* The Windows app's way in: find the server and sign in (once), then pick
   who's playing (each time). The profiles are brought up to date quietly,
   if the server's in reach. */
function toWho(arrive, glide = false){
  account.refresh();
  /* (asked for from a page: Back, or Escape, goes to that page again) */
  const PAGES = { menu: () => toMenu(false), store: toStore, create: toCreate, pro: toPro };
  const back = !arrive && PAGES[mode] ? PAGES[mode] : null;
  /* (a new creator who picked "Make my first game": straight to Create, where it's made) */
  go('who', () => welcome(() => (account.state && account.state.firstGame === true ? (FLAGS.CREATE_PRO ? toPro() : toMenu(arrive)) : account.state && account.state.firstGame ? toCreate() : toMenu(arrive)), { auto: arrive, glide, onBack: back }));
}

function toCalibration(){
  go('calibrate', () => calibration(toMenu));
}
/* Two cameras: Place camera 2 (Settings > Testing; ui/loading/place-two.js), with the camera on */
function toPlaceTwo(){
  go('placetwo', () => placeTwoScreen(toMenu));
}
testingHooks.placeTwo = toPlaceTwo;

/* Into the game (0228, 0230): the picked tile grows into the window on the game (launch.begin, from Home, All games, Create or a preview); it is the loading screen and waits until the camera is
   ready, then the game plays itself in it.
   Every game has room for four, and whoever is there plays: another child can step in partway through, and anyone can step out, without anything stopping. */
function toGame(g){
  /* (the Creator app can't play games) */
  if (appMode.creator()) return;
  keepSeats = !!g.fromBoard || !!game && game.fromBoard === g || againNext && stayed;
  game = g;
  playAgain = againNext; againNext = false;            /* (Play again skips How to play, 0091) */
  if (!playAgain) songPicked = false;                  /* (and keeps the song picked: the picker is for a fresh start) */
  if (playAgain) launch.cover(launch.snapshot());      /* (Play again: the screen stays until the new round is there, then fades straight into it, 0228) */
  playedLately(g.id);
  /* (its code and the painted pictures arrive while the tile grows: only the catalogue and Home's own pictures are loaded at start) */
  const loaded = Promise.all([loadGame(g, (k) => { if (game === g) launch.getting(k); }), loadArt(), playAgain ? null : import('./ui/loading/preview.js').then(m => { previewOf = m.preview; }, () => {})]);
  ambience.stop();
  players = pose.cap;
  /* The order (decision 0089): the window grows from the tile and lands on the sting; it is painted (launch.landed() says so, two frames after it landed); ONLY THEN does the camera and body
     tracker start: starting it can block the main thread for seconds on a modest PC, and the window is the one screen that may freeze while it does (it does not move). */
  const begin = () => {
    songPlayer.prepare(game.id, game.theme);       /* (a game with a song of its own, or its theme's, opens it now, so it can start on GO; the music and the song start there, 0091) */
    const at = mode, still = () => game === g && mode === at;      /* (gone back Home while it was downloading: it does not start by itself) */
    loaded.then(() => { if (still()) lineUpThenPlay(); }, (e) => { if (still()){ toMenu(); toast(e.message, { bad: true }); } });
  };
  /* the preparation that can block (the phones' session) waits for the same moment as the camera */
  const prepare = () => { if (usesPads(g)) preparePads(g); else stopPads(); };
  if (g.passive || pose.on || pose.mouse.active && pose.reason === 'debug'){
    launch.landed().then(() => { if (game === g && mode !== 'play'){ prepare(); begin(); } });
    return;
  }
  const start = () => {
    prepare();
    go('starting', () => null);                          /* (the camera wakes here: go() does it for 'starting') */
    pose.wake().catch(() => {}).then(() => {
      if (mode !== 'starting' || game !== g) return;      /* (went somewhere else meanwhile) */
      begin();
    });
  };
  if (!launch.el){ start(); return; }
  launch.landed().then(() => { if (game === g && mode !== 'play') start(); });
}

/* Who's who, once a session, before the first game: a family of two or
   more lines up (the one playing first); one on their own is simply them. */
function family(){
  const list = (account.signedIn && account.state.profiles) || [];
  const me = account.current;
  return me ? [me, ...list.filter(p => p.id !== me.id)] : list;
}
function lineUpThenPlay(){
  crew.profiles = family(); crew.personal = MAKING; crew.setChosen(account.current ? account.current.id : null);   /* (the child picked in "Who's playing?" keeps their colour in the round, 0108) */
  /* (while everyone plays as the generic avatars, there's nobody to line up) */
  if (!MAKING || crew.lined || crew.profiles.length < 2){ afterLineUp(); return; }
  launch.release();                                    /* (the line-up is a screen of its own) */
  go('lineup', () => lineUp({ profiles: crew.profiles, onDone: () => { if (mode === 'lineup') afterLineUp(); } }));
}
/* A game that uses phones shows the join card first (QR, the three pictures, who has joined, Start); any other starts at once. */
function afterLineUp(){
  /* the camera check: nothing shows when everyone is fully in view; someone cut off (or the first time on this PC) gets a moment first */
  if (!NOFRAMING && !game.passive && !pose.mouse.active){
    go('framing', () => framingCheck({ onDone: () => { if (mode === 'framing') afterFraming(); } }));
    return;
  }
  afterFraming();
}
function afterFraming(){
  pickAfterHow = !!(game.songs && game.songs.length > 1) && !songPicked && !NOSONGPICK && !playAgain;   /* (the picker comes once How to play has faded: see the frame loop) */
  if (!(usesPads(game) && padsRt)){ startRound(); return; }
  /* play again: the same phones are already in, so a new round starts at once (the join card is for a fresh start from home) */
  if (skipJoinCard(padsRt, padsAgain, trackedSeats)){ startRound(); return; }
  toJoin();
}
/* The song picker: a screen of its own (the window goes, as for the line-up); the pick is the song the player opens and the game is made with, and the way in goes on */
function toSongs(){
  launch.release();
  const g = game;
  go('songs', () => songPicker({ game: g, songs: g.songs, start: pickedSong(g.id) || g.songs[0].id, songOf: songById,
    onPick: (id) => { if (mode !== 'songs' || game !== g) return; pickSong(g.id, id); songPicked = true; fromPicker = true; songPlayer.prepare(g.id, g.theme); afterFraming(); } }));
}
function toJoin(){
  launch.release();
  padsRt.setTracked(trackedSeats());
  go('join', () => joinCard({ rt: padsRt, onStart: () => { if (mode === 'join' && padsRt && padsRt.go()) startRound(); } }));
}
/* The camera players as tracked seats (before any phone joins, so the phones' seat numbers come after them). */
function trackedSeats(){
  const [lo, hi] = (game.seats && game.seats.tracked) || [0, 0];
  const here = pose.players.map((p, i) => (p.present ? i : -1)).filter(i => i >= 0).slice(0, hi);
  for (let i = 0; here.length < lo && i < MAX_PLAYERS; i++) if (!here.includes(i)) here.push(i);
  return here.sort((a, b) => a - b).map(i => {
    const p = crew.profileOf(i), look = p && p.look ? normalizeLook(p.look) : null;
    return { who: p ? p.id : 'cam' + i, name: p ? p.name : `Player ${i + 1}`, avatar: look, favourite: crew.wantedOf(i) || undefined };
  });
}
/* ---------- phones (S1) ---------- */
const PADS_KEEP = new Set(['starting', 'lineup', 'songs', 'join', 'play', 'outro', 'results']);
let padsAgain = false;                                 /* (true when this round is a play again with the phones already joined) */
function preparePads(g){
  if (padsRt && padsRt.game === g){ padsAgain = true; return; }             /* (play again: the same phones, the same session) */
  padsAgain = false;
  stopPads();
  /* the app's hub; in the browser dev build (or for the owner) the Node hub, with ?padhub=<port>:<key> */
  const config = padHub({ search: location.search, allowDev: DEV || account.isOwner });
  padsRt = createPads({ game: g, people: () => peopleFrom(family()), config });
  padsRt.pause.on(onPadPause);
  padsRt.connect();
  window.__pads = padsRt;                              /* (a handle for tests) */
}
function stopPads(){
  if (roundPads){ roundPads.dispose(); roundPads = null; }
  if (padsRt){ padsRt.stop(); padsRt = null; window.__pads = null; }
  dropWait();
}
function dropWait(){ if (padWait){ padWait.remove(); padWait = null; } }
/* a needed phone dropped (or came back, or has been gone 120 s): the pill, and the round waits */
function onPadPause(){
  if (mode !== 'play' || !padsRt) return;
  if (padsRt.pause.waiting){ if (padWait) padWait.refresh(); else padWait = padWaitPill({ rt: padsRt, onEnd: () => { dropWait(); endRound(); } }); }
  else dropWait();
}
/* Each frame of a game: the tracking keeps each child on their player, and
   someone coming back gets their name for a moment. */
function crewTick(dt){
  crew.step(dt, pose.players.map((p, i) => shown(i) && !unseen(i)));
  if (!crew.lined && crew.profiles.length === 1){
    const i = pose.players.findIndex(p => p.present);
    if (i >= 0){ crew.set(i, crew.profiles[0].id); crew.lined = true; }
  }
  /* A family of several, no line-up (Phase 1, 0073): one person on camera is the child who picked "Who's playing?", so their stand says their name. With two or more on camera it cannot tell who is who
     (it never looks at the picture), so the others stay "Player N" until the line-up is back. */
  else if (!crew.lined && !MAKING && !pose.door && crew.profiles.length > 1 && account.current && crew.playerOf(account.current.id) == null){
    const here = pose.players.map((p, i) => p.present ? i : -1).filter(i => i >= 0);
    if (here.length === 1 && crew.of(here[0]) == null) crew.set(here[0], account.current.id);
  }
  for (const { i } of crew.popped()){ const p = crew.profileOf(i); if (p && MAKING) namePop(p); }
}

let introLeft = 0, introN = 0, veilIntro = false;   /* (the old 3-2-1 over the game: nothing starts it any more, 0091) */
/* The move card: a game says which move to show (inst.card(), or null for none) and the shell draws it, the same way
   for every game: it slides in when the move changes and out when there is none. */
const moveCard = cardTucker();
let helper = null;      /* (0298) in a game with no move cards: a small Cubo for whoever is stuck, or meets a new move */
function drawMoveCard(c, W, H, dt){
  if (inst?.needs){ if (!hud.quiet){ helper.step(dt, pose.players, players, (i) => inst.needs(i)); helper.draw(c, W, H, pose.players, (i) => crew.lookOf(i)); } return; }
  const want = inst && inst.card ? inst.card() : null, card = opening ? opening.card(want) : want;      /* (not the move the window just showed, 0233) */
  const k = moveCard.step(hud.quiet ? null : card, !paused && introLeft <= 0 ? dt : 0);
  if (k) figureCard(c, W, H, k.pose, k.age, { age: k.age, left: k.left });
}
/* How smoothly a round ran: every frame's time, kept for the owner's Settings line (the real games and the experiments, side by side). */
const frameMs = [];
let lastReport = '';
function makeReport(){
  return buildReport({ build: typeof __BUILD__ === 'string' ? __BUILD__ : 'dev', game: game ? `${game.name} [${game.id}]` : '', mode: inst && inst.stage ? inst.stage.mode : '', frames: frameMs,
    gpu: gpuName(), screen: `${W}x${H} css px, pixel ratio ${dpr.toFixed(2)}, canvas ${stage.width}x${stage.height}, display ${Math.round(1000 / vsync)} Hz, a game draws every ${drawEvery() === 1 ? 'vsync' : drawEvery() + ' vsyncs'}`,
    round: game ? `${Math.round(played)} s of a ${game.endless ? 'no-limit' : game.secs + ' s'} round` : '', pose: { fps: pose.fps, inferMs: pose.inferMs, people: pose.personCount, worker: !!pose.worker }, stagePerf: inst && inst.stage && inst.stage.perfLine ? inst.stage.perfLine() : '' });
}
function startRound(){
  frameMs.length = 0;
  joined = new Set();
  if (pose.recorder) pose.recorder.clear();      /* (a recording is one round: saved at its end, or dropped here) */
  stillUp = false; idle.reset();
  hud.quiet = false;
  introLeft = 0; introN = 0;      /* (the old 3-2-1 is gone: the start is How to play and Ready, Set, GO!, 0091) */ moveCard.reset(); moments.reset(); hud.resetPieces(); hud.introText = null; hud.spoken = false;
  joinLocked = false; opening = null; join = null;
  const keep = keepSeats || fromPicker; keepSeats = false;
  if (!keep) inRound = null;
  pose.admit = inRound && joins() ? new Set(inRound) : null;
  giftRun = null; giftPop = null;
  crew.thawColours();                                  /* (How to play shows who is here now; the colours are frozen at GO, 0092) */
  if (roundPads){ roundPads.dispose(); roundPads = null; }
  const newRound = () => (inst = game.create(players, roundPads ? { pads: roundPads } : game.opensGames ? { games: gamesForBoard(game) } : undefined));
  if (usesPads(game) && padsRt) roundPads = padsRt.forRound();
  newRound();
  /* A game where squatting is a move keeps players who crouch or sit. */
  pose.keepSitters = !!game.keepSitters;
  pose.look(players);
  /* (0230) a fresh round starts in the window on the game: the page has it up (launch.begin, from the tile), and the shell takes it over here. Coming from a screen that is not it (the line-up,
     the phones' join card), it comes up over a copy of that screen first. */
  /* (after the song picker the game is loaded and its world is on screen: no window again, Ready, Set, GO! goes over the game's own world, blurred, as Play again's; owner 2026-12-17: "The loading screen feels out of place for this particular game") */
  const viaPicker = fromPicker; fromPicker = false;
  if (!launch.el && !viaPicker && !playAgain) launch.begin({ g: game, under: launch.snapshot(), sting: false });
  const art = viaPicker || playAgain ? null : launch.takeCover();
  /* An endless game has no clock: it runs until it says it's over. */
  roundLeft = game.endless ? Infinity : game.secs;
  /* Short rounds (Settings > Testing, the owner's quick playtest): a timed game's clock starts at 20 s; a game with no clock is ended after 20 s of play */
  shortPlan = account.isOwner ? shortRound(game) : null;
  if (shortPlan && shortPlan.secs) roundLeft = shortPlan.secs;
  played = 0;
  /* the last ten seconds, "Finished!" and the hold before the end (0087); a game that hides its clock, or has none, ends as before */
  fadeResults = false; roundEnd = makeRoundEnd();
  /* The standard start (0091): How to play (the first round of a game), then Ready, Set, GO!. The game is NOT stepped until GO: its clock, its song and its music start there, and nobody can
     score before. A game with its own countdown (Rocket Race, 0085: ownStart) has that for its GO. */
  const hw = howOf(inst);
  start = new StartRun({ how: !playAgain && !viaPicker, own: !!game.ownStart, sound: StartRun.soundOf(sfx), blurred: playAgain, lines: linesOf(hw), wait: !keep && joins() });
  if (start.waited){
    if (!crew.lined) crew.clear();                     /* (the first hand up is not the child who stood there last round) */
    join = new JoinIn({ pose, need: game.minPlayers, room: game.maxPlayers, lookOf: (i) => crew.ownLook(i), onJoin: () => sfx.gold?.() });
  }
  start.hw = hw;
  /* the game plays itself in the window first (not one with phones, nor one nobody has taught the pretend players), and then a fresh round takes its place, before the window grows */
  const demo = art && !roundPads && previewOf ? previewOf(game, inst) : null;
  if (art) previewed = !!demo;
  show = art ? new WindowShow({ start, art, preview: demo, fresh: () => (demo ? newRound() : inst) }) : null;
  if (start.how) for (const l of linesOf(hw)){ const v = howtoVoice(l.text); if (v) songPlayer.prepareShot(v.id); }     /* (0196: Cubo's lines, opened now so they play on time) */
  go('play', null);
  showPlayers();                                       /* (Ready, Set stands over the game's own players, as play will; only the hand orbs wait for GO: fxState.noHands in tick) */
  launch.reveal();                                     /* (Play again: the end of the last round fades away over it) */
  if (start.went) beginPlay();                         /* (a game with its own countdown and no How to play goes at once) */
}
/* GO (0091): the game's clock starts (the shell steps it from now), its music and its song begin, and the doors close: a child who comes in later waits for the next round. */
function beginPlay(){
  if (pose.admit) joined = new Set(pose.admit); else pose.players.forEach((p, i) => { if (p.present) joined.add(i); });
  inRound = joined.size ? new Set(joined) : null;
  crew.freezeColours();                                /* (each child keeps one colour for the round, everywhere: the pill, the avatar, the orbs, the pop-ups, the stand: 0092) */
  joinLocked = true;
  if (joined.size) pose.admit = new Set([...joined]);       /* (with nobody there at GO the door stays open: a round with no players at all would be no round) */
  /* what How to play showed is not shown again over the opening of play (the game's own first words would arrive big in the middle: they have arrived) */
  opening = new Opening(start ? start.hw : null, previewed); helper = new Helper(howOf(inst).move);
  if (start && start.hw && start.hw.text){ hud.introText = start.hw.text; hud.introDone = true; hud.spoken = true; }
  if (shortPlan) toast(`Short round: ${shortPlan.secs || shortPlan.cutAt} seconds (Settings > Testing)`, { ms: 2500 });
  music.start(game.music);
  /* (a game that sets its own music level from the start) */
  music.intensity(inst.mood != null ? inst.mood : game.loud ? 0.85 : 0.15);
  /* a game with its own song (0080): it starts with the round's first moment, and the clock below keeps it in step */
  songPlayer.start(game.id, game.theme);
  /* this week's present (0106): at most one a round. A featured game's own present comes first; the "any game" present only in a round of a game with none of its own (gift-rules.js). Not in a story,
     nor a game being tried out from Create or waiting for the owner's OK. */
  const gift = FLAGS.GIFTS && !game.passive && !game.trial && !game.back ? presentFor(game.id) : null;
  giftRun = gift ? new GiftRun({ gift, onShow: () => { sfx.giftIn && sfx.giftIn(); }, onPop: (info) => { giftPop = { item: info.item, seat: info.seat, n: info.n }; unlock(info.item, game.id); sfx.giftPop && sfx.giftPop(); } }) : null;
}
/* what the window on the game says: the game's name, how many play, and what to do now (0197: each step in turn) */
const startEnv = () => ({ name: game.name, calm: calmerMotion(), join, step: lineAt(start.t, start.hw) });

/* A game can end on a moment of its own before the scores - Pop Party's
   bouquets - and the shell runs it until it says it's done. */
let roundEnd = null, fadeResults = false;
/* The clock hit 0 in a game that shows its clock (0087): the song stops, the fanfare sounds, the game bursts what is left (inst.finish) and the
   screen holds on "Finished!" (inst.holdStep keeps its effects moving, nothing scores) before endRound below. */
function makeRoundEnd(){
  let spec = null; try { spec = inst.hud(); } catch {}
  /* (a Course game, 0103, hides its clock and ends at the finish line, but still has "Finished!" and the hold: game.finishLine, no last-ten-seconds ticks) */
  if (game.endless || spec && spec.hideClock && !game.finishLine) return null;
  return new RoundEnd({
    tick: (n) => sfx.lastTick?.(n),
    finished: () => { songPlayer.stop(); music.intensity(0.25); sfx.finished?.(); try { inst.finish?.(W, H); } catch {} },
    hold: (dt) => { try { inst.holdStep?.(dt, W, H); } catch {} },
    end: () => { fadeResults = true; endRound(); },
  }, { ticks: game.lastTicks !== false && !game.finishLine });
}
function endRound(){
  if (roundPads){ roundPads.dispose(); roundPads = null; }
  if (padsRt) padsRt.end();
  songPlayer.stop();
  if (inst.outro){ music.intensity(0.25); go('outro', null); return; }
  showResults();
}

/* A round's over (or left): a game being tried from Create hears how it
   went - how long, and anything that went wrong. */
function roundDone(){
  if (!game || !game.onDone || !inst) return;
  const f = game.onDone;
  try { f({ secs: Math.round(played), failed: inst.failed || null }); } catch {}
}

/* A game that opens games (Cubo's Board Game, decision 0171): its round ends with inst.next = { id } at each game time. That game is played as a normal round
   (How to play, Ready Set GO, its 90 seconds, its results); its results go back to the board (game.gameDone), and the results stage's way out is "Back to the board",
   which comes back to it the Play-again way (no How to play). The board keeps its own state meanwhile. */
function gamesForBoard(board){
  return GAMES.filter(g => g && g.id !== board.id && !g.opensGames && !g.passive && !usesPads(g) && !g.endless).map(g => ({ id: g.id, name: g.name, accent: g.accent }));
}
function openFromBoard(board, id){
  const g = byId(id); if (!g) return false;
  const child = { ...g, back: () => { try { board.comeBack?.(); } catch {} againNext = true; toGame(board); }, backLabel: 'Back to the board', fromBoard: board };
  launch.begin({ g: child, under: launch.snapshot(), sting: false });
  go('starting', () => null);                          /* (the board's round is over: nothing steps or ends it again while the game opens) */
  toGame(child);
  return true;
}

function showResults(){
  if (game && game.opensGames && inst && inst.next && inst.next.id){ const id = inst.next.id; inst.next = null; roundDone(); if (openFromBoard(game, id)) return; }
  roundDone();
  stayed = !!inRound;
  if (giftRun){ giftRun.cancel(); giftRun = null; }      /* (a present still floating is not opened: it may come in another round) */
  if (giftPop){ pendingUnwrap = giftPop; giftPop = null; resultsT = 0; }
  askLevel = account.canMake && !game.passive && !game.trial;
  music.intensity(0.2);
  hud.quiet = true;
  /* one friendly line: what everyone got together */
  /* (a game with ONE team number - Sky Painter's pictures - says it itself with teamTotal(), and its tally rows say `quiet: true`: no per-player number is shown) */
  const total = (() => { try { return typeof inst.teamTotal === 'function' ? Number(inst.teamTotal()) || 0 : inst.tally().reduce((a, r) => a + (Number(r.value) || 0), 0); } catch { return 0; } })();
  /* Bests are kept for every game, by how many played; a game with a `bestId` keeps its own under that name and shows it on the results stage: the number on the stand, so a team's is the team's (0272, 0278) */
  const bestId = game.bestId || game.id, n = Math.max(1, joined.size), before = scores.best(bestId, n);
  const isBest = !game.passive && scores.record(bestId, n, game.bestId && inst.teamTotal ? total : inst.value()) && before > 0;
  const own = inst.summary ? inst.summary(n, (i) => crew.nameOf(i) || `Player ${i + 1}`) : null;      /* (a game can say it its own way) */
  let summary = own ? { line: own, best: isBest } : total > 0 ? { line: `${n > 1 ? 'Together you got' : 'You got'} ${countText(total, inst.unit || game.unit)}`, best: isBest } : null;
  lastReport = makeReport();
  /* how smoothly it ran is the owner's, kept quietly for Settings > Testing > Last round (it was a line on the results screen; the family's screen has no numbers on it) */
  /* the owner's full rounds with two or more players are saved by themselves (points only; the owner, 2026-12-20), for docs/playtest/family-sessions.md */
  if (account.isOwner && joined.size >= 2 && pose.recorder && pose.recorder.count && autoRecordOn()) saveRound(pose.recorder);
  if (account.isOwner && !game.passive) rememberRound({ game: game.name, ms: frameMs, mode: inst.stage ? (inst.stage.mode === 'gl' ? '3D stage' : 'stage, painted on the canvas') : '', extra: inst.stage && inst.stage.perfLine ? inst.stage.perfLine() : '' });
  /* told to the family's server, for the management page's numbers (not a game being tried out - from Create, or waiting for the owner's OK) */
  /* this week's Family challenge (services/family-challenge.js) counts it too: everyone's total in the challenge's game, or the round itself */
  if (!game.back && !game.trial && !game.passive && !game.made && !game.fromBoard && countRound({ gameId: game.id, total })?.done) level.boost();
  if (!game.back && !game.trial && !game.passive && !game.made) week.played({ gameId: game.id, value: inst.value(), secs: Math.round(played), players: Math.max(1, joined.size) });
  /* (a game being tried goes back where it came from: Create) */
  /* each child's face, name and count (in seat order; the counts only when the game's tally lines up with who played) */
  const seats = [...joined].filter(i => i < players).sort((x, y) => x - y);
  let rows = []; try { rows = inst.tally(); } catch {}
  /* a child's row is the game's own "Player N" row; a game that labels them its own way (the hidden ones) still matches by place when it gives one row for each child. A child who joined at GO,
     scored nothing and walked off has no row at all in most games: they stood in the round with 0, so their stand counts 0 (the others' numbers are not lost for it). */
  const rowOf = (i, k) => rows.find(r => r.label === `Player ${i + 1}`) || (rows.length === seats.length ? rows[k] : null);
  const counted = rows.some(r => !r.quiet && !r.health);
  const kids = seats.map((i, k) => { const r = rowOf(i, k);
    return { i, name: crew.nameOf(i) || `Player ${i + 1}`, look: crew.lookOf(i), color: crew.colorOf(i, PLAYER_COLORS[i]), value: r ? (!r.quiet && !r.health ? Number(r.value) || 0 : null) : counted ? 0 : null,
      health: r && r.health ? r.health : null }; });
  if (game.fromBoard){ try { game.fromBoard.gameDone?.({ kids: kids.map(k => ({ seat: k.i, value: k.value })), winner: inst.winner ? inst.winner() : null }); } catch {} }
  const back = exitGame, backLabel = game.back ? game.backLabel || 'Back to Create' : 'Home';
  /* the results stage (0088) for every game that tallies: who stands, and which ending (winner, tie, team, a child alone), is planFrom's; a story, or a round
     nobody played, keeps the plain card */
  let winner = null; try { winner = inst.winner ? inst.winner() : null; } catch {}
  const plan = planFrom({ kids: kids.map(k => ({ seat: k.i, name: k.name, look: k.look, color: k.color, value: k.value })), total, passive: !!game.passive,
    team: typeof inst.teamTotal === 'function', story: (() => { try { return inst.ending?.() === 'story'; } catch { return false; } })(), winner, format: game.resultFormat || null });
  if (plan){
    fadeResults = false;
    /* a game can give the stage its own big words (Dodge with nobody out: "Everybody made it!"): they take the place of "We did it!", and are not said a second time small */
    let head = null; try { head = inst.headline ? inst.headline(n, (i) => crew.nameOf(i) || `Player ${i + 1}`, isBest) : null; } catch {}
    if (head) plan.words = head;
    if (game.bestId) plan.best = { value: scores.best(bestId, n), isNew: isBest };
    /* (0195) what the number counts ("points", "apples") */
    if (!plan.format) plan.unitOf = (v) => countText(v, inst.unit || game.unit).replace(/^\d+ ?/, '');     /* (the game's own unit, which is what its numbers count; a round can count something else, as Crumb Clash does for a child alone) */
    go('results', () => {
      hidePlayers();
      return resultsStage(game, plan, { onAgain: () => { againNext = true; toGame(game); }, onMenu: back, back: backLabel, change: game.made && !game.made.shared && account.canMake ? () => toCreate({ edit: game.made.id }) : null,
        poseOf: (seat) => { const p = pose.players[seat]; return p && p.present ? (p.clm || p.lm || null) : null; },
        backdrop: { draw: (cc, W2, H2) => inst.draw(cc, W2, H2), step: (dt) => { if (inst.holdStep) inst.holdStep(dt, W, H); }, sway: inst.holdStep ? 0.3 : 1 } });
    });
  } else {
    go('results', () => results(game, () => { againNext = true; toGame(game); }, back, backLabel, summary, { total, kids: game.passive ? [] : kids,
      /* a game the family made: its results have a third button, Change it (the builder again, on this game's picks, saving into the same slot) */
      change: game.made && !game.made.shared && account.canMake ? () => toCreate({ edit: game.made.id }) : null, heart: lovable(game) }));
    /* a timed round's results fade in over the end of the round, not cut (0087; the game is still drawn under the results page) */
    if (fadeResults && !NOFX){
      fadeResults = false;
      const ui = document.getElementById('ui');
      try { if (ui && ui.animate) ui.animate([{ opacity: 0 }, { opacity: 1 }], { duration: RESULTS_FADE * 1000, easing: 'ease-out' }); } catch {}
    }
  }
}

/* may this game be hearted on its results (toolbox/hearts.js)? A game on Home: not a try of a sent game, a creator's test, or one played from Create or the board */
const lovable = (game) => !!game && !!game.id && !game.trial && !game.back && !game.fromBoard;

/* ---------- pause by gesture ----------
   Both wrists above the head. It has to be a pose nobody strikes by accident
   mid-game, which is why it is held rather than instant. */
function handsAboveHead(p){
  if (!p.present || !p.lm) return false;
  const head = p.lm[0].y;
  return p.lm[15].y < head - 0.04 && p.lm[16].y < head - 0.04;
}

function checkPause(dt){
  /* Pausing is the remote's Back (or everyone stepping away). Holding both
     hands up pauses only a game that asks for it (pauseHold, in seconds) -
     in most, reaching up is part of play - and a game can say it means
     something else right now (copying a giraffe, say). */
  if (mode !== 'play' || paused || (start && !start.went) || !game.pauseHold || (inst && inst.pausable && !inst.pausable())) { handsUp = 0; return; }
  const any = pose.players.slice(0, players).some(handsAboveHead);
  handsUp = any ? handsUp + dt : 0;
  if (handsUp >= game.pauseHold){ handsUp = 0; openPause(); }
}
let pauseVeil = 0;      /* how blurred the game is under the pause card and "Still there?": 0 to 1, eased over the overlay's length */
function openPause(){
  if (paused) return;
  paused = pauseOverlay(game, game.endless || game.finishLine ? null : roundLeft,      /* (no "time left" on the pause card for a game the finish line ends, 0103) */
    () => { fadeOutLayer(paused); paused = null; cursor.reset(); },
    () => { fadeOutLayer(paused); paused = null; roundDone(); exitGame(); },
    game.back ? game.backLabel || 'Back to Create' : 'Home');
  /* who's who, to put right a mix-up */
  if (MAKING && crew.profiles.length >= 2) paused.querySelector('.pwho').appendChild(whoRow(crew.profiles));
  sfx.whoosh();
}

/* The Esc menu (the owner, 2026-12-15, then 2026-12-16: "when I press esc, it should show 'home' 'settings' and 'quit'"): Back on Home (Escape,
   Backspace, a remote's Back, a controller's B) shows Home, Settings and Quit. Home is lit first and only closes the card, so a child can't
   quit by accident; Back again closes it too. Quit is there only in the Windows app (in a browser there is no window to close).
   Only on Home itself, with nothing else open over it: Back first closes whatever is open (the profile sheet, Cubo's closet, Home's own
   menu), and a second Back then asks. In a game, Back pauses it; the pause card is only Keep playing and Home (openPause, 0293): Settings and Quit are at the bottom of Home's side menu.
   (?quit=1 stands in for the Windows app in a browser, for testing: Quit there just closes the card.) */
const QUIT_TEST = /[?&]quit=1\b/.test(location.search);
function closeQuit(){ if (!quitUp) return; sfx.back(); fadeOutLayer(quitUp); quitUp = null; cursor.reset(); }
/* Quit: the Windows app's window closes (onQuit null: no Quit button) */
function quitAction(after){
  if (!appWindow() && !QUIT_TEST) return null;
  return () => {
    sfx.select?.();
    const w = appWindow();
    if (w) Promise.resolve().then(() => w.close()).catch(() => after());
    else after();
  };
}
function openQuit(){
  sfx.whoosh();
  quitUp = quitOverlay(closeQuit, quitAction(closeQuit), () => {
    if (!quitUp) return;
    sfx.select?.(); fadeOutLayer(quitUp); quitUp = null;
    openSettings(toCalibration);
  });
  document.body.classList.add('remote'); remote.lastKey++;
  remote.mark(quitUp.__stay);
}
/* (true when Back on Home has something of Home's own to close first: a layer over it, one still fading away, or Home's own menu) */
const homeBusy = () => !!document.querySelector('#ui > .screen.dim, #ui > .screen.out') || !!(scene && scene.back && scene.back());

/* The remote's Back: in a game, pause it (Back again carries on); from
   the scores or the camera check, home; on Home, "Quit Orlis?". */
remote.install(() => {
  if (quitUp){ closeQuit(); return; }
  if (unwrapUp){ unwrapUp.skip(); return; }        /* (Back skips the unwrap, it does not leave the results) */
  if (mode === 'play' && !lost){ if (paused){ fadeOutLayer(paused); paused = null; cursor.reset(); } else openPause(); }
  else if (mode === 'results' && scene && scene.skip && scene.skip()) return;       /* (a grown-up skips the count-up and the reveal: straight to the end, 0088; Back again goes Home) */
  else if (mode === 'results') toHomeFromGame();
  else if (mode === 'all') toMenuFromAll();
  else if (mode === 'calibrate' || mode === 'join' || mode === 'framing' || mode === 'store' || mode === 'placetwo') toMenu();
  else if (mode === 'menu' && !homeBusy()) openQuit();
});
/* A game controller (0101) presses the keys the remote does. Start pauses a game (and carries on from the pause card): the remote's Back, in a game only.
   While a round is being played (no pause card or still-there card up) the camera plays and only Start and B count: the sticks and the other buttons do nothing. */
addEventListener('keydown', (e) => { if (e.key === 'GamepadStart' && mode === 'play' && !lost) remote.back && remote.back(); });
installGamepad({ allow: () => !(mode === 'play' && !paused && !lost) || !!(join && !join.done) });
/* OK on the loading screen: start now, with whoever has joined (0285) */
addEventListener('keydown', (e) => { if (join && !paused && !e.repeat && ['Enter', 'NumpadEnter', 'Select', 'Accept'].includes(e.key) && !typing(e)) join.start(); });
/* OK skips the results stage too, while Play again and Home are not there yet (once they are, the remote presses the one it is on) */
addEventListener('keydown', (e) => {
  if (mode === 'results' && !unwrapUp && scene && scene.skip && ['Enter', 'NumpadEnter', ' ', 'Select', 'Accept'].includes(e.key) && !typing(e)) scene.skip();
});

/* Nobody stops the game by stepping out of view (owner, 2026-12-01): the round keeps playing, and the face of anyone the camera can't
   see goes grey in the corner (the HUD does that from present). Even an empty room doesn't stop it. Only, when nobody has been seen for
   a long while, the camera is started over once, in case it's what's wrong. ("Still there?" below is for the games that never end.) */
function checkLost(dt){
  if (mode !== 'play' || game.passive){ empty = 0; stillUp = false; idle.reset(); if (lost){ lost.remove(); lost = null; } return; }
  if (!joinLocked || !pose.admit) pose.players.forEach((p, i) => { if (p.present) joined.add(i); });      /* (children who walk in after GO wait for the next round, 0091; but a room that was empty at GO has its door open in the tracker, and so here) */
  const anyone = pose.mouse.active || pose.players.some(p => p.present) || !!pose.door && pose.seenCount > 0;
  if (anyone){ empty = 0; healed = false; } else empty += dt;
  checkStill(dt);
  if (!healed && empty > EMPTY_HEAL){ healed = true; pose.heal(); }
}
/* "Still there?": a game that never ends on its own (it says idleAfter, in seconds) waits behind a calm card once nobody has been in view
   and moving for that long. Nothing is lost - the game just stops stepping - and the card goes when someone moves or steps back in.
   Not during a cutscene (the game says so with cutscene()), a countdown, the pause card or a waiting phone. */
function checkStill(dt){
  if (!game.idleAfter || paused || padWait || (start && !start.went) || introLeft > 0 || (inst && inst.cutscene && inst.cutscene())){ if (!stillUp) idle.reset(); return; }
  idle.after = game.idleAfter;
  const moved = idle.step(dt, pose.players, players, pose.mouse);
  if (stillUp){ if (moved){ closeStill(); } return; }
  if (!idle.idle) return;
  openStill();
}
function openStill(){
  if (lost){ lost.remove(); lost = null; }
  stillUp = true;
  lost = stillOverlay(game, closeStill, () => { closeStill(); roundDone(); exitGame(); }, game.back ? game.backLabel || 'Back to Create' : 'Home');
  sfx.whoosh();
}
function closeStill(){ if (lost){ fadeOutLayer(lost); lost = null; } stillUp = false; idle.reset(); cursor.reset(); }
const EMPTY_HEAL = 20;
let healed = false;

/* ---------- HUD ---------- */
/* The card before a round: the game, what to do, then 3, 2, 1. */
function drawIntro(){
  const how = blurbOf(game);
  c.save();
  c.fillStyle = 'rgba(13,11,26,.28)'; c.fillRect(0, 0, W, H);
  const cw = Math.min(W * 0.62, H * 1.3), ch = H * 0.4, x = W / 2, y = H * 0.46;
  c.shadowColor = 'rgba(20,24,50,.3)'; c.shadowBlur = H * 0.04; c.shadowOffsetY = H * 0.01;
  c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.roundRect(x - cw / 2, y - ch / 2, cw, ch, H * 0.05); c.fill();
  c.shadowColor = 'transparent';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = '#16161d'; c.font = `800 ${Math.round(H * 0.06)}px "Segoe UI Variable Display","Segoe UI",-apple-system,Inter,system-ui,sans-serif`;
  c.fillText(game.name, x, y - ch * 0.3);
  let size = Math.round(H * 0.034); c.font = `600 ${size}px "Segoe UI Variable Display","Segoe UI",-apple-system,Inter,system-ui,sans-serif`;
  while (size > 14 && c.measureText(how).width > cw * 0.9){ size -= 2; c.font = `600 ${size}px "Segoe UI Variable Display","Segoe UI",-apple-system,Inter,system-ui,sans-serif`; }
  c.fillStyle = '#4b4f5e'; c.fillText(how, x, y - ch * 0.08);
  /* 3, 2, 1: the number for the second it's in */
  const n = Math.ceil(introLeft), into = introLeft - Math.floor(introLeft);
  if (introLeft <= 3 && n >= 1){
    const pop = 1 + 0.25 * Math.pow(into, 3);
    c.save(); c.translate(x, y + ch * 0.27); c.scale(pop, pop);
    c.fillStyle = game.accent || '#6d5efc'; c.font = `900 ${Math.round(H * 0.13)}px "Segoe UI Variable Display","Segoe UI",-apple-system,Inter,system-ui,sans-serif`;
    c.fillText(String(n), 0, 0); c.restore();
  }
  c.restore();
}
/* (nothing is said aloud: the computer's voice is never used in Orlis, owner 2026-12-01; hud.speak stays null) */
/* The HUD: the game answers hud() with what it wants in each dock, and drawShellHud (games/hud.js) lays it out on the grid, draws the pieces in the kit's
   look, bounces what changes and dims what has been still for 3 s (UI-STANDARD.md). */
/* Big moments (0092): a game says hud().moment = { text, t, warn }; the shell stamps it in the lettering of Finished! (smaller), with a warning sound just before */
const moments = new MomentRun({ warn: () => sfx.momentWarn?.() });
function drawHUD(dt = 0){
  if (mode !== 'play' || !inst) return;
  if (paused || stillUp) return;                    /* (the pause card and "Still there?" have the screen: no corner faces or clock under them, 0102) */
  if (introLeft > 0 && !paused && !lost){ if (!veilIntro) drawIntro(); return; }
  if (start && !start.went) return;                  /* (before GO the start screen is all there is, 0091) */
  let spec = quietHud(inst.hud(), game.says); const ids = [...joined].filter(i => i < players).sort();
  if (opening) spec = opening.words(spec);           /* (the words How to play showed are not shown again over the opening of play) */
  if (roundEnd && roundEnd.holding) spec = { ...spec, hideClock: true };   /* ("Finished!" has the screen: no "0" clock beside it, the playtest 2026-12-16) */
  c.save(); if (start) c.globalAlpha = start.hudAlpha;            /* (the clock and the faces come in as the blur clears) */
  drawShellHud(c, W, H, spec, { players: ids, colors: PLAYER_COLORS, lookOf: (i) => crew.lookOf(i), present: (i) => shown(i) && !unseen(i),
    clock: { left: roundLeft, total: game && game.secs || 0 }, now: performance.now(), hideWords: moments.showing });
  c.restore();
  if (roundEnd && roundEnd.holding){ moments.reset(); finishedStamp(c, W, H, roundEnd.t); }   /* "Finished!", over everything the game drew (0087), has the screen to itself */
  else { moments.step(paused || padWait ? 0 : dt, spec.moment); moments.draw(c, W, H); }
  c.textAlign = 'start'; c.textBaseline = 'alphabetic';
}

/* A game can paint any sky it likes; the numbers on top of it must still
   read from the sofa: white frosted pills, edged in the player's colour. */

/* ---------- the weekly gifts (0106, 0107) ---------- */
/* the hands in view, as the hand orbs have them (shares of the picture): the present pops on these */
function giftHands(){
  const out = [];
  for (let i = 0; i < players; i++){
    const p = pose.players[i];
    if (!p || !p.present) continue;
    for (const hd of pose.mouse.active ? [p.hands.right] : [p.hands.left, p.hands.right]){
      if (!hd || hd.x < -0.05 || hd.x > 1.05 || hd.y < -0.05 || hd.y > 1.05 || keepOut(hd.x, hd.y)) continue;
      out.push({ x: hd.cx ?? hd.x, y: hd.cy ?? hd.y, seat: i });
    }
  }
  return out;
}
/* each frame of a round: the present floats in at a calm moment, a reach pops it, else it drifts to a hand (drawn on the shell's own layer over the game; the game knows nothing of it) */
function stepGift(dt){
  if (!giftRun) return;
  if (mode !== 'play' || !inst){ giftRun = null; return; }
  const holding = !!(roundEnd && roundEnd.holding), over = !!inst.over || fadeResults;
  const still = !!paused || stillUp || !!padWait || !!lost;
  if (holding || over) giftRun.cancel();         /* ("Finished!" and the results have the screen to themselves) */
  const hands = giftHands();
  const allowed = giftAllowed({ playing: true, paused: still, started: !start || start.went, holding, over, roundLeft, played, endless: !!game.endless, moment: moments.showing, hands: hands.length });
  giftRun.step(dt, { allowed, hands, roundLeft, endless: !!game.endless, paused: still, W, H });
  if (!still) giftRun.draw(oc, W, H);
  if (giftRun.done) giftRun = null;               /* (one a round: it is not made again until the next round) */
}
/* After the results (the stage's way on is ready, or a plain card has been up a moment), a popped present is unwrapped: the burst, then the child's Cubo in the item. The buttons wait for it. */
function startUnwrapWhenReady(dt){
  if (mode === 'results') resultsT += dt; else resultsT = 0;
  if ((!pendingUnwrap && !askLevel) || unwrapUp || mode !== 'results' || !scene) return;
  if (!(scene.stage ? scene.run && scene.run.buttonsOn : resultsT > 1.6)) return;
  const gift = pendingUnwrap, u = gift || { cards: level.present() };
  if (gift) pendingUnwrap = null; else askLevel = false;
  if (!gift && !u.cards) return;
  const slot = gift && slotOf(u.item);
  /* whoever popped it, when it is known; else any child (the one playing, else the family's first) */
  const popper = u.seat >= 0 ? crew.profileOf(u.seat) : null;
  const child = popper || account.current || ((account.state && account.state.profiles) || [])[0] || null;
  const fresh = child ? profileById(child.id) || child : null;
  const worn = normWear(fresh && fresh.wear);
  /* the new item goes on (in its own spot); it stays on them afterwards if that spot was free */
  const look = { ...(u.seat >= 0 && joined.has(u.seat) ? crew.lookOf(u.seat) : normalizeLook(child && child.look)), wear: { ...worn, ...(slot ? { [slot]: u.item } : {}) } };
  if (child && slot && !worn[slot]) saveWear(child.id, { ...worn, [slot]: u.item });
  const held = scene;
  if (held.hold) held.hold(true);
  unwrapUp = showUnwrap({ item: u.item, cards: u.cards, look, wrap: (u.n || 1) - 1, still: calmerMotion(), onDone: () => { unwrapUp = null; if (held.hold) held.hold(false); } });
}

/* ---------- loop ---------- */
let last = 0;
/* Keeping the laptop cool. The body tracking is the heaviest thing here,
   so it only runs where hands do something - not on the home screen or
   while signing in, which are the mouse's and keyboard's. Those screens draw
   30 times a second rather than 60. And with another window in front, almost
   nothing runs: a few frames a second, no tracking, no sound - and a game in
   progress pauses, to carry on when someone's back. */
/* Seconds the owner plays a waiting game before it can be approved (the
   server's TRY_SECS). */
const TRY_SECS = 20;
const CALM = new Set(['boot', 'menu', 'store', 'all', 'create', 'pro', 'who', 'starting']);
const HOME_GAP = 1000 / 30 - 2, AWAY_GAP = 250;
/* Pages whose scene draws nothing but paper under their own DOM page: the canvas is painted once, on entering, then left alone */
const BLANK_PAGES = new Set(['menu', 'store', 'all', 'pro']);
let fpsPick = null;                                          /* (the owner's F key in a game: 30 or 60 for every game, this visit; null: each game's own) */
const drawnFps = () => fpsPick || (game && IN_A_GAME.has(mode) && game.fps) || FPS_DEFAULT;
let lastFrame = 0, wasAway = false;
/* In a game, draw on every vsync of a 60 Hz screen (a TV), and on every other vsync of a faster one (a 120 to 165 Hz laptop
   screen): smooth, and it leaves the graphics chip free for the camera tracker, which otherwise waits behind extra frames. */
let vsync = 1000 / 60, lastRaf = 0, vsyncN = 0;
const drawEvery = () => Math.max(1, Math.floor(1000 / vsync / 60 + 0.1));
/* The crash catcher (the safeguards, 2026-12-13; services/crash.js): a problem in a frame never stops the loop. In a game, the app writes it down and goes
   back to Home with a short note, instead of freezing on the TV; anywhere else it is written down and the next frame carries on. */
const crashes = window.__crashes = crashLog();
const sendCrashes = () => { if (account.needed && account.signedIn) crashes.send(e => account.call('POST', '/api/crashes', { ...e, build: typeof __BUILD__ === 'string' ? __BUILD__ : 'dev' })); };
setTimeout(sendCrashes, 30000);            /* (what couldn't go last time) */
const IN_A_GAME = new Set([...INTO_GAME, 'outro', 'results']);
let crashing = false;
function onCrash(e, where = 'frame'){
  if (crashing) return;                    /* (a problem while going Home from a problem: written down once, and the frame goes on) */
  crashing = true;
  try {
    const g = game && IN_A_GAME.has(mode) ? game : null;
    const entry = crashes.record(e, { game: g ? g.id : null, mode });
    if (entry.count === 1){ console.error(`[orlis] ${g ? g.name : 'The app'} had a problem (${where}, ${mode}):`, e); sendCrashes(); }
    if (g){
      try { toHomeFromGame(); } catch (e2){ try { toMenu(false); } catch (e3){ /* Home itself is broken: the next frame tries again */ } }
      toast(`${g.name} had a problem, so we came back Home.`, { bad: true });
    }
  } finally { crashing = false; }
}
addEventListener('error', (ev) => { if (ev && ev.error) onCrash(ev.error, 'event'); });
addEventListener('unhandledrejection', (ev) => { const g = game && IN_A_GAME.has(mode) ? game : null; crashes.record(ev && ev.reason, { game: g ? g.id : null, mode }); sendCrashes(); });
function tick(now){
  try { frame(now); }
  catch (e){ onCrash(e); requestAnimationFrame(tick); }
}
function frame(now){
  if (lastRaf){ const d = now - lastRaf; if (d > 2 && d < 40) vsync += (d - vsync) * 0.05; }
  lastRaf = now;
  const away = !inFront();
  if (away !== wasAway){
    wasAway = away;
    audio.away(away);
    if (away && mode === 'play' && !lost) openPause();
  }
  /* Home and its pages 30 a second; games, How to play and results 60 (the owner, 2026-12-23), unless a game asks for less (`fps: 30` in its definition).
     The power-on intro (0089) is drawn at every vsync like the launch it is. */
  const gameFps = drawnFps();
  const gap = away ? AWAY_GAP : CALM.has(mode) && mode !== 'boot' ? HOME_GAP : mode === 'boot' ? 0 : drawGap(gameFps);
  FRAME.ms = gap ? Math.max(gap + 2, vsync) : vsync * drawEvery();
  if (gap && now - lastFrame < gap){ requestAnimationFrame(tick); return; }
  if (!gap && (++vsyncN % drawEvery())){ requestAnimationFrame(tick); return; }
  lastFrame = now;
  const rawMs = last ? now - last : 16;
  const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
  last = now;

  pose.paused = !!paused; pose.palms = !!(game && game.palms);
  fxState.noHands = !!(game && game.noHands && mode === 'play') || !!(start && !start.went);      /* (a whole-body game draws no hand orbs while it is played: 0110, and no game does before GO; the pause card's own cursor still shows) */
  fxState.hidden = !!paused;      /* (frozen bursts and "+1"s would hang over the pause card) */
  if (!away && (!CALM.has(mode) || BODY_PAGES.has(mode))) pose.update(now, dt);
  /* Brighten the screen in dark rooms (Settings > Testing): the room's brightness from the camera, a veil on the screen eased in and out */
  { const li = pose.lightLook(); screenLight.step(dt, mode, li ? li.mean : null); }
  /* Record tracking (Settings > Testing; points only): kept while a round is playing */
  if (account.isOwner) pose.recordRound(mode === 'play' && !paused && game ? { game: game.id, lineup: players, auto: autoRecordOn() } : null);

  /* Nothing to repaint: a blank page under Home's own page, or the game frozen behind the pause card once it is fully blurred. Painted once (stageKey), then the canvases are left alone
     (still on: the readouts that draw over the stage, and hand orbs on the overlay). */
  const quiet = !showPerf && !showSkeleton && !(account.isOwner && (pose.infoOn() || switchOn('twocam')));
  const want = !quiet ? '' : BLANK_PAGES.has(mode) ? mode : mode === 'play' && inst && !start && pauseVeil >= 1 && (paused || stillUp) ? 'pause' : '';
  const hold = !!want && want === stageKey;
  stageKey = want;
  /* paper, under the menus; dark under a game while it loads */
  if (!hold){
  c.fillStyle = mode === 'play' || mode === 'outro' || mode === 'results' || mode === 'starting' || mode === 'framing' ? '#0d0b1a' : PAPER;
  c.fillRect(0, 0, W, H);
  }

  if (mode === 'join') growTrackedSeats(padsRt, trackedSeats);
  /* the song stops where the game stops: the pause card, "still there?", a phone being waited for */
  if (mode !== 'play'){ if (songPlayer.started) songPlayer.stop(); }                             /* (the round ended, or the player left) */
  else if (inst && !paused && !lost && !padWait) songPlayer.resume(); else songPlayer.pause();
  if (mode === 'play' && inst && !paused && !lost && !padWait){
    crewTick(dt);
    /* the start (0091): its clock runs while the game's does not; GO starts the game's own */
    if (join) stepJoin(dt);
    if (start && !start.done){ if (start.step(dt)) beginPlay(); }
    /* a game with a song picker (0193): the window first; when it has grown into the game's world, before Ready..., the picker comes up over it. After a pick the round starts again with the song, Ready, Set, GO! only */
    if (pickAfterHow && start && start.how && start.t >= start.times.ready - START.winRest / 2){ pickAfterHow = false; toSongs(); }
    if (introLeft > 0){
      introLeft -= dt;
      const n = Math.ceil(Math.max(0, introLeft)); if (n !== introN && n >= 1 && n <= 3){ introN = n; sfx.tick?.(); }
      if (introLeft <= 0){ sfx.select?.(); if (veilIntro){ veilIntro = false; launch.release(); } }
    } else if (start && !start.went){
      /* How to play, Ready, Set: the game is not stepped (its clock `t` stays at 0, nobody can score); what it shows as How to play is kept up to date, and its world may drift a little */
      if (!(show && show.world && start.t < start.times.ready)) start.hw = howOf(inst);      /* (the window keeps its words until they have gone: the fresh round may have others, as Sky Painter's snow and sand) */
      /* (0196) Cubo says each line as it appears (once; 0197: each step's in turn; the app's volume and mute; nothing for a line with no recording) */
      const ls = linesOf(start.hw), vi = start.voiced | 0;
      if (start.how && vi < ls.length && start.t >= lineFrom(ls, vi)){ start.voiced = vi + 1; const v = howtoVoice(ls[vi].text); if (v) songPlayer.shot(v.id); }
      if (show && start.t < start.times.ready) show.step(dt, W, H);
      else try { inst.startStep && inst.startStep(dt, W, H); } catch (e) { /* (a world that cannot drift just stands) */ }
    } else if (roundEnd && roundEnd.holding){
      roundEnd.step(dt, 0);       /* "Finished!": nothing scores now (0087) */
    } else {
    inst.step(dt, W, H);
    if (frameMs.length < 40000 && rawMs < 1000) frameMs.push(rawMs);      /* (for the owner's "Last round" line in Settings) */
    roundLeft -= dt; played += dt;
    moving.step(dt, pose.players, players, pose.mouse);
    if (moving.still < STILL_AFTER && !game.passive && !game.trial) active += dt;
    songPlayer.follow(played - (played >= game.lead ? game.lead : 0));       /* (lead: a game with something to show first, Cubo Kart Polished; its song then starts again) */
    /* the owner trying a game that's waiting for their OK: once they've
       played it long enough, the server's told (Approve comes on) */
    if (game.trial && !game.trialSent && played >= TRY_SECS){
      game.trialSent = true;
      account.call('POST', `/api/submissions/${encodeURIComponent(game.trial)}/tried`, { secs: Math.round(played) }).catch(() => { game.trialSent = false; });
    }
    /* The band builds with the round: quiet fingerpicking through the
       opening, then strumming, and a new layer about every minute after,
       until everything - up a key - for the last ten seconds. An endless
       game builds over `secs` and stays there. */
    const done = played;
    /* A game can set the music's size itself, moment to moment; a dance
       party wants its music up from the first beat. */
    if (inst.mood != null) music.intensity(inst.mood);
    else music.intensity(game.loud ? (roundLeft <= 10 ? 1 : 0.85)
      : roundLeft <= 10 ? 1
      : done < 30 ? 0.15
      : 0.2 + 0.72 * Math.min(1, (done - 30) / Math.max(1, game.secs - 40)));
    /* the end (0087, 0103): the shell's clock decides for a timed game that shows it; a game's own `over` at the round length must not skip "Finished!" (roundEndFrame, round-end.js) */
    if (roundEndFrame(roundEnd, { over: !!inst.over, left: roundLeft, dt, finishLine: !!game.finishLine })) endRound();
    else if (shortPlan && shortPlan.cutAt && played >= shortPlan.cutAt){ shortPlan = null; endRound(); }   /* (Short rounds: a game with no clock ends here) */
    }
  }
  if (mode === 'outro' && inst && inst.outro(dt, W, H)) showResults();
  if (start && start.done) start = show = join = null;
  if (mode === 'results') stayed = stayed && pose.players.every((p, i) => p.present === inRound.has(i));
  pauseVeil = mode === 'play' && (paused || stillUp) ? Math.min(1, pauseVeil + dt / OVERLAY_S) : Math.max(0, pauseVeil - dt / OVERLAY_S);
  const starting = mode === 'play' && inst && start;
  if (hold){ /* (the stage is as it was) */ }
  else if (starting && show && !start.went && show.draw(c, W, H, startEnv())){
    if (launch.el) launch.release(true);               /* (the page's copy goes: this frame has it) */
  }
  else if (starting && start.veil > 0.002){
    /* Play again, and after the song picker: Ready, Set, GO! over the round's own world, blurred under a light wash; on GO only the blur clears (redrawn 10 times a second until then) */
    drawStartWorld(c, W, H, start.veil, { backdrop: startBackdrop(W, H, (cc, w2, h2) => inst.draw(cc, w2, h2), start.went ? 0 : 0.1), light: true });
  }
  else if (mode === 'play' && inst && pauseVeil > 0.002){
    /* under the pause card and "Still there?" the game is blurred and veiled, as behind How to play and the results (0102); the blur eases in and out with the card (0.2 s, transition.js), never in one frame */
    const bg = startBackdrop(W, H, (cc, w2, h2) => inst.draw(cc, w2, h2));
    drawStartWorld(c, W, H, pauseVeil, { backdrop: bg });
  }
  else if ((mode === 'play' || mode === 'outro' || mode === 'results' && !(scene && scene.stage)) && inst) inst.draw(c, W, H);      /* (under the results stage the game is its blurred backdrop: the stage draws it) */
  if (mode === 'play' && inst && !paused && (!start || start.done)) drawMoveCard(c, W, H, dt);      /* (not under the pause card, nor until GO! has lifted: Ready, Set, GO stand alone, 0096; then the card, 0109) */

  /* A scene can navigate during its own tick - the title's wave ends by
     opening the menu - which leaves `scene` null before the draw. Hold the
     reference and check it is still the current one. */
  const live = scene;
  if (live){ live.tick(dt); if (scene === live && !hold) live.draw(c, W, H); }

  if (mode === 'play' && showSkeleton) drawSkeletons(c, W, H, 0.22);

  checkPause(dt);
  checkLost(dt);
  cursor.update(dt, document.getElementById('ui'));
  remote.sync();
  drawHUD(dt);
  if (starting && start && !paused) drawStartOver(c, W, H, start);      /* (Ready, Set, GO!, over the HUD) */
  if (join && !show && !paused) join.draw(c, W, H);
  const ovStill = hold && !cursor.rings.length && !ovDirty;      /* (the overlay is blank and stays so) */
  ovDirty = cursor.rings.length > 0;
  over.hidden = ovStill;      /* (a blank sheet over the whole screen still costs the graphics chip) */
  if (!ovStill) oc.clearRect(0, 0, W, H);
  stepGift(dt);
  startUnwrapWhenReady(dt);
  /* (the hands' orbs wait on the results stage until Play again and Home are there to be chosen: before that there is nothing to point at, 0088) */
  const stageWaits = mode === 'results' && scene && scene.stage && !scene.run.buttonsOn;
  if (!ovStill && ((mode !== 'play' && mode !== 'outro') || paused || lost || padWait) && !stageWaits && !unwrapUp) cursor.draw(oc, W, H);      /* (no hand orbs over the unwrap) */
  drawPerf(dt);
  drawTrackInfo();
  drawTwoCamCalib();

  requestAnimationFrame(tick);
}

/* ?perf in the address shows the frame-rate readout from the start, for a
   phone or tablet with no P key to press. */
let showSkeleton = false, showPerf = new URLSearchParams(location.search).has('perf');
let rFps = 0, rN = 0, rAcc = 0;

/* A readout rather than a guess. Pose runs only when the camera hands over a
   new frame, and the games run on their own clock and interpolate between, so
   the two numbers are independent - a low pose rate shows up as a laggy
   cursor long before the picture stutters. */
function drawPerf(dt){
  rAcc += dt; rN++;
  if (rAcc > 0.5){ rFps = rN / rAcc; rN = 0; rAcc = 0; }
  if (!showPerf) return;
  const pad = Math.max(12, H * 0.025), lh = Math.max(16, H * 0.028);
  const rows = [
    'render   ' + rFps.toFixed(0) + ' fps',
    'pose     ' + pose.fps.toFixed(0) + ' fps',
    'inference ' + pose.inferMs.toFixed(1) + ' ms',
    'players  ' + pose.personCount + ' of ' + pose.seenCount + ' seen'
  ];
  c.save();
  c.font = `700 ${Math.round(lh * 0.72)}px ui-monospace, monospace`;
  const w = Math.max(...rows.map(r => c.measureText(r).width)) + pad;
  c.fillStyle = 'rgba(9,7,20,.82)';
  c.fillRect(pad / 2, H - pad / 2 - lh * rows.length - pad / 2, w + pad / 2, lh * rows.length + pad / 2);
  c.textBaseline = 'top';
  rows.forEach((r, i) => {
    const slow = (i === 0 && rFps < 1000 / FRAME.ms * 0.66) || (i === 1 && pose.fps < 12);
    c.fillStyle = slow ? '#ff8a3d' : '#9bffd0';
    c.fillText(r, pad, H - pad / 2 - lh * (rows.length - i) - pad / 4);
  });
  c.restore();
}
/* Settings > Testing > Show tracking details (owner): a small box in the top-right corner, a line per player in the game - slot, body
   size (share of the picture's height), Z when the closer look has been at them lately (Z+ if it found them), and how well their clothes
   match what was learned (1.00 is the same) - for trying the camera at home (docs/tracking-trial.md). Nothing is drawn when it is off. */
function drawTrackInfo(){
  if (!account.isOwner || !pose.infoOn()) return;
  let info; try { info = pose.trackInfo(); } catch (e){ return; }
  const pad = Math.max(8, H * 0.015), lh = Math.max(13, H * 0.022);
  const rows = ['zoom ' + info.zoom + (info.cropMs ? ' ' + info.cropMs.toFixed(0) + 'ms' : ''), 'clothes ' + (info.clothes ? 'on' : 'off') + ', apart ' + (info.apart ? 'on' : 'off') + ', steady ' + (info.steady ? 'on' : 'off') + (info.calm ? ', calm on' : '')];
  if (info.bands !== 'off' || info.hands !== 'off') rows.push('bands ' + info.bands + (info.bandMs ? ' ' + info.bandMs.toFixed(1) + 'ms' : '') + ', hands ' + info.hands + (info.handMs ? ' ' + info.handMs.toFixed(1) + 'ms' : ''));
  /* each player: body size, Z / Z+ (closer look), clothes match, shape match (S 0.97), HOLD while overlapping someone */
  for (const r of info.rows) rows.push(`P${r.slot} body ${r.body == null ? '-' : Math.round(r.body * 100) + '%'} ${r.zoom ? (r.found ? 'Z+' : 'Z ') : '  '} ${r.match == null ? ' - ' : r.match.toFixed(2)} S ${r.shape == null ? ' - ' : r.shape.toFixed(2)}${r.holding ? ' HOLD' : ''}`);
  /* wristbands: band ✓ (seen on this body now) / ✗ (known, not seen) / none (no band); exact hands: the grip and how sure, per hand */
  for (const r of info.rows){
    const bits = [];
    if (r.band) bits.push('band ' + (r.band === 'yes' ? '\u2713' : r.band === 'no' ? '\u2717' : r.band === 'none' ? 'none' : '...'));
    if (r.hands) bits.push('hand: ' + r.hands.map(h => (h && h.grip ? h.grip + ' ' + h.conf.toFixed(2) : '-')).join(' / '));
    if (r.calm) bits.push(`calm: noise ${r.calm.noise.toFixed(1)} mH, ${r.calm.held ? 'held' : 'moving'}`);     /* (mH: thousandths of the picture's height) */
    if (bits.length) rows.push(`P${r.slot} ${bits.join('  ')}`);
  }
  /* Camera placement tips: where the camera seems to be, and what is cut off (the camera check steps it; between checks it is stepped here) */
  if (switchOn('placement')){ try { placement.stepClock(pose.players.slice(0, pose.cap), performance.now()); const pl = placement.line(); if (pl) rows.push(pl); } catch (e){ /* (no line) */ } }
  /* Two cameras: the schedule's mode and looks a second per camera, the calibration, a note when B is not in use, each body's depth, and placement warnings */
  if (info.twocam){
    for (const l of info.twocam.lines) rows.push(l);
    for (const d of info.twocam.depth || []) rows.push(`P${d.slot} depth ${d.z.toFixed(1)} m, hands forward ${d.hands.map(v => v == null ? '-' : (v * 100).toFixed(0) + ' cm').join(' / ')}`);
    for (const t of info.twocam.tips || []) rows.push('! ' + t.text);
  }
  if (info.record) rows.push(`rec ${info.record.recording ? 'on' : 'waiting'} ${Math.floor(info.record.seconds / 60)}:${String(Math.floor(info.record.seconds % 60)).padStart(2, '0')}`);
  if (info.camera) rows.push(`camera ${info.camera.fps == null ? '?' : info.camera.fps + ' fps'}, exposure ${info.camera.controls ? info.camera.exposure : 'no controls'}`);
  { const sl = screenLight.state(); if (sl) rows.push('room: ' + sl); }
  if (info.light && info.light.person != null && info.light.gap > 0.22 && info.light.background >= 0.5) rows.push('room: window behind?');
  c.save();
  c.font = `700 ${Math.round(lh * 0.8)}px ui-monospace, monospace`;
  const w = Math.max(...rows.map(t => c.measureText(t).width)) + pad * 2;
  c.fillStyle = 'rgba(9,7,20,.78)';
  c.fillRect(W - w - pad / 2, pad / 2, w, lh * rows.length + pad);
  c.textBaseline = 'top'; c.fillStyle = '#9bffd0';
  rows.forEach((t, i) => c.fillText(t, W - w + pad / 2, pad + lh * i));
  c.restore();
}
/* Two cameras: the walk-around-and-wave step (Settings > Testing > Two cameras > Calibrate): a banner at the top while it runs, and what it found when it is over */
let calibShown = null, bumpShown = null;
function drawTwoCamCalib(){
  if (!account.isOwner || !pose.twocam) return;
  const tc = pose.twocam, now = performance.now(), st = tc.calibrationState(now);
  /* camera 2 was knocked (crossview.js BUMP_MS): the game carried on with the main camera; after the round, once, ask for a quick walk-around */
  if (tc.bumped() && mode === 'results' && bumpShown !== tc.cal.bumped){
    bumpShown = tc.cal.bumped;
    toast('Camera 2 has moved since it was set up. Put it back, or open Settings > Testing > Two cameras > Place camera 2 and calibrate again (10 s).', { ms: 9000, bad: true });
  }
  if (!st && tc.lastRun && tc.lastRun !== calibShown){
    calibShown = tc.lastRun;
    toast(tc.lastRun.ok ? `Calibrated. The two views agree to ${(tc.lastRun.rms * 100).toFixed(1)}% of the picture.` : tc.lastRun.reason, { ms: 7000, bad: !tc.lastRun.ok });
  }
  if (!st) return;
  const lh = Math.max(16, H * 0.034), txt = `Walk around and wave: ${Math.ceil(st.left)} s  (${st.pairs} points so far)`;
  c.save();
  c.font = `800 ${Math.round(lh * 0.8)}px system-ui, sans-serif`;
  const w = c.measureText(txt).width + lh * 2;
  c.fillStyle = 'rgba(9,7,20,.82)'; c.fillRect((W - w) / 2, lh * 0.6, w, lh * 1.6);
  c.fillStyle = '#9bffd0'; c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillText(txt, W / 2, lh * 1.4);
  c.restore();
}
addEventListener('keydown', (e) => {
  if (typing(e)) return;
  /* F in a game switches between 30 and 60 frames a second, to compare (the owner's; stays for the visit, every game); elsewhere it is full screen as before */
  if ((e.key === 'f' || e.key === 'F') && account.isOwner && game && IN_A_GAME.has(mode)){
    fpsPick = drawnFps() >= 60 ? 30 : 60;
    toast(`Frame rate: ${fpsPick} a second (F switches)`, { ms: 2200 });
  } else if (e.key === 'f' || e.key === 'F') toggleFullscreen();
  if (e.key === 'k' || e.key === 'K') showSkeleton = !showSkeleton;
  if (e.key === 'p' || e.key === 'P') showPerf = !showPerf;
  /* G runs the 3D check (which graphics chip, how fast a plain 3D scene is) and copies the result - for the owner */
  /* Shift+G switches camera tracking between the main thread and a separate worker, and restarts the page (to compare in the 3D check) */
  if (e.key === 'G' && e.shiftKey && account.isOwner && mode !== 'play'){
    try { const on = localStorage.getItem('orlis_trackworker') === '1'; localStorage.setItem('orlis_trackworker', on ? '0' : '1'); toast(`Camera tracking: ${on ? 'main thread' : 'separate worker'}. Restarting…`, { ms: 2500 }); setTimeout(() => location.reload(), 1200); } catch (err){}
    return;
  }
  if ((e.key === 'g' || e.key === 'G') && account.isOwner && mode !== 'play'){
    toast('3D check: about 20 seconds…', { ms: 3000 });
    import('./stage/gpucheck.js').then((m) => m.gpuCheck()).then((text) => {
      (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(text) : Promise.reject()).catch(() => {});
      toast(text.replace(/\n/g, ' · ') + ' (copied)', { ms: 15000 });
    }, () => toast('The 3D check could not run.', { ms: 4000 }));
  }
  /* H cycles how hands are shown on screen (glow orb, body outline, glow), for trying - the owner's */
  if ((e.key === 'h' || e.key === 'H') && account.isOwner && !e.ctrlKey && !e.metaKey && !e.altKey){ cycleHands(); toast(`Hands on screen: ${handsName()}`, { ms: 1800 }); }
  /* R copies a performance report for the last round (or the one being played) to paste to the assistant - for the owner */
  if ((e.key === 'r' || e.key === 'R') && account.isOwner){
    const text = mode === 'play' || !lastReport ? makeReport() : lastReport;
    (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => toast('Performance report copied. Paste it to Claude.', { ms: 4000 }), () => toast('Could not copy the report.', { ms: 4000 }));
  }
});

/* ---------- keep the screen alive ----------
   The camera is the controller, so a whole round can pass without a single
   key or mouse event and the machine decides it is idle. Nobody is sitting at
   the laptop to nudge it - that is the entire point - so the TV blanks in the
   middle of a game. The lock is dropped whenever the tab is hidden, so it has
   to be taken again on the way back. */
let wake = null;
async function holdScreen(){
  if (!('wakeLock' in navigator)) return;
  try { wake = await navigator.wakeLock.request('screen'); }
  catch (e) { wake = null; }        /* refused, or not a secure context */
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && !wake) holdScreen();
});

/* ---------- an update while the app is on ----------
   Once Home (or All games, Discover, Who's playing) has been left alone for a while (services/idle-updates.js, 0232). Never in Create or while
   signing in: a restart would lose what was being made or typed. */
if (window.orlisApp){
  const updates = idleUpdates({ app: window.orlisApp, free: () => ['menu', 'all', 'store', 'who'].includes(mode) && account.signedIn && inFront() });
  for (const e of ['keydown', 'pointerdown', 'pointermove', 'wheel']) addEventListener(e, updates.used, { capture: true, passive: true });
  addEventListener('orlisupdate', updates.late);
  setInterval(updates.step, 30000);
}

/* ---------- boot ---------- */
/* Launching goes the usual way in: the boot show, then the home screen.
   While a game's being worked on, ?dev on the address goes straight into
   it instead - no boot show, no home screen - so each try starts at the
   moment being worked on. */
const START_IN = /[?&]dev\b/.test(location.search) ? 'last-known-position' : new URLSearchParams(location.search).get('game');   /* (?game=<id> goes straight into any game) */

/* The boot show, then the front door. (The camera waits for a game.) */
(async function boot(){
  document.title = 'Orlis Play';
  /* the games already downloaded (they run in the sandbox) */
  const libraryReady = account.needed ? Promise.all([library.load(), loadOwn()]) : Promise.resolve();
  installTitlebar();
  const params = new URLSearchParams(location.search), debug = params.has('debug');
  const straight = START_IN && !params.has('home') ? byId(START_IN) : null;
  audio.resume();
  let show = null;
  /* (signing in comes next: the cube stays, and glides over beside it) */
  const settle = account.needed && !account.signedIn && !straight;
  const quiet = !straight && !settle && quietStart();   /* (back from an update that went in while nobody was there: no intro) */
  if (straight || quiet) show = { done: true };
  if (!straight && !quiet) go('boot', () => (show = bootShow({ settle })));
  requestAnimationFrame(tick);
  pose.setVideo(video, { forceMouse: debug });
  window.__pose = pose; window.__cursor = cursor; window.__music = music; window.__song = songPlayer;   /* handles for tests; harmless in play */
  window.__gift = () => ({ run: giftRun, pop: giftPop, pending: pendingUnwrap, unwrap: unwrapUp });   /* (a handle for tests and stills) */
  window.__crew = crew; window.__scene = () => scene; window.__game = () => (mode === 'play' || mode === 'starting' || mode === 'lineup' ? game : null); window.__mode = () => mode; window.__week = week; window.__home = () => toMenu(false); window.__go = { toMenu, toStore, toAll, toCreate, toPro, toWho, toGame, toCalibration, showResults: () => showResults(), openPause: () => openPause(), openStill: () => openStill() }; window.__round = () => inst; window.__start = () => start; window.__join = () => join; window.__opening = () => opening; window.__finish = () => { roundLeft = 0; }; window.__library = library;
  holdScreen();
  /* (this week's data is fetched while the logo plays, so Home is ready the moment the doors open, with no wait after it) */
  const weekReady = account.signedIn ? Promise.race([week.refresh({ force: true }).catch(() => {}), new Promise(r => setTimeout(r, 1500))]) : Promise.resolve();
  show.camReady = true;
  await new Promise(res => {
    const wait = () => { if (show.done) res(); else setTimeout(wait, 50); };
    wait();
  });
  await libraryReady;
  /* a creator's Test, at once: the Testing row on Play changes when one comes (and only then) */
  if (FLAGS.CREATE_PRO) watchTests({ onChange: () => { if (mode === 'menu') toMenu(false); } });
  /* Straight into the game being worked on; or from the intro to the home
     screen, its tiles flying out of the cube. */
  /* (this week's data first - a moment at most - so the first page already knows about the
     gifts row, and it is there straight after the logo, with no glimpse of Play without it) */
  await weekReady;
  /* Downloaded games update themselves, quietly, one at a time (0081). Never while that game is being played: its swap waits for the round to end. */
  if (account.signedIn && week.store) library.autoUpdate(week.store.games, {
    busy: (id) => !!game && game.id === id && (INTO_GAME.has(mode) || mode === 'outro' || mode === 'results'),
    updated: (g) => {
      if (mode === 'menu') toMenu(false); else if (mode === 'store') toStore();
      if (!INTO_GAME.has(mode) && mode !== 'outro' && mode !== 'results') toast(`${g.name} updated`, { ms: 2500 });
    }
  }).catch(() => {});
  /* Live games (services/live-games.js): Orlis Play's own games, new and updated, come from the family's server while the app runs, in the
     background after Home is up, and show on Home with no restart. Never at start-up: start-up plays from the games already here. */
  watchLive({
    changed: (names) => {
      if (mode === 'menu') toMenu(false); else if (mode === 'store') toStore();
      if (!INTO_GAME.has(mode) && mode !== 'outro' && mode !== 'results') sayArrived(names);
    }
  });
  if (straight) toGame(straight);
  /* In the Windows app: signed in, and who's playing, first. */
  else if (account.needed) toWho(true, settle);
  else toMenu(true);
})();
