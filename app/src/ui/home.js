/* Home and Discover, one page builder (decisions 0045 to 0049, 0055; the approved mockup is docs/screens-mockup.html).

   The top half is never empty (owner, 2026-12-02, the approved mock-up docs/home/mock/): the focused game's big painted art (its cover art without the painted title)
   drifts slowly (a pan and zoom) and cross-fades as the highlight moves, with the game's big name, its balanced two-line blurb and how many play. The art is baked
   once per game (worldOf), and the slow drift is a CSS animation of an already drawn picture, in steps no finer than the 30 frames a second Home draws at.
   Home (0097, the calmer Home): no logo, no tabs and no accent bar; the top is the hero and, top right, Cubo's face (the profile button).
   Under the hero, rows of full-size tiles, two whole at a time; the page scrolls (the rows slide up, smoothly) to bring the focused row into view while the hero stays
   big: "Play" (Play again first, then the family's games, the latest played first), "New for you" (two picks, then the Discover tile) and, for a grown-up who may
   create, "Create" (the family's made games first, then open "Make a game" slots; an open slot opens the Create page). Up from the first row reaches Cubo's face.
   The Discover page is the same page with a row per category (rows, tiles and hero are the very same) and a Home button instead of the
   face; there moving to a row below the first shrinks the hero to a banner. The profile face opens Profile, Settings and Sign out.

   Home is driven by the remote, keyboard and mouse only (arrows move, OK picks, a click plays). No hand mode: no pointing, no waving
   and no camera here (decision 0049); the cursor is off on this page.

   The look of Home since decision 0100 (the approved mock-up docs/home/pop-mock/): the tiles are SQUARE covers with the game's own title lettering inside the art (ui/squares.js; no text label on a
   tile), six across at 1920 x 1080; the focused game's art fills the whole screen behind, dimmed; the top is only the focused game's name, small, top left, with the players icon and "1-4" right next to
   it, and Cubo's face top right (no blurb, no "Full body"); the first row, Play, has no title, the others a small one above their tiles. A lit tile grows 10% about its bottom middle with the white
   ring and, for a game whose cover recipe has a `popout` (covers.js; ui/popout.js), pieces of its art step out over it (Calmer motion: only the ring). Discover keeps the older 16:10 look below.

   The rows and focus live in home-model.js (tested). */
import { GAMES, LABS, STARTER_GAMES } from '../games/index.js';
/* Cubo's Board Game holds the box's wide spot (the owner, 2026-12-14: "Change make a game with the board game"), even while it is in LABS */
const BOARD = LABS.find(g => g.id === 'cubo-board') || GAMES.find(g => g.id === 'cubo-board') || null;
import { testGamesOn } from './testing.js';
import { button, onPick } from './cursor.js';
import { screen, h, clearUI } from './screens.js';
import { sfx, ambience } from '../audio/sound.js';
import { pose } from '../tracking/pose.js';
import { remote } from './remote.js';
import { account } from './account.js';
import { faceOf } from './avatar-maker.js';
import { week } from './week.js';
import { appMode } from './mode.js';
import { library, isBuiltIn } from './library.js';
import { notHereGames } from './one-list.js';
import { toast } from './toast.js';
import { wardrobe, colourOf, dressOf } from './gifts.js';
import { openCloset } from './closet.js';
import { FLAGS } from '../flags.js';
import { present as drawPresent, PAPERS } from './gift-art.js';
import { launch, STING } from './launch.js';
import { songPlayer } from '../audio/songs.js';
import { shotImage, makeShots } from './shots.js';
import { generatedArt, hasArt, coverPics, liveArt, liveNow } from './covers.js';
import { icon, homeButton, twoSquares } from './brand.js';
import { iconEl } from './icons.js';
import { BLURB, iconOf, onShow, openProfileSheet } from './menu.js';
import { startIdleFace } from './cubo-idle.js';
import { cuboFigure, helloWave } from './avatar-art.js';
import { cuboSpot } from './game-window.js';
import { frameAt } from '../games/figure.js';
import { reduced } from './reduced.js';
import { calmerMotion } from './motion.js';
import { SECTION_DOT, SECTION_ICON, sectionOf } from './section-colours.js';
import { FILES as ART } from './art-slots.js';
import { hearted, heartedIds, toggleHeart } from './hearts.js';
import { newMarks, waysItems, bentoItems, bentoMove, homeRows, discoverRows, giftItems, playItems, newForYou, madeItems, moodItems, favouriteGames, homeGroups, jumpBackIn, playsLine, mayCreate, startFocus, step, jumpRow, heroOf, bigHero, rowY, gridY, gridShown, GRID_SCALE, GRID_LIT, rowShown, howYouPlay, needsTablet, titled, PLAY_BIG, TITLES } from './home-model.js';
import { squareOf, makeSquare, makeSquares, pictureReady } from './squares.js';
/* (the All games page's groups are built in home-model.js homeGroups for Home's rows since 2026-12-16) */
import { challengeNow, daysLeft } from './family-challenge.js';
import { layout as storeLayout, newer } from './store.js';
import { seesWaiting, tryIt } from './submissions.js';
import { color, alpha } from '../games/assets/palette.js';
import { creations } from '../create/creations.js';
import { sharedGame, madeGame, madeWorld } from '../create/made-game.js';
import { makerFace } from '../create/maker.js';
import { homeTheme } from './home-theme.js';
import { introArrive } from './intro.js';
import { seasonReady, seasonPicture } from './home-season.js';
import { seasonGames, featuredGames, worldSections, SEASON_TITLES } from './season-games.js';

const LAUNCH = 0.2;    /* seconds of going in (the loading screen fading in) */
const WORLD = { w: 1600, h: 900 };     /* the hero's art: the whole screen (16:9; Discover's banner shows the top of it) */
const BENTO_Y = 6;                      /* where the bento box's top sits while it is in view (0156; units of the screen height) */
const NO_POP = true;                   /* the pop-out is off on Home and Discover (0181, the owner, 2026-12-16); the recipes stay in cover-art.js */
let pop = null;                         /* (its code, ui/popout.js, with the recipes it draws: loaded only when the pop-out is on) */
if (!NO_POP) import('./popout.js').then(m => { pop = m; }, () => {});
const POP_OFF = 0.7;                   /* seconds after a tile loses the light that its pop-out layer is kept (the pieces ease back first), then dropped */
const GROW_UNDER = 70, GROW_TOP = 12, GROW_STEP = 31;   /* the section rows (2026-12-16; clean-home.css .grows): the first row's tiles under the box; below it, the lit row's tiles from the top, a row every 31 units (a 22-unit tile, its title and a gap) */
const ROW_BIG = 1.3;                   /* the focused row's size (clean-home.css .hsec.cur .hrow scale; the owner, 2026-12-12: "just the highlighted row should be increased in size") */
const SOFT_VEIL = alpha('shade.ink', 0.38);   /* the dark veil over the blurred art */

/* The pick made this session ({ id, row }): coming back (from a game, or another page) it's still the one (in the row it was picked in). */
let sessionPick = null;
/* The game last played on this PC (the "Play again" tile in Featured, 0058): set when a round is started from Home. */
const LAST = 'orlis.lastGame';
export const remembered = () => { try { return localStorage.getItem(LAST); } catch { return null; } };
/* When each game was last played here ({ id: ms }), for the Play row's order (0097) and for what is new to the family; the game last played is kept apart too (LAST). */
const PLAYED = 'orlis.played';
const SEEN = 'orlis.seenGames';      /* (when each game first showed on this TV, for the NEW tags) */
export const playedMap = () => { try { const m = JSON.parse(localStorage.getItem(PLAYED) || '{}'); return m && typeof m === 'object' ? m : {}; } catch { return {}; } };
/* How many rounds of each game were started here ({ id: n }), for Favorites (2026-12-16) */
const PLAYS = 'orlis.plays';
export const playsMap = () => { try { const m = JSON.parse(localStorage.getItem(PLAYS) || '{}'); return m && typeof m === 'object' ? m : {}; } catch { return {}; } };
export const remember = (id, made = false) => {
  try { if (!made) localStorage.setItem(LAST, id); const m = playedMap(); m[id] = Date.now(); localStorage.setItem(PLAYED, JSON.stringify(m)); } catch {}
  try { const c = playsMap(); c[id] = (c[id] || 0) + 1; localStorage.setItem(PLAYS, JSON.stringify(c)); } catch {}
};

/* ---------- the worlds: each game's wide painted picture, made once ---------- */
const worlds = new Map();
const jpeg = (cv) => { try { return cv.toDataURL('image/jpeg', 0.78); } catch { return null; } };
/* (the pictures can be stood in for, in the tests: hooks.world) */
/* Coming back from the All games page (0098): Home opens on its All games tile; a game started there is the pick Home returns to. */
let backFromAll = false;
/* Home drawn again because the server's answer came (onFresh): the tile lit now ({ id: its row's id, col, at: when }; good for two seconds, so a redraw that never came cannot move focus later) stays lit on the new page, whatever kind of tile it is. */
let keepAt = null;
export const hooks = { world: null, forget(){ sessionPick = null; backFromAll = false; keepAt = null; }, backFromAll(key = null){ backFromAll = key || true; }, pick(id){ sessionPick = { id, row: null }; } };   /* (forget: the pick made this session, for the tests) */
export function worldOf(g){
  if (hooks.world) return hooks.world(g);
  if (g.made) return madeWorld(g.made.creation);
  if (worlds.has(g.id)) return worlds.get(g.id);
  let url = null;
  try {
    if (hasArt(g.id)){
      const p = coverPics(g.id), m = liveNow();
      if (p) url = p.wide;
      else if (m){ const made = m.drawCover({ id: g.id, name: g.name }, WORLD); url = made && jpeg(made.art); }
      else { liveArt(); return null; }         /* (drawn live: the recipes are on their way; asked again, it is there) */
    }
    if (!url){ const im = shotImage(g); if (im && im.src) url = im.src; }
    if (!url){ const ic = iconOf(g); url = jpeg(generatedArt(ic.cols, WORLD.w, WORLD.h)); }
  } catch { url = null; }
  worlds.set(g.id, url);
  return url;
}

/* nav: { home(), store(), create() } */
export const menu = (opts) => build(opts, 'play');
/* the Discover page (the app store): what's not on this PC yet, by category */
export const discoverPage = (opts) => build(opts, 'discover');

function build({ onPlay, onRecalibrate, onWho, nav = {}, arrive = false, onFresh = null }, kind){
  const discovering = kind === 'discover';
  const calm = calmerMotion();        /* Calmer motion (0095, Settings > Screen): no pop-out, only the ring */
  let ready = false;                  /* (the page is built: a tile painted from now on may need its pop-out) */
  clearUI();
  const s = screen('home rest' + (discovering ? ' disco' : '') + (arrive ? ' arrive' : '') + (calmerMotion() ? ' calm' : ''));
  /* Home on the season's land (0149; ui/home-season.js; Settings > Screen > Home season): the backdrop is the season's painted land, not the highlighted game's art.
     Off, or no pictures (?art=code, or still loading): the game's art as before. Discover keeps the game's art. */
  const season = discovering ? null : homeTheme();
  if (season) s.classList.add('seasonal', 'season-' + season);
  /* the bento Home (0156; the owner picked it from mock-ups, 2026-12-13): while a season is on, a box of tiles of fixed shapes fills the screen (home-model.js bentoItems: Play again big, four
     featured games, Surprise me, more of the family's games, Make a game or Get more games), Cubo waves on its left and says the lit tile in a bubble, and the first row below peeks at the
     bottom edge; down from the box scrolls to the rows (a row for each mood, New for you, Made by us). No season words: the season shows only in the picture. Home season Off: today's Home. */
  const bentoOn = !!season && !account.waiting;
  if (bentoOn) s.classList.add('bentohome');

  /* ---------- what's here ---------- */
  const waiting = account.waiting;
  const showHidden = typeof location !== 'undefined' && /[?&]debug\b/.test(location.search) && /[?&]hidden=1/.test(location.search);
  const labs = showHidden || (account.isOwner && testGamesOn()) ? LABS : [];   /* (the test games: Settings > Testing > Test games) */
  const here = GAMES.concat(labs).filter(g => (showHidden || onShow(g)) && (!waiting || STARTER_GAMES.includes(g.id)));
  /* one list (one-list.js): the family's server games not on this PC yet join the games that are, each with a download mark; picked, it downloads first (not in the Creator app) */
  const pool = waiting || discovering || appMode.creator() ? here : here.concat(notHereGames({ pool: here, show: (g) => showHidden || onShow(g) }));
  /* Discover's games not on this PC yet: a stand-in each that knows its entry (this week's featured first) */
  const standIn = (e) => ({ id: e.id, name: e.name, accent: (e.icon && e.icon.cols && e.icon.cols[0]) || color('fav.purple'), store: { icon: e.icon, blurb: e.blurb, version: e.version, cover: e.cover || '' }, discover: e });
  /* a game waiting for the owner's OK: a made one wears its own cover */
  const waitingTile = (e) => e.made ? { ...sharedGame(e.made), discover: e } : standIn(e);
  const games = waiting ? [] : ((week.store && week.store.games) || []);
  const notHere = (e) => !library.installed.has(e.id) && !isBuiltIn(e.id);   /* (the games feed lists Orlis Play's own games too: one built in is here) */
  /* Play's rows (0097): Play (the game last played first, then the family's games, the latest played first), New for you (two picks, then Discover), and Create (a grown-up's made
     games, then open slots). The family's own made games are in Create for a grown-up who may create; a child, who has no Create row, finds them at the end of Play. */
  const lastId = remembered(), played = playedMap();
  const makers = !discovering && !waiting && !appMode.creator();
  const madeGames = makers ? creations.items.map(madeGame) : [];
  /* the games other families made, approved for everyone (0249) */
  const shared = makers ? ((week.store && week.store.made) || []).map(sharedGame).filter(onShow) : [];
  /* may this player make a game (0098): anyone, kids too, unless the current profile's "Can make games" is off (default on) */
  const canMake = makers && !!nav.create && mayCreate({ waiting, creatorApp: appMode.creator(), modeTabs: appMode.tabs(), canMake: !(account.current && account.current.canMake === false) });
  const play = playItems({ pool, played, last: lastId });
  /* NEW tags (the owner, 2026-12-15): a game new on this TV this week that nobody has played yet (home-model.js newMarks) */
  let newTag = new Set(), seenAt = () => 0;
  if (!waiting && !discovering){
    let seenRec = null; try { seenRec = JSON.parse(localStorage.getItem(SEEN) || 'null'); } catch {}
    const marks = newMarks({ ids: here.filter(g => !g.made).map(g => g.id), seen: seenRec, played });
    newTag = marks.tag; seenRec = marks.seen; try { localStorage.setItem(SEEN, JSON.stringify(marks.seen)); } catch {}
    seenAt = (id) => (seenRec && seenRec[id]) || 0;
  }
  const fresh = waiting || discovering ? [] : newForYou({
    slots: week.featuredSlots(),
    have: (id) => here.find(g => g.id === id) || null,
    stand: (s) => s.builtIn || !s.version ? null : standIn(s),
    pool, played, last: lastId, play
  });
  /* the week's gifts (0106, 0107): the very top row while a present is unopened. Each is on its game's cover; a game the family does not have is a Get tile; the third is for any game. */
  const giftTiles = !FLAGS.GIFTS || discovering || waiting || appMode.creator() || !account.signedIn ? [] : giftItems({
    gifts: week.gifts && week.gifts.gifts, owned: wardrobe(),
    have: (id) => here.find(g => g.id === id) || null,
    stand: (id) => { const e = ((week.store && week.store.games) || []).find(x => x.id === id); return e && e.version ? standIn(e) : null; }
  });
  let rows, nothing = '';
  if (discovering){
    const have = library.installed;
    const upd = games.filter(e => have.has(e.id) && library.updateFailed.has(e.id) && newer(e.version, have.get(e.id))).map(e => ({ ...standIn(e), update: true }));
    const unseen = games.filter(notHere);
    const cats = storeLayout(unseen).rows;
    /* (a game that fits no category still shows: the last row) */
    const placed = new Set(cats.flatMap(r => r.list.map(e => e.id)));
    const rest = unseen.filter(e => !placed.has(e.id));
    if (rest.length && cats.length) cats.push({ name: 'More games', list: rest });
    rows = discoverRows({ waiting: seesWaiting() ? (week.waiting || []).map(waitingTile) : [], updates: upd, rows: cats.map(r => ({ ...r, list: r.list.map(standIn) })) });
    nothing = !account.signedIn ? 'Sign in to see Discover.' : (week.store ? (games.length ? 'You have every game in Discover. New ones show up here as your family adds them.' : 'Nothing in Discover yet. Games the family adds to the Orlis server show up here.') : 'Loading Discover…');
  /* (the box has no Find new games tile: the owner, 2026-12-14, "there is no concept of a store"; its spot holds a featured game, the first of `featured`) */
  } else if (bentoOn){
    /* the big games up top in the box; under it a row for each group of games (the All games page's sections, in the doors' order: the season, the moods, Made by us, then worlds),
       a title over its games (the owner, 2026-12-16, "section rows": groups are words, never tiles like a game's) */
    /* (Favorites in Made by us's place, and a tile for it in the box: the owner, 2026-12-16) */
    /* one job each (the owner, 2026-12-16): the box is the season's hand-picked games (SEASON_FEATURED, no Favorites tile), the row under it "Jump back in" (Continue playing,
       then the family's recent and favourite games, filled by itself; no title on Home), and the rows below every game once, by mood, then the worlds (no season row; the
       Favorites row is last, reached from the Favorites tile at the end of the first row) */
    const fav = favouriteGames({ pool: pool.concat(madeGames, shared), plays: playsMap(), played, hearts: heartedIds() });
    const cont = play[0] && play[0].again && play[0].g ? play[0].g : null;
    /* (the first row: Continue playing, then the games tagged New, newest first, then the family's own: the owner, 2026-12-17) */
    const newGames = pool.filter(g => g && newTag.has(g.id) && !g.discover).sort((a, b) => (seenAt(b.id) - seenAt(a.id)));
    const box = bentoItems({ play, featured: featuredGames(season, pool), wide: BOARD, keepCont: false, challenge: challengeNow(), surprise: true, fresh: newGames.map(g => g.id) });   /* (the box: two picks, the week's Family challenge, Surprise me: the owner, 2026-12-16 and 2026-12-24) */
    const inBox = box.filter(i => i.kind === 'game' && i.g).map(i => i.g.id);
    const jump = jumpBackIn({ cont, pool: pool.concat(madeGames, shared), played, fav, hearts: heartedIds(), fallback: seasonGames(season, pool).concat(pool), skip: inBox, fresh: newGames, max: 10 + newGames.length });
    /* (Favorites, the owner, 2026-12-16: "The favorites button should be at the end of the first row": a tile after that row's games that goes down to a Favorites row, the last row) */
    const favRow = fav.length ? [{ key: 'fav', title: 'Favorites', items: fav.map(g => ({ kind: 'game', g, ...(g.made ? { made: true } : {}) })) }] : [];
    const jumpItems = fav.length ? [...jump, { kind: 'fav', games: fav.slice(0, 4) }] : jump;
    const groups = [...(jumpItems.length ? [{ key: 'jump', title: 'Jump back in', items: jumpItems }] : []), ...(seesWaiting() && !appMode.creator() ? [{ key: 'waiting', title: TITLES.waiting, items: (week.waiting || []).map(e => ({ kind: 'try', g: waitingTile(e) })) }] : []),
      { key: 'families', title: TITLES.families, items: shared.map(g => ({ kind: 'game', g, made: true })) }, ...homeGroups({ worlds: worldSections(pool), pool, played, last: lastId }), ...favRow];
    rows = homeRows({ bento: box, groups, gifts: giftTiles, testing: week.drafts || [] });
    s.classList.add('grows');
  }
  else rows = homeRows({ gifts: giftTiles, play, ways: waysItems({ season, games: seasonGames(season, pool), gifts: giftTiles.length, all: !!nav.all && !waiting, make: canMake }), fresh, discover: false, all: !!nav.all && !waiting, moods: waiting ? {} : moodItems({ pool: pool.concat(madeGames, shared), played, last: lastId }), made: madeItems({ made: madeGames, open: canMake }), testing: waiting ? [] : (week.drafts || []) });
  const grows = bentoOn && !discovering && rows.some(x => x.group);   /* (Home's section rows: groups of games as titled rows under the box) */
  /* (with the section rows there is no All games page below Home: the owner, 2026-12-16, "the section rows is the only way to see all games") */
  const toAllGames = grows ? null : nav.all;
  const bigRows = PLAY_BIG;           /* (Discover is Home's own page, 0102: the same small top and the same rows) */

  /* ---------- the page ---------- */
  const bgwrap = h('div', 'hbgwrap');
  const layers = [h('div', 'hbg'), h('div', 'hbg')];
  const art = h('div', 'hbgart'); art.append(...layers);
  /* below the box, the same land, blurred (the owner, 2026-12-16): a copy drawn small and back up (a soft blur with no CSS filter, which would cost every frame), made once, faded in over the land */
  const blurEl = h('div', 'hblur'); blurEl.setAttribute('aria-hidden', 'true');
  const blurLand = (url) => {
    if (!url || typeof Image === 'undefined' || typeof document === 'undefined') return;
    const im = new Image();
    im.onload = () => {
      const a = document.createElement('canvas'); a.width = 64; a.height = 36;
      const b = document.createElement('canvas'); b.width = 320; b.height = 180;
      const ga = a.getContext('2d'), gb = b.getContext('2d'); if (!ga || !gb) return;
      ga.imageSmoothingQuality = 'high'; ga.drawImage(im, 0, 0, 64, 36);
      gb.imageSmoothingQuality = 'high'; gb.drawImage(a, 0, 0, 320, 180);
      try { blurEl.style.backgroundImage = `url(${b.toDataURL('image/jpeg', 0.85)})`; } catch {}
    };
    im.src = url;
  };
  bgwrap.append(art, blurEl, h('div', 'htint'), h('div', 'hscrim'));
  /* the season, shown and never said (0156): a sky tint and, for summer a sun, for spring a few blossoms and petals; drawn once, still */
  if (bentoOn){
    const deco = h('div', 'hdeco'); deco.setAttribute('aria-hidden', 'true');
    if (season === 'summer') deco.appendChild(h('i', 'dsun'));
    if (season === 'spring') for (let k = 0; k < 11; k++) deco.appendChild(h('i', k < 3 ? 'dbloom' : 'dpetal'));
    bgwrap.appendChild(deco);
  }
  /* the season's page: its painted land behind everything, a header bar of the same land with the season's edge under it, and the drifting flair */
  /* the season's land, once its pictures are there (then the backdrop is drawn again with it) */
  let seasonWorld = null, seasonLand = null, seaT = null, seaTries = 0, heroAgain = null;
  if (season){
    /* (behind the box the land is a little livelier: drawn into its picture once, not a CSS filter, which the browser works out again every frame) */
    const landed = () => { seasonLand = bentoOn ? seasonPicture(season, WORLD.w, WORLD.h, 'saturate(1.25) brightness(1.04)') : seasonWorld; s.classList.add('landed'); blurLand(seasonWorld); };
    const land = () => {
      seaT = null;
      if (!seasonReady(season)){ if (seaTries++ < 60) seaT = setTimeout(land, 250); return; }
      seasonWorld = seasonPicture(season, WORLD.w, WORLD.h);
      if (seasonWorld){ landed(); if (heroAgain) heroAgain(); }
      if (seasonWorld) s.querySelectorAll('.htile.seat').forEach(e => { e.style.backgroundImage = `url(${seasonWorld})`; });
    };
    if (seasonReady(season)) seasonWorld = seasonPicture(season, WORLD.w, WORLD.h);
    if (seasonWorld) landed(); else seaT = setTimeout(land, 250);
  }
  const box = h('div', 'hbox');
  const top = h('div', 'htop');
  if (discovering) { const hb = homeButton(() => nav.home && nav.home(), 'Home', 'back'); hb.classList.add('frost'); top.appendChild(hb); }      /* (Discover's way back: a small "Home" pill, top left, the name and the players right after it; Cubo's face on the right as on Home) */
  const sys = h('div', 'hsys');
  const who = account.current;
  const me = button('', 'hme');
  me.querySelector('.lbl').replaceWith(h('span', 'hface'));
  let faceCv = faceOf(who || {}, 160, { tile: false, bare: true });   /* a floating head, no tile and no cream edge, only the black outline (owner) */
  me.querySelector('.hface').appendChild(faceCv);
  /* Cubo's head makes a small face now and then while nobody touches anything (it redraws only while one plays) */
  const idleFace = startIdleFace({ redraw: (f) => faceCv.redraw && faceCv.redraw(f), reduced: reduced(), enabled: !!faceCv.redraw });
  const DEV_HOOK = typeof window !== 'undefined' && !!(import.meta.env && import.meta.env.DEV);
  if (DEV_HOOK) window.__cuboFace = (name) => name === 'rest' ? faceCv.redraw() : idleFace.play(name);   /* dev only: force an expression */
  me.setAttribute('aria-label', who ? `${who.name}: profile, settings` : 'Menu');
  let sheet = null;
  const openMe = () => {
    if (sheet || going) return;
    sheet = openProfileSheet({ onRecalibrate, onWho, onChanged: () => { if (onFresh) onFresh(); }, onClosed: () => { sheet = null; if (items.length) remote.mark(currentEl()); } });
  };
  onPick(me, () => { sfx.select(); openMe(); });
  /* the bento Home has no face top right (the owner, 2026-12-15): its sheet opens from the Settings tile, at the end of the grid */
  const noFace = bentoOn && !discovering;
  if (!noFace) sys.appendChild(me);
  top.appendChild(sys);

  const info = h('div', 'hinfo');
  const head = h('div', 'hhead'), blurb = h('div', 'hblurb'), how = h('div', 'hhows'), meta = h('div', 'hmeta');
  info.append(head, blurb, how, meta);
  const rowsEl = h('div', 'hrows');
  /* the down arrow (the owner, 2026-12-21: "add a down arrow to the main page so it's obvious we can move down"): bottom centre, while there are rows below the lit one */
  const more = h('i', 'hmore'); more.setAttribute('aria-hidden', 'true');
  box.append(top, info, rowsEl, more);
  /* Cubo (0156): waving, stop-motion (8 drawings a second; still with reduced motion); no bubble (the players are a badge on each tile) */
  let cuboT = null, cuboNow = null, cuboBtn = null, closet = null, cuboName = null;
  /* Cubo is a button too (0173): Left from the bento's left edge lights him, OK opens his closet (a signed-in child's colour is theirs to change) */
  const dressable = !!(who && account.signedIn && !discovering);
  if (bentoOn){
    const wrap = dressable ? button('', 'hcubo') : h('div', 'hcubo'), cv = h('canvas', 'hcubocv');
    if (dressable){ wrap.querySelector('.lbl').replaceWith(cv); wrap.setAttribute('aria-label', 'Cubo: change his colour'); cuboBtn = wrap; onPick(wrap, () => openCubo()); }
    else { wrap.setAttribute('aria-hidden', 'true'); wrap.appendChild(cv); }
    /* the child's name under Cubo (the owner, 2026-12-15) */
    if (who && who.name){ cuboName = h('span', 'hcuboname'); cuboName.textContent = who.name; wrap.appendChild(cuboName); if (dressable) wrap.setAttribute('aria-label', `${who.name}'s Cubo: change his colour`); }
    box.append(wrap);
    const t0 = performance.now(), still0 = reduced(), dress = () => dressOf(dressable && account.current && account.current.id);
    let drawn = false;
    cuboNow = () => (s.classList.contains('deep') ? null : { el: cv, t: still0 ? 0 : (performance.now() - t0) / 1000 });      /* (the loading screen's Cubo is this one, where he stands) */
    const drawCubo = () => {
      if (!cv.isConnected){ if (cuboT) clearInterval(cuboT); cuboT = null; return; }
      if (drawn && s.classList.contains('deep')) return;      /* (out of sight below the box) */
      const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.max(2, Math.round(r.width * dpr)), hh = Math.max(2, Math.round(r.height * dpr));
      if (cv.width !== w || cv.height !== hh){ cv.width = w; cv.height = hh; }
      const c = cv.getContext && cv.getContext('2d'); if (!c) return;
      c.clearRect(0, 0, w, hh);
      const t = still0 ? 0 : (performance.now() - t0) / 1000, at = cuboSpot(w, hh); drawn = true;
      try { cuboFigure(c, at.x, at.base, at.h, helloWave(t), t, frameAt('wave', t).face, dress()); } catch { /* (no drawing: an empty spot) */ }
    };
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(drawCubo);
    if (!still0) cuboT = setInterval(drawCubo, 125);
  }
  s.append(bgwrap, box, h('div', 'hfade'));       /* (a fade at the right edge, where the rows run on past the screen) */
  /* (the owner, 2026-12-14: "instead of showing the first row, just an arrow down or something more subtle": the row below no longer peeks; a round arrow at the bottom says there is more) */
  /* (the bento Home: the arrow under the doors is the way down to All games, which sits right below; just the arrow, no words: the owner, 2026-12-15) */
  /* (no "more below" arrow: the owner, 2026-12-17, "I don't want the more below hint") */

  /* nothing to show: a way to Discover (Play), or why (Discover) */
  const empty = !rows.length;
  if (empty){
    info.classList.add('hempty');
    blurb.textContent = discovering ? nothing : 'Get your first game: Pop Party is waiting for you in Discover.';
    if (!discovering && nav.store){   /* the one button on Home */
      const open = button('', 'hplay ringed');
      open.querySelector('.lbl').innerHTML = `${icon('play')}<span>Open Discover</span>`; onPick(open, () => { sfx.select(); nav.store(); }); meta.appendChild(open);
    }
    if (discovering && onFresh) week.refresh({ force: true }).then(changed => { if (changed && s.isConnected) onFresh(); }, () => {});
    ambience.start();
    return { focus: 0, tick(){}, draw(){}, leave(){ idleFace.stop(); if (DEV_HOOK) delete window.__cuboFace; } };
  }

  /* ---------- tiles ---------- */
  const tiles = [];                                   /* tiles[row][col] = { el, item, pic } */
  /* Every tile, Home's and Discover's, is a square cover with the title lettering in the art (0100, ui/squares.js; Discover is built on the same rows and tiles, 0102) */
  const paintTile = (t) => {
    const e = t.item.g ? squareOf(t.item.g) : null;
    if (!e || !e.cover) return;
    t.sq = e;
    /* (the box's big spot: its own large close-up, not the square stretched: the owner, 2026-12-21) */
    const big = t.item.slot === 'big' && coverPics(t.item.g.id)?.big;
    t.el.style.backgroundImage = `url(${big || e.cover})`; t.el.classList.add('covered');
    if (t.vac) t.vac.style.backgroundImage = e.vacant ? `url(${e.vacant})` : '';
    if (ready && t.el.classList.contains('on')) popOn(t);      /* (lit before its cover was ready: its pop-out starts now) */
  };
  /* a wrapped present with the silhouette of what is inside on its tag, in an object colour (purple, orange, teal; never a band colour), drawn once on a small canvas over the tile */
  const presentEl = (gift) => {
    const cv = h('canvas', 'gpres'); cv.width = cv.height = 320; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'A present');
    const c2 = cv.getContext && cv.getContext('2d');
    if (c2){ try { drawPresent(c2, 160, 292, 190, { paper: PAPERS[((gift.n || 1) - 1) % PAPERS.length], item: gift.item, shadow: false }); } catch { /* (a present that cannot be drawn is an empty spot) */ } }
    return cv;
  };
  /* the three mini covers behind the any-game present: the first games the family has */
  const fanEl = (games) => {
    const fan = h('span', 'gfan'); fan.setAttribute('aria-hidden', 'true');
    games.slice(0, 3).forEach((g, k) => { const m = h('i'); m.setAttribute('data-k', String(k)); fan.appendChild(m); });
    fillFan(fan, games);
    return fan;
  };
  /* (a mini cover is there once its square cover is made: repaint() calls this again as each one is) */
  const fillFan = (fan, games) => [...fan.children].forEach((m, k) => { const e = games[k] && squareOf(games[k]); if (e && e.cover) m.style.backgroundImage = `url(${e.cover})`; });
  /* a door's four little covers, once each square cover is made (repaint() calls this again as each one is) */
  const fillDoor = (t) => [...t.dcl.children].forEach((m, k) => { const g = t.item.games[k], e = g && squareOf(g); if (e && e.cover) m.style.backgroundImage = `url(${e.cover})`; });
  /* Made by us's door is the painted playroom (the owner, 2026-12-16): its wall, a strip of floor, the blocks and the teddy (art slots, so a swapped picture follows) */
  const playroomDoor = () => {
    const sc = h('span', 'dscene'); sc.setAttribute('aria-hidden', 'true');
    const u = (n) => ART[n] ? `url(${ART[n]})` : 'none';
    sc.style.backgroundImage = `${u('floor-playroom')}, ${u('wall-playroom')}`;
    for (const [n, cls] of [['toy-blocks', 'dblocks'], ['playroom-teddy', 'dteddy']]) if (ART[n]){ const im = h('img', cls); im.src = ART[n]; im.alt = ''; im.draggable = false; sc.appendChild(im); }
    return sc;
  };
  const makeTile = (item) => {
    const el = button('', 'htile ' + item.kind + ' sq');
    el.appendChild(h('i', 'tdim'));
    const hero = heroOf(item);
    if (hero.cta) el.setAttribute('aria-label', item.kind === 'slot' ? hero.name : `${item.again ? 'Play again' : hero.cta.label} ${hero.name}`);
    if (item.again) el.classList.add('again');
    el.querySelector('.lbl').replaceWith(h('span', 'hname'));
    const t = { el, item };
    /* a game whose pop-out piece is also in its cover has a vacant cover that shows, under the piece, while the tile is lit (clean-home.css .tvac; painted by paintTile) */
    if (!NO_POP && !calm && item.kind === 'game' && item.g && !item.g.made && pop && pop.popoutOf(item.g.id).vacate){ t.vac = h('i', 'tvac'); el.appendChild(t.vac); }
    if (item.kind === 'game' || item.kind === 'get' || item.kind === 'try' || (item.kind === 'gift' && item.g)){
      const ic = iconOf(item.g);
      el.style.setProperty('--c1', ic.cols[0]); el.style.setProperty('--c2', ic.cols[1] || ic.cols[0]);
      el.querySelector('.hname').textContent = item.g.name;
      if (item.g.name.length > 15) el.classList.add('hlong');      /* (long names a touch smaller, so they never run to a third line) */
      paintTile(t);
      if (item.kind === 'game' && newTag.has(item.g.id)) el.insertAdjacentHTML('beforeend', '<span class="newtag">New</span>');
      /* the heart (ui/hearts.js): shown on a hearted game; with a mouse, a faint one shows on the tile under the pointer and a click on it hearts the game without starting it */
      if (item.kind === 'game' && !item.g.discover){
        const hb = h('span', 'hheart'); hb.setAttribute('role', 'button'); hb.innerHTML = icon('heart');
        const paintHeart = () => { const on = hearted(item.g.id); el.classList.toggle('loved', on); hb.setAttribute('aria-label', on ? `Loved: ${item.g.name}` : `Love ${item.g.name}`); hb.setAttribute('aria-pressed', on ? 'true' : 'false'); };
        const press = (e) => { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); };
        hb.addEventListener('pointerdown', press, true); hb.addEventListener('pointerup', press, true);
        hb.addEventListener('click', (e) => { press(e); if (going || getting) return; toggleHeart(item.g.id); paintHeart(); sfx.select?.(); }, true);
        paintHeart(); el.appendChild(hb);
      }
      if (item.made && !item.g.made.shared){ const by = h('span', 'mkby'); by.setAttribute('aria-label', 'Made by us'); by.appendChild(makerFace(item.g.made.makerId, 96)); el.appendChild(by); }
      if (needsTablet(item.g)){ const b = h('span', 'tabmark'); b.setAttribute('role', 'img'); b.setAttribute('aria-label', 'Needs an Orlis PlayPad'); b.appendChild(iconEl('tabletgrip', 96, color('shade.ink'))); el.appendChild(b); }
      if (item.again) el.insertAdjacentHTML('beforeend', `<span class="getpill again">${icon('play')}Play again</span>`);
      if (item.cont){ el.classList.add('cont'); el.insertAdjacentHTML('beforeend', `<span class="hcont">${icon('play')}Continue playing</span>`); el.setAttribute('aria-label', `Continue playing ${item.g.name}`); }   /* (the box's bottom left, 2026-12-15) */
      if (item.kind === 'try') el.insertAdjacentHTML('beforeend', `<span class="getpill">${icon('play')}Try it</span>`);
      if (item.kind === 'game' && item.g.discover) el.insertAdjacentHTML('beforeend', `<span class="getpill dl" aria-label="Downloads when played">${icon('get')}</span><span class="gotbar"><i></i></span>`);
      if (item.kind === 'get' || item.get) el.insertAdjacentHTML('beforeend', `<span class="getpill">${icon('get')}${item.update ? 'Update' : 'Get'}</span><span class="gotbar"><i></i></span>`);
      if (item.kind === 'gift'){ el.classList.add('gift'); el.querySelector('.hname').textContent = ''; el.appendChild(presentEl(item.gift)); }
    } else if (item.kind === 'gift'){
      /* the present for any game: a plain Orlis tile with a fan of mini covers behind the present (no words) */
      el.classList.add('gift', 'any', 'mk'); el.querySelector('.hname').textContent = '';
      el.appendChild(fanEl(pool)); el.appendChild(presentEl(item.gift));
    } else if (item.kind === 'season'){
      /* the bento row's season tile (0150): the season's land, its name and how many games, and the first few covers small along the bottom */
      el.classList.add('bento', 'b2', 'seat'); el.querySelector('.hname').textContent = SEASON_TITLES[item.season];
      const n = h('span', 'bn'); n.textContent = item.n === 1 ? '1 game' : `${item.n} games`; el.appendChild(n);
      el.appendChild(fanEl(item.games)); t.fan = item.games;
      if (seasonWorld) el.style.backgroundImage = `url(${seasonWorld})`;
    } else if (item.kind === 'giftbox'){
      el.classList.add('bento', 'gbox'); el.querySelector('.hname').textContent = item.n === 1 ? '1 gift to open' : `${item.n} gifts to open`;
      el.appendChild(presentEl({ n: 1 }));
    } else if (item.kind === 'door'){
      /* a world door (2026-12-15): its group's colour, ONE picture (the owner, 2026-12-16, "go with one picture": its lead game's cover; Made by us, the painted playroom),
         its name, and how many are new. No count of its games (the owner: "I don't want to say '4 games'"). */
      el.classList.add('door'); el.style.setProperty('--m', color(SECTION_DOT[item.sec] || 'touch.lagoon')); el.querySelector('.hname').textContent = item.title;
      if (item.sec === 'made'){ el.classList.add('made'); el.appendChild(playroomDoor()); }
      else { const cl = h('span', 'dcl'); cl.setAttribute('aria-hidden', 'true'); cl.appendChild(h('i')); el.appendChild(cl); t.dcl = cl; fillDoor(t); }
      if (item.fresh) el.insertAdjacentHTML('beforeend', `<span class="newtag">${item.fresh === 1 ? 'New' : `${item.fresh} new`}</span>`);
      el.setAttribute('aria-label', item.make ? `${item.title}: Make a game` : item.title);
    } else if (item.kind === 'all'){
      el.classList.add('allg'); if (item.wide) el.classList.add('bento', 'b15'); el.insertAdjacentHTML('beforeend', '<span class="agrid" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>'); el.querySelector('.hname').textContent = 'All games';
    } else if (item.kind === 'challenge'){
      /* the Family challenge (ui/family-challenge.js): this week's shared goal, how far the family has got, and the days left; the challenge's game's cover on the right */
      const c = item.ch, g = c.game && pool.find(x => x.id === c.game);
      el.classList.add('chal'); if (c.done) el.classList.add('done');
      el.querySelector('.hname').textContent = c.done ? 'You did it!' : c.text;
      el.insertAdjacentHTML('beforeend', `<span class="chk">Family challenge</span><span class="chn">${c.done ? c.text : `${c.n} of ${c.goal}`} · ${daysLeft(c)}</span><span class="chbar"><i style="width:${Math.round(100 * c.n / c.goal)}%"></i></span>`);
      if (g){ const cv = h('span', 'chcov'); const e = squareOf(g); if (e && e.cover) cv.style.backgroundImage = `url(${e.cover})`; t.chg = g; t.chcov = cv; el.appendChild(cv); }
      else el.insertAdjacentHTML('beforeend', `<span class="chcov star" aria-hidden="true">${icon('star')}</span>`);
      el.setAttribute('aria-label', `Family challenge: ${c.text}. ${c.n} of ${c.goal}, ${daysLeft(c)}`);
    } else if (item.kind === 'fav'){
      /* Favorites (2026-12-16): not a game, so it does not look like one: a soft pink tile, a big heart, its name; it goes down to the Favorites row */
      el.classList.add('favt'); el.querySelector('.hname').textContent = 'Favorites';
      el.insertAdjacentHTML('beforeend', '<span class="fheart" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.1C.9 8.6 2.8 4.5 6.6 4.5c2.2 0 3.6 1.2 4.4 2.5.8-1.3 2.2-2.5 4.4-2.5 3.8 0 5.7 4.1 4.2 7.4C19.5 16.4 12 21 12 21z" fill="currentColor"/></svg></span>');
      el.setAttribute('aria-label', 'Favorites');
    } else if (item.kind === 'settings'){
      /* the Grown-ups row's Settings tile (2026-12-15): opens the profile sheet that Cubo's face top right used to open */
      el.classList.add('settings'); el.querySelector('.hname').textContent = 'Settings';
      el.insertAdjacentHTML('beforeend', `<span class="sgear" aria-hidden="true">${icon('gear')}</span>`);
    } else if (item.kind === 'surprise'){
      /* Surprise me (0156): a game picked at random */
      el.classList.add('surprise'); el.querySelector('.hname').textContent = 'Surprise me';
      el.insertAdjacentHTML('beforeend', '<span class="qm" aria-hidden="true">?</span>');
    } else if (item.kind === 'discover'){
      el.classList.add('disc'); el.insertAdjacentHTML('beforeend', twoSquares('dm')); el.querySelector('.hname').textContent = item.slot ? 'Find new games' : 'Discover';
    } else if (item.kind === 'slot'){
      /* an open slot in Create: a frosted tile, a dashed outline, a plus in a soft disc, "Make a game" (0097) */
      el.classList.add('slot'); if (item.wide) el.classList.add('bento', 'b15'); el.querySelector('.hname').textContent = item.full ? 'Slots full' : 'Make a game';
      /* all three slots used: three little full squares (and one to take away) instead of the plus */
      if (item.full){
        const sf = h('span', 'sfull'); sf.setAttribute('aria-hidden', 'true'); for (let i = 0; i < 3; i++) sf.appendChild(h('i'));
        el.appendChild(sf); el.classList.add('full');
      } else el.insertAdjacentHTML('beforeend', '<span class="plus" aria-hidden="true"></span>');
    } else if (item.kind === 'test'){
      el.classList.add('mk', 'm3'); el.querySelector('.hname').textContent = item.d.name;
      if (item.d.asking) el.insertAdjacentHTML('beforeend', '<span class="gu">Publish?</span>');
    }
    /* (no players badge on the tiles any more: the owner, 2026-12-15, "showing number of players on the thumbnails feels busy"; the players are in the bottom bar below the box and on the loading screen) */
    if (item.cells) el.style.gridColumn = `${item.cells[0]} / ${item.cells[1] + 1}`;
    if (item.slot){ el.setAttribute('data-slot', item.slot); if (item.span > 1){ el.style.gridColumn = `${Number(item.slot.slice(1))} / span ${item.span}`; } else if (el.classList.contains('disc')) el.classList.add('one'); }   /* (one: a Get more games tile one spot wide, whose name wraps: its squares go bottom right) */
    return t;
  };
  rows.forEach((r, ri) => {
    const sec = h('section', 'hsec'), lab = h('div', 'hlab'), row = h('div', 'hrow');
    /* the first row, Play, has no title on Home (0100); every other row, and every Discover row, has one */
    lab.textContent = r.title; if (discovering || titled(r)) sec.append(lab); sec.append(row); rowsEl.appendChild(sec);
    sec.setAttribute('data-row', r.id);
    /* below the bento box, each row's title has its group's colour and its count, as on the All games page (section-colours.js; drawn by the CSS, so the title's words stay the title) */
    const dot = SECTION_DOT[sectionOf(r)];   /* (a group row: its group's colour, a world's the worlds' one) */
    if (bentoOn && dot){ sec.style.setProperty('--m', color(dot)); lab.setAttribute('data-n', String(r.items.filter(it => it.kind === 'game').length || r.items.length)); }
    tiles[ri] = r.items.map((item, ci) => {
      const t = makeTile(item); t.row = ri; t.col = ci; t.sec = sec; t.rowEl = row;
      onPick(t.el, () => activate(t));
      t.el.addEventListener('mousemove', () => { if (!going && !sheet) focusAt({ row: ri, col: ci }, { pointer: true }); });
      t.el.addEventListener('remotefocus', () => focusAt({ row: ri, col: ci }, { remote: true }));
      row.appendChild(t.el);
      return t;
    });
  });
  const items = tiles.flat();
  /* ---------- focus ---------- */
  let pos = startFocus(rows, { session: sessionPick && sessionPick.id, sessionRow: sessionPick && sessionPick.row, all: backFromAll });
  backFromAll = false;
  if (keepAt && Date.now() - keepAt.at < 2000){ const r = rows.findIndex(x => x.id === keepAt.id); if (r >= 0) pos = { row: r, col: Math.min(keepAt.col, rows[r].items.length - 1) }; keepAt = null; }
  const mem = {};
  let going = null, getting = false, bg = 0, lastWorld = null;
  const current = () => tiles[pos.row][pos.col];
  const currentEl = () => current().el;
  ready = true;

  /* The pop-out (0100): the lit tile of a game whose cover recipe has a `popout` gets a layer of pieces over it (ui/popout.js), built when it is first lit once its square cover is there (the vacant
     cover too, for a piece that is also in the cover) and dropped POP_OFF seconds after it loses the light, when the pieces have eased back. The motion itself is CSS on `.htile.on`. Calmer motion:
     no layer at all, only the ring. A game with no recipe (hidden, Store, made) just grows. */
  const popped = new Set();
  function popOn(t){
    /* (no pop-outs any more: the owner, 2026-12-16, "get rid of the animation where things 'pop' out of the game tile"; 0181. The lit tile only rises, with its ring) */
    if (NO_POP || calm || !t || t.item.slot) return;
    if (t.pop){ t.pop.off = null; return; }
    const g = t.item.g;
    if (!g || t.item.kind !== 'game' || g.made || !t.sq) return;
    const layer = pop && pop.popLayer(g.id); if (!layer) return;
    t.pop = { ...layer, off: null };
    t.el.appendChild(layer.el); popped.add(t);
    try { void layer.el.offsetWidth; } catch {}               /* (the tucked look is laid out first, so the step out is a transition) */
    layer.el.classList.add('go');
  }
  function syncPops(lit){
    for (const t of popped) if (t !== lit && t.pop && t.pop.off == null) t.pop.off = clock + POP_OFF;
    popOn(lit);
    clearTitles(lit);
  }
  /* A row's title never sits under a pop-out piece (popout.js titleShift): when the lit tile is the first of its row and its pieces would cover the title, the title slides right, clear of them
     (`--tx`, in units, eased by the CSS); every other title stays at the left. */
  function clearTitles(lit){
    /* (every tile is square now, Discover too: 0102) */
    tiles.forEach((rowTiles, k) => {
      const lab = rowTiles[0].sec.querySelector('.hlab');
      if (!lab) return;
      let dx = 0;
      if (lit && pop && !calm && lit.row === k && lit.col === 0 && titled(rows[k]) && lit.item.kind === 'game' && !lit.item.g.made){
        const w = lab.offsetWidth && innerHeight ? lab.offsetWidth / (innerHeight / 100) : rows[k].title.length * 1.7;
        dx = pop.titleShift(lit.item.g.id, { width: w });
      }
      lab.style.setProperty('--tx', String(dx)); lab.setAttribute('data-tx', String(dx));
    });
  }
  const dropPops = () => {
    for (const t of [...popped]) if (t.pop && t.pop.off != null && clock >= t.pop.off){
      t.pop.el.remove(); t.pop = null; popped.delete(t);
    }
  };

  /* The art cross-fades: the new picture fades in over the old one, which stays whole under it until the new one is fully there (so there is never a dip to the dark between two
     pictures); each drifts the other way (a pan and a zoom, hpan in clean-home.css; `was` keeps the one leaving where it is). */
  const softs = new Map();
  let settle = null, clock = 0, lastMove = -1, litAt = 0, litEl = null;
  const dirOf = (id) => ([...String(id)].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 2 ? 1 : -1);
  /* the highlighted game's art, blurred and dimmed (the owner chose "the game's world, blurred", 2026-12-12): drawn down to 40 x 24 and back up to 160 x 96 (a soft blur
     with no filter), a dark veil over it; once per picture. done(dataUrl) is called when it is made; it returns it at once when it was made before. */
  const softOf = (url, done) => {
    if (softs.has(url)) return softs.get(url);
    if (typeof Image === 'undefined' || typeof document === 'undefined') return url;   /* (nowhere to make it: the picture as it is) */
    const im = new Image();
    im.onload = () => {
      const a = document.createElement('canvas'); a.width = 40; a.height = 24;
      const b = document.createElement('canvas'); b.width = 160; b.height = 96;
      const ga = a.getContext('2d'), gb = b.getContext('2d'); if (!ga || !gb) return;
      ga.imageSmoothingQuality = 'high'; ga.drawImage(im, 0, 0, 40, 24);
      gb.imageSmoothingQuality = 'high'; gb.drawImage(a, 0, 0, 160, 96);
      gb.fillStyle = SOFT_VEIL; gb.fillRect(0, 0, 160, 96);
      let u = ''; try { u = b.toDataURL('image/jpeg', 0.85); } catch { u = url; }
      softs.set(url, u); done(u);
    };
    im.src = url;
    return null;
  };
  const setWorld = (url, id = '') => {
    if (url === lastWorld) return;
    lastWorld = url; bg ^= 1;
    const on = layers[bg], off = layers[bg ^ 1];
    /* (the season's land is shown sharp, dimmed by the scrim; a game's art is blurred) */
    const soft = url && (url === seasonLand ? url : softOf(url, (u) => { if (lastWorld === url) on.style.backgroundImage = `url(${u})`; }));
    on.style.backgroundImage = soft ? `url(${soft})` : '';
    on.style.setProperty('--dir', dirOf(id)); on._dir = dirOf(id); on._t0 = clock; on.style.transform = '';
    on.classList.toggle('plain', !url);
    on.classList.remove('was'); on.classList.add('on');
    off.classList.remove('on'); off.classList.add('was');
    if (settle) clearTimeout(settle);
    settle = setTimeout(() => { settle = null; layers.forEach(l => { if (!l.classList.contains('on')) l.classList.remove('was'); }); }, 600);
  };
  /* The slow drift of the art, the lit tile's bob and the down arrow's, moved from the page's tick (the main loop's 30 a second; here 5 a second, together, so few frames are made only for them). A pan of 6.4% and a zoom
     from 1.10 to 1.15 over 22 s, there and back, each picture its own way; the tile rises and falls by half a unit every 2.4 s. Reduced motion: neither. */
  const still = reduced();
  const smooth = (x) => x * x * (3 - 2 * x);
  function drift(){
    const l = layers.find(x => x.classList.contains('on'));
    if (l && l._dir){
      const ph = ((clock - l._t0) / 22) % 2, p = smooth(ph < 1 ? ph : 2 - ph);
      l.style.transform = `translate(${(l._dir * (-3.2 + 6.4 * p)).toFixed(3)}%, ${(-1.2 * p).toFixed(3)}%) scale(${(1.1 + 0.05 * p).toFixed(4)})`;
    }
    more.style.translate = `0 calc(var(--u)*${(0.3 - 0.3 * Math.cos(clock / 1.6 * Math.PI * 2)).toFixed(3)})`;
    if (litEl){
      const k = Math.max(0, Math.min(1, (clock - litAt) / 0.4)), v = -0.5 * k * (0.5 - 0.5 * Math.cos((clock - litAt) / 2.4 * Math.PI * 2));
      litEl.style.translate = `0 calc(var(--u)*${v.toFixed(3)})`;
      /* the pop-out's pieces bob a little too, each out of step with the others (about 0.45 unit, 5 px at 1080) */
      const lt = items.find(x => x.el === litEl);
      if (lt && lt.pop) for (const pc of lt.pop.pieces) pc.el.style.translate = `0 calc(var(--u)*${(Math.sin(clock * 2.2 + pc.phase) * 0.45 * k).toFixed(3)})`;
    }
  }
  /* the name, the line and the players come in with a short rise each time the highlight moves */
  const riseIn = () => {
    info.classList.remove('in');
    try { void info.offsetWidth; } catch {}
    info.classList.add('in');
  };
  function paintHero(t){
    const it = t.item, hero = heroOf(it, { blurb: it.g ? (BLURB[it.g.id] || (it.g.store && it.g.store.blurb) || '') : '', cap: pose.cap });
    /* Home (0100): the name only, small, top left, with the players icon and number right next to it; no blurb. Discover is the same (0102).
       Below the bento box (consistency audit, 2026-12-15): the name, its one line and the players are a bar along the bottom, as on the All games page (clean-home.css .hgrid .hinfo). */
    blurb.textContent = bentoOn && !discovering ? hero.line : '';
    head.textContent = hero.name;
    riseIn();
    /* the "how you play" row: players (the people icon and the number), then PlayPad (0052, 0054); both icons white here. On Home only the players (0100). */
    how.textContent = '';
    for (const x of it.g ? howYouPlay(it.g, { cap: pose.cap }).filter(x => x.id === 'players') : []){
      const e = h('span', 'hhow hh-' + x.id); e.appendChild(iconEl(x.icon, x.icon === 'tabletgrip' ? 128 : 96, color('earth.snow'))); e.append(x.text);
      if (x.label) e.setAttribute('aria-label', x.label);
      how.appendChild(e);
    }
    /* how many times it was played on this TV (the owner, 2026-12-16), after the players; none for a game never played here */
    const pl = it.g && !it.g.discover && (it.kind === 'game') ? playsLine(playsMap()[it.g.id] || (played[it.g.id] ? 1 : 0)) : null;
    if (pl){ const e = h('span', 'hhow hh-plays'); e.innerHTML = icon('play'); e.append(pl.text); e.setAttribute('aria-label', pl.label); how.appendChild(e); }
    s.style.setProperty('--accent', it.g ? iconOf(it.g).cols[0] : 'var(--violet)');
    if (seasonLand) setWorld(seasonLand, 'season');
    else setWorld(it.g ? worldOf(it.g) : null, it.g ? it.g.id : 'discover');
  }
  heroAgain = () => { try { paintHero(current()); } catch (e){} };
  let shown = 0;               /* (the row the page is scrolled to: the mouse can light a tile in another row) */
  function layout(){
    const big = bigHero(pos, rows, bigRows), r = shown = pos.row;
    /* the bento Home (0156): on the box, the box fills the screen (at BENTO_Y) and the next row peeks at the bottom edge; below it the box is gone and the rows are as on today's Home, without Cubo */
    /* (with the section rows, Home is the box AND the first row under it, across the whole screen: left and right in that row stay on Home; Down from it is the rows below,
       the next row at the top; the owner, 2026-12-16) */
    const onBox = bentoOn && rows[0].id === 'bento' && (r === 0 || (grows && r === 1));
    if (bentoOn) s.classList.toggle('deep', !onBox);
    more.classList.toggle('on', bentoOn && !discovering && r < rows.length - 1);
    const grid = bentoOn && rows[0].id === 'bento' && !onBox && !discovering;
    s.classList.toggle('hgrid', grid);
    s.classList.toggle('rest', big); s.classList.toggle('scrolled', !big);
    /* the rows (0097): the focused row at full size, the other rows smaller (.cur is the big one); the rows above scroll up off screen, the one below only
       peeks at the bottom edge, any more are below the screen (rowY: any number of rows). Each row's place is its --y, and moves with a smooth slide. Discover is the same. */
    rowsEl.style.setProperty('--first', Math.max(0, r - 1));
    tiles.forEach((rowTiles, k) => {
      const sec = rowTiles[0].sec;
      /* (below the box, the grid: every row small, three whole and a fourth partly in view; home-model.js gridY) */
      /* (the section rows, 2026-12-16: on the box only the first row shows, under it; below the box each row a title over its games, three in view and a fourth peeking, the
         rows above gone up off the screen: GROW_*) */
      /* (the section rows scroll as one page, 2026-12-16, the owner: "the season row on the Home screen should be the first row, so the transition is seamless": the box, Cubo and
         every row move up together by the same distance, so the row under the box slides up into first place, where it was, not in from elsewhere) */
      const lift = grows && !onBox ? (GROW_UNDER - GROW_TOP) + GROW_STEP * (r - 1) : 0;
      const y = grows ? (k === 0 && rows[0].id === 'bento' ? BENTO_Y - lift : GROW_UNDER + GROW_STEP * (k - 1) - lift) : bentoOn && k === 0 && rows[0].id === 'bento' ? (onBox ? BENTO_Y : -130) : grid ? gridY(k, r) : rowY(k, r);
      sec.style.setProperty('--y', y); sec.classList.toggle('cur', k === r);
      sec.classList.toggle('away', grows ? (k === 0 ? !onBox : (!onBox && k < r) || y > 100) : grid ? k === 0 || !gridShown(k, r) : !rowShown(k, r)); sec.classList.toggle('peeking', !grid && k === r + 1);
      sec.classList.remove('peek');
    });
  }
  function slide(t){
    if (!t) return;
    if (t.item.slot){ t.rowEl.style.transform = ''; return; }     /* (the bento box fits the screen: it never slides) */
    /* (the row is drawn ROW_BIG times its size, the slide inside that scale: measure in the row's own units) */
    const k = discovering || grows ? 1 : s.classList.contains('hgrid') ? GRID_SCALE : ROW_BIG, view = (box.clientWidth - t.rowEl.offsetLeft) / k;
    const over = t.el.offsetLeft + t.el.offsetWidth * (grows ? 1.3 : s.classList.contains('hgrid') ? GRID_LIT + 0.5 : 1.3) - view;   /* (below the box the lit tile is GRID_LIT wide) */
    t.rowEl.style.transform = `translateX(${-Math.max(0, over)}px)`;
  }
  function focusAt(p, { pointer = false, remote: fromRemote = false, quiet = false } = {}){
    if (pos.row === p.row && pos.col === p.col && !quiet){ return; }
    const was = pos; pos = p; mem[p.row] = p.col;
    items.forEach(t => t.el.classList.toggle('on', t.row === p.row && t.col === p.col));
    const t = current();
    syncPops(t);
    paintHero(t);
    /* the mouse only lights a tile, it never scrolls the page (or the next row comes under it, is lit, and scrolls again, on and on): its wheel does that */
    if (pointer) tiles.forEach((row, k) => row[0].sec.classList.toggle('cur', k === p.row)); else layout();
    slide(t);
    if (litEl && litEl !== t.el) litEl.style.translate = '';
    litEl = still ? null : t.el; litAt = clock + 0.3;       /* (the bob starts a moment after the lift) */
    if (!fromRemote) remote.mark(t.el); else remote.mark(t.el);
    if (t.item.g && t.item.kind === 'game') sessionPick = { id: t.item.g.id, row: rows[t.row].id };
    if (!quiet && was !== p){ sfx.nav(); ambience.lift(); }
  }

  /* ---------- picking ---------- */
  const surprise = () => { const list = pool.filter(x => x.id !== lastId); const any = list.length ? list : pool; return any.length ? any[Math.floor(Math.random() * any.length)] : null; };
  async function activate(t){
    if (going || getting || sheet) return;
    let it = t.item;
    focusAt({ row: t.row, col: t.col }, { quiet: true, pointer: true });
    sfx.select();
    if (it.kind === 'discover') return nav.store && nav.store();
    if (it.kind === 'all' || it.kind === 'season') return nav.all && nav.all();
    /* a world door: All games with only its group (a Made by us door with no made games yet: Create) */
    if (it.kind === 'door') return it.make ? nav.create && nav.create() : nav.all && nav.all(it.key);
    /* the bento row's gifts tile: up to the gifts row, the first present */
    if (it.kind === 'giftbox'){ const r = rows.findIndex(x => x.id === 'gifts'); return r >= 0 && focusAt({ row: r, col: 0 }, { remote: true }); }
    if (it.kind === 'slot') return nav.create && nav.create();
    if (it.kind === 'settings') return openMe();
    /* the Favorites tile: down to the Favorites row */
    if (it.kind === 'fav'){ const r = rows.findIndex(x => x.group === 'fav'); if (r >= 0) return focusAt({ row: r, col: 0 }, { remote: true }); return; }
    /* the Family challenge: its game, or (a challenge any game counts for) All games */
    if (it.kind === 'challenge'){ const cg = it.ch.game && pool.find(x => x.id === it.ch.game); if (!cg) return toAllGames ? toAllGames() : grows ? focusAt({ row: 1, col: 0 }, { remote: true }) : null; it = { kind: 'game', g: cg }; }
    /* the present for any game: any game will do, so Home's next row is where to pick (All games when there is the page) */
    if (it.kind === 'gift' && it.any) return toAllGames ? toAllGames() : focusAt({ row: Math.min(pos.row + 1, rows.length - 1), col: 0 }, { remote: true });
    if (it.kind === 'test') return tryDraft(it.d);
    if (it.kind === 'try') return trySent(it.g.discover);
    /* Surprise me (0156): any of the family's games but the one last played */
    let g = it.kind === 'surprise' ? surprise() : it.g;
    if (!g) return;
    /* one from Discover is got first, with its progress on the tile */
    if (it.kind === 'get' || (it.kind === 'gift' && it.get) || g.discover){
      getting = true; t.el.classList.add('getting');
      try { g = await library.install(g.discover, (p) => { const pct = `${Math.round(p * 100)}%`; t.el.style.setProperty('--got', pct); t.el.dataset.got = pct; }); sfx.gold?.(); }
      catch (e){ getting = false; t.el.classList.remove('getting'); t.el.style.removeProperty('--got'); toast(e.message || 'That didn’t download. Try again.', { bad: true }); return; }
      getting = false; t.el.classList.remove('getting');
    }
    going = { t: 0, g };
    s.classList.add('launching');        /* (a pop-out's pieces fade, so none hangs above the growing cover) */
    remember(g.id, !!g.made);
    /* the standard way into a game (0117): the Orlis backdrop fades in over Home, with the game's name and how many play on it */
    launch.begin({ g, from: t.el, cubo: cuboNow && cuboNow() });
  }
  /* the owner tries a game a creator sent (not kept; played long enough, it can be approved on the management page) */
  const trySent = async (e) => {
    if (going || getting) return;
    toast(`Getting ${e.name}…`);
    try { const game = await tryIt(e); sfx.gold?.(); onPlay(game); }
    catch (err){ toast(err.message || 'That didn’t start.', { bad: true }); }
  };
  /* a creator's game on this TV to try: a grown-up answers the Publish question here */
  const tryDraft = async (d) => {
    if (going || getting) return;
    toast(`Getting ${d.name}…`);
    try {
      const game = await library.preview({ id: d.id, version: d.version, sha256: d.sha256, draft: true });
      game.back = () => nav.home && nav.home();
      sfx.gold?.(); onPlay(game);
    } catch (e){ toast(e.message || 'That didn’t start.', { bad: true }); }
  };

  /* ---------- the remote's up and down (left and right are remote.js's: the nearest tile that way) ---------- */
  const ARROWS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
  const inTop = () => !!remote.cur && !!remote.cur.closest && remote.cur.closest('.htop') === top;
  /* up from the first row reaches Cubo's face (the profile button); down from there goes back */
  const toFace = () => {
    if (noFace) return;
    items.forEach(x => x.el.classList.remove('on'));
    syncPops(null);
    remote.mark(me); sfx.nav();
  };
  /* Left from the bento's left edge: Cubo (0173). On him: Right goes back to the tile the light came from, Up to Cubo's face, OK opens the closet */
  const onCubo = () => !!cuboBtn && remote.cur === cuboBtn;
  const toCubo = () => {
    items.forEach(x => x.el.classList.remove('on'));
    syncPops(null);
    remote.mark(cuboBtn); sfx.nav();
  };
  /* the closet: the bento box turns into it, and back */
  const bentoRect = () => {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    items.filter(t => rows[t.row] && rows[t.row].id === 'bento').forEach(t => { const r = t.el.getBoundingClientRect(); if (!r.width) return; x0 = Math.min(x0, r.left); y0 = Math.min(y0, r.top); x1 = Math.max(x1, r.right); y1 = Math.max(y1, r.bottom); });
    return x1 > x0 ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : null;
  };
  function openCubo(){
    if (closet || going || getting || sheet || !cuboBtn) return;
    sfx.select();
    closet = openCloset({ profile: account.current || who, home: s, cuboEl: cuboBtn, boxRect: bentoRect(), onClosed: () => {
      closet = null;
      if (!s.isConnected) return;
      /* another profile picked in the closet (the owner, 2026-12-15): Home is drawn again for the one now playing */
      if (onFresh && who && account.current && account.current.id !== who.id){ onFresh(); return; }
      /* Cubo's face, top right, in his new colour too */
      const fresh = faceOf(account.current || who, 160, { tile: false, bare: true }), slot = me.querySelector('.hface');
      if (slot){ slot.textContent = ''; slot.appendChild(fresh); faceCv = fresh; }
      remote.mark(cuboBtn);
    } });
  }
  /* the tile of row r right under the lit one on screen (down out of the box: the owner, 2026-12-21, "the cursor should stay in the same position") */
  const midX = (el) => { const b = el.getBoundingClientRect(); return b.left + b.width / 2; };
  const under = (r) => { const x = midX(currentEl()), d = tiles[r].map(t => Math.abs(midX(t.el) - x)); return d.indexOf(Math.min(...d)); };
  let boxAnchor = {};          /* (the bento box: the column and row the highlight came in on, home-model.js bentoMove) */
  /* ---------- the category menu (2026-12-15, the owner: "categories to the left ... on a hidden menu"): below the box, Left from a row's first tile slides it in and the
     rows over to the right (the owner, 2026-12-27, "Games slide over"): Home first (the box and the row under it), then one line per row below (its colour, icon and title), and Settings at the bottom (Cubo's profile sheet: who is playing, the camera, settings). Up and Down move, OK jumps to that row's
     first tile (or opens Settings), Right closes it. A small tab on the left edge says it is there. ---------- */
  let cats = null, catAt = 0, catsFromCubo = false;
  const catsEl = bentoOn && !discovering ? h('div', 'hcats') : null;
  if (catsEl){
    const tab = h('i', 'hcatstab'); tab.setAttribute('aria-hidden', 'true'); s.appendChild(tab);
    const line = (title, ic, cls, pick) => {
      const b = button(title, 'hcat' + cls);
      b.insertAdjacentHTML('afterbegin', icon(ic)); onPick(b, pick); catsEl.appendChild(b);
      return b;
    };
    rows.forEach((r, ri) => {
      if (r.group === 'jump') return;      /* (it is on Home, under the box) */
      const k = sectionOf(r), b = line(k === 'bento' ? 'Home' : r.title, SECTION_ICON[k] || 'star', '', () => { catsFromCubo = false; closeCats(); focusAt({ row: ri, col: 0 }, { remote: true }); });
      b.catRow = ri; b.style.setProperty('--m', color(SECTION_DOT[k] || 'touch.skyBlue'));
    });
    catsEl.appendChild(h('i', 'hcatsep'));
    line('Settings', 'gear', ' set', () => { closeCats(); openMe(); });
    s.appendChild(catsEl);
  }
  const catBtns = () => catsEl ? [...catsEl.querySelectorAll('.hcat')] : [];
  function openCats(){
    if (!catsEl) return;
    catsFromCubo = onCubo();
    cats = catsEl; catsEl.classList.add('open'); s.classList.add('catsopen');
    items.forEach(x => x.el.classList.remove('on')); syncPops(null);
    catAt = Math.max(0, catBtns().findIndex(b => b.catRow === pos.row));
    remote.mark(catBtns()[catAt]); sfx.nav();
  }
  function closeCats(){
    if (!cats) return;
    cats = null; catsEl.classList.remove('open'); s.classList.remove('catsopen');
    if (catsFromCubo && cuboBtn){ catsFromCubo = false; toCubo(); return; }
    focusAt(pos, { remote: true, quiet: true });
  }
  const keys = (e) => {
    const dir = ARROWS[e.key];
    const pad = e.key === 'GamepadSelect' || e.key === 'PageUp' || e.key === 'PageDown';   /* a controller's Select, L and R (0101) */
    if (!(dir || pad) || !s.isConnected || sheet || going || document.querySelector('.dim:not(.lost)')) return;
    if (pad){
      e.preventDefault(); e.stopImmediatePropagation(); document.body.classList.add('remote'); remote.lastKey++;
      if (e.key === 'GamepadSelect'){ sfx.select?.(); openMe(); return; }
      if (inTop()) return;
      const to = jumpRow(rows, pos, e.key === 'PageUp' ? 'up' : 'down');
      if (to) focusAt(to, { remote: true });
      return;
    }
    const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); document.body.classList.add('remote'); remote.lastKey++; };
    if (cats){
      stop();
      const bs = catBtns();
      if (dir === 'up' || dir === 'down'){ catAt = Math.max(0, Math.min(bs.length - 1, catAt + (dir === 'up' ? -1 : 1))); remote.mark(bs[catAt]); sfx.nav(); }
      else if (dir === 'right') closeCats();
      return;
    }
    /* on the top (Cubo's face): Left and Right are the remote's own nearest-button, Down goes back into the page, Up stays */
    if (inTop()){
      if (dir === 'down'){ stop(); focusAt(pos, { remote: true, quiet: true }); }
      else if (dir === 'up') stop();
      return;
    }
    if (onCubo()){
      stop();
      if (dir === 'right') focusAt(pos, { remote: true, quiet: true });
      else if (dir === 'up') toFace();
      /* Down from Cubo: the first door, under him (the doors box, 2026-12-15), else the rows below the box */
      else if (dir === 'down' && bentoOn && rows[0].id === 'bento'){
        const d = rows[0].items.findIndex(it => it.kind === 'door');
        if (d >= 0) focusAt({ row: 0, col: d }, { remote: true }); else if (rows[1]) focusAt({ row: 1, col: 0 }, { remote: true });
      }
      /* Left from Cubo, at the screen's edge: the side menu, with Settings at its bottom (the doors box has no rows of its own below to open it from) */
      else if (dir === 'left' && catsEl) openCats();
      return;
    }
    /* in the bento box (0156): the nearest tile that way inside the box; down past its bottom, the rows; up past its top, Cubo's face (the profile button); left past its left edge, Cubo (0173) */
    if (bentoOn && rows[pos.row].id === 'bento'){
      stop();
      const next = bentoMove(rows[pos.row].items, pos.col, dir, boxAnchor);
      if (next){ focusAt({ row: pos.row, col: next.idx }, { remote: true }); boxAnchor = { ...boxAnchor, ...Object.fromEntries(Object.entries(next.anchor).filter(([, v]) => v != null)) }; }
      else if (dir === 'down' && rows[pos.row + 1]) focusAt({ row: pos.row + 1, col: under(pos.row + 1) }, { remote: true });
      /* down past the doors: All games, the whole library, right below Home (the owner, 2026-12-15) */
      else if (dir === 'down' && toAllGames){ sfx.nav(); toAllGames(null, { below: true }); }
      else if (dir === 'up') toFace();
      else if (dir === 'left' && cuboBtn) toCubo();
      return;
    }
    if (dir === 'left' && catsEl && pos.col === 0 && rows[pos.row].id !== 'bento'){ stop(); openCats(); return; }
    if (dir === 'left' || dir === 'right') return;   /* (remote.js: the nearest tile that way) */
    const to = step(rows, pos, dir, mem);
    stop();
    if (to) focusAt(to, { remote: true });
    else if (dir === 'down' && bentoOn && !discovering && toAllGames){ sfx.nav(); toAllGames(null, { below: true }); }   /* (below the last row: All games, when Home has no section rows) */
    else if (dir === 'up') toFace();
  };
  addEventListener('keydown', keys, true);
  /* the mouse wheel: one row at a time (the box and the row under it are one screen), at most one per slide */
  let wheelAt = 0;
  s.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaY) < 4 || e.timeStamp - wheelAt < 450 || going || getting || sheet || cats || closet || document.querySelector('.dim:not(.lost)')) return;
    const first = grows ? 1 : 0, to = Math.max(shown, first) + Math.sign(e.deltaY);
    if (to < first) return;
    wheelAt = e.timeStamp;
    if (rows[to]) focusAt({ row: to, col: under(to) }, { remote: true });
    else if (bentoOn && !discovering && toAllGames){ sfx.nav(); toAllGames(null, { below: true }); }
  }, { passive: true });

  /* ---------- the first look ---------- */
  focusAt(pos, { quiet: true });
  slide(current());
  ambience.start();
  /* this week's featured, gifts and the family's made games, fresh from the server (shown again if they changed - not mid-pick); the redraw keeps the focus (sessionPick, or the All games tile). */
  const freshAnswer = (changed) => {
    if (!changed || !onFresh || going || getting || !s.isConnected) return;
    if (rows[pos.row]) keepAt = { id: rows[pos.row].id, col: pos.col, at: Date.now() };
    onFresh();
  };
  if (onFresh && !discovering && !waiting && account.signedIn) creations.refresh().then((changed) => freshAnswer(changed), () => {});
  if (onFresh) week.refresh().then(changed => freshAnswer(changed), () => {});
  /* the launch sting is opened now, so it plays on time when a game is picked */
  try { songPlayer.prepareShot(STING); } catch {}
  /* the other games' big art, baked one at a time while nobody is waiting (each only once: worldOf keeps it), so moving the highlight never stops to paint */
  const toBake = [...new Map(items.filter(t => t.item.g && !t.item.g.made).map(t => [t.item.g.id, t.item.g])).values()];
  let bakeT = null, left = false;
  const bakeNext = () => { bakeT = null; const g = toBake.shift(); if (!g || left) return; try { worldOf(g); } catch {} bakeT = setTimeout(bakeNext, 600); };
  bakeT = setTimeout(bakeNext, 1800);
  /* the pictures still to make (one at a time, between frames) */
  const gamesHere = [...new Map([...items.filter(t => t.item.g && !t.item.g.made).map(t => t.item.g), ...items.flatMap(t => t.dcl ? t.item.games.filter(g => !g.made) : [])].map(g => [g.id, g])).values()];
  const repaint = (g) => items.forEach(t => { if (t.dcl && t.item.games.some(x => x.id === g.id)) fillDoor(t); if (t.item.g && t.item.g.id === g.id) paintTile(t); else if (t.chg && t.chg.id === g.id){ const e = squareOf(g); if (e && e.cover) t.chcov.style.backgroundImage = `url(${e.cover})`; } else if (t.item.any || t.fan){ const fan = t.el.querySelector('.gfan'); if (fan) fillFan(fan, t.fan || pool); } });
  /* The square covers (ui/squares.js), the lit game's first, then the rest in the order they are on the page, one at a time between frames; a game that
     has no art of its own still gets its picture saved (makeShots), and its square is made again from it. */
  const stopShots = makeShots(gamesHere.filter(g => !hasArt(g.id)), (g) => { makeSquare(g); repaint(g); });
  /* the covers of the tiles on screen are made now, before the page is first painted, so Home appears whole, all at once (the owner, 2026-12-17: "I want everything to appear
     at once (all times)"); each is made once and kept, so after the first Home this finds them made. The rest (below the screen) follow one at a time. */
  const onScreen = [];
  {
    const seen = new Set();     /* (on screen: the box and the row under it, as far as the screen's width shows: the page is not laid out yet, so by place, not by position) */
    for (const t of items){
      const g = t.item && t.item.g;
      if (!g || g.made) continue;
      if (t.row > 1 || t.col > 8) continue;
      onScreen.push(t);
      if (seen.has(g.id) || squareOf(g)){ pictureReady(squareOf(g)?.cover); continue; }
      seen.add(g.id);
      try { if (makeSquare(g)) repaint(g); } catch { /* (a cover that cannot be drawn leaves the tile's gradient) */ }
    }
  }
  const lead = items[0] && pos ? current().item.g : null;
  const sqq = makeSquares(lead ? [lead, ...gamesHere.filter(g => g !== lead)] : gamesHere, repaint);
  const beta = typeof window === 'undefined' || !window.ORLIS_LABEL || window.ORLIS_LABEL.beta;
  if (beta) s.appendChild(h('div', 'buildstamp', typeof __BUILD__ === 'string' ? __BUILD__ : 'dev'));
  /* straight after power-on: Home arrives under the opening doors (the Season window, ui/intro.js) */
  if (!discovering) introArrive(s, () => onScreen.every(t => t.el.classList.contains('covered') && pictureReady(t.sq && t.sq.cover)),
    () => !season || (s.classList.contains('landed') && pictureReady(seasonLand)));   /* (it waits, a moment at most, for the cover pictures still loading) */

  return {
    /* the remote's Back on Home (main.js): Home's own category menu, if open, closes first (true); only then does Back ask "Quit Orlis?" */
    back(){ if (!cats) return false; sfx.back?.(); closeCats(); return true; },
    leave(){ left = true; if (closet){ closet.__closet.close(); closet.remove(); closet = null; } if (cuboT) clearInterval(cuboT); clearTimeout(seaT); clearTimeout(bakeT); clearTimeout(settle); stopShots(); sqq.stop(); idleFace.stop(); if (DEV_HOOK) delete window.__cuboFace; removeEventListener('keydown', keys, true); },
    get focus(){ return items.indexOf(current()); },
    get pos(){ return pos; },
    /* the element of a game's tile on this page, where it would shrink back to (0095): the one picked this session if it is on this page, else the first */
    tileOf(id){
      const all = items.filter(t => t.item.g && t.item.g.id === id);
      return (all.find(t => t.row === pos.row && t.col === pos.col) || all[0] || { el: null }).el;
    },
    /* (for the tests and the pictures) */
    focusAt, rows, items, toFace, toCubo, openCubo, get closet(){ return closet; },
    tick(dt){
      clock += dt;
      if (popped.size) dropPops();
      if (!still && clock - lastMove >= 0.19){ lastMove = clock; drift(); }
      if (going){
        going.t += dt;
        if (going.t >= LAUNCH){ ambience.stop(); const g = going.g; going = null; onPlay(g); }
      }
    },
    draw(){}
  };
}
