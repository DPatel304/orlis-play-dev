# 0154: The beta starts on Sunday 1 March 2027, with Home, Spring and Summer finished and two 2D and two 3D games in each
Status: Accepted
Date: 2026-12-13

## Context
The owner set the beta's scope (2026-12-13): "finalize the home page, finalize the spring and summer themes, and then have 2+ 2D and
3D games in each theme". Where things stood that day:
- **Spring 2D:** Pop Party, Sky Painter and Rapid Riders on Home (more in the catalogue and in LABS). Done.
- **Spring 3D:** Pop Party 3D (LABS). One more is needed.
- **Summer 2D:** Keep It Up on Home. Big Swing (LABS, painted on Spring, already in the Summer games list) is the second once moved.
- **Summer 3D:** none, and no Summer place in 3D (`kit3d/theme-starter-3d.js` has only Spring). Pterry Flight (Dino Valley, in the
  Summer games list) counts as one; one more is needed.
- **Home:** the season's land (0149) and the bento row (0150) are built for every season; Spring and Summer need the owner's review.
1 February (0071) was set before this scope. The owner chose 1 March over 1 February and 15 February. Home follows the real
season (0148), and 1 March is the first day of Spring, so testers see a finished season with nothing held.

## Decision
- The Phase 1 beta starts on **Sunday 1 March 2027**. That date is the gate.
- In scope: Home finished; the Spring and Summer themes finished; at least two 2D and two 3D games drawn in each, on Home.
  New work: one Spring 3D game, a Summer 3D place in Blender (0153) and one Summer 3D game; Big Swing moves to Summer.
  Pop Party 3D counts as its own Spring 3D game; Pterry Flight counts for Summer (its Summer games list place).
- Before the release candidate, a separate release branch is added: the TV's builds come only from it, and main reaches it only
  when the owner promotes a build.
- The weeks are in `docs/plan-beta.md`.

## Consequences
Four more weeks than 0071, for two new 3D games, a 3D world and their review rounds, with the holidays kept free. Last Known
Position's painting and the other themes are not part of the beta's scope.

## Replaces
The date in 0071 (1 February 2027). The rest of 0071 stands.
