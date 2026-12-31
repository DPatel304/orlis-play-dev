# Glow Beats: a team dance on the glowing road (LABS)

**Pitch.** "A glow party where your body is the drum kit, and everyone dances the same dance." A night-time glow party on a glowing road that carries you forward with the song, completely straight and flat: tiles flowing toward you one row on every beat, posts of light and light arches going by, string lights across the sky. Orange hex pads fly in down the road from its far end and stop dead on one of eight fixed spots exactly on a beat of the song; a hand that touches the spot on the beat scores. Everybody plays the same pads (one child, or up to four), the points go into one team goal bar with three stars. Nothing is ever lost (a pad nobody touched just fades away softly). The game follows an original kids' dance-pop song made for it (`docs/songs/glow-beats.plan.json`), so the build-ups, the drop, the quiet part and the finale of the song are the build-ups, the drop, the quiet part and the finale of the round.

## The routines: the dance comes round with the song (2026-12-29)
The owner said yes to keeping his opening, then short routines that return with each chorus, with a big move on every drop. `DANCE` is now built from two routines:

- **BUILD** (16 beats): up up, down down, hold up for 4 beats, down... It leads into both drops, so the arms are thrown **UP exactly on the drop** (0:30 and 1:06), and that hit's burst is 1.6 times as big (`DROP_BIG`).
- **CHORUS** (20 beats): up x4, down x3, a breath, left left. The first time it ends rest, right right; the second time a hold (1:17), right right.

| Time | Section | Dance |
|---|---|---|
| 0:02 | Intro, hook | the owner's opening: up x4, down x4, up x2, down x2, hold up (0:15), sides x4 |
| 0:22 | Build | BUILD (hold at 0:26) |
| 0:30 | Drop | CHORUS, right right |
| 0:44 | Breakdown | left, up, right, up, sides: a sway every 4 beats; a low hold (0:54), sides |
| 0:58 | Build 2 | BUILD (hold at 1:02) |
| 1:06 | Final drop | CHORUS, hold up (1:17), right right |
| 1:22 | Ending | sides x2, down x2, up x2: arms up into the celebration (1:27) |

**The owner's nine phrases are still there in order**; his last two (up x4, down x3) are the start of the chorus. What moved: his second hold lands at 0:26, not 0:29, and the filler before it lost its sides x3, so that a move and not
a standing-still hold meets the drop. For pacing, a hold that leads into a drop counts as one surprise with it (`timeline`), and the drop is a paced surprise again. The section below is the older dance, kept for the pads and his words.

## In time: the party dances back (2026-12-29)
The owner: "I want glow beats to feel like you're dancing to the beat". A Good hit is the same small pop as before; a hit in time is an event:

- **Bigger hits.** A Perfect fills the pad with the hitter's colour, throws two thick rings and a spray of hexes (`bigBurst`; a Great the same at 0.6), plays a drum with the pop (`DRUMS`: high a clap-like slice,
  low the big drum, the rest a thump; existing sounds) and sends a wave of light down the road in the hitter's colour.
- **The groove** (`GROOVE`, 0 to 1, everyone together): each pad lit in time adds, each missed one takes. As it fills, the mushrooms and the planet glow on every beat, the string lights swell, the road brightens and
  the picture dips deeper on the beat. Reduced motion keeps the glow, without the beat's dip or the waves.
- **The learned delay** (`LEARN`, `delay`): see "The tracker's delay".

Not counted yet: swaying, bouncing and stepping (hips and feet). Not checked: how the drums sound with the songs on the TV.

## The heat: tougher as the team does well (2026-12-29)
For a playtest with grown-ups (the owner: "I like challenging games"). The dance is the easy round, and all a beginner ever gets. From 0:15, after every 12 pads
(`HEAT` in `game.js`), a team that lit 70 % of them on the beat goes up a step (a flash, a whoosh, a brighter road); 35 % or less goes down one. A Good counts half, and with more playing it
takes about half of them to light a pad whole. The steps add pads in the middle of the gaps between the dance's moves (`extrasOf`, `extraSpots`):

| Heat | Between two moves |
|---|---|
| 0 | nothing: the owner's dance |
| 1 | one pad, every other gap |
| 2 | one pad, every gap |
| 3 | a two-handed move, so a move on every beat |
| 4 | a hand in each of two different places (the top for one player) |
| 5 | two whole moves at once (two or more players) |

An extra never lands where the move before or after it is, so hands have to leave and come back, and none lands beside a hold.

**SIDES within reach.** The two far upper pads are 0.8 of the picture apart; a grown-up's arms span about 0.35, so nobody alone could light both. A hand held out to that side (`WIDE_REACH`,
one arm length from the body's middle, no lower than about the shoulders) now counts, as a raised hand already did for HIGH. FAR LEFT and FAR RIGHT still ask for a step.

**One number.** The end screen shows the points, as the score in play does (it counted pads but said "points": 230 in play, then 86).

**Simulated players** (hands with a top speed and a timing wobble, no tiredness; pads offered, share lit, top heat): alone, a beginner 138, 56 %, 0; a casual player 207, 82 %, 4; a good one 221, 95 %, 4.
Four good players: 259 pads, 5. Not checked: real people on the TV, above all whether heat 4 for the last minute is tiring or fun (`HEAT.up`, `HEAT.run` and `HEAT.max` are the numbers to turn).

## The owner's dance and the closer pads (owner, 2026-12-09, later)
**Closer pads.** "For top and bottom can you put them as close together as right and left?" The HIGH pair and the LOW pair are now 0.24 of the screen's height apart (as the side pairs are), centred: x = 0.5 +- 0.12 H / W, computed from the screen's aspect (`spotX(id, aspect)`; 0.4325 and 0.5675 on 16:9); y stays 0.21 and 0.86. A pad is 0.13 H wide, so a pair never touches. They clear the string lights, the score faces (top left) and the clock (top right) in the stills.

**The opening, as the owner wrote it** (`DANCE` in `glow-beats.js`, one move every `MOVE_GAP` = 2 beats = 1 s at 120 bpm; set `MOVE_GAP = 1` for a move on every beat). The owner's order is unchanged; because of the owner's decision "Move the second hold later" (2026-12-09) three things are added to it, marked `+`:

    Both hands go up, up, up, up              ['up', 4]      2.0 s to 5.0 s
    then both hands go down, down, down, down ['down', 4]    6.0 s to 9.0 s
    then up, up                               ['up', 2]      10.0, 11.0 s
    down, down,                               ['down', 2]    12.0, 13.0 s
  + a 2-beat rest (a breath)                  ['rest', 2]
    hold up for 4 beats                       ['holdUp', 1]  lands 15.0 s, held to 17.0 s (both hands: two snakes on the high pair)
    left+right (one hand each side) 4 times   ['sides', 4]   18.0 s to 21.0 s (the new move SIDES)
  + filler in the same style: up, up        ['up', 2]      22.0, 23.0 s
  +                         down, down      ['down', 2]    24.0, 25.0 s
  +                         sides x3        ['sides', 3]   26.0, 27.0, 28.0 s
    hold up for 4 beats                       ['holdUp', 1]  lands 29.0 s, held to 31.0 s
    up, up, up, up                            ['up', 4]      32.0 s to 35.0 s
    down, down, down                          ['down', 3]    36.0, 37.0, 38.0 s

The test takes the rest and the filler away and checks that exactly the owner's nine phrases remain, in order. The rest of the round after the opening is shortened by the same 16 beats so the round stays 90 s and the last pad still lands at 87 s: the drop's dance is only left, left, (rest) right, right (39 to 43 s), then the breakdown at 44 s as before.

SIDES is the fifth move: the left hand on far-left-up (0.10, 0.38) and the right hand on far-right-up (0.90, 0.38), arms out wide; no new spots. A hold is now a DOUBLE hold (both hands, two snakes, one on each pad of the high or the low pair; 8 points each, so 16 for both); nothing else lands while it is held and the next move lands 2 beats after it ends. The first pads take off as the round starts (the first move lands at 2.03 s, flight 2 s). The rest of the round is written in the same style, as phrases: the opening runs on into the drop (30 s), then left, left, right, right (to 44 s); the breakdown (44 s) a move every 4 beats, then a double hold of the low pair at 54 s; build 2 (58 s) the far pairs again; the final drop (66 s) sides, up, left, left, right, right, down, then a double hold of the high pair at 77 s; the ending (80 to 87 s) the liveliest phrase, eight moves in a row (sides x4, up, up, down, down), the last lands at 87 s. Between a far-left and a far-right there are always 4 beats. This section replaces the chart table and the spot table below where they differ (the 0.35 / 0.65 x, one hold at a time, a free-hand pad beside a hold).

**Pacing.** All 11 rules pass, 0 warnings, 0 fail (`node tools/pacing-check.mjs glow-beats`); the game's pacing test passes unchanged. Surprises: the lights at 0:04, holds at 0:15, 0:29, the moon at 0:44, a hold at 0:54, fireworks at 1:06, a hold at 1:17 (gaps 11, 14, 15, 10, 12, 11 s). Two things the game declares itself were changed to make the spacing work: the lights surprise moved from 0:08 (the song's Hook) to 0:04, and the drop at 0:30 no longer counts as a paced surprise (`pace: false`, as the road and the tunnel): with a hold at 0:15 and the moon at 0:44, a paced surprise at 0:30 can never be 10 s from a hold between them; the drop's confetti and boom still happen at 0:30. The "first 15 s teach only the main move" rule passes (up, down and the holds are the main move; SIDES arrives at 18 s).

**Rig, 1c / 2m / 4m (this build with the moved second hold, seed 1, 138 pads offered, `--out /tmp`, not recorded in `docs/playtest/results.json`):** 1 child 22 pads lit, team 46 points (the rig's child cannot reach the HIGH pads at all, 0 of 48); 2 mixed: 51 and 42 pads, team 236; 4 mixed: 42, 26, 45 and 52 pads, team 409. The rig's body is slow and its child's arm is short; this is a measure of the rig, not of children.

## Fly-in, 4 moves, snake holds (owner, 2026-12-09)
This replaces the nine moves, the per-child pads, the ribbons, claps, gold and giant pads, the bending and rolling road and the crowded-round thinning of the earlier versions (they are gone from the code; see "History" at the end).

1. **The road is completely straight and flat** (no curves, no hills), and flows forward steadily, one row on every beat, locked to the beat grid, for the whole round (no rush, no glide, no stop). Kept: the arches (one on each bar's downbeat in the build and the drops, a tunnel of them in build 2, none in the breakdown, a gold finish arch sweeping overhead as the round ends), the posts, the string lights, the sky, the moon.
2. **Eight fixed spots, four moves** (`SPOTS`, `MOVES` in `app/src/games/glow-beats/game.js`; x and y are fractions of the screen; a pad is `SPOT_R` = 0.065 of the screen's height in radius). A move uses two spots, so it is two-handed. Pads only ever appear at these eight places, and the eight empty sockets show faintly (an orange outline) all round.

   | # | Move | Spots (x, y) | Pacing card |
   |---|---|---|---|
   | 1 | HIGH | (0.35, 0.21) and (0.65, 0.21) | reach (the main move) |
   | 2 | LOW | (0.35, 0.86) and (0.65, 0.86) | reach |
   | 3 | FAR LEFT | (0.10, 0.38) and (0.10, 0.62) | lean (the one extra move) |
   | 4 | FAR RIGHT | (0.90, 0.38) and (0.90, 0.62) | lean |

3. **ONE shared set of pads** for all players (1 to 4 children); no copy for each child. Any child's hand counts on any pad. A hit bursts in the hitter's own player colour, and each pad credits each child who touches it on time (a team game: `teamTotal()` is the team's number, `winner()` is always null, the tally rows are `quiet`, the results stage shows one shared stand; the goal is `GOAL_PER_CHILD` for each child who is playing, about 40 % of what a perfect round earns, so 185 for one child). A two-handed move needs a hand on each of its two pads; a child who hits one and misses the other just earns for the one (a miss costs nothing and quietly ends their streak). With the mouse (one hand) only one pad of a move can be hit.
4. **All pads are orange** (`thing.orange`). No hand colours, no bonus pads, no stars; the old gold double-points pads, sweep ribbons, claps, diagonals and the other old moves are gone. The children's hands are the shell's glow orbs in their player colours (`Avatars.drawMitts`), as everywhere in Orlis; nothing else in the picture is in a player's colour except the burst a hit makes.
5. **The fly-in.** Each pad starts small at the far end of the road (the vanishing point, size 0.1) and flies down a straight line at constant screen speed for `FLIGHT_BEATS` = 4 beats (2 s), growing, and stops dead on its spot exactly on its beat: its place is `flightE(t, beatT - FLIGHT_S, FLIGHT_S)`, a straight line from 0.1 to 1, exactly 1 from the beat on. The time is the game's BeatClock (the song as it is heard, less `AUDIO_OUT`; the frame clock when there is no song), the same clock that judges the touch, so the landing matches the music. A pad in flight looks exactly like the landed pad, only smaller (`drawSolidPad`: full opacity, the same drawing at every size): no trails, no ghosts, no flashes, no pulses, no landing pop, no closing outline. A **hit** is one small, short, clean burst (`smallBurst`, `BURST_S` = 0.4 s) in the hitter's colour on the spot, while the pad brightens and fades; a **miss** just fades away softly (`MISS_FADE` 0.4 s).
6. **Timing rules** (as before: fair to children, no fail): the touch's time from the pad's beat, less `TRACK_DELAY` (0.08 s, tracked hands only): within 0.12 s Perfect (3 points), within 0.25 s Great (2), otherwise from `EARLY` = 0.6 s before the beat to 0.45 s after it Good (1); later it is just gone. A hand scores when it ENTERS the spot (radius 1.25 pad radii, generous for little hands) or is on it at the beat, so a hand resting on a spot when the pad becomes touchable does not hand out a free Good. One child is credited once for a pad, whichever hand.
7. **Snake holds.** An orange hex head with a solid orange tube tail running back along its flight line toward the end of the road (`snakeAt`, `drawSnake`); the tail is as long as the hold (`HOLD_BEATS` = 4 beats, 2 s) and everything on it moves at the pad's constant speed. The head lands on its beat; the tail keeps sliding in and is swallowed by the head, and is gone exactly when the hold ends (the tail's end reaches the spot at `beatT + HOLD_S`), when a small burst plays in the colour of each child who held it. Scoring: `HOLD_POINTS` = 8 for a whole hold, credited as the time a child's hand stays on the head (so a hand that leaves early keeps what it earned and loses nothing; a pop-up at the end shows the points); a hold nobody touched just fades. A hold is ONE pad on one of the eight spots, so one hand; the other hand is free, and the moves that land while a hold is held are single pads (one side of a move) on the other side of the screen.
8. **The chart** (`ROUTINE` in `glow-beats.js`; the same every round, 148 pads: 145 in 63 moves plus 3 holds; 459 points if all perfect) lands every move on a beat, mostly every 2 beats, with at most two moves in the air at once (a hold counts while it flies), two spots never reused within 2 beats, a hold's spot left alone around it, a far-left and a far-right never within 4 beats. It follows the song's sections:

   | Time | Section | What happens |
   |---|---|---|
   | 0:00 | Intro | HIGH, LOW alternating, every 2 beats (the main move only) |
   | 0:08 | Hook | the lights come up (surprise); HIGH and LOW; **0:19 first snake hold** (high right), a free-hand pad on low left while it is held |
   | 0:22 | Build | the arches start; **FAR LEFT / FAR RIGHT are new at 0:23** (the one extra move, "lean"), with HIGH and LOW between them |
   | 0:30 | Drop | the rush of confetti and a boom (surprise), a move every 2 beats |
   | 0:44 | Breakdown | the moon (surprise), calmer: a move every 4 beats; **0:55 second hold** (low left), a free-hand pad on high right |
   | 0:58 | Build 2 | a tunnel of arches, a move every 2 beats |
   | 1:06 | Final drop | fireworks (surprise), a move every 2 beats; **1:17 third hold** (high left), a free-hand pad on low right |
   | 1:22 | Ending | the last moves, the last lands at 1:27; the celebration at 1:27.6 (confetti, a boom of cheering); then the shell's Finished!, the hold and the results |

   Pacing (0070, short round 0079): the first 15 s teach only the main move (HIGH and LOW alternating); the one extra move ("lean": the far moves) comes at 0:23; surprises at 0:08, 0:19 (hold), 0:30, 0:44, 0:55 (hold), 1:06 and 1:17 (hold), 10 to 15 s apart; an action every 3 s or less (a phrase of pads, cued 2 s ahead as the pad takes off); the finale is the ending. `node tools/pacing-check.mjs glow-beats` (from `app/`) passes all 11 rules with no warnings. (The road arches and the whoosh at 0:22 and 0:58 are scenery, not counted as surprises.)
9. **Kept:** no words in play (`hud()` returns only the score faces, `scoreStyle: 'face'`; no goal bar, hint words or captions; the rating words are gone), the LABS registration (`app/src/games/index.js`), the shell's flow, the sound effects (`pop` on a hit, `twinkle` at a held hold's end, `whoosh`, `boom`, `hooray`, `gold` for a goal star), the move cards (`reach` at the start, `lean` for the first far moves), reduced motion (the scenery is still; the pads still fly, they are the game), the cover (`toolbox/covers.js`, redrawn: straight road, the eight sockets, landed pads with bursts, a pad flying in small, a snake).

## The songs and the picker (owner, 2026-12-17; decision 0191)
Picking Glow Beats on Home opens the song picker (look B, "one big song at a time", `app/src/ui/loading/song-picker.js`) after the camera is up; the round plays the
picked song (`SONG_LIST`, `planFor(id)` in `game.js`). Five songs, all 120 bpm: **Glow Glow** (the song below), **Sky High** and **Moon Bounce** (new, the
same 90 s and eight sections: `docs/songs/glow-sky-high.plan.json`, `glow-moon-bounce.plan.json`; the owner's dance lands on them beat for beat), and
**Bubble Pop** and **Bounce Along** (Pop Party's and Keep It Up's songs; the chart snapped to their beats, surprises at Glow Glow's section times).
Play again keeps the song. Mock-ups: `app/tools/glow-beats-songs-mock.mjs`; the owner's project files `orlis/glow-beats/song-picker/`.

## The song
`glow-beats` in `app/src/audio/songs.js`: 90 s, 119.998 bpm (measured), first beat 0.026 s, beat trusted. Sections (start, length): Intro 0 / 8 (instrumental), Hook 8 / 14 ("Glow, glow, light it up!"), Build 22 / 8 ("Up, up, up we go"), Drop 30 / 14, Breakdown 44 / 14 ("Sway, sway, side to side"), Build 2 58 / 8, Final drop 66 / 16, Ending 82 / 8 (the big final chord, last hit about 87.8 s). Every time in the game comes from `SONG.sections` and the beat grid (`audio/beat.js`); nothing is a second written by hand. Measured in `app/src/audio/loudness.json` (-14.1 LUFS, -1.2 dBTP).

## The Game Brief
- **Type:** Catch/Pop (things to reach and touch, on the beat) as a TEAM game, 2D kit. **Moods:** move, team. **Players:** 1 to 4, sharing the whole screen. LABS only (Settings > Testing > Test games); not on Home.
- **Moves:** reach (the main move: HIGH and LOW, and the holds on them; the `reach` card and the how-to) and lean (new at 0:23: the far left and far right pairs; the `lean` card). Round 90 s (a short round, 0079), as long as the song. Only existing sounds.
- **No words during play (owner, 2026-12-08)**: no goal bar, hint bubbles, big-moment captions or rating words; only the pads, their bursts and points, the music and the road. The team goal still decides the stars on the results stage ("We did it!").
- **Art:** `app/src/games/glow-beats/glow-party.js`: the sky, stars, hills and moon; the glowing straight road in perspective (`party`); posts, arches, string lights, fireworks; and the fly-in pieces (`drawSocket`, `drawSolidPad`, `drawHitPad`, `smallBurst`, `drawSnake`, `flightE`, `flyPoint`; the hex pad itself, owner's pick of 2026-12-08, is `drawPad`). Palette names only; a pad is a thing (`thing.orange`), a child's colour appears only in the hit burst and the pop-up. The look was settled in the mock `app/tools/glow-beats-4moves-mock.js` on branch `glow-beats-4moves` (its `__drawVideo` and the v3 fly-in video renderer).

## How the motion is read
- **The pads are on the screen, not on the body.** The eight spots are fixed fractions of the picture; a child reaches for the one they see (HIGH is above the head's side, LOW is at hip height, the far ones are at the edges of the screen: a step or a lean). With four children in one picture each takes the pads they can reach; any hand counts.
- **The windows** are in the list above; **the clock** is the BeatClock (`app/src/audio/beat-clock.js`): the song as it is heard, less `AUDIO_OUT` (0.05 s), or the frame clock with no song. The flight, the judging, the road and the lights all read it.
- **Leaving and returning.** A child out of view just has no hands on the pads and the others play on; back in view they play again. Nobody who walks in after GO is added (the shell), and the round runs to the end whoever is there.

## The tracker's delay
**Learned since 2026-12-29.** The 0.08 s below is only the first guess. After every 16 touches near the beat the game moves its delay half-way to the middle one of them (0.03 to 0.26 s; `LEARN` in `game.js`), so a slow
camera or late speakers stop turning good timing into Goods. One number for the room, kept between rounds until the app closes. Simulated: a real delay of 0.16 s is read as 0.10 to 0.14 after two rounds, 0.24 as 0.14 to
0.20 (a bit under, since a hand meets the pad's edge early). Pads still land on the beat of the music; only the judging moves.

The hand the game reads is old by the time the game sees it: the camera hands over a picture about every 33 ms (30 looks a second in `docs/two-cameras.md`, the longest gap 42 ms), and a look takes about 25 to 35 ms (`docs/tracking-trial.md`, `docs/ir-pose-test.md`: lite 30 to 36 ms, "closer look should not push inference above about 24 ms"). That is about 70 to 80 ms, so `TRACK_DELAY = 0.08` (named, in `glow-beats.js`) is taken off every touch from a tracked hand before it is rated, and a pad stays catchable until 0.45 s after the beat plus that delay. The mouse has no delay. This is an estimate from those documents, not a measurement on a real TV: `tracking/calm.js` also holds the DRAWN hand `delayMax` 0.12 s behind the latest look, which does not change what the game reads (and so is not compensated). The rig's page captures still read mostly "Good!" because the rig's body is a spring with its own reaction time (`tools/playtest/rig.mjs`), not because of the tracker; Perfect is rare in them whatever the constant.


## Where it is
- The game `app/src/games/glow-beats/game.js` (`SPOTS`, `MOVES`, `ROUTINE`/`buildChart()`, `padFlight`, `snakeAt`, `rate`, `timeline()`); the art `app/src/games/glow-beats/glow-party.js`; the song `app/src/assets/songs/glow-beats.ogg` and its entry in `app/src/audio/songs.js` and `songs/data.js` (made by `node tools/build-song.mjs glow-beats`); tests `app/test/glow-beats.test.mjs` (the eight spots and four moves, pads only at them, landing exactly on the beat time, constant-speed straight flight, a solid pad at every size, shared pads with four children crediting each hitter, the snake hold's credit and its collapse at the hold's end, no bonus pads, the straight flat steady road, the pacing rules, the beat clock, reduced motion, every section drawn for 1 to 4 players with the transform and save stack balanced); the playtest rig's brain `app/tools/playtest/rig.mjs` (`glow-beats`: each person's hands go to the next move's pads, one hand holds a snake's head) and its probe in `app/tools/playtest.mjs`; the cover in `app/src/toolbox/covers.js`; the tile and blurb in `app/src/ui/profiles/settings.js`.
- Pictures and videos: `PORT=6411 node tools/glow-beats-stills.mjs 4m --at 33.6,75.5 --size 960x540 --dpr 2 [--perfect] [--results] [--cover file.jpg]` (a round-capture that takes pictures only at the times given; `--perfect` stages "ideal children": every child's hand goes to the pads of the move that is due and holds a snake's head, so every hit is Perfect); `DRAW_URL=http://127.0.0.1:6091/ node tools/glow-beats-beat-video.mjs --lineup 1c|4m --from 17.5 --secs 30 --out file.mp4` (the real app, frame by frame, with the song's matching seconds muxed in). The transform check on every frame found no drift (0 drifted frames at dpr 1 and dpr 2). The pictures of this design are in `fly-in/` (below).

## Pictures of the owner's dance (v2)
In the owner's project files, `orlis/glow-beats/fly-in-build/`: `glow-beats-fly-in-1child-0s-to-30s-v3.mp4` (one child, 0.1 s to 30.1 s, the opening with the moved second hold: holds land at 15 s and 29 s; made with `glow-beats-beat-video.mjs --lineup 1c --from 0.1 --secs 30`; `--from 0` does not work because the game clock stands still until the round starts); and, names ending `-v2`: stills of one child and four children at pixel ratio 1 and 2 (3.0 s, 8.6 s, 15.0 s double hold, 18.2 s sides, 22.3 s second hold, 32.3 s, 35 s, 41 s, 55.2 s, 77.5 s, 86 s; no transform drift), the cover (`0-cover-v2.jpg`), and two 30 s videos of real rounds with the song: `glow-beats-fly-in-1child-0s-to-30s-v2.mp4` (0.3 s to 30.3 s: the owner's whole opening) and `glow-beats-fly-in-4children-15s-to-45s-v2.mp4`. In these the ideal child holds both heads of a double hold (the stills and video tools were taught that).

## Pictures (the fly-in design, v1, 0.35 / 0.65 pads)
`fly-in/` (JPEG; made with `glow-beats-stills.mjs ... --perfect`, so every hit is Perfect; the transform check found no drift at dpr 1 and dpr 2): `0-cover` (the home screen's cover); `1c-dpr1-1-fly-in-landing` (one child, 3.0 s: the first HIGH pads flying in, LOW pads just hit and bursting); `1c-dpr1-2-hold-flying-in` and `1c-dpr2-2-hold-flying-in` (the first snake hold, 17.5 s, head and tail coming in; pixel ratio 1 and 2); `1c-dpr1-3-hold-held` (20.4 s, the head landed, the tail being swallowed); `1c-dpr1-4-drop` (33.6 s, the arch overhead, FAR RIGHT landing); `4m-dpr1-3-hold-held` (four children on one pad, a hold held by two); `4m-dpr1-6-final-drop`; `4m-dpr2-4-drop`. The full set (1 child and 4 children, dpr 1 and 2, seven moments each) and two 30 s videos of real rounds (15 s to 45 s, with the song: one child, four children) are in the owner's project files, `orlis/glow-beats/fly-in-build/`. The earlier pictures of the nine moves, the crowded rounds and the bending road were removed with the design they showed (they are in git history).

## Not checked yet
- **On the real TV with real children and a camera.** The rig reaches pads with clean timing; real children will be late or early, and the windows (0.12 / 0.25 / 0.45 s, `EARLY` 0.6 s) and `TRACK_DELAY` (0.08 s, from the documents, not measured) are guesses to be tuned on the TV. Nothing was listened to on a speaker: whether the landing of each pad sits with the beat as heard (the pad is drawn on the BeatClock, `AUDIO_OUT` is a guess) is for the TV.
- Whether a move every 2 beats (a move a second, two hands) is too fast for the youngest children for 90 s; the breakdown is every 4 beats; the far moves (the edges of the screen, a step or a lean) are the biggest ask. A grown-up and a child side by side may need different pads, but all pads are shared.
- With 3 or 4 children in one picture, the children at the far side must step to reach the far pads: the rig (which cannot cross the screen in a beat) does this poorly, and it is not a measure of children.
- The snake hold: whether a child keeps a hand still on the head for 2 s while the other hand plays a single pad, and whether the tracker reads a held hand steadily (a held hand is read from the same hand point as a tap); the hold's 8 points (a quarter of a perfect pair of moves) are a guess.
- A hand is read from the tracker's hand points (as in Pop Party); a hand held in front of the body and not moving is never scored unless it is on a spot at the beat (or, for a hold, on the head).
- Frame rate on the TV (headless timings mean nothing): the snake draws about 200 small circles a frame while it is on screen and the road is the old road's cost; not measured with `tools/draw-bench.mjs` here. Reduced motion was drawn and tested, not seen on a real system setting.
- **The rig's numbers are poor, and that may be a real reach problem.** In the rig (`node tools/playtest.mjs --games glow-beats --lineups 1a,1c,2m,4m --seeds 1 --force`, not recorded in `docs/playtest/results.json`) one person credits only 10 to 20 of the 148 pads (an adult 12, the rig's child 10; 4m: 8 to 14 each), because the rig's body is slow and an alternating HIGH (y 0.21) and LOW (y 0.86) a second apart is 0.65 of the screen's height each way; the high spots are above where a child's hand reaches (the rig's child has an arm of 0.13 of the picture's height) and need a hop or a step. Whether real children can reach the fixed HIGH and LOW spots, and keep up a second apart, is the first thing to try on the TV; a move every 4 beats, or spots nearer the middle, are the easy fixes (`ROUTINE`, `SPOTS`).
- The mouse is one hand: it can hit only one pad of a two-handed move.
- `app/tools/glow-beats-mock.js` (the very old mock page) refers to removed kinds and is not kept working; the playtest rig numbers for this design were not re-recorded in `docs/playtest/results.json`.

## History (all replaced by the fly-in design above; git has the text)
- **Nine moves (2026-12-09)**: high, low, far left, far right, top centre, bottom spread, sweep (a glowing ribbon), diagonal and clap, 81 % two-handed, a copy of every pad round each child's own body.
- **Crowded rounds (2026-12-08)**: for 3 or 4 children the same chart was thinned (one pad at a time, alternating sides). Gone with the per-child pads: the pads are shared now.
- **v3 (2026-12-08)**: pads on the beat clock, a dance of whole-body moves, cue outline closing in in beat steps, a light down the road for each Perfect.
- **v2 (2026-12-08)**: hex pads, one shared chart with a copy for each child ("Together!" when every child hit their copy), a winding, rolling road.
- **v1 (2026-12-07)**: speakers and a disco ball (replaced by a road that moves forward).
