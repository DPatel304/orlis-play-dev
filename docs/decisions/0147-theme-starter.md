# 0147: The theme starter: a new game picks a theme and a view, and uses existing pieces only
Status: Accepted
Date: 2026-12-12
## Context
The themes (0144) and the painted-first rule (0146) give every background the same shared pieces. The owner asked for a "theme starter": "Theme start it is! Build it. That's the idea I had, and then new games also just pick from existing assets", and then: "I do want the ability to add new assets, but I have to explicitly ask for them".
## Decision
- A new game names a theme and a camera view and gets its background in one call: `startTheme(name, view)` in the 2D kit (`ui/theme-starter.js`, views 'side', 'top', '25d') or `startTheme3D(name, { pic })` in the 3D kit (`kit3d/theme-starter-3d.js`). It gives the drawn background, where the ground is, the theme's palette names, and its pieces to stamp; `themePieces()` lists every theme's pieces by view.
- New games use existing pieces only. A new piece, a new theme, or new pieces for a view a theme lacks (a top-down set, a 3D place) are made only when the owner explicitly asks for them. A game that seems to need one says so on its intake card and waits.
- The game-making skill (`.claude/skills/new-orlis-game/SKILL.md`), the recipe and `docs/kit-2d.md` say this, so every game thread starts from the starter.
- The 2D starter never loads three.js; 3D themes come only from the 3D kit. The 3D kit still loads no file: the game passes its own `pic` lookup (0144).
## Consequences
A new game costs no new scenery art or code by default, and looks like its theme's family from the first build. Themes that lack a view (Summer, Autumn, Winter and Neon Night have no top-down set or 3D place yet) can't be started in that view until the owner asks for those pieces. Existing games move onto the starter when they are next reworked.
## Replaces
Nothing; builds on 0144 and 0146.
