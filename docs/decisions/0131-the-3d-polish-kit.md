# 0131: The 3D polish kit: film-like colour, sky light, a little glow, clean edges and a sharper picture, with quality steps, for every 3D game
Status: Accepted (owner, 2026-12-09). The owner asked: "How can we make the graphics suck less in 3d", said yes to a shared "3D polish kit" applied to Tumble Town and Pterry Flight with before-and-after stills, saw the same-frame sheets and chose "Land it". This amends [0074](0074-two-kits-2d-and-soft-3d.md)'s cost rule "no post-processing".
Date: 2026-12-09

## Context
The 3D games drew straight to the canvas with no tone mapping: bright sunlit colours (the bright look, [0130](0130-the-bright-3d-look.md)) clipped flat (the cream town floor, the grass), shadows were a flat grey fill, and the picture was never wider than 1920 pixels, even on a TV that runs above 100 % scaling.

## Decision
1. **A shared layer, not a new look**: `app/src/kit3d/polish.js` wraps a game's own renderer and scene. Colours, shapes and lights stay the game's (and 0130's).
2. **What it adds**: neutral tone mapping (soft roll-off, palette hues kept) and a gentle grade (a little more colour and contrast, warm shadows, a soft vignette); a sky light made in code from the game's own sky colours (no image files), with the game's hemisphere light turned down to match; bloom on things brighter than white only; 4x multisampling (FXAA when that goes); the picture at the TV's own pixels up to a cap; `skyFog` for fog in the sky's horizon colour.
3. **Quality steps for the TV's PC**: `POLISH_TIERS` for the kit's Governor (steps down by itself, never back up): everything at up to 2560 wide; 1920 wide; FXAA and smaller shadows; no glow and no shadows; no post-processing (tone mapping stays); a smaller picture.
4. **Left out**: ambient occlusion (a second drawing of the scene; Pterry Flight already draws about 600,000 triangles a frame).
5. **Every 3D game uses it**: Tumble Town and Pterry Flight now; any new 3D game. The Run engine's playroom (Tiny Dash, the Speed check's bench) is unchanged for now.

## Consequences
- Stills from before 2026-12-09 show the unpolished picture. Tumble Town's fog now matches its pink horizon.
- `tools/polish-stills.mjs` takes same-frame before-and-after stills (`POLISH_SWITCH` is for tools only).
- The sheets: `/mnt/project-files/orlis/3d-polish/`.
