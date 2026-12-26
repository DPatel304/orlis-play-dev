# The owner's taste: what Dharmesh sends back, and what he likes

Read this before writing a brief or drawing a look (`.claude/skills/new-orlis-game`). Every line is something the owner said or sent back,
with when and where, so a new game doesn't repeat it. The art bible (`docs/art-bible.md`) holds the look rules; this page holds his
reactions, including play and feel, which no check catches.

**Keep it growing.** Whenever the owner sends something back or says what he likes, add one line under the right heading in the same PR
as the fix: what he said (his words, short), the game, the date. If a line becomes a rule, it moves to the art bible or a decision record and
the line here points there. Keep this page short: one line each, no stories.

## He sends back
**Look**
- A game seen from above, a rock garden, a main character drawn in code: "I really dislike the look of the hedgehog game" (Hedgehog Hollow, 2026-12-17; now the art bible).
- The animal itself: "I don't like the way the hedgehogs look, can we pick a different animal?" (Hedgehog Hollow, 2026-12-17). Pick the cutest painted animal, not the first that fits.
- Scenery that floats, warnings and a slow pace: "The random leaf piles are sorta floating in weird places", "I don't want a warning when a bear pops up, they should just pop up", and a bopped bear should "hide much quicker so the game is faster paced" (Bop the Bears, 2026-12-23). Leaves on the ground are fine, "a lot less obviously".
- The same thing repeated: "Since they all look the same, it starts to look repetitive" (Leaf Pile's big trees, 2026-12-21, 0205). A row of a thing needs a second, slightly different one, in 2D and 3D.
- Busy ground: "Remove blades of grass on the ground" (Leaf Pile, 2026-12-21). And a wood behind the action: "6 more trees ... slightly further back so they are more background ish but not too background ish".
- Things that overlap awkwardly, and faces on the back of a head: "too many lily pads and some awkwardly overlap ... make sure all games don't have awkward overlaps", "cubo smiling back looks wrong" (Rapid Riders, 2026-12-21). Seen from behind, a Cubo shows no face (`head`'s `back`).
- Boring scenes: "ninja course looks very boring" (2026-12-08); "pterry flight looks awful. We need to be flying 3x higher and the world should look way more beautiful and interesting" (2026-12-08). Pterry Flight again: "Too many trees and the game feels kinda boring honestly and looks a bit blah" (2026-12-21).
- Odd poses and stuck-on grass: Sleepy Bear's stray blades on the cave and its overhanging turf "look wrong", and the side-on bear became one asleep "head on" (2026-12-21).
- Busy screens: "too busy again" (Home, 0149); calm wins over more.
- Too subtle: the season on Home "still too subtle" (0156). A change he asked for must be obvious at a glance on the TV.
- Too many things drawn in code: "the end goal is to not have too much drawn by code".
- Things that look alike: "The green on all the tiles is starting to look too similar" (tile covers, 2026-12-15, 0174). Give each game its own colour and shape.
- Odd scenery: "the clumps of sand just looked awkward" (Sky Painter's tough patches, 2026-12-03). A piece that doesn't read as something is cut, not kept.
- Decoration he didn't ask for: "I don't like the stars being a part of it. Can we make it look more plain and generic?" (the goal bar, 0162); "make that same asset look more muted ... remove the apples from it" (Apple Catch trees).
- The 3D look when flat or bland: "How can we make the graphics suck less in 3d" (2026-12-09), the 3D look work (0130, 2026-12-15).
- Ruffly trees with stick branches: "smooth out the leaves and make them a little rounder ... make the trunk less 'sticky' at the top" (Pop Party, 2026-12-21, 0203).
- Pieces too small to read: "The snowman pieces need to be more obvious and visible" (Snowman Rescue mock-ups).
- Too close in: "can we make the boat smaller so that it looks like we can see further ahead? Basically zoom out" (Rapid Riders, 2026-12-21). Leave room to see what is coming.

- A day-lit piece in a night scene: "the sleepy bear cave now looks out of place since it's at night time" (2026-12-22). Draw it `moonlit` (`ui/sunlight.js`).
- New looks that stray far from today's: bold flat shapes and a painted storybook, "I don't think I like either" (2026-12-22). Improve the look he has instead.
- Felt, stitches and layer shadows on the 2D look: he chose "Keep the sunlight look" (2026-12-22, 0209), though he loves LittleBigPlanet.
- "3d doesn't really pop in the same way 2d does" (the 3D games, 2026-12-22): matte shapes, a muddy ground and a dull sky. Light tops, a soft shine, clean ground, crisp edges, a pale distance (0209). After it: "looks great!"
- "The volcano looks weird though, looks too fake" (Pterry Flight, 2026-12-22): a plain cone with a hard hem and balls of lilac smoke. A mountain flares into the grass, with worn ridges. After it: "volcano look great!"
- "some of the trees are overlapping, please fix that" (Pterry Flight, 2026-12-22): scattered trees each keep room for their own crown and a little air.
- "there's a lot of 'hints' and bubbles at the top during the game. I think there are too many" (all games, 2026-12-22): no words in play until he asks for them (0210).
- Players' figures that move by themselves: "the cubo players shouldn't dance automatically, they should always follow the human player. The one on stage is the only one dancing", "remove the robots" (Mirror Me, 2026-12-24).
- Mirror Me's stage: from eight he picked the wall of lights that jumps with the music, in the Glow Beats theme (2026-12-23).
- Cubo up on a tree trunk: "cubo standing on the trunk looks weird" (Mirror Me, 2026-12-23). He stands on the grass, level with the children.

**Play**
- Signs left over after their words went: "copy the pose doesn't need move cards, its redundant", "what's with the speech bubbles after I copy a pose and the star appearing" (Mirror Me, 2026-12-23). When words leave a game, check that what stays still explains itself.
- One size too soon: "leaf pile is kinda boring": three times the leaves, "zoom out as the pile gets bigger", a pile that can get "very tall" (Leaf Pile, 2026-12-23). What the children build keeps growing to the end.
- Nothing to do: "it looks pretty boring and needs things to do in between choices" (Treasure Trail, 2026-12-09). Long turn waits came back from the playtest too (PR 260).
- Two games with one idea: "move train and mirror me still seem too similar to me" (2026-12-23), after each had its own place and colours. A new look does not set games apart when both are "one leads, everyone copies"; he picked a new way to play (Move Train became a ride).
- Too easy or scripted: Tumble Town "too scripted and easy" and "almost too easy to cause so much chaos" (2026-12-09).
- Enemies and power-ups that don't read: "Enemies should die and disappear when shot ... power ups should look more positive and be clear they are power ups" (Paint Plane, 2026-12-09, 0134).
- A bar or a number that means nothing in that game: "the progress bar doesn't make sense for apple catch, please remove it" (2026-12-11); Glow Beats lost its goal bar, hint words, captions and rating words (2026-12-08) and its move card.
- Scores during play: "remove the scores during the game ... so people don't find out until the end who really won" (now 0088).
- Things that crowd the screen: Cubo along the bottom of Keep It Up came out ("hands only", PR 206). Pop Party too: "We should not see cubo in this level" (2026-12-21, 0203). Ready Set GO alone on screen: "all you see is ready set go".
- Things on screen with no clear use: Stack It High's gold height line, "Whats the point of the line?" (2026-12-21, 0204). It went; the cheers stayed.
- Rules piled on: Cubo's Board Game went from golden sunflowers and spaces to "the most eggs wins" (PRs 220, 239). Start with the simplest rule that works.
- Trees in an even row: "The line of trees in the background looks too planned and too evenly spaced" (2026-12-21). Again for Big Swing's hedge row: "the trees in the background look too planned" (2026-12-21). Uneven groups, mixed sizes, open hill between (`GROVES`, `ui/themes.js`).
- Strong glows: "the glow behind the fruits is a bit much" (Save the Harvest, 2026-12-21). Things to touch get only a faint glow (`ui/touch-pop.js`).
- Floating things: "Why is the basket floating, is that intentional?" (Save the Harvest, 2026-12-21). Things that stand on the ground touch the front grass, their shadow right under them.
- Seeing it all: "the camera needs to zoom out a bit so we can see the entire field" (Big Swing, 2026-12-21). The home view shows the whole place you play in; push-ins stay tiny.
- Extra figures: "Remove the next cubo and the bar/table because it's distracting" (Big Swing, 2026-12-21). When children take turns, only the one playing is on the screen.
- Decoration with no job: "what are the stars on the fence for? Can we remove them", "in some places the fencing is awkwardly connected" (Big Swing, 2026-12-21). Repeated pieces meet without a step.
- A held thing sits in both hands: "Cubo holding the bat looks unnatural" (Big Swing, 2026-12-21).
- Waiting while one child leads: "can mirror me be a dancing game? Cubo on stage doing some dancing and then strikes a pose that everyone needs to copy?" (Mirror Me, 2026-12-23). Two games on one idea "still seem too similar" (Move Train and Mirror Me, the same day).

**Feel**
- A soft pop: Fruit Ninja "has a lot more 'oomph' than pop party ... poppier effects, good sound effects, slice hand motions" (Pop Party, 2026-12-26, 0263). The thing a child does most needs the biggest answer: a hit you see, hear and feel.
- The picture moving as play begins: "why do we zoom out slightly? I'd rather games just start on the beginning screen" (Apple Catch, 2026-12-23). And a move card in play that repeats How to play: "this game doesn't need any move cards within the game, because the loading screen explains it". Now the rule for every game (0233), but "in some games, we learn new moves later on, so I think in some cases move cards make sense" (2026-12-24).
- On the way into a game, "I want cubo to stay in the same spot". No row of instructions under the window: "perhaps the preview window can visually show how to play all the time" (2026-12-24, 0248).
- Abrupt changes: "The transition from the loading screen feels a little abrupt" (2026-12-08). Everything moves through `ui/transition.js`. No logo screen between screens: he picked straight fades (2026-12-23, 0228). Then the way in: the loading screen looked "too different from the home UI and the actual game", so the tile zooms into a window where the game plays itself, and that zooms into the game: "This transition looks great!" (0230). He took the row of Cubos out of it to make the window larger: when something is not needed, give its room to the game.
- A game drawn in its own style: "should we redraw paint plane to be more in line with the rest of the games?", "I think cubo should replace the pencils honestly, so its consistent" (Paint Plane, 2026-12-22). The children are their Cubos in every game, on the same painted look.
- Zooming in to fix an empty picture: "instead of zooming in, I want to eventually fill up the level a bit more and speed up the running speed" (Ninja Course, 2026-12-22, 0213).

- Rounded sandcastle towers: "the towers look like penises, I want to avoid that" (Sandcastle Guard, 2026-12-22). A tower is a wide, square, stepped block with a flat toothed top, never a tall shaft with a round cap.
- Stars to collect as the way to build, and flags to count as the way to lose (Sandcastle Guard, 2026-12-22). What you do with your body builds it, and what you built is what gets attacked.
- Bubbles that are too big, and reach rings that stay on: "I want bullets to be smaller", "Show a ring only when a turret grows" (Sandcastle Guard, 2026-12-22).
- Enemies that only pass by from the side: "I'm picturing the 'towers' at the bottom of the screen and enemies coming in from the top ... so we can see enemies approaching from afar, then it feels like enemies are approaching towards you" (Sandcastle Guard's look, 2026-12-22). In a defending game, use depth: far and small at the top, near and big at the bottom.
- A marked place to build, and blocks that vanish: "we don't need a 'center' area, this is more open ended", "blocks should never disappear" (Stack It High, 2026-12-23, 0224). A sound of counting with nothing to see is "weird".

## He likes
- Today's painted 2D look with sunlight on it: "Perfect!" (2026-12-22, 0208). A recognizable, versatile look (he named Fortnite, "I don't necessarily want to copy the look") and "I love the look of little big planet" (2026-12-22): handmade, touchable, soft light.
- Pop Party and Keep It Up: the model for every new game (art bible).
- 3D when it's done well: "3d looks gorgeous! Let's do it" (Pterry Flight, 0135).
- The Summer theme: "Summer looks great". The bear cub in the autumn woods (Bop the Bears, 2026-12-17).
- Soft light only on Cubo and the kids ("C: soft light only", 2026-12-11).
- Plain over clever: when he picks between options, he usually picks the simpler, calmer one.
- 2D first: "2d should be the baseline, so let's start there please".
- Testing it himself quickly: arrow keys and Space for the board game, 20-second rounds, F for 30/60 fps. Give him a fast way to try a new game.
- Start screens: "informative, but not too busy". One screen before play, not two; "Work together" was redundant (2026-12-21, 0200). No line about how to win in any game: "stuff like 'most points win'" is redundant (2026-12-23, 0225).
- End screens: "the play again screen is too busy". Picked one big Play again with Home in the corner, "but keep the awards" (2026-12-21, 0202); then the awards went too: "a little random and out of place" (2026-12-23, 0229).
- Games on one theme must not look alike: "All the spring games are start to look too similar". Give each its own place (sky, trees, one landmark; PLACES in `app/src/ui/themes.js`) (2026-12-21).
- Every game in the same look, and the children are always Cubo: "should we redraw paint plane to be more in line with the rest of the games?", "cubo should replace the pencils honestly, so its consistent". No plane wings on Cubo, just arms out (Paint Plane, 2026-12-22, 0214).
- Glowing shots and creatures on the Glow Beats night sky: "Glow beats looks awesome". New assets wait for his yes: "I want to approve any new assets before you add them" (Paint Plane, 2026-12-23, 0226).
- Snow should look like snow: rounded mountains with light and shade, real drifts and a real snowball, one kind of snowy pine in a game. A story game is mostly watched, "a story which just has a few moments of interaction", with no caption lines; he picked a little puppet theatre over a pop-up book, a cartoon and a snow globe (Pip's Way Home, 2026-12-22).
- What the game is about should be big: he said yes to bringing Tumble Town's town closer, keeping the catapult clear of the move card, hazier hills behind, and no waiting "Next" Cubo or corner picture there either (2026-12-22).
- One HUD for every game: "the HUD looks vastly different than other games. I want the HUD to be pretty consistent throughout all games", "consistent and standard, but allows for some flexibility for different game types". A game never draws its own bars, tracks or camera windows at the top (Snowman Rescue, 2026-12-22).
- A game must read at a glance: "this game looks busy and confusing to me to be honest" (Snowman Rescue's board, on hold, 2026-12-22).
- Two games of one kind should look like one family: "let's come up with a consistent looking board game look, so that both of these look the same". The oval board "looks off", make it a square like Cubo's (Snowman Rescue, 2026-12-22, 0216).
- He is happy with the kind of suggestions made in the one-by-one review: "all of your suggestions for the games have been good. I trust you to go through all the rest of the games and make recommended changes as you see fit" (2026-12-22).
- Both boards: "both boardgames look great!" The look is settled; the size is not: "Cubos board game will be larger than just a square - I wanted to primarily just nail down the gameplay and look of a boardgame, but it doesn't always have to be the same size square" (2026-12-22, 0216). Snowman Rescue "needs to be 3d as well".
- "3D looks great!" (both board games), and no plate or ring under a thing that can stand by itself: "the circle the snowman on is big ... I don't think it needs a circle at all honestly" (Snowman Rescue, 2026-12-22).
- A whole Cubo standing in a small sled "looks weird"; "we could just show cubos head to make it look better". Of four sleds he picked the one where the child whose turn it is walks in front and pulls the others, only their heads out (Snowman Rescue, 2026-12-22). Who moves should be clear: "Are we moving as a team in this game or what?"
- Children are Cubo in every game, story games too: "last known position should feature cubo as the main character. Please swap them out and make cubo face forward" (it had little astronauts seen from behind; Last Known Position, 2026-12-22). "Forward" is the way they walk, not towards us: "cubo is facing the camera which is wrong" (2026-12-24). Children walking into the picture are seen from behind.
- A defending game seen mostly from above, "mostly top down with a very slight tilt, this will maximize how much we can see ahead of us"; automatic attacks with body moves that make them stronger; slow building and slow losing (Sandcastle Guard, 2026-12-22, 0217).
- A defending game is about how far you get: "unlimited waves, no timer, and families just see how far they can go". Each move has one job and shows that it works: "do show that the move is working"; hands up and wiggle shakes crabs off, wheels on the bus shoots faster (Sandcastle Guard, 2026-12-23, 0218). A sped-up video looks "very choppy": record at normal speed, 30 pictures a second.
- Things that grow do it in many small steps, "start small and increment smaller visually", with the last one rare; each child is "only in charge of their own". A new level is a show: "a flashy animation", "highlights another color and a cool sound" (Sandcastle Guard, 2026-12-23, 0219). No level numbers: "players can just see their tower getting bigger"; the highest level looks different, so they know it is the most (the same day).
- Hit crabs floating off in bubbles, and a strip of water in front of the castle ("a little weird"), were sent back. From pictures the owner picked crabs that dig themselves into the sand, and a border of shells (Sandcastle Guard, 2026-12-23).
- A character needs ground under it: Cubo in front of a tower was "awkward floating" until given a gate to stand in (Sandcastle Guard, 2026-12-23).
- Something that comes at the children faces them: a side-view seagull walking down the beach would not do, "seagulls should walk from the top to the bottom, so their look will have to change" (Sandcastle Guard, 2026-12-23). A known creature from a new angle is the same creature: "draw it so it looks the same, but just a different angle", made "3d, face it forward, and then make it 2d again", so that "assets remain consistent".
- Nothing over the picture being uncovered: "Remove the move card and also remove the 'what is it' text" (Sky Painter, 2026-12-23, 0227).
- Arms with a kink in them look wrong: "why do cubos arms look weird in the video" (Robot Rope, 2026-12-24). At rest they hang nearly straight, and in a jump they go out.
- "Do all 7": yes to things made much bigger, wider banks with animals, faster running and rivers, bright toys instead of gray obstacles, no floating hand dots, and everybody busy at once instead of waiting for a turn (Rapid Riders, Tumble Town, Tiny Dash, 2026-12-24, 0234).
- The painted robot and fuzzy aliens: "I don't like the look for the robot or the alien creature". From four looks each he picked Block Bot and the Gumdrops: the Cubos' own style, with an ink outline, clean shapes, big eyes and a smile (Robot Rope, 2026-12-24).
- "The sleepy bear cave mound looks wildly out of place" (2026-12-24, 0244): a big piece of ground wears the land's own colours and light, and grows out of the land instead of standing on it.
- "Do all 7", again: a big cave and bear who wakes and dances at the end, a tree that nearly fills the screen with big fruit and a big raven, big flowers from the start, big rain, no hand dots (Sleepy Bear, Save the Harvest, Garden Grow, 2026-12-24, 0244).
- Create should be "so easy to create but also can be so robust". Of the mock-ups, the live game that changes as you touch it was "Great direction!"; the dark "Arms up: Play it!" bubble in the corner was "weird and out of place", "an old relic" (Create, 2026-12-24, 0242). An instruction in a pill is not a button: make the thing itself big and in the scene.
- More things to touch rather than bigger ones: offered balloons one and a half times as big, he chose "let's increase number of balloons by 2x". Yes to giant balloon animals, a bright belt with giant toys, toys that dance at the end, bigger pads and giant mushrooms (Pop Party, Toy Works, Glow Beats, 2026-12-24, 0247).
- "all" ten: white snow, a bigger snowman, eggs and pond, a big alien by one giant window, a wider stage with a big Pip, bigger Cubos under giant mushrooms. For Cubo from the side he picked "turned a little", so the face still shows (Snowman Rescue, Cubo's Board Game, Lost Alien Ship, Pip's Way Home, Last Known Position, 2026-12-24, 0250).
- A talking character in the Cubos' own style: "We need to redraw nova for LKP"; of a Cubo, a redrawn person, a star and an owl he picked the Cubo (Last Known Position, 2026-12-25, 0251).
- A story game is one full story with a real ending, not a level that stops: they picked "One full story, about 8 minutes", and the calm voice of four for Nova (Last Known Position, 2026-12-25, 0254).
- A prize to race for, Cubo's own: stars "are very Mario", so "what is our version"; he loved Cubo Buddies, "the same color for everyone. Maybe gold?". Not bought: "golden cubos are free, you just need to get to it first". "No halo or crown, just a bit of a sparkle", and "get rid of eggs" (Cubo's Board Game, 2026-12-25).
- Cubo's Board Game "is supposed to be 3d": show it in 3D first (2026-12-25).
- Gold "looks similar to yellow": a prize Cubo needs "another color that won't ever clash with an existing cubo". Of gold, metal gold, silver, pearl and white he picked silver (Cubo's Board Game, 2026-12-25).
- From six ideas for a board game turn he picked "make the roll a moment" and "show whose turn it is" (the zoom and the ring in their colour); not yet space types, a hop countdown, lighting the way to the prize or less waiting (Cubo's Board Game, 2026-12-26).
- "The die should be 3d and we should zoom in a bit more": in a 3D game the dice are real 3D things too, not flat pictures over it (Cubo's Board Game, 2026-12-26).
- "The dice should look more exciting. Also, the zoom is too much. Also, when it is a players turn, other cubos should stand next to the space, that way the current player has room to move on the game board without overlapping": a big moment needs movement (thrown, a trail, a squash, the number popping), and the zoom settles between 1.8 (a little far) and 2.3 (too close); while one child moves, nobody stands in their way (Cubo's Board Game, 2026-12-26).
- Die looks: after mockups in the player's colours and in other shapes (ball, barrel, star, pyramid), "Instead of changing just colors, how about changing the shape. Also, I don't want it to match player colors, I want it to be the same color for all players", then "Nevermind, can we go back to a classic die look and just make it 1.5x bigger and the dots shouldn't be so close to the edge. Is there a way we can make the die look cubo-esque?": the die is a shared thing, not a child's, so one colour for all; classic beats novelty shapes (Cubo's Board Game, 2026-12-26).
- "Why do the turns feel so rushed compared to Mario party, what else should we add?", then yes to: a turn intro, holding the number, counting the hops, staying for the landing, and spaces that do something (spring, wind, a gift): every beat of a turn gets its own pause, and where you land should make something happen (Cubo's Board Game, 2026-12-26).
- "In the video you sent me, the person whose turn it was was standing on the side which is wrong. Also, remove the actual number 4 as that seems out of place": whose go it is stands in the middle of their own space; the die's dots say the number, no extra numeral (Cubo's Board Game, 2026-12-26).
- "Replace silver cubo with something else. Does balloons work? What is similar to mario party stars", then "Rainbow balloons sounds great! I want something I can use in other games too. Is diamond a possibility, or a rainbow cube or something like that. Something from cubos homeland that is very valuable": he picked the glowing rainbow crystal cube, carried in a bunch over the winner like balloons. A prize should be a treasure from Cubo's world, made once in the kit for any game, and in no one child's colour (Cubo's Board Game, 2026-12-26).
- "Can we get closer to this look" (a lush party-board screenshot), then "Finish squar board first": a board should feel full and rich (wide sandy path, soft grass, flowers and bushes up to it, signs, shiny spaces that each carry a sign), but finish the square before any winding board (Cubo's Board Game, 2026-12-26).
- "Rainbow cubes should circle around the active player on the ground", and "Cleanup all board game pieces. I want them all to be empty please": the prizes stay close to their owner (on the ground, not floating), and the spaces stay clean, empty discs (Cubo's Board Game, 2026-12-26).
