# 0120: Keep It Up loses two captions; the results count-up ticks instead of a drumroll
Status: Accepted (2026-12-08, owner asked); amends 0088, 0092
Date: 2026-12-08

## Context
The owner, 2026-12-08, on Keep It Up: remove the "Here comes a big one" caption and the caption just before all the balls fall ("It's raining balls!"), and "at the end results screen when things are being counted, can we make it a better sound". The owner wants fewer words on screen in play (the same day they asked for Leaf Pile's event captions to go). The count-up sound is not Keep It Up's own: every game's results stage (0088) plays the same `sfx.drumHit` under the count. It was a noise drumroll: a low thump and a band-passed hiss with an instant (clicking) start, ten a second and eighteen a second with two numbers left. Heard that fast, the hiss is the grating part.

## Decision
- **Keep It Up** shows no caption before the giant ball (0:26) or the ball rain (1:18), and plays no big-moment warning for them; both still arrive as before (the giant ball, the rain's confetti and tada). Its words are now the hint "Keep it up!", "N in a row! Wow!", "Hooray!" and the big moment for a ball joining. This amends 0092's list of Keep It Up's moments.
- **The results count-up, in every game,** is a soft wooden plink per tick instead of a drumroll hit: a sine with a 4 ms rise and a quick ring (and a quiet octave over it), climbing the C major pentatonic from C5 to G6 as the count goes on, over a quiet low pulse. No noise. Same timing (0088's ticks: faster and harder with two left), same name (`sfx.drumHit`), same level class (touch, -32.4 dBFS loudest 150 ms, was -31.6). Changed in the shared place because the owner's complaint is about the sound itself, which every game hears.

## Consequences
- The count section is as loud as before (-31.4 LUFS against -31.2 in the render) with about 20 dB less above 3 kHz, and peaks 3 dB lower.
- Before/after clips are rendered by `app/tools/results-sound-clip.mjs` (the real stage clock and synthesiser in headless Chromium), so a sound change can be listened to, not only measured.
- 0088's "a drumroll under the count" now reads "rising ticks under the count".
