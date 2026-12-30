# 0187: Games arrive on Home with no restart; app updates are only for the app
Status: Accepted; its TV side is replaced by 0300
Date: 2026-12-17
## Context
The owner (2026-12-17): "My preference is that orlis play does updates only when the actual non-gaming portion is updated. If a game is updated or added, that should be handled within the home screen and not require any restart." He also wants a game made by voice during the family beta to "simply show up on the orlis play screen when it's ready", tagged New, and no long loading screen at start-up ("never download at boot"). He wants to keep testing his own changes locally the way he does today.
## Decision
- **The games feed.** On every push to main, CI packs each game on Home (listed in GAMES; never LABS) that packs for the shared kit library into a `.orlis` file. It publishes them with a `games.json` list signed with Orlis Play's update key, as the `games` release (`app/kit/build-feed.mjs`, `.github/workflows/games-feed.yml`). An unchanged game keeps its version.
- **The server** checks the signed list every 2 minutes. It takes new and changed games into its Store, marked `auto`, and tells the TVs at once (`GET /api/store/wait`). A game the owner takes out of the Store stays out (`server/src/games-feed.js`).
- **The TV** takes `auto` games in the background, after Home is up and never at start-up. A new game is on Home tagged New with a toast. An update is swapped in when nobody is playing it. A game taken out goes (`app/src/ui/live-games.js`).
- **Built-in games update the same way.** A real build of the app notes what each built-in game is (`source` hash) and its kit library (`lib` hash). The feed's copy plays in the built-in game's spot only when it is a different game, packed for that same kit library. When the app catches up, or the copy is taken out, the built-in copy plays again (`app/src/ui/built-in-sources.js`).
- **Development is untouched.** In `npm run dev` and `tauri dev` nothing is noted, so the games in the owner's own folder always play, and the feed never stands in for them.
- An app update is needed only for the app itself: the shell, Home, the kit and its library, and 3D games (not in the feed yet).
## Consequences
- A game made in this repo reaches the owner's TV a few minutes after it merges, with no restart.
- A kit library change stops feed copies of built-in games until the app is updated. That is safe: the built-in copies play.
- 3D games (and games that reach outside their folder and the kit) still need an app update.
- Releasing to every family at a set time, and the long-term distribution ideas, are in BACKLOG.md.
## Replaces
0081's "Built-in games are never replaced by downloads": the games feed's newer copy of a built-in game may now play in its place.
