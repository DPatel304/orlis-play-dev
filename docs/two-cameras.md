# Two cameras (Settings > Testing > Two cameras)

Status: built behind a Testing switch, **off by default**, tried only on a synthetic two-view rig and a short real-model check. It has **not** been tried with two real webcams: that is the owner's home trial
(decision 0066, 0067; `docs/tracking-trial.md`, Round 12). With the switch off nothing changes: `node tools/playtest.mjs --fresh` gives a byte-identical `results.json`, and every existing tracking test passes unchanged.

## The setup it is made for

Two identical USB webcams (for example Logitech C922) under the TV, **about 1 m apart, the same height, parallel, facing the room**; players stand 2 to 4 m away. One webcam works exactly as it does today.
Camera **A** is the game's camera: everything the games, the filters and every other switch see stays in A's picture, so no game changes. Camera **B** helps A.

Identical webcams report identical names, so the two are told apart by **deviceId**. Which is A and which is B is remembered on this PC (`orlis_twocam_ids`); **Swap A and B** (same row) swaps them and turns the calibration round to match.

## What it does

| Where | What |
|---|---|
| `src/tracking/schedule.js` | Which picture the pose model looks at, call by call (below). At most one look a call, so B's looks fall between A's. |
| `src/tracking/stereo.js` | Two pinhole cameras: triangulating a point seen by both, mapping B's points into A, fitting the layout from matched points, keeping it on this PC (`orlis_twocam_cal`). |
| `src/tracking/crossview.js` | Matching people across the views, combining them into A's picture, the fallback, the walk-around step, slow refinement. |
| `src/tracking/pose.js` | Opens B (a second `getUserMedia` on B's id, a second `PoseLandmarker`), runs the schedule, hands the combined people to the ordinary tracker. The **only** file that reads either camera's picture. |
| `src/tracking/placement.js` | Warnings about B's place. |
| `src/tracking/recorder.js`, `tools/replay.mjs` | Recording of both cameras' points and the calibration; replay with single and dual metrics. |

Both cameras capture at the usual size and 30 a second (capture is nearly free); only the **model** costs, so the schedule decides which frames the model looks at.

### The schedule

R is the rate one camera would be looked at (30 a second; 30 / skip on a machine that is skipping looks). Measured in `tools/playtest/twocmp.mjs scheduleTable()` (cameras at 30 fps, B half a frame behind, the tracker called 120 times a second):

| Mode | When | A looks/s | B looks/s | Cost vs one camera |
|---|---|---|---|---|
| **default** | otherwise | R (30) | R/2 (15), staggered between A's | 1.5x |
| **easy** | everyone clearly apart (hips 1.6 torsos apart or more) and A sure of every point, for 1.5 s | R (30) | about 5 | 1.17x |
| **hard** | people overlap; someone partly hidden (over a quarter of their 13 main points under 0.5) or missing in A (fewer bodies than players); mean confidence under 0.7. Held 1 s after it eases | R (30) | R (30) | 2x |
| **slow** | the existing frame-budget signals: `skip` over 1, a look slower than about 19 ms (one and a half looks a frame no longer fit in 32 ms), or the look rate falling under 22. Left after 2 s of not being slow | R/2 (15), strict A, B, A, B | R/2 (15) | 1x |

Other rules: nobody in view for 3 s: A only, 4 looks a second (as one camera). **Wristbands** (`bands.js`), when on, are searched on both cameras on every new picture (no model). B parked (it sees nothing of the play area, or the views disagree): B looks twice a second to notice it come right. A stalled camera does not stall the alternation (after 150 ms the other has its turn).
The readout (`Show tracking details`) and the Speed check report show the mode and the looks a second per camera.

### Calibration

* **Start**: the expected layout (same height, 1 m apart, parallel, facing forward, a C922's field of view, B to the right in the picture). A's coordinates are the game's.
* **Walk around and wave** (Settings > Testing > Two cameras > **Calibrate (20 s)**): one person in view of both cameras, walking about and waving; every joint both cameras are sure of is a pair. A damped least-squares fit (rotation, direction of the baseline, focal length, all held close to the layout) over the pairs; kept only if the error is under 2% of the picture height; tries B on either side the first time. It says what went wrong if B and A did not see the same person or the fit is poor.
* **Slow refinement during play**: matched, well-agreeing joints are kept (600), refitted every 5 s with a tight hold on the current layout; kept only if better, and never moved more than 0.04 rad or 12 cm in one step; saved to this PC at most every 30 s.
* **Reset calibration** forgets it and goes back to the layout. The calibration is only stored in local storage.
* The baseline's length is the layout's (1 m): the pictures alone cannot say it. A guess from body size (a torso is about 0.5 m) is used only for the "cameras too close together" warning.
* **Views disagree** (cameras moved, B turned away): after about 3 s of matches that do not fit, the readout says so and the tracker carries on with **A alone**; the walk-around step puts it right.

### Matching people across the views

For every pair (A's person, B's person), a cost in which 1 is about 2% of the picture's height:

* **geometry**: the weighted median, over the joints both see, of how far the pair is from agreeing with the layout (the reprojection error of the triangulated point);
* **size and depth**: the torso should look the same size to both cameras (they are side by side), and the depth the two pictures give must fit a body of that size, so two people of one build side by side cannot swap partners;
* **band colours** when present (the same band in both views is a bonus, a different one a penalty);
* the existing **shape** cue (`shape.js`); the **clothes** cue is a hook (`sigDist`), not wired in this first version (below);
* then the best whole pairing with `shape.js bestAssignment` (the same pairing the tracker uses for players and bodies), under a gate so a body is never forced onto a partner it does not fit.

### Combining the views

The output is A's own list of people, with:

* **A unsure or missing, B sure**: B's estimate mapped into A (the triangulated depth of the joint, or its last, or the body's smoothed depth), then predicted forward to A's moment by the velocity of the tracker's own filters (`p.filt`, else B's own velocity).
* **A sure of a joint that B, clearly surer (0.12 more), puts well away (over 0.06 of the picture's height)**: B's. (The real model guesses hidden limbs with high confidence: see the real-model check.)
* **Both sure, agreeing within 0.05**: averaged, B weighted by its confidence, but less and less when the joint moves (B's picture is up to a frame older: its weight falls as 1 / (1 + (0.5 * speed * age / 0.5 mm)^2)), and with what is steady in how B differs from A taken out slowly, so B adds what A's shake lacks and never a lean of its own. This goes into the existing One Euro filters (and `calm.js`: for the wrists the combined position is given as `calmIn`, a smooth blend).
* **A body only B sees** (a child behind a grown-up): mapped whole into A at the depth it last had (or a size prior), added once it has been seen for 3 looks and is not a duplicate of an A body that failed to pair. The tracker then keeps the player in.
* **Depth** (optional, not used by any game): each player has `p.depth = { z (metres from the cameras), hands: [forward of the body, left, right] (metres) }`, shown in the readout. With two cameras the tracker also adds a small cost for a body at another depth than the player's last (`DEPTH_COST`, in `_assign` and the overlap hold), which does nothing when the field is absent.

### Fallback

* **B unplugged, frozen or failing** (no picture for 1.5 s, or its model failing): A alone, a small note in the readout (`! camera B stopped: using camera A alone`), nothing else changes; B is reopened now and then, and the pair resumes when it is back. B's model failing three looks in a row closes B and the tracker is one camera.
* **A failing**: B becomes the main camera (its own picture is the game's coordinates); A comes back as the main camera when its pictures do.
* **B cannot see the play area** or **the views disagree**: A alone, with the note.

### Recording and replay

`recorder.js` (points only) keeps A's looks as ever, and now camera B's looks (`framesB: [{ t, p }]`, the same clock, B's own picture) and each round's calibration (`rounds[].twocam`). `node tools/replay.mjs <file> --switches=twocam` combines them as the live tracker does; without it A alone: single against dual in one report. `--compare` adds the `twocam` columns when the file has B's looks.

### Placement tips (for camera B)

`placement.js` (`TwoPlacement`), each after it has held 2 s: **B does not see the play area** (A sees people, B none for 4 s); **B is much higher or lower than A** (the fitted layout puts it over 25 cm above or below); **the cameras are too close together** (the baseline guessed from body size is under 40 cm: "spread them apart"); **B sees mostly backs** (no face points to be seen, or the shoulders the other way round, in over 60% of B's bodies). Shown in the readout.

## Synthetic results

`cd app && node tools/twocam-sim.mjs --seeds 1,2,3,4,5,6` (and `--switches apart` for the same with *Tell players apart better* on). The rig's own people (`tools/playtest/rig.mjs`) are stood in 3D (about 3 m away) and seen by two virtual cameras 1 m apart (`tools/playtest/twoview.mjs`): the rig's noise (independent for the two cameras), dropouts, occlusion (a person in front hides what is behind, per camera), a body that is mostly hidden is usually not reported. The cameras are **not** exactly where the layout says (B 2 cm low, 5 cm back, 1.5 degrees turned, a different focal length); the two-camera runs start with the owner's 20 s walk-around step (also simulated) and refine during play. Single = the same tracker, one camera.

**What is true and what is not.** Geometry, noise, hiding and the model not reporting a mostly hidden body are modelled. Not modelled: a real model's habits (it guesses hidden limbs, it flickers, it is worse from behind), lens distortion, the cameras' clocks drifting, light. The error numbers are therefore the best case. **"Single vs dual" here is evidence the logic works, not evidence about a real room.**

### The schedule

| mode | camera A looks/s | camera B looks/s | cost vs one camera |
|---|---|---|---|
| default | 30 | 15 | 1.5x |
| easy | 30 | 5 | 1.17x |
| hard | 30 | 30 | 2x |
| slow | 15 | 15 | 1x |

In the scenarios the mode mix was: hidden-child and crossing mostly default or hard; four players almost all hard (they overlap): B at 27.8 looks a second, about 1.9x the model cost of one camera.

### Single vs dual (6 seeds each, all Testing switches off except Two cameras)

| Scenario | | Hidden-child loss | Identity: exact swaps (wrong-who looks) | Dropouts | Wrist error vs truth (picture heights) | Wrist jitter drawn (H/s) | Lag vs truth (ms) | Model looks/s A / B | Longest gap between looks |
|---|---|---|---|---|---|---|---|---|---|
| **child behind a grown-up** (8 s behind, waving) | one camera | 12% | 0 (0) | 0 | 0.0134 | 0.017 | | 30 / 0 | 42 ms |
| | two cameras | **0%** | 0 (0) | 0 | 0.0143 | 0.017 | | 30 / 21.5 | 42 ms |
| **two players crossing** (every 7.5 s) | one camera | | 0 (358) | 0 | 0.0109 | 0.022 | | 30 / 0 | 42 ms |
| | two cameras | | 0 (358) | 1 | 0.0110 | 0.022 | | 30 / 12.1 | 42 ms |
| **crossing, hard** (every 4 s, jitter 0.004, a quarter metre apart in depth) | one camera | | 0 (3042) | 3 | 0.0177 | 0.041 | | 30 / 0 | 42 ms |
| | two cameras | | 0 (3445) | 3 | 0.0176 | 0.039 | | 30 / 17.7 | 42 ms |
| **four players** (the family, wandering) | one camera | | 0 (0) | 0 | 0.0094 | 0.020 | | 30 / 0 | 42 ms |
| | two cameras | | 0 (0) | 0 | 0.0094 | 0.019 | | 30 / 27.8 | 42 ms |
| **B unplugged half way** (the family) | one camera | | 0 (0) | 0 | 0.0094 | 0.020 | | 30 / 0 | 42 ms |
| | two cameras | | 0 (0) | 0 | 0.0094 | 0.020 | | 30 / 13.8 | 42 ms |
| **waving** (two players, both hands) | one camera | | 0 (0) | 0 | 0.0257 | 0.016 | 98 | 30 / 0 | 42 ms |
| | two cameras | | 0 (0) | 0 | 0.0259 | 0.015 | 107 | 30 / 7.6 | 42 ms |

* **Hidden child**: the child was untracked at 12% of the looks while behind the grown-up with one camera (the tracker's own hold carries it through the rest), 0% with two; the child comes back as a body added from B (625 looks over the 6 seeds), at the depth it had.
* **B unplugged**: B's last look is over 1.5 s old: the readout says `camera B stopped`, the tracker carries on with A alone; the longest gap between A's looks is the same 42 ms as one camera, and every number matches one camera's. No player is lost.
* **Wrist jitter** (drawn wrist speed while the raw wrist is near-still): 0 to 6% lower with two cameras (0.017 to 0.017, 0.022 to 0.022, 0.041 to 0.039, 0.020 to 0.019, 0.016 to 0.015). This is much less than the square-root-of-two a plain average would give: the drawn wrist is dominated by the One Euro filter's own low-frequency wander, and B's weight is held back while a joint moves.
* **Wrist error** against the truth and the **lag** are not better, and the lag is about 9 ms worse while waving (98 to 107 ms): B's picture is older than A's. The combination gives B almost no weight while a joint moves (that is what keeps the lag as low as this); with that weight at its full value the lag was 136 against 104 in a first try.
* **Identity**: with no other switch on, the two cameras make no difference to the identity numbers in these scenarios; with **Tell players apart better** on (below) they do.

### With Tell players apart better on (6 seeds)

| Scenario | | Identity: exact swaps (wrong-who looks) | Dropouts | Wrist error | Jitter drawn |
|---|---|---|---|---|---|
| crossing | one camera | 4 (6) | 0 | 0.0114 | 0.022 |
| | two cameras | 4 (6) | 0 | 0.0113 | 0.022 |
| crossing, hard | one camera | 30 (1172) | 1 | 0.0182 | 0.041 |
| | two cameras | **20 (44)** | 1 | 0.0180 | 0.039 |
| four players | one camera | 48 (16704) | 0 | 0.0104 | 0.020 |
| | two cameras | 44 (16709) | 0 | 0.0104 | 0.019 |
| B unplugged | one camera | 39 (10334) | 0 | 0.0107 | 0.020 |
| | two cameras | 39 (10337) | 0 | 0.0107 | 0.020 |

In the hard crossing the depth the two views measure gives the overlap hold something to decide by: exact swaps 30 to 20, and the number of looks a place followed the wrong person for 1172 to 44. In the four-player scenario the swaps are the rig's own merges and flips (the model reports two people as one body: counted but not caused by the tracker) and two cameras change little. These are results from a rig whose people differ in depth by construction (a child in front); real families may differ.

## Real-model check

`cd app && node tools/twocam-real-check.mjs` (needs headless Chromium and the network to fetch the model and three sample photographs; nothing is kept). **It can run the real MediaPipe pose model (lite) on rendered frames, but only for a virtual second camera made from one photograph**: the person is taken as a flat figure at the depth their torso says, camera B sees it moved sideways by the disparity 1 m apart gives, with fresh noise. There was no real second view of a real room. A grey patch over one forearm stands in for a grown-up in front of one arm.

| Picture (man, one person) | Pair matched | Occluded elbow: error alone → combined | Occluded wrist: error alone → combined | Notes |
|---|---|---|---|---|
| standing indoors (`male_full_height_hands.jpg`) | yes | 0.138 → 0.138 | 0.390 → 0.382 | the model's hallucinated joints were 0.88 sure against B's 0.98: under the 0.12 margin, A's stayed |
| yoga pose (`pose.jpg`) | yes | 0.432 → **0.025** | 0.934 → **0.006** | the model was 0.8 sure of an arm that was behind a grey patch; B was surer, and B's was used |
| arms crossed (`portrait.jpg`) | no (the flat-figure shift for such a big torso was 356 px: off the picture) | | | not combined, A as it was |

(errors in torso lengths from where the model put the joint in the unpatched picture). The finding: **the real model does not give up on an occluded limb**: it guesses it, with a visibility of 0.8 to 0.9. A rule that only filled in joints A was unsure of would never have fired; the "B clearly surer and well away" rule is the result of this check. It also means the real model's arm joints move 0.1 to 0.4 torso lengths between two pictures that differ by a shift and a little noise, far more than the rig's jitter (0.0018): on real cameras the averaging of two views may help more than the rig says, and a wrong guess that is equally sure in both views cannot be told apart.

## Placing camera 2 (2026-12-17)

The owner asked for the guided placement of the two-camera playtest plan: camera 2 can sit **round the side** of the play area instead of next to camera A. The Testing row is back (owner only, off unless turned on) with **Place camera 2**.

* **Calibration from nothing** (`stereo.js fitAnywhere`): the walk-around step tries starting guesses all round the play area (both sides, 20 to 110 degrees, 2.5 and 3.5 m), fits each loosely, and keeps the best; the side-by-side fit is still tried and kept when it is as good. Round the side the pictures say which way B is but not how far, so the distance comes from body size (`scaleByTorso`, a torso is about 0.5 m). In the synthetic world it finds B at 45 to 105 degrees to within about 3 degrees.
* **Matching round the side** (`crossview.js`, a layout turned more than 20 degrees): a body looks a different size to each camera, so the size cue compares what the two depths say; a body only B sees is placed by its size in B's picture (roughly: a body's real size is a guess), or at the depth it had when A last saw it (exactly). Each camera may have its own lens (`cal.flB`; not set by anything yet).
* **Place camera 2** (`ui/loading/place-two.js`, `tracking/place-two.js`): both cameras' bodies as stick figures side by side (never the picture), one tip at a time in this order: moved since set up, nobody in view, camera 2 sees nobody, sees backs, behind the players (over 120 degrees), too close to the main camera (under 30), facing a bright window or lamp (a 64 px copy of B's picture read into brightness numbers and dropped), feet cut, heads or raised hands cut, players at the edge, too high or too low (the one-camera foreshortening score), too close, too far; then "Good spot: calibrate", then "Looks great". It shows the angle from the main camera (best 45 to 90 degrees) and has its own Calibrate button.
* **Knocked camera** (`crossview.js BUMP_MS`): once calibrated, the match error it settles at is remembered. If the error stays over 3 times that (and over 0.8% of the picture) for 10 s, or the views disagree outright for 10 s, camera 2 is marked **moved**: the game carries on with camera A alone, the mark is kept with the calibration on this PC, the results screen says so once, and Place camera 2 offers **Calibrate again (10 s)**. Putting the camera back where it was clears the mark by itself.
* Tests: `test/twocam-side.test.mjs`. Not tried with real cameras yet: the thresholds (angles, heights, the moved check) are first guesses for the playtest.

## What is not done, or not known

* **No real second camera has been tried.** Not whether `getUserMedia` with `deviceId.exact` and a detached `<video>` run both webcams at 30 fps on the owner's laptop under WebView2 (decision 0067's three measurements: frame rate with both webcams and a game running, the delay from movement to screen, whether the bands hold in the living-room light, are the trial's). Two `PoseLandmarker`s in one page, on the GPU, were not timed.
* **Slow mode and update rate**: in slow mode A is looked at 15 a second (30 / 2), so the players update at about half the rate a one-camera machine at the same skip would give them (B's looks help A's next one, but do not themselves update players). A B-driven update was not built.
* **Clothes** (`appearance.js`): the colour cue is read from A's picture only, so a body only B sees is never read for clothes (it is overlapped, so nothing is learnt for it). A cross-view colour cue is a hook, not wired.
* **Wristbands on B**: found on B's bodies every new picture and used to match people across views; not used to nudge or recover B's wrists into the combined list.
* **Calibration scale**: the baseline is the layout's 1 m; if the cameras are a different distance apart, depths (and the hand-forward field) scale with it; the warning for under 40 cm uses a body-size guess.
* **The real model's guesses of hidden limbs, equally sure in both views, are not caught.**
* The `Calibrate` step needs one person alone in both views (with two or more, geometry decides what is paired and a wrong first layout can fail).
* **Not wired to the Settings screens beyond the Testing row**: the camera check (`framing-check.js`) does not show B's tips; they are in the readout.

## What to try on the TV (two C922s under the TV, 1 m apart)

1. **Set up and look at the numbers.** Plug both webcams in, put them level and parallel about 1 m apart under the TV. Settings > Testing: turn on **Two cameras** and **Show tracking details**, start the camera check. The readout should say `two cameras: default, A 30/s, B 15/s (1.5x one camera)`. If it says `only one camera found` or `second camera not available`, tell the assistant. If A and B are the wrong way round (A is the one you wanted B to be), press **Swap A and B**.
2. **Calibrate.** Press **Calibrate (20 s)**, stand in the middle and walk about a little (closer and further from the TV) and wave both arms for 20 seconds. It should say `Calibrated`, with an error under 1 or 2%. Then try **Reset calibration** and check the readout goes back to `not calibrated`.
3. **The hidden child.** One grown-up in front, a child steps behind them for 5 to 10 seconds, waving, then out. Two cameras off, then on: does the child stay a player (colour and place) the whole time? Watch the readout: `hard` mode, B at 30/s, `P2` still there.
4. **Pull B's cable** in the middle of a game. Nothing should stop or flicker; the readout says `! camera B stopped: using camera A alone`. Plug it back: it should go back to `two cameras: default`.
5. **Speed and feel.** Press P (live performance) and the **Speed check** with the camera on, with Two cameras off and then on: the report says the mode and the model looks a second at each camera and what that cost. Is the game's frame rate still fine on the laptop with both webcams? Record a round (`Record tracking`) with Two cameras on and save it; `node tools/replay.mjs <file> --switches=twocam` against no switch shows what the recording says.

Placement warnings to look for in the readout, and what they mean: `Camera B does not see the play area`, `Camera B is much higher/lower than camera A`, `The cameras are too close together: spread them apart`, `Camera B sees mostly backs`.
