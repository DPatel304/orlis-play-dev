# Pterry Flight: a full play-through, for review

Captured 2026-12-04 by `app/tools/pterry-tour.mjs` (capture only: no app code changed). Questions in the brief: is it a cozy, calming game about exploring, finding cool Easter eggs and seeing different dinosaurs?

**Short answer:** the calm is there (no way to fail, soft music, gentle pace), but the "cool Easter eggs" and "different dinosaurs" are not. There are seven fixed finds in a fixed order, one dinosaur picture used everywhere, no hidden or rare things in the code, a sticker book that is a row of tiny icons that is forgotten at the end of the round, and a red ticking clock and a full-band music swell in the last ten seconds.

## What was captured

- `solo/` - 88 stills (1 player, a child, 1920x1080 q80): 4 from Home (tile focused, tile zoom midway, cover, How to play), then Ready/Set/GO, a still about every 3 s of game time, and each moment (wonder appears, find, "You found X!" stamp, hint, cloud bump, scenery volcano/dinosaur first seen, ring/fruit milestones, last ten seconds, Finished!, the four results states). File names carry the game second (`NN-tSS-label.jpg`; `pre` = before the round).
- `solo.mp4` - the whole 1-player round from the cover's How to play to the results buttons, 1920x1080, 30 fps, no audio, 104 s (one frame per 1/30 s of game time; the page's clock is moved by hand so the pacing is the game's own, not the machine's).
- `sheet-solo.jpg`, `sheet-solo-2.jpg`, `sheet-solo-3.jpg` - contact sheets, 6x6 numbered grids (88 stills need three; sheet 1 is stills 01-36).
- `duo/` - 66 stills (2 players, a grown-up and a child; a still about every 6 s plus the moments, and the ending), same names.
- `solo-log.json`, `duo-log.json` - machine log: every event with its game second, every sound the game asked for, one sample a second (height, bank, wings, counts), scenery counts, timings.

How the children were scripted (both runs, see `app/tools/pterry-tour.mjs`): a "Pterry brain" in place of the playtest's wonder-chaser. The first child: arms resting 0-4.5 s (reading the screen), spread level 4.5-7, a lazy weave 7-17, chasing wonders/rings 17-30, banking hard left 30-40, level, then up/down "flapping" 44-54, arms down (resting) 54-60, level, banking right 66-74, a climb then a dive 74-82, chasing 82-90. The second child of the duo runs the same story shifted by 11 s. This is deliberately not a perfect player; it wanders, rests and misses things, so the finds are a middle result, not a best result.

## The timeline (1 player; seconds of game time; stills are `solo/NN`)

The game is 90 s ("1:30" clock, top right) and the sky goes dawn, day, sunset across it.

| time | on screen | still |
|---|---|---|
| (before) | Home: Pterry's tile focused, then picked: the tile grows to fill the screen, the cover ("PTERRY FLIGHT" in lettering over a dawn sky, hills, a dinosaur head) holds, then How to play: Cubo large doing the move, "Spread your arms!" | 01-04 |
| just before 0 | Ready... Set... (blurred world behind), a beep each | 06-07 |
| 0 | GO! The world: purple-pink dawn sky, soft purple mountains, green ground, volcanoes, pines, palms; the pterodactyl (orange wings, teal body) seen from behind; two blue glowing orbs = the child's hands. The first words ("Spread your arms!") arrive big then dock under the star bar | 08-09 |
| 2.5-5 | If the child's arms are still down: "Resting? Pterry glides on." The game flies itself, gently weaving | 12 |
| 4.0 | First wonder placed 20-26 units ahead: a smoking volcano, ringed with a pale circle (looks like the ordinary volcanoes in the scenery, only ringed) | 13 |
| 5 | First ring-and-fruit trail placed (about every 8-12 s after) | 14 |
| 9 | Hint: "Fly through the sparkly rings!" (only if nothing has been gathered or found yet) | 15-17 |
| 9.7 | **Find 1: smoking volcano.** "You found a smoking volcano!" stamped big, hooray + chime, confetti dots, the star bar starts to fill, the score pill goes 0 to 1, a tiny volcano icon appears bottom left (the "sticker book") | 19-21 |
| 10-15 | A trail of rings and fruit (strawberry, cherries); sparkle chimes; a twinkle on every 5th (13.5 s) | 18, 23 |
| 16.4 | Wonder 2 placed: a long-necked dinosaur (it is the green round head with orange crest) | 26 |
| 21.8 | **Find 2: long-necked dinosaur** | 30-32 |
| 24-30 | Quiet-ish: trails, first soft cloud can appear (about every 12-18 s from 24 s; max 3) | 33-37 |
| 29.9 | Wonder 3 placed: a nest of eggs (small white eggs in a nest, easy to miss) | 38-39 |
| 30-45 | No find. Sky is full blue, a long stretch of trees, lakes, little dinosaur heads in the distance, a trail | 40-45 |
| 41.5 | Wonder 4 placed: "a big friendly roarer" (the very same green head) | 44 |
| 46.8 | **Find 3: big friendly roarer** | 47-50 |
| 53.0 | Wonder 5 placed: giant flowers (a magenta flower) | 53 |
| 54-58 | Arms rest (scripted): "Resting? Pterry glides on." | 57 |
| 58.4 | **Find 4: giant flowers**, with the Resting hint, an orange ring and the stamp all on screen at once | 58-61 |
| 60-66 | Gliding on with a ring trail | 62-65 |
| 66.5 | Wonder 6 placed: a sunbathing lizard (a tiny green speck among trees; missed) | 66 |
| 66-80 | Sky turns to dusk, ground goes khaki; volcanoes and dinosaur heads drift past | 67-72 |
| 79 | Wonder 7 placed: the tallest palm tree | 73 |
| 80-90 | **Last ten seconds**: the clock ring turns red and grows with a big red number, a tick every second | 74, 76, 81-83 |
| 83.0 | **Find 5: tallest palm tree** (the text is wider than the screen as it lands) | 76-80 |
| 90 | "Finished!" stamped across the screen, a whoosh; holds about 2.5 s | 84 |
| 90+ | Results: world blurs, Cubo and a stand rise (0), count up to 5, "Great job!" with a spotlight and confetti, then Play again / Home; "You found 5 wonders and 19 sparkles!" in small type bottom left | 85-88 |

1 player result: 5 wonders (of 7 offered), 19 rings/fruit, 0 cloud bumps. 2 players (a grown-up and a child, same script shifted): 4 wonders, 6 rings/fruit, 2 soft clouds ("Boing! A soft cloud." at 47.5 s, `duo/33-37`), "It's a tie!" with both crowned (`duo/66`).

## Sounds and music (from code, and the log of what the game asked for)

- Ready/Set: three beeps, GO: a horn. Whoosh at the start and at "Finished!".
- A chime for each ring or fruit (19 in the solo run) and for each find; a twinkle on every 5th ring/fruit; a "hooray" on each find; a "boing" on a cloud bump.
- Last ten seconds: a tick each second from 80 s (10 ticks).
- Music: the app's ukulele band (the shared one, not a Pterry song; Pterry has no song of its own). Intensity is 0.15 (quiet fingerpicking) for the first 30 s, then rises steadily to about 0.9 by 80 s, then **1.0 and up a key for the last ten seconds** (`app/src/main.js` lines 735-739). So the round gets louder and busier as it goes, ends at its loudest, and Pterry does not set its own mood.
- Voice: the first words ("Spread your arms!") are spoken once.

## Everything findable (from `app/src/games/ptero-flight/painted.js`)

There is no hidden content in the code: no rare finds, no secrets, no variants by chance, no night/day special, nothing that depends on where you fly. Everything below is the whole list.

**Wonders ("finds", what the star bar and the score count).** Eight, in this fixed order every round, one placed every 11-15 s (the first at 4 s), at most two waiting, 20-26 units ahead and a little to one side. Flying within 2.8 units (and below 4.6 high) of one finds it.

| # | wonder | picture | placed at (about) | typical result |
|---|---|---|---|---|
| 1 | a smoking volcano | the same volcano as the scenery | 4 s | always offered, easy (found at 9.7 s solo, 8.6 s duo) |
| 2 | a long-necked dinosaur | green round head | 15-19 s | always offered; found both runs |
| 3 | a nest of eggs | small nest of white eggs | 26-34 s | always offered; **missed in both runs** (small, off to the side) |
| 4 | a big friendly roarer | the same green head as #2 | 37-49 s | found both runs |
| 5 | giant flowers | one magenta flower | 48-64 s | found solo, missed in the duo |
| 6 | a sunbathing lizard | a tiny green lizard | 59-79 s | **missed in both runs** (a speck among trees) |
| 7 | the tallest palm tree | a dark palm | 70-94 s | placed in roughly 3 rounds of 4 (before about 84 s), then there is only a few seconds to reach it; found both runs, at 83 s |
| 8 | a sparkling waterfall | waterfall | 81-109 s | **essentially never reached in a 90 s round** (it needs seven short gaps in a row: under about 5 percent to be placed at all, and then it would need finding in the last seconds) |

So a round can offer at most 7 finds, and what is offered is the same every time. The "4 wonders/min" in `docs/playtest/REPORT.md` matches: scripted runs here found 5 and 4 in 90 s.

**Rings and fruit** (collected by flying through; chime and sparkles; counted in the summary line only): a trail of five (ring, fruit, ring, fruit, ring) every 8-12 s from 5 s, about 8 trails and 40 pieces a round, the fruit one of six per trail (apple, pear, cherry, strawberry, banana, orange). 19 gathered solo, 6 in the duo (the average of two children's arms goes where neither is exactly aiming).

**Soft clouds** (a wobble and a "boing", never a penalty): about every 12-18 s from 24 s, up to three at once, only first named once ("Boing! A soft cloud." the first time). Not bumped in the solo run, bumped twice in the duo.

**Scenery (not collectable, but it is what there is to look at).** Endless, from a hash of the grid cell, so the same wherever you fly. About 40 percent of cells hold something: lake 7 percent, pine 43 percent, palm 22 percent, round tree 13 percent, fern 8 percent, **dinosaur head 4 percent**, **volcano 3 percent** (of those). In 90 s the solo flight brought 30 dinosaur heads, 18 volcanoes and 43 lakes into the near view (the duo 26 / 13 / 50). Far mountains in two layers that slide as you turn, a sun that crosses the sky, a sky and ground that change dawn, day, sunset.

**Creatures in the whole game:** one dinosaur picture (the green round head with the orange crest, used as the scenery dinosaur, the "long-necked dinosaur" and the "big friendly roarer"), a tiny lizard, a nest of eggs, and the pterodactyl you are. Nothing moves except the camera: no dinosaur walks, no bird crosses, nothing sways, nothing roars.

**The sticker book:** the row of small icons bottom left (a pill, each find an icon about 54 px tall). It exists only during the round; it is not kept anywhere (no persistence in the code), it has no names, and the results screen does not show it.

## Scoring and the star counter

- The pill top left is the number of wonders found, per player: every player whose body is in view when a wonder is found gets +1 (so with two players the score is always equal, see "felt off").
- The bar at the top middle has three stars and fills with `found / 6` (`GOAL = 6`): star 1 at 2 finds, star 2 at 4, star 3 at 6. With only 7 offered and the 7th arriving after about 70 s, the third star needs six of seven, which a casual flyer will not get; the solo run reached 5 of 6 (two stars, 83 percent).
- Rings and fruit do not score in the pill or the bar. They only appear in the results line ("and 19 sparkles") and nothing costs a point.
- Results: the stand count is the wonders; a winner is only decided between 2+ players whose counts differ (see below).

## What the player controls

- Both arms out like wings (wrists at least 2.3 shoulder widths apart) = flying; arms resting by the sides = not flying (the game glides by itself after 2.5 s of rest, and says "Resting? Pterry glides on.").
- Tilt: the lower arm is the way you turn (banking up to about 0.7 rad per second at full tilt).
- Both arms above the shoulders = climb (1.4 units per second), below = dive (and a little faster flight). Height is clamped to 1.1-5 units above the ground.
- Several players: their tilts and heights are averaged (arms that are resting drop out of the average).
- Help: a gentle pull toward the nearest wonder (or ring or fruit) within about 50 degrees ahead, and toward its height within 14 units, so a wobbly wing still finds it. There is no failing and nothing to avoid.
- There is no flap-to-fly: the wings flap on screen but "flapping" arms does not do anything the steady tilt would not (the move card shown for the first 8 s is called flap).

## How the round ends

A fixed 90 s timer: the clock turns red in the last ten seconds with a tick each second, "Finished!" is stamped over the game and holds about 2.5 s, then the results stage (blur, stand rises and counts up, "Great job!" / "It's a tie!" with confetti, the buttons arrive about a second after the reveal, about 9 s in all). Play ends wherever you happen to be; it does not end because you found everything.

## Pacing: quiet and busy stretches (solo; see the log samples)

- 0-9 s: calm start, no events until the first wonder (placed at 4 s) and the first trail (5 s).
- 9-23 s: **busy**: the hint, the first trail, the volcano find with its stamp, then the second wonder placed and found. Several things at once (`solo/15-21`).
- 24-45 s: **quiet**: a long glide through trees and lakes, only trails; the eggs appear at 30 s as a tiny object and pass unnoticed (`solo/38-43`). 30-45 s is the emptiest, with no find at all.
- 46-61 s: **busy**: a ring trail, the roarer found, a cloud, flowers placed and found, a rest hint, all within 15 s.
- 62-79 s: quiet again: the sky turns to dusk; the lizard appears and is missed.
- 80-90 s: **busiest and loudest**: the palm tree placed and found, the red clock, ticks, the music swelling a key higher.

No second-to-second dead air: rings, fruit and clouds keep coming every 8-18 s; and no moment of surprise either, since nothing in the world is a surprise.

## Felt off, rushed, empty, repetitive, confusing, too busy or not cozy (with stills)

Ordered by how much they get in the way of "cozy, calming, exploring, finding cool Easter eggs, seeing different dinosaurs".

1. **There are no different dinosaurs.** Every dinosaur is the same green round head (the "long-necked dinosaur" has no neck; "big friendly roarer" is the identical picture). They are small and still. The only thing telling a wonder from a scenery dinosaur is a thin cream ring (`solo/26`, `30`, `47`, `66`). The same goes for the volcano wonder and the 18 scenery volcanoes (`solo/13`, `28`).
2. **There are no Easter eggs.** Everything findable is a visible "wonder" on a fixed schedule in a fixed order (volcano, dinosaur, eggs, roarer, flowers, lizard, palm, waterfall). Every round offers the same things at the same moments. No hidden, rare, or off-route thing exists in the code. A second play-through has nothing new in it. The waterfall is never seen in a normal round.
3. **The finds are easy to miss and hard to notice.** The eggs and lizard are tiny specks (`solo/38`, `66`); both runs missed both. Nothing says one is there before you are near it, and nothing leads the eye (the pull only helps once you are within 50 degrees).
4. **The sticker book is a row of tiny icons, forgotten at the end.** About 54 px icons, bottom left (`solo/40`, `80`), no names, not shown on the results (`solo/88`: just a blue stand with "5" and "Great job!"; the only detail is a line of small type bottom left). Nothing is kept for next time. This is the strongest "collecting" feeling the game could have and it is the weakest part of it.
5. **The last ten seconds are not calm.** A red clock, a huge red number and a tick each second (`solo/74-83`), the music jumping to full and up a key. The code header says "no clock to beat". Then "Finished!" across the screen (`solo/84`) and a hard stop, wherever you are. For a game about drifting and looking, the ending is the least cozy part.
6. **Overlays can be too big and too many.** The ring of a wonder or the rings of a trail grow to fill the screen when you fly into them (`solo/15`, `16`: a pale ring wider than the picture plus a volcano blur and a strawberry over the star bar). The "You found X!" stamp is wide and covers the centre for about two seconds and the longest line overflows the screen edges as it lands (`solo/77`). In `solo/61` the find stamp, the "Resting?" hint, an orange ring and the clock are all on screen at once.
7. **"Resting? Pterry glides on." scolds at the wrong moments.** It shows after 2.5 s of rest, including at the very start when the child is simply reading or waiting (`solo/12`, t3) and when someone sits out on purpose (`solo/57`). It reads as a nag in a game whose point is that it is fine to stop; the words could be gentler, or only come after the child has flown first.
8. **Sunset is muddy, not warm.** By 75-90 s the ground goes khaki-olive (`solo/70`, `72`, `82`) and the sky a flat purple; no warm light, no sun in view for most of the round (the sun slides out of view when you turn). The dawn start is a dim purple too (`solo/09-12`). The mid-day blue (`solo/40-52`) is the nicest.
9. **Flying height barely changes the picture.** Compare the lowest (`solo/61`, height 1.5) and highest (`solo/72`, height 4.3): the same flat ground, the same sized trees. Climbing and diving move the horizon a few percent only, so the arms-up/arms-down control has little to show for it. Nothing to fly over or under (no hills, no canyon, no cliffs).
10. **A static world.** Nothing animates but the camera: no creature walks or flies, no volcano smokes, no tree sways, no lake ripples (a smoking volcano is not smoking). A pterodactyl flies over a world with no life in it.
11. **Ring-and-fruit trails are noisy and meaningless.** Gold rings with an apple or banana floating in a dinosaur world, 40 of them, each with a chime (24 chimes in the solo run), and no visible count. They are the most frequent event, louder than the finds' meaning, and they give no reward the child can see.
12. **The star bar's goal is nearly out of reach.** Six of the seven that are offered, with the seventh arriving after 70 s; the bar sits at "two stars" for most of the second half and the third star is not a realistic goal (`solo/70`, `72`).
13. **Two players are always tied.** Every player in view gets +1 for each find, so the results are "It's a tie!" with two crowns every time (`duo/66`) in a game that is about doing it together. The word "tie" and crowns suggest a contest. A shared "we found 4!" would fit.
14. **Hands are two glowing blue orbs on top of the wings** (`solo/12`, `40`): they sit on the wing edge and body rather than on the arms the pterodactyl has; in a duo both players' orbs (blue and green) float in the same place (`duo/35`). They work, but the wings do not visibly follow the arms (the picture banks, but the wing tips stay symmetric apart from a roll).
15. **The cover covers its own title.** The dinosaur head on the cover sits behind "PTERRY FLIGHT" in the lettering (`solo/03`), so the one dinosaur shown is half hidden by the name.

## Performance

- Virtual clock, so frame rates mean nothing; but the game's own `step` took a mean 0.2-0.3 ms (max 3.9 ms) in this run on a software-rendered browser, and nothing in the stills shows a tear or a pop-in except the far things fading in as intended. A one-off 44 ms step appeared once in an earlier capture of the same round (probably the sprite pictures being painted the first time they are needed); it did not recur in the final run. The `draw` figures from the capture are not meaningful (the page draws on a deferred canvas); `docs/draw-speed.md` is the real measurement: Pterry Flight 11-15 ms a frame at the time, the heaviest of the live games (80 sprites stamped each frame, gradients drawn through a rotation).
- No page errors in either run.

## Not reached / limits

- The waterfall wonder, a long enough round to see more of the world, and a child who flies full out are not in the capture; the scripted children are bodies from `app/tools/playtest/rig.mjs` fed through the real tracker, not a camera.
- The sound is described from code and the log of what the game asked for (the capture has no audio).
- Home to How to play is real-time stills (one still of the tile zoom at the midpoint, held there), the round itself is on the hand-moved clock.

## To re-run

`cd app && node tools/pterry-tour.mjs` (all three parts; about 25 minutes), or `--solo`, `--duo`, `--zoom`.
