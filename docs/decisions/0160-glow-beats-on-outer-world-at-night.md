# 0160: Glow Beats plays on Outer World at night; Neon Night is retired; the glow pad joins the kit
Status: Accepted
Date: 2026-12-14
## Context
Planning the art library (0157), the owner asked whether Neon Night was needed: "I like the idea of a rhythm game, but is it possible to piece it
together using an existing theme?", then "What if glow beats became outer worlds instead?" and "Can you mock before and after of putting it on the
outer world theme with a dark sky". On the mock-up: "Beautiful!". Neon Night was five pictures (Spring's hills painted dark with neon edges, a neon
tree, a wisp cloud) used by Glow Beats alone. Asked whether the glowing pads were assets, the owner said yes to moving them into the shared kit
as one pad with the colour passed in.
## Decision
- **Glow Beats is on Outer World at night**: Outer World's painted planet hills and mushroom trees, dimmed to night in code, under the night sky
  with its stars and the ringed planet glowing (`games/glow-beats/glow-party.js`, `paintOuter`). No new art. Its metadata names `theme: 'outer'`.
- **Neon Night is retired**: gone from `ui/themes.js` and the theme starter, its five pictures (and their spare tries) deleted. Its song,
  `theme-neon`, becomes Outer World's theme song.
- **The glow pad is a kit piece**: `drawPad`, its cue (`cueStep`, `drawCue`), `hexPath` and `PAD_R` move unchanged from Glow Beats to
  `ui/glow-pad.js`: one code-drawn pad, any colour (a player's colour, or an object colour for a shared pad), four sizes. Code-drawn on purpose.
## Consequences
Five themes stay to fill in place of six. Any rhythm or tap game can use the same pads in any theme. A night look for other themes can follow the
same recipe (dim the painted strips in code under the night sky) if the owner wants it.
## Replaces
Retires the Neon Night theme (the owner, 2026-12-12). Builds on 0144, 0146, 0147 and 0157.
