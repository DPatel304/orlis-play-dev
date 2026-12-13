# 0155: For the beta, one 3D sandbox level for each of Spring and Summer, instead of two 3D games in each
Status: Accepted
Date: 2026-12-13

## Context
0154 asked for at least two 2D and two 3D games in each of Spring and Summer, which meant two new 3D games and a Summer 3D place.
The owner changed that the same day: "Instead of 2 3d games, how about 1 3d sandbox level. The point is to be a proof of concept and
make sure future 3D games will look like they belong in the theme."

## Decision
- The beta's 3D scope is **one 3D sandbox level for each of Spring and Summer**, not 3D games. The owner's spec (2026-12-13): "The
  sandbox level should be small. Just a plan flat level which features cubo in 3d space, and I can move spring like a platformer and
  it features 10 assets in 3d from the theme." So each sandbox is:
  - **small and flat:** one plain level, nothing to win, no clock;
  - **Cubo in 3D**, moved like a platformer (run, jump) through the theme's 3D place;
  - **10 of the theme's assets in 3D**, standing in the level (Blender models, 0153; the painted sky, clouds and sun on cards),
    so a future 3D game started with `startTheme3D` looks like it belongs beside the 2D theme.
  - **Spring sandbox:** built on the 3D Spring place (`kit3d/spring3d.js`) and its Blender meadow.
  - **Summer sandbox:** needs a Summer 3D place first (a beach, sea and sand in Blender, baked light), added to `THEMES_3D`, and 10
    Summer assets in 3D.
- Sandboxes live in LABS as proofs of concept; they go on Home only if the owner promotes them.
- No new 3D games are built for the beta. Pop Party 3D stays a LABS test and Pterry Flight stays on Home, neither counted.
- The rest of 0154 stands: the beta on Sunday 1 March 2027; Home, Spring and Summer finished; two 2D games in each (Big Swing moves
  to Summer); the release branch before the release candidate.

## Consequences
About two weeks of building and review rounds come out of January. 1 March is kept: the time goes to tuning on real hardware with
the children, and Spring is Home's real season that day (0154). The sandboxes also give future 3D games a ready place to start from.

## Replaces
Amends 0154's "two 3D games in each" and its new-work list. The rest of 0154 stands.
