# 0196: Cubo says the How to play line
Status: Accepted
Date: 2026-12-18
## Context
The owner (2026-12-17) said yes to Cubo's voice reading How to play's line, so a child who cannot read yet still knows what to do.
## Decision
- Every game's How to play line ("Pop the balloons!", "Lean to steer!") is recorded once in Cubo's voice (the same ElevenLabs voice and treatment as
  Cubo's other lines) and shipped with the app. It plays once, 1 s into How to play, as the line appears, at the app's volume (mute silences it).
- Play again (no How to play) says nothing. A line with no recording says nothing, so a new game is never blocked on a recording.
## Consequences
- `app/tools/record-howto-voice.mjs` records the lines (LINES) and writes `app/src/audio/howto-voice.js`; recordings in `app/src/audio/cues/howto/`.
  A new or changed line is added to LINES and the tool rerun; `test/howto-voice.test.mjs` fails if a line and its recording do not match.
## Replaces
Amends 0194.
