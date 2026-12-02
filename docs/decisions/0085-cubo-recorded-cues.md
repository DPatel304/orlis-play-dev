# 0085: Cubo may speak short recorded cues over a song: Rocket Race's countdown and FREEZE!
Status: Accepted (2026-12-02); amends 0080 ("no spoken cues or cheers")
Date: 2026-12-02

## Context
0080 kept games to songs and singing, with no spoken cues. In Rocket Race the music model sang the countdown and "Freeze!" oddly, and could not be made to stop for a freeze. The owner asked for a real countdown from 10 and a loud, high-energy FREEZE! that clearly marks each pause, and agreed to Cubo's voice for them.

## Decision
- **Short recorded cues from Cubo are allowed** where a song cannot carry them, starting with Rocket Race:
  - a countdown before the song, one number a second: "Ten! ... One! Blast off!", with the song starting on "Blast off!";
  - at each freeze: the music cut dead, an icy sound, and Cubo shouting "FREEZE!", then quiet until the next spurt.
- **Cubo's voice** is the one chosen on 2026-12-01 (`docs/songs/voices.md`): text to speech, recorded once into the app, a small pitch lift. The app never calls the voice service and the computer's voice is never used (0082).
- The rest stays as 0080 says: the moves and everything else are sung; no host lines and no Cubo cheers.

## Consequences
- Rocket Race's round is about 98 s (the countdown adds 10 s), inside 0079's 60 to 120 s.
- Any other cue for another game is the owner's call, game by game.
