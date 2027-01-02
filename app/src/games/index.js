/* The catalogue. A game is a module with metadata plus create(playerCount),
   returning an object with step/draw/hud/tally/winner/value. The shell owns
   the camera, the clock, the HUD, pausing and every screen around the round -
   adding a game means adding its folder, a line in SOURCES and in its list
   below, and running node tools/build-catalogue.mjs (tools/new-game.mjs does all
   three). SOURCES and LABS are in A to Z order, a line a game, so two games
   made at once do not land on the same line. */
import DATA from './catalogue.gen.json' with { type: 'json' };

/* Each game's code, loaded only when the game starts (loadGame): at start the app has only the catalogue, what each game is (its name, moods,
   colours, players: catalogue.gen.json, written from the games by `node tools/build-catalogue.mjs`), so 500 games cost Home no more than 30. */
export const SOURCES = {
  'apple-catch': () => import('./apple-catch/game.js'),
  'basketball-shootout': () => import('./basketball-shootout/game.js'),
  'big-sticky': () => import('./big-sticky/game.js'),
  'big-swing': () => import('./big-swing/game.js'),
  'boo-who': () => import('./boo-who/game.js'),
  'bowling-bash': () => import('./bowling-bash/game.js'),
  'crowd-cubo': () => import('./crowd-cubo/game.js'),
  'crumb-clash': () => import('./crumbs/versus.js'),
  'crumbs': () => import('./crumbs/game.js'),
  'cubo-board': () => import('./cubo-board/game.js'),
  'cubo-board-3d': () => import('./cubo-board/game3d.js'),
  'cubo-boxing': () => import('./cubo-boxing/game.js'),
  'cubo-putt': () => import('./cubo-putt/game.js'),
  'garden-grow': () => import('./garden-grow/game.js'),
  'glow-beats': () => import('./glow-beats/game.js'),
  'goalie-rush': () => import('./goalie-rush/game.js'),
  'hedgehog-hollow': () => import('./hedgehog-hollow/game.js'),
  'ice-hop': () => import('./ice-hop/game.js'),
  'keep-it-up': () => import('./keep-it-up/game.js'),
  'last-known-position': () => import('./last-known-position/game.js'),
  'leaf-pile': () => import('./leaf-pile/game.js'),
  'lost-alien-ship': () => import('./lost-alien-ship/game.js'),
  'mirror-cubo': () => import('./labs/mirror-cubo.js'),
  'mirror-me': () => import('./mirror-me/game.js'),
  'move-train': () => import('./move-train/game.js'),
  'museum-heist': () => import('./museum-heist/game.js'),
  'ninja-course': () => import('./ninja-course/game.js'),
  'pad-lab': () => import('./labs/pad-lab.js'),
  'paint-plane': () => import('./paint-plane/game.js'),
  'phone-cam': () => import('./labs/phone-cam.js'),
  'pips-way-home': () => import('./pips-way-home/game.js'),
  'pop-party': () => import('./pop-party/game.js'),
  'ptero-flight': () => import('./ptero-flight/game.js'),
  'puff-up': () => import('./puff-up/game.js'),
  'puffy-bump': () => import('./puffy-bump/game.js'),
  'racket-rally': () => import('./racket-rally/game.js'),
  'robot-rope': () => import('./robot-rope/game.js'),
  'sandcastle-guard': () => import('./sandcastle-guard/game.js'),
  'save-the-harvest': () => import('./save-the-harvest/game.js'),
  'sky-painter': () => import('./sky-painter/game.js'),
  'sleepy-bear': () => import('./sleepy-bear/game.js'),
  'snowman-rescue': () => import('./snowman-rescue/game.js'),
  'spring-sandbox': () => import('./spring-sandbox/game.js'),
  'stack-it-high': () => import('./stack-it-high/game.js'),
  'strike-a-pose': () => import('./strike-a-pose/game.js'),
  'summer-sandbox': () => import('./summer-sandbox/game.js'),
  'telephone-dance': () => import('./telephone-dance/game.js'),
  'tiny-dash': () => import('./tiny-dash/game.js'),
  'tumble-town': () => import('./tumble-town/game.js'),
  'turbo-cubo': () => import('./turbo-cubo/game.js'),
  'turbo-cubo-painted': () => import('./turbo-cubo/painted/game.js'),
  'two-headed-cubo': () => import('./two-headed-cubo/3d/game.js'),
  'two-headed-cubo-2d': () => import('./two-headed-cubo/game.js'),
  'two-headed-cubo-painted': () => import('./two-headed-cubo/painted/game.js'),
  'white-water': () => import('./white-water/game.js')
};
/* a game's catalogue entry (a copy, so filling it in never changes the data) */
const entry = (id) => ({ ...(DATA[id] || { id }) });

/* (Rapid Riders (white-water) and Pterry Flight in 3D left LABS for Home on 2026-12-09 (the owner, 0136). The 3D Pterry Flight took the painted one's place and its id,
   'ptero-flight', so covers, Featured slots and what a family has played carry over; the painted game (ptero-flight.js) stays as its no-WebGL picture and is listed nowhere.)
   (Animal Gym was removed on 2026-12-11 (the owner, from the asset review: "I don't like the animal gym game, so I want to remove it and all its assets").)
   (Rocket Race was removed on 2026-12-08 (the owner): White Water replaces it.) */
/* (Big Swing, Apple Catch and Toy Works left LABS for Home on 2026-12-15 (the owner, 0176), so the season Featured picks that name them show for every family.) */
/* (Every LABS game left LABS for Home on 2026-12-16 (the owner: "I want to show them all"); Pop Party 2.5D was deleted the same day (the owner: "Delete pop party 2.5d").
   Cubo's Board Game opens in 3D itself (0216), so its older 3D entry is not listed twice: it stays a fixture, opened with ?game=cubo-board-3d.) */
export const GAMES = [
  'pop-party', 'white-water', 'sleepy-bear', 'leaf-pile', 'stack-it-high', 'sky-painter', 'keep-it-up', 'ptero-flight', 'save-the-harvest', 'big-swing', 'apple-catch',
  'strike-a-pose', 'last-known-position', 'tiny-dash', 'ninja-course', 'glow-beats', 'paint-plane', 'mirror-me', 'move-train', 'lost-alien-ship', 'pips-way-home',
  'tumble-town', 'snowman-rescue', 'hedgehog-hollow', 'garden-grow', 'cubo-board', 'sandcastle-guard', 'basketball-shootout', 'robot-rope',
  'telephone-dance', 'turbo-cubo', 'crowd-cubo', 'museum-heist', 'crumbs', 'two-headed-cubo'
].map(entry);
/* Owner-only measurements: in the owner's menu (or ?debug&hidden=1), never in the catalogue the tests walk. */
/* (Tiny Dash is a test game for now - Settings > Testing > Test games - until the owner has played it) */
/* (Ninja Course, the first Course game, 0103: a test game too: owner-only, never on Home or All games until the owner has played it) */
/* (Rapid Riders (id white-water, was White Water), a team rafting game (docs/white-water/README.md): the whole team in one raft, a paddle each, lean together to turn; a test game to compare with Rocket Race) */
/* (Choo Choo Crew, a team ride (docs/move-train/README.md): a carriage each, arm rolls drive the train, low bridges to duck and bells to ring, one carriage after another; a test game until the owner has played it) */
/* (Glow Beats, a move-to-music rhythm game (docs/glow-beats/README.md): glowing pads in each child's colour, tapped on the beat of its own song; a test game until the owner has played it) */
/* (Toy Works, was Strike a Pose (id strike-a-pose kept, so saved bests stay): a toy robot on a factory belt, make each tester's shape to get built; a test game until the owner has played it) */
/* (Big Swing, a baseball batting game (docs/big-swing/README.md): every child bats at once, Lobbo the toy pitching machine lobs a ball to each, swing to hit it; a test game until the owner has played it) */
/* (Apple Catch, a team lean game (docs/apple-catch/README.md): everyone's character holds one basket, the team's lean steers it under falling apples; Bunny Blanket reworked as lean-only, and it replaced Bunny Blanket in Labs on 2026-12-08 (the owner's choice; Bunny Blanket itself was removed on 2026-12-13, the owner: "I don't want bunny blanket at all any more"); a test game until the owner has played it) */
/* (Pip's Way Home, a puppet show the children mostly watch (docs/pips-way-home/README.md): a lost baby penguin, five moments to join in, always home at the end; the owner's pick, 2026-12-22 (it was a choose-your-way walk, 0137; treasure-trail.js stays, listed nowhere)) */
/* (Tumble Town, a 3D chain-reaction game in a candy town (docs/tumble-town/README.md): crank, run on the spot and arms up wind and fire a trebuchet, lean to steer the ball, and the town tumbles like dominoes; no timer; a test game until the owner has played it) */
/* (Snowman Rescue, a co-op board game (docs/snowman-rescue/README.md, 0125): jump to roll the snowflake die, lean to choose the way round the loop, build the snowman before the sun reaches noon; a test game until the owner has played it) */
/* (Pop Party 2.5D: the same game with the painted Spring pictures standing at depths and a slow camera swaying round the stage; a test game, compared with Pop Party 3D) */
/* (Spring Sandbox: a 3D asset viewer, never a game: Cubo walked with the arrow keys round a small Spring meadow and ten Spring things made in Blender, to judge the 3D look (the owner, 2026-12-13, 0155); Summer Sandbox: the same on the Summer beach) */
/* (Garden Grow, a calm team cool-down game on the Spring meadow (docs/garden-grow/README.md): wave to make rain, flowers bloom; a test game until the owner has played it, 2026-12-14) */
/* (Cubo's Board Game, a Spring party board game played between the family's own games (docs/cubo-board/README.md, 0171): jump to roll, lean at the forks, golden sunflowers;
   in 2.5D and in 3D, to compare (V switches while playing); test games until the owner has played them, 2026-12-14) */
/* (Ice Hop, step to the ice with the called picture before the rest sinks (docs/ice-hop/README.md); a test game until the owner has played it, 2026-12-24) */
/* (Robot Rope, a team jump-rope game (docs/robot-rope/README.md): two robots turn one long rope and everybody jumps it together; the owner's pick, 2026-12-24; on Home for the playtest with friends, 2026-12-29, 0284) */
/* (Puff Up, a balloon pumping race (docs/puff-up/README.md): squat to pump, a full balloon lifts its Cubo; a test game until the owner has played it, 2026-12-24) */
/* (Goalie Rush, block the balls the bears keep kicking at you, in first person (docs/goalie-rush/README.md); a test game until the owner has played it, 2026-12-27) */
/* (Crumbs, sweep a dining table for as long as you can while giants eat over it (docs/crumbs/README.md); on Home for the playtest with friends, 2026-12-29, 0284; and Crumb Clash, the same with the table cut in two, a test game until the owner has played it) */
/* (Telephone Dance, the whisper game danced: watch, dance it from memory, pass it on (docs/telephone-dance/README.md); on Home for the playtest with friends, 2026-12-29, 0284) */
/* (Basketball Shootout, everyone shoots hoops at once for 90 seconds (docs/basketball-shootout/README.md); on Home for the playtest with friends, 2026-12-28, 0276) */
/* (Two-Headed Cubo, two children share one floppy Cubo and race to get out of the house (docs/two-headed-cubo/README.md); on Home for the playtest with friends, 2026-12-29, 0284; in 3D since that evening, 0291: the 2D one is hidden, opened only with ?game=two-headed-cubo-2d) */
/* (Cubo Kart, a split-screen kart race (docs/turbo-cubo/README.md); on Home for the playtest with friends, 2026-12-29, 0284) */
/* (Cubo in the Crowd, three hide among twenty Cubos and one looks for them (docs/crowd-cubo/README.md); on Home for the playtest with friends, 2026-12-29, 0284) */
/* (Museum Heist on Skates, two pairs carry a vase out of a museum on roller skates (docs/museum-heist/README.md); on Home for the playtest with friends, 2026-12-29, 0284) */
/* (Cubo Kart Polished and Two-Headed Cubo Polished: the same games in painted 3D (kit3d/painted.js), to compare on the TV; test games until the owner has chosen, 2026-12-29) */
/* (Big Sticky, roll a ball that everything sticks to, a part of the screen each (docs/big-sticky/README.md); a test game until the owner has played it, 2026-12-30) */
/* (Bowling Bash, everyone bowls at once, a lane each (docs/bowling-bash/README.md); a test game until the owner has played it, 2026-12-31) */
/* (Boo Who, a haunted house by flashlight: an arm is the light (docs/boo-who/README.md); a test game until the owner has played it, 2026-12-30) */
/* (Cubo Putt, eight holes of mini golf in a dinosaur valley, in turns (docs/cubo-putt/README.md); a test game until the owner has played it, reworked 2027-01-01) */
export const LABS = [
  'big-sticky',
  'boo-who',
  'bowling-bash',
  'crumb-clash',
  'cubo-boxing',
  'cubo-putt',
  'goalie-rush',
  'ice-hop',
  'puff-up',
  'puffy-bump',
  'racket-rally',
  'turbo-cubo-painted',
  'two-headed-cubo-painted'
].map(entry);   /* (Sandcastle Guard left for Home on 2026-12-23 (the owner, 0222), Basketball Shootout on 2026-12-28 (the owner, 0276), the Wednesday playtest's on 2026-12-29 (the owner, 0284). game ids, as in GAMES: new test games join here until the owner promotes them.) */
/* Not a game and never in any list: the pad lab ("Phone stick", labs/pad-lab.js) is the smallest phone game, kept only as the fixture the
   pad tests open with ?game=pad-lab (test/pads-shell.node.mjs), so the join card, the pause pill and Trusted phones stay tested end to end.
   It left LABS with Peekaboo Garden's 3D test, Look-off and Colour It In (0119); Peekaboo Garden itself was removed on 2026-12-12 (the owner, 0143). */
/* Mirror Cubo (the tracking test: a Cubo copies each body, with the tracker's numbers on screen) is a tool, not a game: it left LABS on 2026-12-11
   (the playtest: a screen of tables among the owner's test games). Still opened by its address, ?game=mirror-cubo. */
/* Spring Sandbox and Summer Sandbox are the owner's keyboard-only 3D viewers, never camera games: off Home and All games since 2026-12-16
   (the playtest of every game; the owner: "Do all of the above"). Still opened by their address, ?game=spring-sandbox / ?game=summer-sandbox. */
/* Phone camera (lag test: is a phone a good wireless camera?) is a tool too: off Home and All games since 2026-12-27 (the owner). Still opened by its address, ?game=phone-cam. */
const FIXTURES = ['phone-cam', 'pad-lab', 'mirror-cubo', 'cubo-board-3d', 'two-headed-cubo-2d', 'spring-sandbox', 'summer-sandbox'].map(entry);
export const byId = (id) => GAMES.find(g => g.id === id) || LABS.find(g => g.id === id) || FIXTURES.find(g => g.id === id);
/* the catalogue's say on a game, replaced by the signed list's (services/own-games.js) */
export const listed = (g) => { DATA[g.id] = g; };
/* what one of our own games says about itself (blurb, icon, prop, done...: its orlis.json), for anything that has only its id; any other game, itself */
export const about = (g) => (g && DATA[g.id]) || g || {};
/* The game with its code, a promise of it: its code is loaded the first time, from the app or downloaded (services/own-games.js; progress: 0..1), and fills in what the
   entry lacks (create, timeline...). A copy of an entry (the board's child game) is filled in too, and so is the entry it came from. A Store or made game has its code already. */
const filled = new WeakSet();      /* (the create()s put in here: a newer version of the game takes their place) */
export async function loadGame(g, progress){
  if (!g || typeof g.create === 'function' && !filled.has(g.create)) return g;
  const own = typeof indexedDB !== 'undefined' && await (await import('../services/own-games.js')).ownGame(g.id, progress);
  const code = own || (await SOURCES[g.id]()).default;
  filled.add(code.create);
  for (const e of new Set([g, byId(g.id)])) if (e) for (const [k, v] of Object.entries(code)) if (!(k in e) || typeof v === 'function') e[k] = v;
  return g;
}
/* every game's code (the tools). own: the lists then hold the games' own objects, as before lazy loading (the tests' harness, under Node) */
export async function loadAll(own = false){
  for (const list of [GAMES, LABS, FIXTURES]) await Promise.all(list.map(async (g, i) => { await loadGame(g); if (own) list[i] = (await SOURCES[g.id]()).default; }));
}
/* Waiting for the owner to let you in: these two, built in, to play
   meanwhile. The rest - and the Store, and Create - open once you're in. */
export const STARTER_GAMES = ['pop-party', 'sky-painter'];
