/* The Orlis Game Kit, as the app speaks it: the messages between the app
   and a downloaded game running in its sandbox (kit/runtime/main.js is the
   game's side; services/sandbox.js is this side).

   KIT goes up by one whenever those messages change in a way an older game
   or app wouldn't understand. A game says which it was built for. The app
   runs any game built for its own kit or an older one, back to MIN_KIT, so a
   kit update never breaks a published game (0140). Raising MIN_KIT drops old
   games, and is the owner's call. (1 was games sharing the app's own parts
   directly - before the sandbox; never run. 3 is a game that reads the kit from the shared kit library the app puts in front of
   it in the sandbox, kit/runtime/lib.js, instead of carrying its own copy.) */
export const KIT = 3;
export const MIN_KIT = 2;
/* Can this app run a game built for kit k? */
export const runsKit = (k) => Number.isInteger(k) && k >= MIN_KIT && k <= KIT;
/* Orlis Play's own games, downloaded, play in the page and never in the sandbox (services/own-games.js): their files say kit 4, which the sandbox refuses. */
