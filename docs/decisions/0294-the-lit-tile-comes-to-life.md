# 0294: The lit game comes to life on Home, and no game is dimmed
Status: Accepted (owner, 2026-12-30)
Date: 2026-12-30

## Context
Home's games were still pictures, and every game but the lit one was dimmed, so the art looked gray. Two ideas were put to the owner: the highlighted tile plays a short silent clip of its game after a second, and the other
tiles get brighter. The owner: "I like your other two suggestions, go for it."

## Decision
- A game lit for one second plays a silent clip of itself over its cover, four seconds, once, and then the cover is back. Moving on stops it. One clip at a time, and none is loaded while the highlight is on the move.
- The clips are the real game playing itself, filmed by `app/tools/cover-clips.mjs` into `app/src/art/clips/`. A game with no clip (Last Known Position, made and Store games) keeps its cover.
- Calmer motion and the system's reduced motion: no clips.
- No game's cover is dimmed on Home, lit or not. The ring and the lift say which one is lit.
- The app's size budget goes from 32 MB to 34 MB: the clips are 2.8 MB. (Claude's pick; the owner has not seen it yet.)

## Consequences
- After a change to how a game looks, film its clip again: `node tools/cover-clips.mjs <id>`. A new game on Home gets one.
