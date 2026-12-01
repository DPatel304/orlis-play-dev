# 0076: Phase 1 is 2D only; a small asset library the owner curates on the management page
Status: Accepted (2026-12-01); narrows 0074 for Phase 1
Date: 2026-12-01

## Context
The two kits (0074) are built. The owner wants to focus on 2D games for now, and wants a few assets whose look they like, reused across many games, chosen by looking at them on the management page.

## Decision
- **Phase 1 is 2D only.** Every Phase 1 game uses the 2D kit.
  - The 3D kit (`app/src/kit3d/`), Tiny Dash and the look-off stay in the code and in LABS, but no work goes into them until the owner restarts 3D.
- **An asset library on the management page**, under a new **Assets** section:
  - A catalogue of 2D assets drawn with the 2D kit: characters, props, toys, balloons and animals, scenery pieces, effects.
  - Each asset has a name, a category, the games it comes from, and a preview picture.
  - The owner marks each asset **Keep** or **Not now**, and can leave a short note on it ("brighter", "smaller eyes").
  - The kept assets are **the Orlis set**. It starts small, with just the few the owner likes.
- **New 2D games are built from the Orlis set first.** A new asset is added to the catalogue as a candidate, and enters the set only once the owner keeps it.
- **The owner's picks live on their server** with the rest of its data, and are in its backups. A **Copy for Claude** button gives the list as text, so the owner can paste it into a conversation.

## Consequences
- A game's Game Brief lists the set's assets it uses, and any new candidates it needs.
- The previews are pictures made from the 2D kit by a tool in the repo, because the server cannot run the app's drawing code. When the kit changes, the pictures are made again.
- 3D returns only by a new decision.

## Replaces
For Phase 1, 0074's "games that move through a space use the 3D kit". The two kits of 0074 stand.
