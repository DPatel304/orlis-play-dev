# 0223: Updates download only what changed
Status: Accepted (owner, 2026-12-23: "make things smaller in terms of MB, and also use less processing power, but don't sacrifice visuals"); builds the backlogged idea of 2026-12-17
Date: 2026-12-23

## Context
Every app build was a 32.8 MB installer and every server build a 106.6 MB program, downloaded whole each time. Of the last 87 app builds, one changed
the program itself (the Rust side); the rest changed about 1.2 MB of the game's own files. Of the server's exe, 87 MB is Node and 18 MB the asset
review page's pictures; a usual build changes about 0.5 MB of it.

## Decision
1. **The app** (`app/client/src-tauri/src/web.rs`, `app/client/pack-web.mjs`). Each beta build also publishes its files as a pack and a signed list of them.
   An app whose Rust side is the same as the build's takes only the files it hasn't got, keeps them in its data folder and serves them in place of the
   ones built in. Same address inside the app, so saves and the library are untouched. No installer runs.
2. **The whole installer is still published**, and used when the Rust side changed or a small update fails in any way.
3. **An update that doesn't start is dropped.** It has two starts to reach the home screen (or Who's playing). After that the app goes back to the files built
   into it, and takes that version as an installer.
4. **The server** (`server/parts.mjs`, `server/src/update.js`). Its exe is also published in parts. A running server reuses the parts it already has, and checks
   the signature of the whole exe as before. If the parts don't add up it downloads the whole exe.
5. Nothing about how the game looks or sounds changes: the files are the same, byte for byte.

## Consequences
- The first update to a build with this in it is still a whole one, for the app and for the server.
- The release channel still updates by installer; it can take small updates once its workflow publishes a pack.
- Not done: smaller music (12 MB of the app). It no longer matters for updates, only for a first install.
