# 0084: A game may have its own sound; Rocket Race's is an arcade breakbeat with a high male voice
Status: Accepted (2026-12-02); amends 0080 ("one song per game in one Orlis sound")
Date: 2026-12-02

## Context
0080 gave every game's song the one Orlis sound: happy kids' pop-rock, about 120 bpm, one solo female singer. The owner found Rocket Race's first two drafts in that sound "way too samish" and wanted something more upbeat and dance, with higher energy. From five music-only samples they chose sample 3 (arcade breakbeat), and from three voices voice C.

## Decision
- **A game may have its own sound** when the owner picks one for it. Pop Party and Keep It Up keep the Orlis sound; it stays the default for new games.
- **Rocket Race's sound:** a fast, happy breakbeat with chiptune arcade synths, a bleepy 8-bit lead melody and laser zaps, 140 bpm, major key, playful video-game race energy.
- **Rocket Race's voice:** one solo male lead singer, a high, light, cheerful tenor, bouncy and excited, clear diction. No choir, no kids' voices.
- Unchanged from 0080: songs and singing only, no spoken cues; one song per game, made with the music service; a steady beat so the game can follow it.

## Consequences
- Each game with its own sound keeps its style and voice in its song plan (`docs/songs/<id>.plan.json`); `docs/songs/orlis-sound.md` stays the default.
- Real artists are never named to the music service; a style is described instead (the owner's reference was 90s Eurodance).
