# 0305: Doors between the parts, and one place for the data they share
Status: Accepted (owner, 2026-12-30)
Date: 2026-12-30
## Context
0303 says no part of the UI uses another part. Two things stood in the way. Home, All games and Create opened other parts themselves (the way into a game, Settings, the profile sheet, Cubo's closet,
the check that everyone is in the picture). And the family's data (who is signed in, the library, this week's gifts, what is hidden) lived among the screens, so every screen leaned on some other screen's file.
## Decision
- **Each part of the UI has its own folder in `src/ui/`:** intro, loading, pause, results, create, profiles (Who's playing, the profile sheet and Settings), closet (Cubo's), titlebar and art-picker. The main menu
  is the files straight in `src/ui/`, until it has its folder too.
- **A part's styles are beside its code** (`src/ui/<part>/*.css`); what several share is in `src/toolbox/*.css`. `src/clean.css` only lists them, in order.
- **`src/services/` is a layer of its own, between the parts and the toolbox:** the data and the switches the parts share (account, library, live games, the week, gifts, moods, which games are shown). It draws nothing
  and knows no part. A game never uses it.
- **`src/services/doors.js` is how one part opens another:** the director (`main.js`) fills the doors in at the start, and a part goes through one without knowing whose room is behind it.
- The check: `partReaches` in `app/test/game-imports.test.mjs`. Only `main.js` may use a part, with no exceptions.
## Consequences
- A part can be redrawn or replaced without opening another part's files: only its door in `main.js` stays the same.
- A test of one part fills in the doors it needs; with none, a door opens nothing.
- What a new screen shares goes to the toolbox (drawing, controls) or to services (data), never to another screen.
## Replaces
Nothing. Completes 0301.
