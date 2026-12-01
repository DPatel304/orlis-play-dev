# 0074: Two kits: the 2D kit, and a soft, cute 3D kit; each game uses one
Status: Accepted (2026-11-30); for Phase 1 only the 2D kit is used (0076); supersedes 0038's 3D sibling and, for Run games, 0039's paper stage
Date: 2026-11-30

## Context
The owner compared four styles of one Tiny Dash slice, switched live in the look-off (`app/src/lookoff/`): flat 2D, soft 2D, 3D toy (toon with outlines) and 3D soft and cute. They liked the soft, cute 3D (style D) for Tiny Dash. They found the same look a downgrade for Pop Party (`docs/lookoff/popparty-d-play.jpg` against today's 2D). So no single look suits every game.

## Decision
- **Two kits.**
  - **The 2D kit:** today's look. That covers the 0069 palette, the flat props, the cube characters drawn in 2D (`avatar-art.js`), the juice toolkit and the draw cache.
  - **The 3D kit:** the look-off's style D, real 3D with three.js. It has:
    - soft light, a rim glow, soft shadows and rounded shapes, with no outlines;
    - pastel tints of palette colours;
    - the cube character in 3D, seen from behind and from the front;
    - a quality governor that steps down on a slow PC.
- **Each game uses one kit, never a mix.** The Game Brief names it.
  - Games that move through a space (Run: Tiny Dash) use 3D.
  - Games on a fixed stage (Pop Party, Sleepy Bear, Sky Painter...) use 2D.
- **Shared by both kits, so Orlis stays one family:**
  - the palette, by name (0040, 0069), and the four band colours (0073);
  - the cube character, which must read as the same character in both kits: same face, accessories and colours;
  - the HUD, Cubo's move cards, fly-ups, confetti and bursts, always drawn in 2D on top, including over a 3D picture;
  - sounds, pacing (0070), the game types and the Run engine. A 3D game is the same game data with 3D art.
- **3D renders to an offscreen WebGL canvas** copied onto the game's 2D canvas (`drawImage`). The shell, the HUD and the tests stay as they are.

## Consequences
- New character looks and accessories are made twice, once per kit.
- A 3D game must run smoothly on the TV PC. Headless software rendering is about 1 s a frame, which says little about a real graphics chip. The owner checks style D in the look-off on the TV PC before Tiny Dash depends on it; if it stutters, the 3D kit gets lighter before any game ships in it.
- 0041's thin ink edge on characters and touchables stays in the 2D kit. The 3D kit has no outlines; its edges come from the rim light and soft shadows.
- The look-off stays in LABS as the place to compare looks.

## Replaces
0038's "painted-style 3D sibling" (the 2D painted look and "one family" stand). 0039's paper stage for Run games: they are real 3D now; 0039 stands for other 2.5D ideas.
