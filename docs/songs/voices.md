# Orlis voices (owner, 2026-12-01): ON HOLD

**On hold (decision 0080):** games have songs and singing only, with no spoken host cues or Cubo cheers. These choices are kept in case voice lines are wanted later.

| Role | Who | ElevenLabs voice | How it is made |
|---|---|---|---|
| **Host:** leads every game and its song (the only voice in the songs) | Jessica: playful, bright, warm | `cgSgspJ2msm6clMCkdW9` | text to speech, model `eleven_v3`, stability 0.5, no effects |
| **Cubo:** the cheerleader ("Yay!", "You did it!") | from Laura: enthusiastic, quirky | `FGY2WhTYpPnrIDTdsKH5` | text to speech, model `eleven_v3`, stability 0.5, then ffmpeg `asetrate=44100*1.1,aresample=44100,atempo=0.9091,highpass=f=110,lowpass=f=9000` (a small pitch lift, the speed kept) |

- **Songs:** the music is instrumental, made with the music API (`force_instrumental`). Jessica's lines are spoken or shouted hype lines, placed by the game on the beat at the exact moment (cues 1 bar ahead). They are not sung by the music model, because it cannot sing in a chosen voice.
- **Recording:** lines are recorded once into the app (as `tools/record-voice.mjs` does for Last Known Position). The app never calls ElevenLabs.
- **Samples:** the samples the owner chose from are in the session scratchpad, not in git.
