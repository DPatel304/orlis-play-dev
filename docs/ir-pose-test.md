# Does the body tracker work on infrared pictures?

Question (owner): can a fully infrared camera bar (mono IR cameras plus 850 nm illuminators) replace the colour webcam? This is measurement only;
nothing in the app changed. Tool: `app/tools/ir-pose-bench.mjs` (re-downloads the pictures and models, runs headless Chromium, CPU delegate).
Numbers: `app/test/fixtures/ir-pose-results.json` (numbers only, no pictures).

**Read this first: the infrared here is a simulation made from colour photos. It is not a real 850 nm camera.** What it can say is how
the tracker copes with grayscale, brightness fall-off, noise and low resolution. What it cannot say is how real skin, cloth and hair look at 850 nm.

## Conclusion

**Borderline: good enough for one player in the middle of the picture, not good enough yet for several people or children at once.**

- **One person, full body or hips-up: fine.** All three models found 100 % of the single people in plain grayscale and in simulated IR
  (mild and strong). With the illuminator fall-off and noise 5/255 added, 85 to 89 % (a skier and a tennis player lost, see below); with the heavier noise 12/255, 67 %. Arm and leg positions move about
  0.05 to 0.15 torso lengths (a torso is about 50 cm, so 2 to 7 cm) against the colour result, and visibility scores are the same as colour.
  Colour with the same noise and vignette moves just as much (control `k`), so most of that shift is noise sensitivity, not infrared.
- **Several people and children: grayscale alone loses about half of them.** Of the people colour finds in the 9 pictures with several people,
  plain grayscale finds 50 % (lite and full) and 43 % (heavy); of the 3 children, 33 %. The controls show it is grayscale itself, not the noise
  or the shrinking: colour with the same noise, vignette and shrinking still finds 79 to 83 % of the several-people group (87 to 90 % of everyone) and 67 to 100 % of the children, while grayscale
  with the same noise (`g`) finds 31 to 36 % of the several-people group. The simulated-IR recipe makes almost no difference on top of plain grayscale.
  Pictures that lose people: two girls and a woman on a horse (all lost), the bus street scene, three women sitting (all lost with noise), cross-country skiers.
  All three models lose the same people, because they share the same person finder; the heavy model does not rescue them.
- **At rest the landmarks shiver about twice as much** (wrist 0.8 % of the torso in colour, 1.4 % in IR with illuminator and noise, lite; 0.4 % and 1.0 % full), still tiny
  (about 5 to 7 mm on a 50 cm torso). No looks were lost in video mode: once a person is found, the tracker holds on.
- **Shrinking to 640x400** (the OV9281 case, `e`) changed little against the same picture at 1280x800 (`d1`): 56 % against 55 % of colour's people.
- **Time:** about the same for every variant. Per look, video mode, this box (CPU only): lite 30 to 36 ms, full 45 to 51 ms; one still
  picture (finder plus landmarks, image mode) lite 53 ms, full 73 ms, heavy 212 ms. Frame rates here mean little (see handoff notes).

What I would do: a mono IR bar can serve a **single-player** mode today; for **groups and children** do not drop the colour webcam until the real test below passes, or
until the finder is tuned for grayscale (lower detection threshold, `minPoseDetectionConfidence`, which I did not test: the app's 0.5 was kept on purpose).

## What was run

18 pictures (list below). Each is put on a 1280x800 frame (the OV9281's size, picture centred, dark grey sides) and given to the real MediaPipe
pose landmarker (float16): lite, full and heavy, up to 4 poses, thresholds 0.5 like the app.

| key | variant |
|---|---|
| a | colour (reference) |
| b | plain grayscale, luminance 0.2126 R + 0.7152 G + 0.0722 B |
| c1, c2 | simulated near-infrared, mild and strong (recipe below) |
| d0 | c2 plus the illuminator fall-off, no noise |
| d1, d2 | c2 plus illuminator fall-off plus sensor noise, 5/255 and 12/255 (3 noise seeds each) |
| e | d1 (noise at 1280x800), then shrunk to 640x400 with canvas drawImage (as the tracker shrinks a bigger picture), 3 seeds |
| k, g, f | **controls**: k = colour with the same illuminator and noise as d1; g = plain grayscale with the same; f = k shrunk to 640x400 |

### The infrared recipe (c1 mild, c2 strong) and its limits
Per pixel, in order, with soft colour-rule masks (hue, saturation, value):
1. Mono from mostly red: `0.75 R + 0.2 G + 0.05 B`.
2. Dyed fabric (saturated, not skin, not foliage, not near black): gamma raised (1/1.25 mild, 1/1.7 strong), contrast compressed around a light grey (45 % / 85 %), then pulled toward light grey (a little / more).
3. Foliage (green hue): brightened (40 % / 70 % of the way toward white, scaled).
4. Skin (orange hue, medium saturation): lifted (+0.06 / +0.12 of the headroom) and smoothed (blend toward a 3 px blur, 40 % / 75 %).

Limits: the masks are crude, so orange cloth acts as skin and dark jeans as dye. Real dyes differ a lot (carbon-black stays black, many
polyesters stay dark, cotton and some blue dyes turn light), as do hair (often bright at 850 nm), eyes (pupils dark, bright spots), glasses
(can be opaque), tattoos, and sunlight (the sun is full of 850 nm and washes out an indoor illuminator). No lens or IR-pass-filter effects, no
motion blur, no auto-exposure (a real camera would brighten the dark corners and darken the centre). The illuminator model is only
`1 / (1 + (r/0.75)^2)` from the centre (r = 1 at the corner); real fall-off also depends on how far each person stands and the angle.
Noise is Gaussian with a small brightness-dependent part, not a real OV9281 noise measurement.

### How agreement is measured
A variant's pose is matched to a colour pose of the same model when shoulders and hips are within 0.5 torso lengths. For matched people, each landmark that colour saw
(visibility at least 0.5) gives a distance in pixels divided by the colour torso length. "Mean" and "p90" below are over all such landmarks of the group.
**Detection rate** = matched / people colour found (so it measures "same people found", not "all people in the picture": colour itself misses people in the crowded pictures).
"Extra poses" = poses with no colour match. Visibility and presence are the means over the 12 landmarks (shoulders to ankles) of all poses.
Jitter at rest: one still picture, 20 warm plus 100 looks in video mode (as the app), fresh noise every look (6/255 per channel, brightness flicker about 2 %); RMS of a landmark
about its own mean, in percent of torso length; the three clearest single people (yoga man, man standing in a room, skier), averaged.

## Results

Detection columns: all people (23 found in colour) / single-person pictures (9 people) / several-people pictures (14 people) / children (3 people: a boy, and two girls; they are also counted in the first two groups). Agreement numbers are in torso lengths (0.10 is about 5 cm).
Jitter is only run for lite and full.

### lite
| variant | people found: all / single / several / children | wrist mean / p90 | hip mean / p90 | ankle mean | visibility | presence | extra poses | rest jitter wrist / hip (% torso) |
|---|---|---|---|---|---|---|---|---|
| a | 100% / 100% / 100% / 100% | 0.00 / 0.00 | 0.00 / 0.00 | 0.00 | 0.81 | 0.92 | 0 | 0.77% / 0.13% |
| b | 70% / 100% / 50% / 33% | 0.11 / 0.27 | 0.08 / 0.15 | 0.07 | 0.80 | 0.90 | 0 | 0.70% / 0.27% |
| c1 | 70% / 100% / 50% / 33% | 0.14 / 0.20 | 0.08 / 0.17 | 0.14 | 0.81 | 0.90 | 0 |  |
| c2 | 70% / 100% / 50% / 33% | 0.11 / 0.18 | 0.05 / 0.09 | 0.11 | 0.80 | 0.89 | 0 |  |
| d0 | 70% / 100% / 50% / 33% | 0.13 / 0.25 | 0.08 / 0.23 | 0.12 | 0.80 | 0.89 | 0 |  |
| d1 | 55% / 85% / 36% / 33% | 0.08 / 0.19 | 0.07 / 0.15 | 0.14 | 0.79 | 0.88 | 2 | 1.40% / 0.27% |
| d2 | 44% / 67% / 29% / 11% | 0.13 / 0.27 | 0.10 / 0.29 | 0.13 | 0.83 | 0.93 | 0 |  |
| e | 56% / 89% / 36% / 33% | 0.08 / 0.21 | 0.06 / 0.11 | 0.15 | 0.80 | 0.89 | 6 | 1.47% / 0.17% |
| k | 90% / 100% / 83% / 89% | 0.08 / 0.18 | 0.10 / 0.30 | 0.24 | 0.82 | 0.92 | 0 |  |
| g | 58% / 100% / 31% / 33% | 0.08 / 0.20 | 0.09 / 0.18 | 0.09 | 0.83 | 0.91 | 0 |  |
| f | 88% / 100% / 81% / 100% | 0.08 / 0.19 | 0.08 / 0.24 | 0.21 | 0.82 | 0.92 | 3 |  |
### full
| variant | people found: all / single / several / children | wrist mean / p90 | hip mean / p90 | ankle mean | visibility | presence | extra poses | rest jitter wrist / hip (% torso) |
|---|---|---|---|---|---|---|---|---|
| a | 100% / 100% / 100% / 100% | 0.00 / 0.00 | 0.00 / 0.00 | 0.00 | 0.82 | 0.91 | 0 | 0.40% / 0.17% |
| b | 70% / 100% / 50% / 33% | 0.15 / 0.41 | 0.09 / 0.23 | 0.04 | 0.81 | 0.88 | 0 | 0.63% / 0.23% |
| c1 | 70% / 100% / 50% / 33% | 0.13 / 0.25 | 0.06 / 0.07 | 0.06 | 0.80 | 0.88 | 0 |  |
| c2 | 74% / 100% / 57% / 33% | 0.10 / 0.22 | 0.06 / 0.15 | 0.08 | 0.80 | 0.88 | 0 |  |
| d0 | 70% / 100% / 50% / 33% | 0.13 / 0.21 | 0.06 / 0.10 | 0.08 | 0.80 | 0.88 | 0 |  |
| d1 | 54% / 85% / 33% / 33% | 0.09 / 0.20 | 0.06 / 0.11 | 0.10 | 0.80 | 0.87 | 2 | 1.00% / 0.30% |
| d2 | 45% / 67% / 31% / 11% | 0.12 / 0.26 | 0.13 / 0.39 | 0.10 | 0.81 | 0.90 | 1 |  |
| e | 56% / 89% / 36% / 33% | 0.09 / 0.17 | 0.06 / 0.10 | 0.09 | 0.79 | 0.88 | 4 | 0.63% / 0.23% |
| k | 88% / 100% / 81% / 67% | 0.08 / 0.22 | 0.07 / 0.20 | 0.09 | 0.81 | 0.92 | 1 |  |
| g | 59% / 100% / 33% / 33% | 0.10 / 0.31 | 0.10 / 0.26 | 0.10 | 0.82 | 0.89 | 0 |  |
| f | 88% / 100% / 81% / 67% | 0.08 / 0.19 | 0.06 / 0.14 | 0.10 | 0.83 | 0.91 | 0 |  |
### heavy
| variant | people found: all / single / several / children | wrist mean / p90 | hip mean / p90 | ankle mean | visibility | presence | extra poses | rest jitter wrist / hip (% torso) |
|---|---|---|---|---|---|---|---|---|
| a | 100% / 100% / 100% / 100% | 0.00 / 0.00 | 0.00 / 0.00 | 0.00 | 0.76 | 0.93 | 0 |  |
| b | 65% / 100% / 43% / 33% | 0.08 / 0.11 | 0.05 / 0.12 | 0.02 | 0.78 | 0.91 | 1 |  |
| c1 | 70% / 100% / 50% / 33% | 0.09 / 0.17 | 0.06 / 0.10 | 0.03 | 0.76 | 0.92 | 0 |  |
| c2 | 74% / 100% / 57% / 33% | 0.09 / 0.20 | 0.07 / 0.14 | 0.03 | 0.76 | 0.91 | 0 |  |
| d0 | 70% / 100% / 50% / 33% | 0.10 / 0.30 | 0.07 / 0.12 | 0.03 | 0.78 | 0.92 | 0 |  |
| d1 | 55% / 85% / 36% / 33% | 0.05 / 0.08 | 0.07 / 0.12 | 0.06 | 0.75 | 0.90 | 0 |  |
| d2 | 45% / 67% / 31% / 11% | 0.07 / 0.12 | 0.13 / 0.38 | 0.10 | 0.74 | 0.92 | 0 |  |
| e | 56% / 89% / 36% / 33% | 0.08 / 0.17 | 0.06 / 0.10 | 0.04 | 0.75 | 0.91 | 1 |  |
| k | 87% / 100% / 79% / 89% | 0.07 / 0.07 | 0.06 / 0.14 | 0.09 | 0.79 | 0.94 | 3 |  |
| g | 61% / 100% / 36% / 33% | 0.07 / 0.13 | 0.11 / 0.31 | 0.09 | 0.75 | 0.93 | 1 |  |
| f | 88% / 100% / 81% / 100% | 0.08 / 0.09 | 0.05 / 0.12 | 0.08 | 0.78 | 0.93 | 3 |  |


Reading it: the heavy model is no better than lite for what is found, because all three share the person finder; its wrist agreement is a little tighter in most rows.
Rows `k` and `f` (colour, same noise and vignette) are the fair yardstick for d1 and e: the extra shift in joint positions that infrared adds on top of that is small; the missing people are the real cost.
The ankle and knee p90 of `k`/`f` (0.5) comes from legs that are partly out of view or hidden; do not over-read single numbers, the pooled sets are 20 to 120 landmarks.

Jitter per picture (percent of the torso, wrist / hip; lite then full):

| picture (torso px) | model | a colour | b gray | d1 IR+illum+noise | e 640x400 |
|---|---|---|---|---|---|
| mp-pose (180) | lite | 0.40 / 0.10 | 0.80 / 0.30 | 1.20 / 0.20 | 0.70 / 0.10 |
| mp-fullheight (196) | lite | 0.20 / 0.10 | 0.30 / 0.20 | 0.40 / 0.10 | 0.20 / 0.10 |
| coco-785-skier (207) | lite | 1.70 / 0.20 | 1.00 / 0.30 | 2.60 / 0.50 | 3.50 / 0.30 |
| mp-pose (176) | full | 0.20 / 0.10 | 0.60 / 0.20 | 0.90 / 0.20 | 0.50 / 0.10 |
| mp-fullheight (189) | full | 0.10 / 0.10 | 0.10 / 0.30 | 0.20 / 0.30 | 0.20 / 0.30 |
| coco-785-skier (204) | full | 0.90 / 0.30 | 1.20 / 0.20 | 1.90 / 0.40 | 1.20 / 0.30 |

Two single-person misses with noise: the skier on snow (lost in d1 and d2, found in e and in colour with the same noise: a bright, low-contrast scene made flatter by the fall-off and the noise) and the
tennis player (e, shrunk, small figure). These are simulation results; real IR scenes with the sun behind the player can be much worse.

## Pictures

Sandbox note: the sandbox only let me download from `storage.googleapis.com` (MediaPipe's samples and models) and raw files from public code repositories; Wikimedia Commons, Unsplash,
Pexels and Flickr were blocked, so I could **not** gather free photos of children and indoor families from there. I used what could be reached, 18 pictures, including 3 children in 2 pictures only (one
of them upper body only, 257 px wide). Licences are stated as far as they could be confirmed; where not, it says so. Nothing is committed or redistributed; only numbers are kept.
The COCO pictures (Flickr, mixed Creative Commons licences) come from copies in code repositories: the licence per picture is only known for the four listed in the mmpose test annotation file.
If a clean, redistributable set is wanted, it needs to be fetched from a machine with open internet (the tool takes a list of URLs).

| # | picture | what | people | licence as far as known | source |
|---|---|---|---|---|---|
| 1 | `mp-pose` | man, yoga warrior pose, beach, full body | 1 | MediaPipe sample picture (Apache-2.0 repository; picture licence not stated) | https://storage.googleapis.com/mediapipe-assets/pose.jpg |
| 2 | `mp-fullheight` | man standing, indoors, full body, dark clothes | 1 | MediaPipe sample picture (Apache-2.0 repository; picture licence not stated) | https://storage.googleapis.com/mediapipe-assets/male_full_height_hands.jpg |
| 3 | `coco-785-skier` | skier, outdoors, full body | 1 | CC BY 2.0 (COCO licence id 4, from the annotation file in the mmpose repository) | https://raw.githubusercontent.com/open-mmlab/mmpose/main/tests/data/coco/000000000785.jpg |
| 4 | `coco-474-boy` | boy playing on grass, full body | 1 child | COCO val2014 image, Flickr licence not confirmed here | https://raw.githubusercontent.com/CMU-Perceptual-Computing-Lab/openpose/master/examples/media/COCO_val2014_000000000474.jpg |
| 5 | `coco-564-tennis` | tennis player moving, full body | 1 | COCO val2014 image, Flickr licence not confirmed here | https://raw.githubusercontent.com/CMU-Perceptual-Computing-Lab/openpose/master/examples/media/COCO_val2014_000000000564.jpg |
| 6 | `coco-294-kitchen` | man indoors, grey shirt, arm raised, hips and up | 1 | COCO val2014 image, Flickr licence not confirmed here | https://raw.githubusercontent.com/CMU-Perceptual-Computing-Lab/openpose/master/examples/media/COCO_val2014_000000000294.jpg |
| 7 | `coco-459-suit` | man in dark suit with camera, indoors, thighs up | 1 | COCO val2014 image, Flickr licence not confirmed here | https://raw.githubusercontent.com/CMU-Perceptual-Computing-Lab/openpose/master/examples/media/COCO_val2014_000000000459.jpg |
| 8 | `portrait-gov` | man in dark suit, arms crossed, indoors, hips up | 1 | official US government portrait (public domain, US Government work); hosted as a MediaPipe sample | https://storage.googleapis.com/mediapipe-assets/portrait.jpg |
| 9 | `mp-business` | woman in dark blazer, white background, hips up | 1 | MediaPipe sample picture (picture licence not stated) | https://storage.googleapis.com/mediapipe-assets/business-person.png |
| 10 | `mp-children` | two girls and a woman with a horse, upper bodies, 257x257 | several, children | MediaPipe sample picture (picture licence not stated) | https://storage.googleapis.com/mediapipe-assets/segmentation_input_rotation0.jpg |
| 11 | `coco-241-room` | tall man standing, several people sitting, indoors | several | COCO val2014 image, Flickr licence not confirmed here | https://raw.githubusercontent.com/CMU-Perceptual-Computing-Lab/openpose/master/examples/media/COCO_val2014_000000000241.jpg |
| 12 | `coco-536-women` | three women sitting, indoors | several | COCO val2014 image, Flickr licence not confirmed here | https://raw.githubusercontent.com/CMU-Perceptual-Computing-Lab/openpose/master/examples/media/COCO_val2014_000000000536.jpg |
| 13 | `coco-328-bench` | three men on a bench, black and white photograph | several | COCO val2014 image, Flickr licence not confirmed here | https://raw.githubusercontent.com/CMU-Perceptual-Computing-Lab/openpose/master/examples/media/COCO_val2014_000000000328.jpg |
| 14 | `coco-192-baseball` | baseball batter, catcher, umpire, outdoors | several | COCO val2014 image, Flickr licence not confirmed here | https://raw.githubusercontent.com/CMU-Perceptual-Computing-Lab/openpose/master/examples/media/COCO_val2014_000000000192.jpg |
| 15 | `coco-196141-baseball` | baseball batter and catcher, outdoors | several | CC BY-NC-SA 2.0 (COCO licence id 1, from the annotation file in the mmpose repository) | https://raw.githubusercontent.com/open-mmlab/mmpose/main/tests/data/coco/000000196141.jpg |
| 16 | `coco-197388-skiers` | cross-country skiers, outdoors | several | CC BY-NC-ND 2.0 (COCO licence id 3, from the annotation file in the mmpose repository) | https://raw.githubusercontent.com/open-mmlab/mmpose/main/tests/data/coco/000000197388.jpg |
| 17 | `yolo-bus` | people walking by a bus, street, full bodies | several | Ultralytics sample picture (AGPL-3.0 repository; picture licence not stated) | https://raw.githubusercontent.com/ultralytics/yolov5/master/data/images/bus.jpg |
| 18 | `openpifpaf-surf` | surfers on a beach, small figures, one with arms out | several | COCO image shown in the openpifpaf docs, Flickr licence not confirmed here | https://raw.githubusercontent.com/vita-epfl/openpifpaf/main/docs/coco/000000081988.jpg |

Models: `https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_{lite,full,heavy}/float16/1/pose_landmarker_{lite,full,heavy}.task` (downloaded to a cache, not committed).

## What would most likely differ with a real 850 nm camera

- **Probably better:** skin is bright and smooth (the model likes that), no colour confusion, no dependence on room light, steady illumination. The jitter result suggests a steady, well-lit IR picture is tracked as calmly as colour.
- **Probably worse:** the sun and halogen lamps (a lot of 850 nm: washed-out or blown scenes); black and dark clothing that stays black; very bright hair or white clothing merging with a bright wall; shiny floors; glasses. Dark-skinned people look brighter at 850 nm
  than in colour, but that has not been tested here.
- **Different:** the OV9281 is a global shutter (no rolling skew when moving, good); a bar of several IR cameras stitched or switched adds seams. The tracker trained on colour photos sees a strange but plausible grayscale picture; grayscale cost us about half of the people in crowded pictures, a real IR picture may cost more or less.
- **Children:** not enough data here (3 small children in 2 pictures). The one clearly visible loss was the group on the horse (small upper bodies, 257 px source).
- Unchanged: still, a person near the camera and centred is the easy case; far-away small figures were the first to be lost in every variant.

## The real test to run (OV9281 plus 850 nm illuminator)

1. Mount one OV9281 (1280x800, global shutter, 850 nm band-pass or the usual IR-pass lens) and the illuminator beside it at about floor height of the final bar; record in a dark room **and** with the room lights on; once with window light.
2. Record raw frames (lossless, 1280x800, 30 fps, no auto-gain change mid-clip; write the exposure and gain used), 30 seconds each, together with a colour webcam placed right beside it at the same time (same scene, same moment):
   - one adult standing still in the middle at 1.5 m, 2.5 m and 3.5 m, then at the left and right edges;
   - the same adult doing the game moves: arms wide, jumping jacks, squat, step sideways, wave;
   - one child (about 6 to 8 years) doing the same; then two children and an adult together, overlapping a little;
   - clothing: black, white, a bright dyed shirt, a patterned top, a hood, a skirt or loose trousers; hair up and down; glasses on and off; a cap;
   - hands: open, fist, the coloured wristbands if bands are used (note: coloured bands are invisible to a mono camera: the bands feature needs another idea).
3. Run both streams (and `ir-pose-bench`-style pass: same people found? joint distance in torso lengths? wrists?) through the tracker; compare detection rate, joint agreement,
   visibility, jitter at rest (the still segments) and false people. Also record how many frames per second the tracker really manages on the target machine.
4. Pass bar suggestion: at least 95 % of the colour result's people found at 1.5 to 3 m, for single and for two children plus an adult; wrist agreement p90 under 0.2 torso lengths;
   no more jitter than twice the colour jitter.
5. Also try, on the same recordings, a lower `minPoseDetectionConfidence` (0.3) for the grayscale stream; it is the cheapest fix for the lost people and was not tested here.

Reproduce: `cd app && node tools/ir-pose-bench.mjs` (about 15 minutes on 4 CPU cores; `--quick --only 0,1,2 --models lite` for a minute-long smoke test; `--dump dir` writes small pictures of every variant so you can look at the simulation).
