# 0088: The results stage: no numbers in play, then stands that grow, a spotlight and a crown
Status: Accepted (2026-12-03); supersedes 0083's numbered score; amends 0087 (clock size, ticks and horn, the bouquet) and 0051 (the results screen); stand names amended by 0112
Date: 2026-12-03

## Context
The results were a white card with a list of numbers, and Pop Party showed each player's score all through the round (0083). The owner: "remove the scores during the game ... so people don't find out until the end who really won", and asked for an ending every game shares, with a stage where the numbers count up, the winner is crowned and the buttons come last. The owner watched a mock-up (`docs/round-end/mock/`: stills m1 to m8, three videos) and said "looks great!". The built version is shown in `docs/round-end/real/` (r0 to r8 and `pop-party-ending.mp4`, no sound).

## Decision
**No scores in play.** While two or more children play, no game shows a per-player number: the corner pills are faces only (a face still greys when that child is off the camera, 0083's off-camera rule stands). A child playing alone keeps their number, and so does everything that is the game itself: Keep It Up's count, Sky Painter's picture count, the rockets' places in Rocket Race, Pop Party's "+3 x3" pop-ups. This supersedes 0083's "Pop Party shows each player's score as a number" (0083's "stepping out of view never stops a game" stands). The rule is in the shared HUD (`numbersShown`), so every game, hidden ones and games made in Create included, follows it.

**The ending, in order, for every game that tallies** (a story keeps the plain "The end" card; so does a round nobody played):
1. **Finished!** (0087), unchanged: song stops, horn, balloons burst, 2.5 s hold.
2. **Blur and rise** (0.8 s). The live game stays as the background, drawn small each frame so it keeps moving (clouds, petals), blurred (11 px) under a soft dark veil. The game draws no players behind the stage: the shared hand orbs and bodies honour `fxState.hidePlayers`, and a game that draws figures of its own says so with the optional hook `resultsView(on)` (Rocket Race hides its rockets). The stands rise from the bottom, one for each child who played, centred, their avatar on top, their name under it (the crew's names, `Player N` otherwise), in their player colours.
3. **Live avatars.** Each avatar copies the child through the camera (their pose, moved onto the stand: arms, legs, lean, head). A child out of view: their avatar stands calmly (a bob and a blink), never greyed or sad.
4. **The count-up** (about 4 s). Every number starts at 0 together and eases out (1 - (1 - x)^2.2); the stands grow with them (taller means more). The time does not depend on the score: numbers stop by rank, the lowest first, the leader last at 4.0 s (3 players: 2.6, 3.3, 4.0 s; 2: 3.3, 4.0; 4: 2.5, 3.0, 3.5, 4.0; equal scores stop together). Each stop settles with a bounce and a "ding" (higher for each rank, the leader's bigger). With two numbers left climbing they shake and glow, and the drumroll gets faster and harder.
5. **The reveal.** The scene dims, a soft spotlight and beam fall on the winner, a crown drops with a bounce, confetti in the winner's colour, and big lettering in the Finished! style: **"Winner!"** (exactly that word, never a name or a colour). A tie: a spotlight and a crown on each tied player, confetti in their colours, **"It's a tie!"**. A team game (the game has `teamTotal()`, or its rows are quiet, or `winner()` says nobody beats anybody, or nobody scored): one shared gold stand with all the avatars on it, one team number counting up, confetti in everyone's colours, no crown, **"We did it!"**. One child alone: their own stand, their colour's confetti, **"Great job!"**. Others stay visible and live throughout.
6. **Buttons.** Play again and Home (and "Change it" for a game the family made) fade in about 1 s after the lettering, on a cream bar along the bottom, with the hand ring as on every big button. They are disabled until then, so the hand, the remote and the keyboard cannot reach them. A game's own summary line and "New best!" sit on the left of the bar, a weekly challenge this round moved (0051) on the right, and the owner's smoothness line (owner only) small under the summary. A grown-up can skip straight to the end state with the remote's Back or OK, or by clicking the picture; Back again goes Home.
7. **Sounds**, synthesised (no files, no dependencies) at the level of 0087's doubled tick and horn: a whoosh as the stands rise, a drumroll under the count, a ding per stop, a cymbal swell, a boing and bright ding as the crown lands, a brass fanfare with bells for "Winner!" and "It's a tie!", and a softer glockenspiel cheer for "We did it!" and "Great job!".

**Everything else the old results screen did stays**: scores and bests recorded, the week's challenges told, `makeReport()` and the Create trial report, pads ended, the owner-only smoothness line.

**Amends 0087.** (a) The clock in the last ten seconds is 2.8 x (owner, 2026-12-03; 0087 said 1.4 x) and the ticks and the Finished! horn are twice as loud. (b) **Pop Party's bouquet outro is removed**: the size of a bunch would give the winner away; the balloon burst at Finished! is Pop Party's moment. The shell keeps the `outro` hook for other games, which should keep any moment of their own under about 3 s. The hold and the results no longer cross-fade: the stage's own rise takes over.

**Amends 0051.** The results screen is the stage above (the plain card remains for stories and for a round nobody played); the challenge line and the gold star are unchanged and now sit beside the buttons.

## Consequences
- A timed round takes about 10 s from the clock to the buttons (2.5 s hold, 0.8 s rise, 4 s count, 0.45 s beat, 0.85 s to the lettering, 1 s more), skippable.
- The numbers are named constants in `app/src/games/results-stage.js` (`T`, `SIZE`, `DRUM`, `WORDS`); the choice of ending is `planFrom` there, so it can be tested without a screen.
- A game gives `tally()`, `winner()` and optionally `summary()` or `teamTotal()`, as before; it draws nothing of its own for the end. Save the Harvest and Stack It High now say `teamTotal()` (they are team games). The game draws its own backdrop as usual; `holdStep` keeps its effects moving behind the stage, and a game without it drifts slowly.
- A game's own words ("Your best run together: 240 in a row") are shown, small; the generic "Together you got N" line is gone (the numbers are on the stands).
- A child playing alone sees their own number in play, and the stage then counts it up again; if a second child steps in, the numbers go and the faces stay.
- `ui/results-row.js` is no longer used by Pop Party; it stays for the plain card's layout.
- Tests: `app/test/results-stage.test.mjs`. Tool for the stills and video: `app/tools/results-stage-shots.mjs`.

## Replaces
0083's numbered score for Pop Party (its off-camera rule stands). 0087's bouquet outro for Pop Party, and its 1.4 x clock size. The visual results card of 0051 for every game that tallies.
