/* The games Orlis Play has built in: [id, name], in the order Home shows them (decision 0058: the owner can put one in a Featured slot).
   The server cannot import the app, so this is the one copy it keeps; app/test/builtin-ids.test.mjs checks it against
   app/src/games/index.js (the Home games, without the HIDDEN ones in app/src/ui/profiles/settings.js). Change a game there, change it here. */
export const BUILT_IN_GAMES = [
  ['pop-party', 'Pop Party'], ['white-water', 'Rapid Riders'], ['sleepy-bear', 'Sleepy Bear'], ['leaf-pile', 'Leaf Pile'],
  ['stack-it-high', 'Stack It High'], ['sky-painter', 'Sky Painter'], ['keep-it-up', 'Keep It Up'], ['ptero-flight', 'Pterry Flight'],
  ['save-the-harvest', 'Save the Harvest'], ['big-swing', 'Big Swing'], ['apple-catch', 'Apple Catch'], ['strike-a-pose', 'Toy Works'],
  ['last-known-position', 'Last Known Position'], ['tiny-dash', 'Tiny Dash'], ['ninja-course', 'Ninja Course'], ['glow-beats', 'Glow Beats'],
  ['paint-plane', 'Cosmic Cubo'], ['mirror-me', 'Dance Like Cubo'], ['move-train', 'Choo Choo Crew'], ['lost-alien-ship', 'Lost Alien Ship'],
  ['pips-way-home', "Pip's Way Home"], ['tumble-town', 'Tumble Town'], ['snowman-rescue', 'Snowman Rescue'],
  ['hedgehog-hollow', 'Bop the Bears'], ['garden-grow', 'Garden Grow'], ['cubo-board', "Cubo's Board Game"], ['sandcastle-guard', 'Sandcastle Guard'],
  ['basketball-shootout', 'Basketball Shootout'], ['robot-rope', 'Robot Rope'], ['telephone-dance', 'Telephone Dance'],
  ['turbo-cubo', 'Cubo Kart'], ['crowd-cubo', 'Cubo in the Crowd'], ['museum-heist', 'Museum Heist on Skates'], ['crumbs', 'Crumbs'],
  ['two-headed-cubo', 'Two-Headed Cubo']
];
export const builtIn = (id) => { const g = BUILT_IN_GAMES.find(x => x[0] === id); return g ? { id: g[0], name: g[1] } : null; };
