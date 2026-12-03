# 0099: One create mode, the picture maker, for everyone; Create Pro and Request a game hidden
Status: Accepted (2026-12-03); supersedes 0097's "a child has no Create row" and "kids no Create on Home"; amends 0056, 0057 and 0090 (Create Pro hidden, status lines only on the old records)
Date: 2026-12-03

## Context
The owner (2026-12-03): "Let's hide Create Pro in general for now. The only create option is the picture maker and that will be the create mode." Earlier the owner agreed that kids may create safely through the picture maker: no typing, only Orlis's own pieces, anything with words through the word filter, what kids make stays in the family, nothing leaves without the owner's approval, and a parent switch per child.

0097 had taken the Create row off Home for children (a single switch, `mayCreate`). The picture maker itself was never closed to a child; only Home's way in was.

## Decision
- **One way to make a game: the picture maker** (Cubo's Create, 0060), for every profile, children included.
- **Create Pro is hidden** behind one flag, `FLAGS.CREATE_PRO = false` (`app/src/flags.js`). While it is off, nothing in the app leads to it: no Create Pro page or tab, no "Open in Claude Code", no Test on the TV or Publish, no "Connect Claude Code" walkthrough on joining, the TV does not listen for tests, and the **Creator app mode** (the build's `ORLIS_MODE=creator`, `?mode=creator`, Settings' Mode switch) is switched off with it: the app is always the Player app. The code, the pages and their tests stay; turning the flag on brings every entry point back. The server's endpoints stay (stamp-protected, 0090).
- **"Request a game"** (a typed idea sent to the owner's maker worker) is hidden the same way, `FLAGS.REQUEST_A_GAME = false`. It left the app's Create tab with 0056 and nothing in the app calls it; the flag is the one switch for any button that brings it back.
- **Safe for children, with nothing to type.** The picture maker has no text box. Every word in a made game is Orlis's own: the pieces from the kit, and the game's name picked from a wheel of goofy names Orlis builds from the picks (3 to 5 words, each checked by `isGoodName`, which runs the word filter). The server checks the name and every string of the game against the word filter again before it keeps it (`bad_words`).
- **Made games stay in the family**, in "Made by us", three slots per family (0056). Nothing in Create can be sent to the Store: a Store submission is a grown-up's act through Create Pro's stamp (0090) and needs the owner's approval as before. No change.
- **A parent switch, "Can make games"**, on each child's profile: on by default, kept on the profile on the family's server (`profiles.can_make`) and sent with the profiles as `canMake` (true or false). A grown-up changes it on the Profile screen ("Who's playing?", the pencil on a child), where children are edited; only a grown-up's account can change it (children never sign in), and a grown-up's own profile can not be switched off. When it is off for the child playing: Home shows no "Make a game" slot (Home reads `account.canMake`), the Create page shows only "Making games is off, ask a grown-up", a game's results have no "Change it", and the server refuses to save a game for that profile (`cannot_make`). Grown-ups can always make games.

## Consequences
- Children see Home's Create row and its open "Make a game" slots, unless their switch is off (0097's "a child, who has no Create row" no longer holds).
- The owner's own laptop workflow with Claude Code (0090, `orlis` command, Test on the TV) is unreachable from the app until the flag is turned on; the server and the `orlis` command keep working.
- Turning the flag on again needs no migration.

## Replaces
0097's Create row rule for children; 0057's "Create Pro stays paused and hidden" is now a flag, not a promise to leave it out; the Creator/Family app mode switch (Settings, testing builds) while Create Pro is off.
