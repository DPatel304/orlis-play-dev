# 0264: Pop Party's hits are recorded sounds
Status: Accepted (owner, 2026-12-26)
Date: 2026-12-26
Follows: [0263](0263-pop-party-slicing-and-bigger-pops.md) (its made sounds stay as the fallback), [0092](0092-one-consistent-look-across-the-live-games.md) (sound levels)

## Context
0263's sounds are made from oscillators and noise, and a real burst is richer than that. The owner turned on Sound Effects for the ElevenLabs key so that Pop Party could have recorded ones.

## Decision
1. **Pop Party's pop, sliced pop, slice, swipe and giant balloon are recordings**, made once with ElevenLabs Sound Effects and shipped with the app. The app never calls ElevenLabs.
2. **Several takes, never the same one twice running**: four pops, three wet pops for a sliced balloon, three slices, one swipe, one giant. A pop still plays lower for a big balloon and higher along a streak.
3. **The made sounds stay as the fallback** until the file has loaded, or if it can't be read.
4. **Levels are 0092's**, measured with the recordings (`tools/sfx-levels.mjs`).

## How the file was made
`app/src/audio/hits/pop-party.ogg` (mono Opus, 64 kbps) has one hit at the start of each second, in the order of `HITS` in `app/src/audio/sound.js`. Each take was cut to start on its hit, high-passed (55 to 150 Hz), evened by its loudest 50 ms and faded out. The prompts (`prompt_influence` 0.7):
- pop: "One single rubber balloon bursting, sharp punchy snap with a juicy rubbery body, close microphone, dry, cartoon game sound effect, no reverb"
- sliced pop: "One single juicy water balloon pop, crisp snap then a short wet splat, bright and satisfying arcade game sound effect, dry"
- slice: "One single fast sword swish cutting through a juicy fruit, crisp blade whoosh with a wet slice, arcade game sound effect, dry"
- swipe: "One single big fast blade whoosh ending in a deep punchy impact, satisfying arcade combo sound effect, dry, no music"
- giant: "One single giant balloon exploding, huge deep punchy burst with confetti scattering after, joyful cartoon game sound effect"

## Consequences
- The app is 76 KB bigger. Every other effect is still made in the app.
