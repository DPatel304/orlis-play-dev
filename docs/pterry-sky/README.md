# Pterry Flight 3D: Pterry Flight in real 3D, flying three times higher (on Home since 2026-12-09)

**Pitch.** The owner, 2026-12-08: "pterry flight looks awful. We need to be flying 3x higher and the world should look way more beautiful and interesting. Should this be a 3d game?" Two looks were mocked up side by side (`spike3d/pterry-sky/`, project files `orlis/pterry-looks/`): a prettier painted 2.5D and real 3D. The owner chose 3D ("3d looks gorgeous! Let's do it"). This is that look, built on the game.

**Inspiration and what is different.** It is Pterry Flight (our own game, decision 0104) with a new picture. No commercial game is the model; the look is the Orlis 3D kit's soft, rounded style (0074), as in Tiny Dash and Tumble Town.

## What changed and what did not
- **The same game.** `games/pterry-sky.js` extends `PteroFlight` (`games/ptero-flight.js`): the arms steer exactly as before (spread them like wings, the lower arm is the way you turn, both up climb, both down dive; everyone whose wings are out steers together), and the rings, fruit, soft clouds, wonders, sticker book, hints, results (`tally`, `winner`), the tuning sliders and the 90 s round are all the old game's. `node tools/pacing-check.mjs pterry-sky` says "no timeline yet", as for Pterry Flight.
- **A new picture:** `kit3d/pterry-sky.js` (real 3D, three.js, the kit's soft material and look). The HUD, the hint words, the "You found ...!" moment, the bursts, the sticker book and the hand orbs are drawn in 2D on top, as before.
- **About three times higher.** Pterry flies 25 to 75 scene units over the land under it, with trees 6 to 12 tall (the painted game flew at 1.1 to 5 with trees 1 to 2 tall). Over hills and volcanoes Pterry rises smoothly (`flyBase`: the highest land within 36 units, plus 10).
- **A world worth looking at, endless and the same every time:** rolling hills with flowers, winding rivers, lakes, forests of three kinds of tree, herds of long-necks and horned mothers with babies, smoking volcanoes, clouds below and above Pterry, snowy mountains all round, a golden-hour sun that warms toward evening as the round goes on. A flock of baby pterosaurs flies alongside twice a round (18-32 s and 58-72 s).
- **The wonders in 3D**, in the old game's order: a smoking volcano, a long-necked dinosaur, a nest of eggs, a big friendly roarer, giant flowers, a sunbathing lizard, the tallest palm tree, a sparkling waterfall. Each stands in a soft column of light so it can be spotted from far off; the light fades as Pterry comes close so it never fills the screen.
- **No WebGL:** the scene says so and the game draws the old painted picture; the game still plays.
- **On Home since 2026-12-09 (0136).** It took the painted game's place, its id (`ptero-flight`) and its name, Pterry Flight. The painted game stays only as the no-WebGL picture.

## Friends along the way (2026-12-23)
The owner asked for the flight to be filled out the way Ninja Course was: more to see, find and react to, and light enough for 60 fps. Later the same day, for all of Orlis: "make things smaller in terms of MB, and also use less processing power, but don't sacrifice visuals".
- **Every few seconds something on the ground ahead wakes up** (`friends.js` says where and when, `friends-3d.js` draws it): golden dinosaurs trot along with you, eggs pop open and babies hop out, baby Pterrys take off and fly along, a patch of giant buds opens one after another, and where there is a lake a long-neck and its baby leap and splash. The herds hop when you come near.
- **No points, no words, nothing to miss.** Flying low right over a friend is a chime and a few sparkles.
- **Finale** (the last 18 s): the whole flock comes, on both sides, and a rainbow stands over the way, flown under just before the end.
- **Lighter than before.** A dinosaur in the distance, and every dinosaur's shadow, uses a lighter copy of its model (`tools/far-models.mjs`, 74 KB for both), and the flock is drawn in three calls instead of fifteen. Over a whole round, one child: about 286,000 triangles a frame (was 370,000), 92 draw calls (was 84), and the same time a frame in the software renderer (255 ms, was 254).
- Only shapes and models the game already had. Checks: `app/test/pterry-friends.test.mjs`.

## How it is built (`app/src/games/ptero-flight/sky-3d.js`)
- The land is a height function (`landH`): value-noise hills, a domain-warped river line, lakes, a volcano in some 1,100-unit cells. It is drawn as a 5 by 5 ring of 240-unit chunks round Pterry (36 by 36 squares each, normals from the function so the seams do not show); a chunk that falls behind is rebuilt ahead, two a frame at most.
- Trees, herds and clouds come from each chunk's own numbers and are drawn with one InstancedMesh per kind. Trees cast no shadow (a soft dark disc under each instead); Pterry, the flock, herds, clouds, wonders, rings and fruit do.
- The game's place (x, z in game units) maps to the scene as X = -3x, Z = 3z (`toScene`, so right stays right seen from behind); Pterry's height is `flyBase + alt * 10`, and so is every ring, fruit and soft cloud's, so flying through one in the game is flying through it on screen.
- The camera rides behind and above Pterry, looking down the way it goes, and rolls a little with the turn.
- **Cost:** about 60 draw calls and 0.55 to 0.7 million triangles a frame (shadow pass included), under Tumble Town's 0.73 to 0.89 million and 80 to 150 calls. The kit's Governor steps down by itself (shadows 1024, 512, off, then a picture at 0.75 and 0.5). The mock-up was 3.7 million triangles; the cut came from lower-poly trees (about 60 to 180 triangles each), no tree shadows, and chunks.

## Checks
- `app/test/pterry-sky.test.mjs`: in LABS not on Home; flies as Pterry Flight and a whole round finds wonders; fails soft with no WebGL; what the scene is given; the land has water and hills and Pterry always flies at least 20 units over it. The kit's rules test covers the new file (palette names only, no network, no files).
- Full suites: app 2,290 pass, server 157 pass.
- The playtest rig flies it with Pterry Flight's brain (`BRAINS['pterry-sky']`).
- Stills and a full round video from the real app (`tools/round-capture.mjs pterry-sky 1c`), in the project files `orlis/pterry-sky/`.

## Not checked yet
- **Speed on the real TV.** The numbers above are counts; the only frame times here are from a software renderer (SwiftShader: about 170 ms a frame at 960 wide, against the mock-up's 620), which says how versions compare, not how a TV does. First thing on the TV: play it with P showing the frame rate, and press R after a round for the report (the tier it ended at).
- Real children flying it; whether the wonders are easy enough to find from this height (the find rules are the old ones: within 2.8 game units and below height 4.6).
- The parked calm fixes of 0104 step 1 (`docs/parked/pterry-step1.patch`: the gentle ending, together results, fewer words) are not in this game either; they change `ptero-flight.js`, which this game extends, so their rules (results, words, the soft clock) would reach both games, while their picture changes (the golden ground, the nest at sunset) would need doing again in 3D.
