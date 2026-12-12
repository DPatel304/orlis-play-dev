# 0143: A theme is a family of pieces for every view: side-on, top-down, 2.5D and 3D
Status: Accepted
Date: 2026-12-11
## Context
The owner made shared art themes (Spring, Summer, Autumn, Winter) for 2D side-on games. He wants Rapid Riders, which is seen from above, on Spring too: "when I make a game in the spring theme, I'm not necessarily locked down to a specific camera angle", and a game may switch angles mid-game. He also wants 2D and 3D to "feel like the same family", and asked for a 3D Spring, a 3D Pop Party "as close to 2D pop party as possible" and a 2.5D Pop Party, so he can decide between full 3D and 2.5D. He does not want one game to switch between 2D and 3D. When asked, he chose that 3D Spring may show the painted clouds, sun and far hills as flat pictures.
## Decision
- A theme has pieces for each view, all in its palette and light (upper left): side-on strips and trees (`ui/themes.js`), top-down tiles and tops (Spring's `grass-top`, `sand-top`, `tree-top`, `bush-top`, `bush-flower-top`, `rock-top`, used by the river games through `kit2d/rowing.js`), and a 3D place (`kit3d/spring3d.js`).
- A 2D game may change between side-on and top-down mid-game. A game never changes between 2D and 3D (0074 stands).
- The 3D kit may show the 2D games' painted pictures on cards that face the camera (the clouds and the sun; far hills too), when the game hands them in. The kit itself still loads no file: the game passes images it already has (art-slots' `pic()`). Everything near is still built in code. This amends 0074's "no texture files" for these handed-in pictures only.
- 2.5D means the painted pictures standing at depths like a paper theatre, with a slow camera swaying round the stage (`drawTheme`'s `cam` option); the stage never moves, so play is the 2D game's.
- Pop Party 3D and Pop Party 2.5D are LABS test games: the same game class as Pop Party, only drawn differently.
## Consequences
Any game can pick its camera and still look like its theme. A 3D game on Spring shares the very pictures of the 2D games, so the two look like one family. Each new theme now needs a top-down set and a 3D place as well as strips. The comparison of 2D, 2.5D and 3D Pop Party decides which way Orlis goes; that will be its own record.
## Replaces
Amends 0074 (texture files in the 3D kit, for handed-in painted pictures only).
