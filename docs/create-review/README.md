# Cubo's Create: picture tour and fact sheet

Capture only; no app code changed. Stills are the real app at 1920x1080, pixel ratio 1, made by `app/tools/create-tour-shots.mjs`
(`cd app && npx vite --port 6461 --strictPort --host 127.0.0.1`, then `node tools/create-tour-shots.mjs`). `tour.jpg` is the labelled contact sheet of all 66 stills;
`tour.json` lists each still and the timings.

**How it was driven (read this first).** A signed-in family is faked in storage; there is no Orlis Server, so made games wait on this TV
("Saving..." badge on their tiles, stills 64-66; that badge is an artefact of having no server). The builder was driven with the **remote's keys** (arrows, OK),
which fire the same events as the gestures. **Not reached:** reach-and-hold picks, "arms up", the jump that spins the names, Cubo's gesture demos, the
ring that fills round a hand, the camera-framing check. So nothing here says how the body gestures feel. The made games were played by the scripted bodies of
`tools/playtest/rig.mjs` (two players, four in Dodge), moved forward 8/22/24 s at a time, so scores and health only show that a round can be played, not how a child does.
Headless GL: frame rates mean nothing. Still 01 is Home scrolled to its Create row; the other Home stills are not part of Create.

## What there is
- **Worlds 6:** Sunny meadow, Starry night, Beach, Snowy hills, Evening sky, Autumn afternoon (order meadow, night, beach, snow, sunset, autumn).
- **Kinds 4:** Collect (touch to score), Dodge (keep away; health bar if all things are Dodge), Keep up (bat it back up), Stack (touch to send it to a tower).
- **Groups 5, pieces 46:** Food 10 (apple, pear, strawberry, banana, orange, cherry, cupcake, cookie, lollipop, ice cream), Animals 8 (bee, butterfly, bird, ladybug, fish, frog, duck, bunny),
  Sky 9 (star, glow star, moon, sun, cloud, snowflake, raindrop, feather, kite), Toys 10 (balloon, beach ball, soccer ball, basketball, volleyball, teddy, block, dice, gift, heart),
  Nature 9 (maple leaf, leaf, flower, sunflower, tulip, mushroom, shell, egg, seedling). 1 to 5 picked; the whole game has **one kind** (the flow gives every thing the chosen kind).
- **Rules on screen 2:** speed 7 stops (Snail, Very slow, Slow, Medium, Quick, Fast, Rocket; 0.3x to 3x), how many 7 stops (One, A couple, A few, Some, Lots, Loads, A storm; about 1 to 25 on screen).
  Not asked in the flow, so always the defaults: round length 1 minute, Together (no "who wins" choice), a golden one **on** (Collect only, worth 5), no bomb, size Medium (size and the others exist in recipe.js; size is voice-only).
- **Names:** a wheel of goofy 3-5 word names built from the picks (e.g. "Super Apple Pear Mix-Up", "Jolly Bee Dodge Party").
- **Slots:** 3 per family.

## Fast path, Home to playing
Measured with remote keys and no waiting beyond each step opening: **18 presses** = Home 6 Down + OK on the "Make a game" slot (the count depends on Home's rows), then in Create:
OK (start), OK (world), OK (kind), OK (group), OK (take the first thing), Down, Down, OK (done), OK (speed), OK (how many), OK (keep name) = 11. By body this would be reach-and-hold for kind, group and thing
and arms-up for the other steps (about 11 gestures; arms-up is held 0.6 s, a pick 0.7 s, speed/many 1 s each; not measured here).
Seconds from OK on the slot: Name reached at about 2 s; 3-2-1 and save, then How to play at about 6 s, **GO at about 13 s** (7 s of that is How to play plus Ready, Set, GO, the first round of a game only; "Play again" skips How to play). Fastest key route
skips two presses if Rules is left alone: Cubo picks after 8 s of nothing ("I'll pick!"), which costs 8 s to save 2 presses. In a real run with a body, each step also has a 0.9 s lock before a hand counts. Three stills of a longer, normal run: 01-16.

## Made game vs built-in game (Pop Party for comparison, stills 59-63)
- **HUD:** made Collect, Keep up, Stack show only the clock ring (59 ... 0) top right, **no player chips or faces and no running score** (22-24, 42-44, 52-54). Pop Party shows player face chips top left (61). Made Dodge shows face chips with health bars (32-34).
  Scores appear only at the results.
- **Hint:** one line in the middle at GO about the first thing only ("Catch the apples!", 21) even with three things; a move card slides in (41).
- **How to play:** Cubo with arrows and the players' avatars, but **no words** (17, 29, 39, 49); Pop Party has its line "Pop the balloons!" (59). Ready, Set, GO! are the standard ones (18-20).
- **Song / music:** none of its own (no song for `made:` ids); the shell's generic music bed. Not heard in capture (no sound recorded).
- **World art:** the kit's plain scene (meadow, night, beach, snow) versus Pop Party's painted hills, mountains, trees, grass, flowers and rainbow (compare 22 with 61, 62).
- **Results stage:** same stage (podiums, "Winner!", crown, confetti, 26-28 versus 62-63). Differences: made has **Change it** beside Play again and Home (28, 58); in a tie or an all-made-it Dodge it says "We did it!" (38) with the small line "Everybody made it!" bottom-left; no rainbow. Scores are small numbers (about 30-90) next to Pop Party's thousands.
- **Moods (0098):** Collect or Dodge add "Get moving"; Together adds "Play as a team"; Keep up and Stack add nothing. So every made game is Together + maybe Get moving; none is ever "Head to head" or "Wind down" (the flow cannot set them). Made games sit in the "Made by us" row (64).

## What each kind plays like (from the engine, `recipe.js` build, and the stills)
All rounds are **60 s, fixed**, Together (scores shown per player but the stage names a winner, "Winner!", anyway).
- **Collect:** touch a thing to score +1 and it vanishes (sparkle). Fall from the top (balloon, bird, bee, butterfly, kite, feather, ladybug, cloud rise from the bottom). A golden one (worth 5, a gold copy of the first Collect thing) comes about 4 times less often.
  Several things share the screen: the "how many" stop is the total on screen, split between things.
- **Dodge:** all-Dodge games have **no score**; each player has a health bar, a hit takes 0.1 (ten hits to empty), an empty bar puts them out for the round; the round ends at 60 s or when all are out. Things steer toward players and come 3x less often than Collect ones.
  With a mix of kinds there is no health, a Dodge thing costs 1 point (never below zero).
  Note the flow gives all things one kind, so mixes happen only from old saved games or the recipe, not from the screens.
- **Keep up:** each player gets 1-3 balls (more at higher "how many"), batted up by touch (+1 each bat); a dropped ball pops and a new one floats in after 1 s. Faster speed = smaller ball.
- **Stack:** touch a thing and it flies onto the player's tower (+1); at 6 blocks the tower blasts off ("Blast off!", 52-53). Things fall.
- **Does anything change over the round?** Only a small ramp: Collect, Dodge and Stack things appear up to 30 % more often by the end (interval goes from 1x to 0.7x across the round, same limit on screen at once). **Keep up has no change at all.** No new things, no speed-up, no levels, nothing said about it. Dodge also has the pace rise as other players go out (fewer players, slower arrivals). The scripted players in my run show it mildly: Collect on-screen count 4, 6, 6 at 9/32/56 s; Dodge health 0.9 to 0.7 to 0.5.

## Things I saw (file names)
Broken or likely bugs:
1. "Arms up to play" on the how-many question (13) but the next step is Name, not play. The speed question says "Arms up to accept" (11). The wording promises play and then a name wheel appears.
2. Collect with three things: the hint at GO names only the first ("Catch the apples!", 21) while pears and strawberries also score. The How to play shows no words at all (17), unlike Pop Party (59).
3. Made games have no player chips or score while playing (22-24, 42-44, 52-54) but Dodge does (32-34) and Pop Party does (61): inconsistent with the built-in HUD (0092).
4. Slots full: the same sentence is shown three ways at once: banner subtitle, a toast, and (on Home) the Make a game slot simply disappears (66, 65, 64). Wording "remove one to make another" gives no way to do it on this screen (it is on a game's tile, not shown). Home with 3 games has no way into Create at all except the Create tab (64).
Ugly or inconsistent with the look:
5. Keep up balloon is a flat brown-orange ball (39-45), nothing like 0111's patterned balloons or scarlet; the blurred How to play behind it is muddy brown (39). The Stack maple leaf and the plain leaf look fine (51-54).
6. Where (03) is the only step with a white framed card on a world; the carousel arrows, peeks and "Sunny meadow" pill are a different visual language from the other steps. The step dots and the Back pill are the same on every step (good).
7. Created games' scene art is much flatter than the built-in scene (22 versus 61).
8. The game cover tiles in "Made by us" overprint the name in white on a busy tile and the second line gets cut at 'Bonanza 2' (64); a very long name is two lines.
9. A stray glowing blue hand marker sits in the middle of every Create screen with no body (e.g. 04, 05, 12): expected for the mouse default, but it looks like a button.
Wordy or confusing:
10. Cubo's bubble repeats what the screen shows ("What shall we collect? Hold one to open it!" next to a screen of tiles, 05-09) and the "Arms up when done" pill, "Hold still to set it" and the bubble can all be on screen at once (10-13).
11. The tray panel ("Groups" label above blank slots, 06) is a grid of small empty squares; the "Groups" title names the tray but the groups are elsewhere: reads like a legend, not a tray. Picks fly into it (07) and it holds 5; slots are small for hands.
12. Four kinds of "done" label: "Arms up when done", "to accept", "to play", "to keep it", "to choose".
13. Dodge results with all four players alive show a yellow podium and no numbers (36-38), the only text being "Everybody made it!" in tiny type bottom-left.
Consistent with decisions (0113): the Create to Home and Create to game fades were not filmed here (single stills only); I did not measure transitions.

## Could not reach or check
Gesture control (all of it), camera framing check, voice (paused, 0057), Change it from results (button visible, not pressed), removing a game from a slot, a child profile without "Can make games", real server saving, sound, and a real child's difficulty experience. Stills 49-50 show Stack's How to play and GO; Dodge with fewer than four players was not captured.
