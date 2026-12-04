# Mirror Cubo: a LABS test for how well we track a body

Owner only. It is a **measuring tool, not a game**: a big Cubo copies each player's arms, legs, lean and head one to one, with readouts, so you can see on the real TV what the tracker does before we design a game on it ("control Cubo's arms and legs"). It uses the tracker we already have (MediaPipe Pose Landmarker lite, 33 points, the app's One Euro smoothing). No new model, no new dependency, no network, and **the camera's picture is never drawn** (it only asks the browser when each camera frame arrived, to time the delay).

## How to open it

1. Settings > Testing > **Test games** on (owner only). It then shows in your games as **Mirror Cubo (tracking test)**, with the other test games (Peekaboo Garden 3D test, Phone stick, Tiny Dash). It is in LABS only: never on Home for anyone else. Without that switch it is not there.
2. Or, on a PC with the dev server: `?game=mirror-cubo` on the address.
3. It starts like any game (How to play, Ready, Set, GO), has no clock and never ends. Pause, then Home, to leave.

## Keys (shown on the screen)

| Key | What |
|---|---|
| **1** Smoothed | Cubo as the app draws players everywhere else: the One Euro smoothing, and drawing between the camera's looks. |
| **2** Raw | No smoothing and no drawing between looks: Cubo jumps from one look to the next, exactly as the model said. Compare with 1 to see what smoothing buys and what it costs (lag). |
| **3** Arms only | Smoothed, legs hidden. |
| **4** Ghost skeleton | Smoothed Cubo, with the **raw** landmark skeleton drawn thin over it: white dots where the model is sure, a hollow red ring where it is not (under 0.5), red lines for bones with an unsure end. |
| **H** Hold still | Hold still for 3 s. Then a large report: the wobble of each wrist, elbow, knee and ankle, raw next to smoothed, and a note if you moved (so the numbers are partly your movement). H again to repeat. |
| **P** Copy the pose | A grey silhouette appears behind each player: Arms up, T pose, One leg up (knee out to the side), Squat, Arms to the left. P goes to the next, and after the last, off. A match percentage shows at each hand and foot, and "all" in the panel. |
| **I** Panel | Show or hide the readout panels (shown by default). |

H, P and I are also keys the app uses for its own owner tools (hand style, performance overlay): while Mirror Cubo is the round being played it takes them, and gives them back when you leave.

## What is on the screen

One column per player, **left to right as they stand**; one player gets the whole screen, four get a quarter each (the figures are zoomed to fit their column, so far-away players are enlarged; the panel says by how much, "zoom x1.9"). Cubo is the cube character of the 2D kit with elbows and knees that bend: head cube with its tall eyes and smile, boxy torso, two-block arms and legs in one ink outline, square hands, dark shoes. Every joint is **exactly where the tracker puts the point** (tested): the limbs are as long as the player's own limbs look in the picture, nothing is scaled to a fixed cube shape. Mirror convention as in every other game: your left hand is Cubo's left on the screen. The light body, the band across the head, the belt, and the cuffs at the wrists and ankles are in the player's colour. A limb the model is unsure of is drawn faint (the legs disappearing is the thing we are looking for).

### The panel, per player

| Line | Meaning |
|---|---|
| **tracker N fps  M ms/look** | How often the tracker gets a camera picture and finds bodies in it, and how long one look takes (the app's own smoothed numbers, the same as the P overlay). **Shared by all players: there is one camera and one look.** Shows "no camera: scripted or mouse" when there is no camera. |
| **pose updates N/s** | How many new poses landed for this player in the last second (their own: a player who drops out of some looks has fewer). |
| **zoom xN** | How much Cubo is enlarged against the picture of the camera. Wobble numbers are in picture pixels (see below), so a far player's wobble looks N times bigger on screen than the number says. |
| **wobble: smoothed / raw** | Which stream the wobble numbers below are from (follows the mode: 2 is raw, the others smoothed). |
| **delay ~D ms est (cam C + smooth S + screen 8)** | See below. |
| **seen L / R** | The model's confidence (visibility, 0 to 1) in each joint, green from 0.8, yellow from 0.5, red under 0.5 (the app treats under 0.5 as not seen). This is how you see legs drop out. |
| **wobble L / R px** | Jitter: the wobble of that joint over the **last second**, in pixels of a 1080-high picture: the root-mean-square distance of the joint's positions from their own average. Green under 4 px, yellow under 12, red above. **Only fair while you hold still**: if you move, it measures your movement. Samples the model was unsure of (under 0.5) are left out, because a guess is not a measurement. |
| **match** (only with P) | Per limb (arms L R, legs L R) and overall. |

### The delay, honestly

The number is an **estimate, in three parts**, and the line says which are measured:

- **cam C: camera to pose, measured** where the camera reports when it took each picture (the browser's video-frame callback `captureTime`): from that moment to the moment the tracker had the pose. The frame the model looked at is not told to us, so it is taken to be the newest one that had arrived when the look began (the landing time minus the look's duration; with the separate tracking worker, minus one more frame because its answer waits). That puts it **within about one camera frame (about 33 ms)** of the truth. If the camera does not report capture time, the line ends with a star and C is counted from when the frame reached the browser, so the camera's own and the USB part (often 30 to 80 ms) is **missing**. Many webcams do not report capture time: expect the star.
- **smooth S: the drawing lag, measured.** The app draws each player between the tracker's last two samples, one sample interval behind the newest, so motion is continuous (about 33 ms at 30 looks a second). The One Euro smoothing adds further lag that depends on how fast you move; **it is not in this number**. Mode 2 (raw) has neither: compare 1 and 2 by eye.
- **screen 8: assumed**, half a refresh at 60 Hz.

**Not included, and not measurable by the app at all: the TV's own processing** (use its game mode) **and the camera's exposure time** in dim light. To get the real end to end delay, film the TV and yourself with a phone at 60 fps or more, wave a hand fast, and count frames between the hand and Cubo's hand (about 16 ms a frame at 60). Do this once per TV, and compare with the estimate.

With no camera frames (scripted bodies, the mouse) the line says "no camera frames (nothing measured)". Nothing is made up.

## What to try on the TV

Do each with 1 Smoothed, then 2 Raw, and note anything that looks wrong. Use H for a number, and P for the shapes.

1. **Stand where you would play** (2 to 3 m back), arms up, T pose, a slow squat. Does Cubo copy 1:1? Hit H once for the baseline wobble.
2. **Stand far back** (4 m or more, near the end of the room). The body is smaller in the picture, so the wobble in picture pixels grows and the legs may drop to red. Note the distance where the legs go.
3. **Sit on the couch.** Legs disappear (thighs point at the camera); do the arms still follow? What does Cubo do with the legs (faint)?
4. **A small child** (and an adult next to them): do the numbers and the match % hold? Children are the players.
5. **Turn sideways.** The model sees one shoulder behind the other: watch Cubo's torso and arms, and the "seen" numbers for the far side.
6. **Two kids overlapping** (one in front of the other, hugging): do Cubos swap, merge or lose limbs? Do the columns swap order?
7. **Dim light** (lamps off, TV only): fps drops (longer exposure), wobble rises, the "seen" numbers fall. This is the common living room.
8. **Fast moves**: wave hard, jump, run on the spot. Mode 4 shows whether the points trail behind you; mode 2 shows how far the model's own steps are apart.
9. **Copy the pose** with P: arms up, T, squat, arms left, and "one leg up". Watch which limb's % is low even when you are right: that tells you which limb a shape-matching game could not ask for.
10. **Phone film** for the true delay (above).

Write down: distance, light, who, mode, and the panel numbers (a phone photo of the TV is enough).

## What the numbers from scripted bodies can and cannot tell (the stills here)

The stills in this folder are from the playtest rig's **scripted bodies** (`app/tools/playtest/`) going through the **real** tracker code (who is a player, the One Euro smoothing, drawing between samples) and the **real** game, in the real app, 1920x1080. They are good for: **the layout and the drawing** (Cubo's joints on the points, columns, panels, the report, the silhouettes, how the match % behaves), and for checking that **raw is steadier than smoothed in the right way**. They **cannot** say anything about:

- the real camera's or model's noise: the rig adds plain Gaussian noise (about 2 px a point in a 1080-high picture) and breathing; a real model's error is bigger, correlated, and worst on limbs near the body or hidden. **The wobble numbers in the stills are not what you will see on the TV.**
- **fps, inference time and delay**: there is no camera, so the panel says "no camera: scripted or mouse" and "delay: no camera frames (nothing measured)". We did not type in numbers to make it look finished.
- how the model does with children, sideways bodies, dim light, overlapping people and the couch. The rig's legs are crude (a squat lowers the shoulders and shortens the legs; a knee lift is straight up), so the squat and One leg up silhouettes are matched against a pose the scripted body cannot really do. In the "copy the pose" still the right arm is held low on purpose so one limb shows a low %.
- the "seen" numbers: they are the rig's 0.9 to 0.97 plus its few hidden points, not the model's confidence.

## Honest limits of the tool

- **Foreshortening.** The match compares the directions of limbs in the flat picture. A knee lifted straight ahead, or an arm pointed at the screen, barely changes a direction, so it cannot be told from standing. That is why "One leg up" lifts the knee out to the side. A game that asks for a forward kick would need the model's depth value (z), which this tool does not use.
- The match scores 100 within 12 degrees of the shape and falls to 0 by 67; it ignores where you stand and how big you are. A limb the model cannot see is "--", not zero.
- Wobble is measured on the raw model points and on the filter's output, **before** the drawing between looks (which only adds smoothness between samples).
- Settings > Testing switches that change how hands are drawn (Calm hands, Steadier hands) change what mode 1 shows (it draws their output, as the avatars do) but not the raw modes.

## Where the code is

`app/src/games/labs/mirror-cubo.js` (the test and its screens), `mirror-cubo-math.js` (limb angles, Cubo's joints, jitter, delay, pose match, hold still: all pure and tested), `mirror-cubo-art.js` (the jointed Cubo, silhouette and ghost). Tests: `app/test/mirror-cubo.test.mjs`. Stills: `cd app && npx vite --port 5191 --strictPort &` then `node tools/mirror-cubo-shots.mjs ../docs/mirror-cubo` (scripted bodies: `app/tools/playtest/`, with one new call in `page.mjs`, `setBrain`).

## The stills (1920 x 1080)

| File | Shows |
|---|---|
| `one-arms-up.jpg` | One player, arms straight up: Cubo fills the screen; the panel bottom left. |
| `one-squat.jpg` | One player squatting, with the readout panel. |
| `four-players.jpg` | Four players side by side (arms up, T pose, squat, one knee up), a panel each. |
| `ghost.jpg` | Mode 4: the raw skeleton drawn thin over Cubo. |
| `copy-the-pose.jpg` | P: the T pose silhouette, one arm held low: arms 96% and 37%, legs 100%. |
| `raw.jpg` | Mode 2: no smoothing; the wobble is the raw stream's. |
| `arms-only.jpg` | Mode 3: legs hidden. |
| `hold-still.jpg` | H: the report for four children who held still (the rig's own noise). |
