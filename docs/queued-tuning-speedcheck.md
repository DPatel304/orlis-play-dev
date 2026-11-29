# Queued package: Tuning sliders, Speed check, Not-building list

Queued 2026-11-29 by Opus. Start it once the drawing-speed package has merged, because both touch drawing and Settings.
It comes from the owner reading an AI-and-Godot workflow write-up on 2026-11-29: tune the feel by hand instead of by prompt, take
speed numbers from the real machine, and keep a written list of what is not being built.

## 1. Tuning sliders (owner only)
- Add a **Settings > Tuning** screen, shown only where the Testing switches are shown. Group it by area:
  - **Hands:** orb smoothing (the One Euro MIN_CUTOFF/BETA in pose.js, read through a setting); Calm hands strength; trail length; pull radius.
  - **Each play game:** the speed or difficulty values that exist as constants today. Dodge games: CHUNK (the hit size, 0.1) and SAFE. Spawn rates, target sizes and timings: one to four sliders a game, chosen from the code.
- Every slider:
  - starts at today's value;
  - shows that value and the current one;
  - has a reset;
  - takes effect live (the next round at the latest).
- Values are stored on this PC only, like the Testing switches. The defaults in code are not changed by this package.
- A **"Copy my tuning"** button copies the changed values as plain text for the owner to paste to the assistant. A value the owner keeps then becomes a decision record and a code default, in a later commit by Opus.
- With nothing changed, behaviour stays identical: rig scores match before and after.

## 2. Speed check (on the owner's laptop)
- Settings > Testing > **Speed check.** One button plays each play game for about 20 seconds with the test players (the playtest rig's
  simulated players), camera off. Then it does a second pass with the camera on, if one is connected.
- It shows one result card and copies the plain-text report. Per game, the report gives:
  - the frame rate;
  - typical and slowest-5% frame times;
  - step, draw and tracking ms;
  - stutter counts;
  - the graphics chip and the screen size.

  Build on `ui/perfreport.js` and `app/tools/draw-bench.mjs`.
- Nothing is sent anywhere. The owner pastes the report.

## 3. Not-building list
- Write `docs/not-building.md`: the things helpers must not build, with the decision behind each line. For example:
  - a console box (0066);
  - minutes challenges (0065);
  - phone as a camera, and upside-down camera detection (owner, declined);
  - a native tracker (0067, unless the trial asks for it);
  - ads, accounts outside the house, and so on.

  Collect them from the decision records and BACKLOG.
- Add one line to CLAUDE.md and docs/handoff-sonnet.md pointing to it.

## Rules
- The usual ones: docs/handoff-sonnet.md, no tracking changes beyond reading the smoothing values through a setting, the camera-picture
  rule, full tests, and screenshots of the Tuning screen and the Speed-check card.
- End the report with **3–5 things for the owner to try** on the TV. Do this from now on in every report.
