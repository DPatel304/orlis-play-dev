# 0157: A base set every theme shares, and theme sets that add only what makes the place
Status: Accepted
Date: 2026-12-14
## Context
The owner's goal (2026-12-14): "an asset library big enough to where I can make 100+ games using said library in both 2d and 3d", and: "should we have a
'base theme' that all games can use? So a spring theme game would be base theme + spring theme assets? Somethings might be okay being consistent in all
games (like a bird, for example)". The plan (the art library plan page, 2026-12-14) counted about 118 painted pieces and 34 Blender models, found that the
hills already work this way (one painted set recoloured for Autumn, Winter and Neon Night), and put a Base layer in the theme starter first. The owner: "Yes please".
## Decision
- **Base:** a piece that looks right in three themes or more lives once in the base, by kind (`BASE`, `BASE_GROUPS` in `ui/theme-starter.js`): the sky
  (sun, moon, clouds), creatures (bird, butterfly, squirrel, raven, bear), things to catch and hold (fruit, ball, basket), buildings and edges (house,
  fence, bunting, awning, hedge, rock) and water (reeds, lily pads, waterfall). Cubo and the crew, hand orbs, HUD, move cards, effects, balloons and the
  palette are base too, drawn by code.
- **Theme sets** add only what makes the place (trees, land strips, top-down sets, the 3D place, creatures such as the crab or the dinosaurs).
- A theme may **swap** a base kind for its own piece, **take it away**, or **tint** it with a palette colour (`THEME_KIT[name].swap`, `.tint`).
- Every theme hands its game the base: `bg.base` and `bg.place(c, kind, x, y, size)` (2D), `baseFor(name)`, and `BASE_MODELS` in kit3d for the base
  kinds that have a Blender model.
- Slots keep their names; nothing is moved. New pieces are still made only when the owner asks (0147).
## Consequences
A new theme costs only its own pieces, and a new base piece reaches every theme at once. Next in the plan: a pack of play pieces in the base (things to
catch, hit, dodge, aim at and ride) in 2D and 3D, made when the owner asks for it.
## Replaces
Nothing; builds on 0144, 0146, 0147 and 0153.
