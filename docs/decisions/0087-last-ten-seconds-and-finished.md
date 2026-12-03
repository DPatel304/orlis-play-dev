# 0087: The last ten seconds and "Finished!": a shared ending for every timed round
Status: Accepted (2026-12-03); amends 0046 (the clock); amended by 0088 (the clock is 2.8 x, the ticks and horn twice as loud, Pop Party's bouquet outro removed, the results are the results stage)
Date: 2026-12-03

## Context
Until now a round just stopped: the song cut, then Pop Party's bouquets or straight to the scores. The owner asked for a proper ending that every timed game shares, first seen in Pop Party: "when there are 10 seconds left, the timer gets more noticeable. It could get slightly bigger and 'pulse' more and turn red and there is a sound for each of the 10 seconds. Then there is large text that says 'Finished!'. When the word is displayed, remaining balloons [are] popped and it stays on this screen for a few seconds and then we transition to a results screen." The owner explicitly does not want a spoken or kids'-voice countdown.

## Decision
The shell does this for every timed game that shows its clock (no `hideClock`, not endless). Games that hide the clock, and untimed games, end as before.
- **The last ten seconds.** The clock (0046) grows to 1.4 x over 0.3 s about its right edge, so it stays inside the right margin; turns the palette's cherry red (with a white edge so it reads on any background); and pops once at each whole second (an extra 22 % that dies away in under a second).
- **A tick for each of those seconds**, 10 down to 1: a short synthesised blip on the effects bus, over the song, never ducking it. The last three (3, 2, 1) are higher and louder. No spoken words (0082); no audio files.
- **"Finished!"** when the clock reaches 0: large centred lettering (cream-edged, ink-outlined, sunflower) stamps in over 0.35 s with a short synthesised horn fanfare. The song stops at that moment. Players can no longer score. The screen holds for 2.5 s.
- **Then** the game's own outro, if it has one (Pop Party's bouquets), and then the results, fading in over 0.5 s instead of a cut.
- **Two optional game hooks**: `finish(W, H)` (once, at "Finished!") and `holdStep(dt, W, H)` (each frame of the hold, no input, no scoring). A game without them is frozen on its last frame for the hold. Documented in `docs/game-recipe.md`.
- **Pop Party:** at "Finished!" every balloon still in the sky pops (the usual ring, shards and confetti, no points), staggered over 0.3 s so it reads as a burst. After the hold the bouquet outro runs unchanged.
- **Pause and camera.** A paused game does not tick, and pausing in the hold simply stops that clock. Stepping off camera never stops the round (0083), so it does not stop this either.
- **Rocket Race** keeps its own recorded countdown (0085): it skips the tick sounds (`lastTicks: false`) but gets the bigger red clock and "Finished!".
- The numbers are named constants in `app/src/games/round-end.js` (`LAST_SECS` 10, `HIGH_TICKS` 3, `CLOCK_GROW` 1.4, `CLOCK_GROW_SECS` 0.3, `FINISHED_HOLD` 2.5, `FINISHED_STAMP` 0.35, `RESULTS_FADE` 0.5, `BURST_SECS` 0.3).

## Consequences
- Every timed round now takes 2.5 s longer from the clock to the scores, and a second and a half more when a game has an outro.
- The last ten seconds are louder than the song's own ending in games with a strong finale; the ticks are kept soft for that reason and can be tuned in `sfx.lastTick`.
- Other games can add their own burst later with `finish` and `holdStep`; none is required.
- Related: 0046 (the clock, amended), 0070 and 0079 (round length and the finale: the finale now ends in "Finished!"), 0080 and 0085 (songs and cues: the song stops at "Finished!", no spoken countdown), 0082 (no computer voice), 0083 (stepping off camera never stops the round).

## Replaces
Amends 0046's description of the clock ("numbers in a thin sun ring"): the plain clock is unchanged; only the last ten seconds change. Nothing is superseded.
