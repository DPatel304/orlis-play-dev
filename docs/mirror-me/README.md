# Mirror Me: strike a pose, everyone copies it

**Pitch.** A party game for kids and grown-ups together, at an evening garden party. Players take turns as the leader: the spotlight falls on them, they strike any
pose they like, and at "Snap!" it stands on the hill as a cardboard cut-out of their cube kid. Everyone else copies it where they stand, and the cut-out's outline
round them glows gold as they match it. Every good copy pops a star, the closest wears the crown, and the leader gets a star when anybody copied them. A miss is a
wobbly squash with a honk and dizzy stars: funny, never a telling-off, nothing lost. The game is camera only.

**The look (the owner's pick, 2026-12-23).** It was a fairground mirror show (approved 2026-12-08) with a move card, a star over the leader's mirror and a picture idea
in a bubble. With no words in play (0210) the star and the bubble said nothing, and the move card repeated the pose. All three went. From three Spring looks (evening
garden party, blossom arches, topiary garden) he picked the garden party, with Cubo on the grass and not on a tree trunk. Whose turn it is shows by the spotlight; a
child alone sees Cubo himself stand beside them and copy them. The time left to copy is the string of bulbs going out; a pose worth two has a gold edge and sparkles.

**How it differs from Strike a Pose.** Strike a Pose has a fixed list of 12 shapes on walls that everyone fits at once. Mirror Me's poses are made up by the
players, one leader at a time, so no two rounds are the same, and leading (making a pose that is fun to copy) is half the game. They share the cube kid drawing
(`kidBody`, `drawKid`) and the kind angle matching, unchanged.

## The Game Brief
- **Type:** a fixed-stage 2D game of its own (no game type: like Strike a Pose, it is one game file with its own round). **Moods:** move, versus. **Players:** 1 to 4,
  side by side on the grass, left to right as they stand. Round 90 s (0079/0115). No song of its own (the Orlis music plays). Existing sounds only (pop, twinkle,
  gold, combo, honk, goldenAppears). Whole body, nothing touched: `noHands` (0110, new-game rule 7). The camera picture is never shown or kept: the "snap" is the
  leader's angles, drawn as their cube kid.
- **A turn is 8 s:** pose 3 s (the spotlight on the leader),
  "Snap!" (a flash; the cut-out pops up on the hill), copy 4 s (the bulbs over the garden go out one by one; each copier's ghost glows gold as they match), then the
  reveal while the next turn starts.
- **Score:** a good copy is a star (two on a golden turn); the leader gets a star when anyone copied them (or Cubo did); the crown is a sparkle only. No numbers
  in play with two or more children (the pills are faces, 0088); results by colour (0112).
- **Who leads:** a group: Cubo leads the first turn (to show how) and butts in once (turn 4); the children take the other turns in seat order, skipping one out of
  view. One child alone: Cubo leads most turns; on turns 1, 5 and 7 the child leads and **Cubo copies them** (beside them), which is their star. Which plan a
  turn uses is decided as it starts, by how many children are in view.
- **A leader who freezes:** if their pose can't be read (an arm out of view) or is too close to just standing, Cubo helps: the cut-out becomes one of six
  ready poses (teapot, rocket, star, robot, flamingo, tree). Nothing is lost; the leader still gets their star if someone copies it.

| Time | Zone | What happens | Surprise | Energy |
|---|---|---|---|---|
| 0:00 | Warm-up | Cubo leads a reach pose (turn 0), then the children start leading (turn 1 at 0:08) | 0:08 Your turn! / 0:19 Golden pose! (turn 2 worth two) | warm |
| 0:25 | Build | Turns 3 to 5; Cubo jumps in with a lean at 0:32 (the lean is new here) | 0:32 Cubo jumps in! / 0:43 All wobbly! (everyone funhouse for turn 5's copy) | build |
| 0:50 | Peak | Turns 6 to 8; golden from turn 7 | 0:56 Golden poses! / 1:07 Cubo copies too! (he tries the leader's pose and topples over) | peak |
| 1:12 | Finale | All together: Cubo leads five quick golden poses, a new one every 3 s, everyone copies at once (the leg-out shapes are new here) | 1:12 All together! | finale |
| 1:27 | Celebration | The cut-out leaves and the poses the children made this round line up over the garden | "Look at all your poses!" | finale |

`node tools/pacing-check.mjs mirror-me` passes all rules with one warning (the surprises at 1:07 and 1:12 are 5 s apart). Actions every 4 s (each snap and each
judging), 3 s in the finale. Moves: reach (main), lean from 0:35, side from 1:15.

## How the motion is read
- **The pose:** each child's arms (upper and fore), legs (thigh and shin) and lean, as directions only (`bodyAngles` from Strike a Pose, which uses
  `mirror-cubo-math.js`). A leader's pose keeps both arms always, a leg only when it is more than 20 degrees from standing, and a lean only past 8 degrees
  (capped at 28), so nobody is marked down for how they happen to stand (`poseFrom`).
- **The copy:** Strike a Pose's kind match (`MATCH`: an arm within 22 degrees is full marks, falling to nothing over 45 more; legs 10 and 30; lean 9 and 22; a copy
  counts at a mean of 66), but every part must be at least **60** (Strike a Pose: 50), because a free pose often has one arm simply down and an arm 40 degrees
  out should not pass for a hand on the hip (`matchPose`). The best match from 0.6 s after the snap to the judging counts.
- Both the leader and the copiers see themselves mirrored, so copying the cut-out as it looks on screen is copying it as a mirror would.
- Size and place never count: a small child copies a grown-up as well as the other way round (tested).

## Where it is
- `app/src/games/mirror-me/game.js` (the game), `round.js` (the plan, the pose, the match, the timeline), `art.js` (the garden, bulbs,
  spotlight, cut-out, ghost, cover). Registered in `GAMES` (`app/src/games/index.js`); cover in `app/src/ui/covers.js`; tile and blurb in `app/src/ui/menu.js`.
- Tests `app/test/mirror-me.test.mjs` (10: registration, pacing for both plans and three seeds, the plan, the pose, the match, the rotation, and whole rounds for
  1, 2 and 4 scripted children). Three shared checks were extended to include it: `no-purple-no-hand-dots` (it says `noHands`), `five-colours` (Cubo's own blue
  `fav.sky` when he leads or copies).
- Stills: `app/tools/mirror-me-shots.mjs` (the real app through How to play, Ready Set GO, the round and the results stage, with scripted bodies).
- The playtest rig has no brain for pose games (it drives hands, not limb angles; Strike a Pose has none either), so there are no rig numbers. Nothing shared
  changed, so the other games' rig results are untouched.

## Not checked yet
- **On the real TV with real children and a camera.** All the bodies so far are scripted. In particular: whether a 3-year-old's free pose reads (the "Cubo helps"
  fallback is there for that), and whether 60 per part is too strict or too kind with real tracking wobble.
- Poses facing sideways or on the floor track badly; nothing special is done for them beyond the fallback.
- Two children of the same colour as Cubo: Cubo is always blue (0042), so a blue child copying Cubo looks alike. Fine in the stills, worth a look on the TV.
- Sound on a speaker (the honk and the snap), and the frame rate on the TV (each turn bakes one cut-out and one ghost per size).

## Pictures
1920x1080 from the real app: `how-to-play`, one child (`one-cubo-poses`, `one-copy-cubo`, `one-your-turn`, `one-cubo-copies-you`, `one-golden-finale`,
`one-gallery`, `results-one`), two (`two-golden-mirror`, `two-reveal-honk`), four (`four-leader-poses`, `four-snap`, `four-copying`, `four-reveal`,
`four-cubo-jumps-in`, `four-wobbly-mirrors`, `four-cubo-copies-too`, `four-all-together`, `four-gallery`, `results-four`).
