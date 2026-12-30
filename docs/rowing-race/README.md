# River Row: a paddling race (LABS)

**Pitch.** "A rowing game where you paddle to row." Everybody has their own little kayak in their own lane on a sunny river, seen from above and a little behind,
the river running up the screen. You paddle like a canoe: both hands together, sweeping to one side and then the other. The rider's paddle dips on the same
side you sweep to, with a splash: your left is the boat's left. It is made to compare with Rocket Race on the TV (a replacement idea next to Minecart).

## The Game Brief
- **Type:** Race (own lane each, 2D kit). **Moods:** move, versus (as Rocket Race). **Players:** 1 to 4 (a child alone races the clock; the track shows the way).
- **Move:** paddle side to side (the `sweep` move card, the closest existing one: both arms swooshing from one side across to the other).
- **Round:** 90 s, a short round (0079). No song of its own (no new songs): the Orlis music plays, as in Bunny Blanket. Only existing sounds (splash, quack, whoosh, chime, rainbow, hooray, fanfare...).
- **Score:** metres, counting up on each player's pill; the progress track is a little river line up the right edge with a boat marker for each player and the checkered finish flag at its top (no numbers).
- **Art:** new, in `app/src/kit2d/rowing.js` (boat and rider, paddle, wake, splash, river, lily pads, ducks, frog, whale, fish, bridge, dock with bunting, mist, rainbow, sunset). Palette names only.

| Time | Stage | What happens | Move |
|---|---|---|---|
| 0:00 | Calm start | Lily pads and flowers, a sunny river. Hint: "Paddle side to side!" | paddle |
| 0:06 | | A mother duck and three ducklings swim across ("Say hi to the ducks!") | |
| 0:16 | | A frog hops from lily pad to lily pad along the bank | |
| 0:25 | The bridge | "Under the bridge!" A wooden bridge slides down the river and the boats go under it (it is drawn over them) | paddle |
| 0:38 | | A friendly whale surfaces at the side of the river, spouts, and sinks; its waves rock the boats | |
| 0:50 | The rapids | "Rapids!" White water, the boats bob and rock, the waterfall's mist rolls in, little fish jump | paddle |
| 1:02 | | A rainbow across the mist | |
| 1:15 | Sunset dash (finale) | "Sunset dash!" The sky goes gold, the dock with its bunting slides in; the leader glides to the dock first ("Green is first!", fanfare, confetti, a flag), the others after | paddle |
| 1:25 | | The celebration: confetti and a cheer | |

**Wake gates.** Every 4 s from 0:04 to 1:24 (an action each, cued 2 s ahead by a ring closing on every boat): the boats that are paddling pop a big gold wake with sparkles
and a whoosh. It is only a flourish, like Rocket Race's boosts: it never changes a score.

`node tools/pacing-check.mjs rowing-race` passes all 11 rules (0070, short round 0079).

## How the motion is read (own size, capped)
The camera faces the child, so front-to-back depth is not trusted. The paddle is the **hands' middle swinging left and right of the middle of the shoulders**, in the
player's own shoulder widths (so a small child sweeping their own arm span beats a grown-up paddling gently). With no wrists in view the body's centre stands in; with the mouse,
the mouse's side of the screen.
- The paddle follows the swing (smoothed) and the blade on that side goes into the water with a splash and a sound.
- A **stroke** is a sweep from one side across to the other of at least 0.62 shoulder widths (each side beyond 0.3), at most one every 0.3 s; the first move out from the middle counts as a
  half stroke. Each stroke kicks the boat (0.4, a bigger sweep a little more); the kicks make a **glide** that fades at 1.1 a second and is capped at 1, so the push of a stroke player tops out and a grown-up cannot outrun a child.
- **Any big arm motion still moves the boat, less:** the hands' sideways speed and the body's two fastest points make a "flow" push worth 30 % of the total (waving up and down goes at about a quarter of a real paddler's pace).
- Metres a second = 0.4 (a slow current, so nobody ever stops) + 7.4 x the push. A player who steps out of view just coasts on their glide, then drifts.
- Metres are made soft near the end of the 500 m course (nobody finishes before the finale, nobody ties on a ceiling). In the finale the leader glides in to the dock and finishes at exactly 500; the others keep their own metres and arrive after.
- Where a boat is on the screen shows the race: ahead of the group it rides a little higher, behind a little lower (never off the screen), plus the wake grows with speed.

## Where it is
- The game: `app/src/games/rowing-race.js`; the art: `app/src/kit2d/rowing.js`; tests: `app/test/rowing-race.test.mjs`; the rig's brain: `app/tools/playtest/rig.mjs` (`rowing-race`); the cover in `app/src/toolbox/covers.js`.
- LABS only (Settings > Testing > Test games). Not on Home. Rocket Race is untouched.
- `node tools/playtest.mjs --games rowing-race --lineups 1c,2m,4m --seeds 1 --out /tmp/rowing-race.json`

## Not checked yet
- **On the real TV with real children and a real camera.** The rig paddles with clean sweeps; real hands will be messier. The thresholds (0.3 / 0.62 shoulder widths) are guesses from the geometry, not measured on a camera.
- Whether the hands' middle really swings across the body for most children when they "paddle" (some may paddle mostly with the arms forward/back, which the camera cannot see: the flow push covers them at a lower rate).
- Whether four boats in a row feel crowded (the paddles' blades come within about a blade of the neighbour's at four players).
- Sound: the splash is rate-limited (one every 0.3 s across all players) but not listened to on a speaker.
- The results stage shows the leader on 500 and the others on their own metres, so a close race looks like a big gap (as in Rocket Race); worth a look.
- Frame rate on the TV (the river draws ~100 curves a frame; headless timings mean nothing).

## Pictures
`stills/`: cover, calm start with the ducks, four players early, the bridge, the whale, the rapids, the rainbow, the dock finale, the results, and one at a pixel ratio of 2 (0 transform drift in all runs).
