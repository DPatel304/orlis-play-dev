# The new round start: a mock-up (not built)

A video of the shared start the owner approved for every game, the mirror of the new ending (`docs/round-end/mock/`), shown in Pop Party with three players (Maya, Leo, Ava; blue, green, pink).
Nothing in the app changed. No audio in the files.

Files: `start-first-round.mp4` (9.6 s), `start-play-again.mp4` (4.6 s), stills `s1` to `s7`.
Rebuild: `node docs/round-start/mock/render.mjs [--work DIR] [--only first|again|stills]` (starts the app's vite on 6293; needs ffmpeg and Playwright; the real-game part takes a few seconds and is kept in `--work`).

## The timeline of the first round (seconds from the start of the video)

| Time | What happens | Sound that would play |
| --- | --- | --- |
| 0 to 0.55 | the launch cover is gone; the world (Pop Party's own sky, clouds, hills, grass) blurs softly (11 px, like the ending) under the same veil. The clouds drift | none (the cover's sting has finished) |
| 0.25 to 1.1 | "Pop Party" drops in (title style: white, ink-edged), then the big move card pops up animating the one move ('reach'), then "Pop the balloons!" (the app's own hint bubble); the three avatars rise along the bottom with their names | a soft whoosh as the avatars rise; the game's music is not playing yet |
| 1.9 / 2.7 / 3.8 | Maya, then Leo, then Ava (a bit late) start copying the move in beats of about a second, arms up with a small hop, then arms down, again | none (a soft pop per hop would be optional) |
| 1.1 to 5.4 | How to play holds (about 4.3 s of full screen, about 5 s from the name). It is timed: it never waits for anyone, there are no ticks | none |
| 5.4 | "Ready…" stamps in (the "Finished!" lettering, smaller than GO!). The name, card and line move up and shrink to make room (0.5 s) | beep 1 (low) |
| 6.1 | "Set…" stamps in (Ready… is gone a tenth of a second before) | beep 2 (a step higher) |
| 6.8 | "GO!" stamps in, the biggest. The blur and veil clear in 0.4 s; the name, card and line fly up and away, the avatars drop away (0.5 s); the real game fades in under them; the clock starts from its full time | beep 3 (higher still) and the bright GO horn together; the game's music starts on GO |
| 7.65 to 8.0 | GO! lifts away | none |
| 8.0 to 9.6 | about 2 s of real Pop Party with nothing over it: balloons coming, the clock 1:30, 1:29, 1:28, no move card, no hint words | the game's own sounds |

Ready... Set... GO! take 2.2 s (0.7 + 0.7 + 0.8 to the lift). So the whole start is about 6.8 s from the world appearing to the first play.

**Play again** (`start-play-again.mp4`): no How to play. The world blurs in over 0.35 s; "Ready…" at 0.35, "Set…" at 1.05, "GO!" at 1.75 (so play starts 1.75 s in, the whole start about 2.5 s with the lettering); the blur clears at GO and the real game follows for about 2 s. Same sounds as above, with no whoosh.

## The sounds, to build later

- **Ready, Set, GO beeps:** three rising beeps from the same synth family as 0087's last-ten-seconds tick (`sfx.lastTick`: a short synthesised blip on the effects bus, over the song, never ducking it), but softer and rounder than the high last-three ticks. Beep 1 low, beep 2 a step up, beep 3 the highest of the three and a little longer. No spoken words (0082); no audio files.
- **GO horn:** a bright synthesised horn on the third beep, a cousin of the "Finished!" fanfare but shorter and rising (the ending's is a fall, this is a lift).
- **Music:** the game's song starts on GO (the song stops at "Finished!" in the ending, 0087, so a round is song to song).
- No sound for the blur, the card or the avatars, apart from the whoosh as they rise.

## What to know

- **Built from the app's own pieces:** Pop Party's `Scene` (stepped forward each frame, so the clouds drift; the picture behind is not frozen), `drawCard` from `app/src/games/figure.js` for the move card (the same drawing `figureCard` puts in the corner, here big and in the middle), `sayBubble` from `hud.js` for the line, the avatar `body()` art, palette names, the app's font (Outfit), and the ending's `lettering()` imported from `docs/round-end/mock/ending.mjs` (the same stamp as "Finished!"; GO! is 1.32 times its size, Ready… 0.92, Set… 1.0).
- **The play after GO is the real game** (driven by hand as the ending's mock does, seeded, 1920x1080), with the card and the hint words switched off for that run. It crossfades in over the clearing blur, so for 0.4 s the HUD (scores, clock) fades in with it.
- **The clouds carry on** from the blurred world into the real game with no jump (the real game's scene clock is set to match the mock's at GO).
- **The third player's colour:** the real game's third score pill is yellow, the mock's third avatar is pink (the same difference the ending's mock notes). The scores in the real seconds come from the test bots, who start popping straight away; a real family opens a little more quietly.
- **Balloons are sparse in the first two seconds** (one or two on screen), as they are in the real opening (decision 0070's pacing). The mock does not change that.
- **The avatars' "reach"** is the avatar art's own pose (arms straight up, short stubby arms); it reads smaller than the card's figure, which has arrows beside the arms. For a living room an arrow or a bigger hop for a copied move could be tried when it is built.
- **Layout:** while How to play shows, the card is 360 px on a 1080 px screen, the line about 110 px tall, the avatars 220 px. When Ready… begins the card, name and line shrink and move up (card 200 px) so the words have the middle; the avatars stay at the bottom.
- **Timing of "Pop the balloons!":** the shell's hint bubble (0046) would not appear over play any more in this design; the line lives on the How to play screen only, and the move card in the corner (`card()` in Pop Party) would be dropped for games that use this start (a game could still ask for a card later in the round).
