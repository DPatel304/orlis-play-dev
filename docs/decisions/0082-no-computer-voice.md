# 0082: The computer's voice (text-to-speech) is never used in Orlis
Status: Accepted (2026-12-01)
Date: 2026-12-01

## Context
Starting Pop Party, the owner heard the Windows text-to-speech voice read the hint "Pop the balloons!". The app used the browser's speech synthesis for any line without a recording: the round's first hint, Cubo's Create, Last Known Position, the stories, and store games through the sandbox.

## Decision
- **Speech synthesis is removed from Orlis entirely:** the app, every built-in game, Cubo's Create, and store games.
- A spoken line can only be a recording made for it (`voice-lines.js`). A line without one is not spoken; its words still show on screen. The recordings are switched off for now, so nothing is spoken.
- **Store games cannot use it either:** each sealed sandbox frame removes the browser's speech functions before the game's code runs, and the game can't put them back.
- A test (`app/test/no-speech-synthesis.test.mjs`) fails if speech synthesis appears anywhere in the code, apart from the sandbox's blocker.

## Consequences
- Songs (0080) and on-screen text carry the game. Children who can't read rely on the move cards and pictures, as before.
- Any future voice must be recorded audio, chosen by the owner.
