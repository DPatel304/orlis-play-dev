# Game Brief: Ninja Course (draft for the owner, 2026-12-04)

The look stills are `n1-course.jpg`, `n2-four-lanes.jpg` and `n3-wall.jpg` in this folder. The timeline is `brief-timeline.json`, which passes `node tools/pacing-check.mjs ../docs/ninja-course/brief-timeline.json` (short round, 0079).

## 1. Name and pitch
**Ninja Course.** Run a homemade backyard obstacle course on the spot and race the see-through ghost of your best run. The course is the same every time, so you learn it, get faster and beat yourself. The idea (practise a fixed run until it is perfect) is taken from stunt games as a principle only. The look and the content are our own.

## 2. Game type and kit
- **A new type, "Course":** a fixed side-on course, a ghost and a finish time. It is not Run, because Run is seen from behind in the 3D kit. A new type is a separate decision. Once this brief is approved I write it as a decision record.
- **Reuse:** it reuses the Run engine's detectors and timing windows (run in place, jump, duck), Cubo's cues and the lane rules. It adds one detector, **climb** (hands reaching up in turn), built from the reach detection Pop Party already has.
- **Kit:** 2D (Phase 1 is 2D only, 0076).
- **Assets:**
  - Kept: the cube character, the HUD, the flags.
  - New:
    - **A side-on cube character**: run, jump, duck, climb, stumble and cheer, in the four band colours. The ghost is the same art, see-through.
    - The backyard set: house wall, fence, tree, lawn and hose.
    - The obstacles: cushion hurdles, the laundry line with its pool-noodle bar, the box wall, the sprinkler, the paddling pool.
    - The cat.

## 3. Players and moods
- **One player is the main way to play:** one big lane (as in n1) with your ghost beside you.
- **Two to four players:** stacked lanes, as in n2. Each lane follows its own player, so nobody is held up.
- **Ghosts:**
  - Each profile keeps its own best run for each course, on this PC.
  - A guest races the family best.
  - Later: race a family member's ghost ("Beat Dad's run").
- **A 3-year-old alone must finish:** if you stop running, your runner keeps walking slowly, so everyone reaches the pool.
- **Moods:** `move` and `versus`.

## 4. Moves
The main move is **run** (in place). There are three more:
- **jump**: the cushion hurdles and the jump into the pool.
- **duck**: the pool-noodle bar.
- **climb**: the box wall.

There are no other moves in this course. The beam (lean), the monkey bars and the swinging teddy sack (freeze) are saved for later courses.

## 5. Setting and colour plan
A backyard on a summer afternoon, with the sun upper left and a warm peach haze. Scenery is pale: a mint house, a white fence, a mown lawn. Obstacles use the object colours (purple, orange, teal, 0078) and cardboard, so they are never a player's colour. Players are the only things in band colours.

Zones:
1. **Hurdles**: the start flag by the porch, then cushion piles.
2. **Laundry line**: sheets, the swinging pool noodle, hurdles mixed in.
3. **Sprinkler**: water arcs to jump and duck through.
4. **The wall and the pool**: the box wall with a flag on top, then the paddling pool at the finish.

## 6. Timeline (at a steady running pace)
| Time | Zone | What happens | Actions | Surprise | New move | Energy |
|---|---|---|---|---|---|---|
| 0:00-0:15 | Hurdles | Off from the start flag, running along the path | run only | 0:08 the cat stretches on the fence | (run) | warm |
| 0:15-0:33 | Hurdles | Cushion piles every 4 s; flag 1 shows your split | jump every 4 s | 0:21 a ball bounces over the fence | **jump** 0:17 | warm |
| 0:33-1:05 | Laundry line | The pool noodle swings, with hurdles mixed in; flag 2 | jump and duck every 4 s | 0:34 a bird lands on the line; 0:47 a sheet flaps up; 1:00 the cat moves to the top of the wall | **duck** 0:48 | build |
| 1:05-1:15 | Sprinkler (set piece) | The sprinkler switches on: hop the arc, duck the spray | jump, jump, duck | 1:10 the sprinkler bursts on | | peak |
| 1:15-1:30 | The wall and the pool | Climb the boxes (three pulls), slide down, jump into the paddling pool: splash! | climb ×3, jump | 1:24 the cat cheers from the wall | **climb** 1:18 | finale |

Speed changes the times. Running faster gets you there sooner, and fumbles cost time. The checker reads the steady pace above. At a slow walk the course takes about 85 s, which is still under the 90 s cap.

## 7. Rests
None. A short round (0079) needs none. The run-up at the start and the slide down from the wall are the breathers.

## 8. Finale and celebration
The box wall is the big moment. The camera eases in as in n3, and the cat is waiting on top. Then a slide down and a jump into the paddling pool: a big splash, confetti, and your time on a flag. "New best!" is stamped if you beat your ghost.

## 9. Scoring
- **Your score is your finish time.** In play, timing works like this:
  - A perfect obstacle costs nothing.
  - A late one costs a little.
  - A miss is a comic stumble that costs about a second, with a puff and stars.
- **Nobody fails and nobody starts over.** Running speed is capped, so a big kid's legs can't beat a small kid's clean jumps. The skill is in the obstacles.
- **Stars for each course**: 1 to 3 against target times.
- **Family record board** for each course.
- **Results:** the stands show each child's time, and the fastest wins. With one player it's "Great job!" plus "New best!" when you beat your ghost.

## 10. Sounds and the song
- A sunny backyard song in 90 s sections: intro 0:00-0:15, verse 0:15-0:33, chorus 0:33-1:05, break 1:05-1:15 (the sprinkler), big last chorus 1:15-1:30.
- Cues come 2 s ahead as Cubo's card and sound, as in Run.
- Sound effects: cushion boing, noodle whoosh, cardboard thump, sprinkler hiss, splash, the cat's meow on a new best.
- Songs and singing only, no spoken cues (0082, 0085).

## 11. Risks
1. **The round ends at the finish line, not on the clock.** The round ends when the last runner reaches the pool (a 90 s cap is the backstop), so the shell's last 10 seconds don't fit. The plan is to hide the countdown clock and show each lane's running time instead. The shell's "Finished!" and results stage still work.
2. **Lower is better.** The results stage counts numbers up and tallest wins, but the fastest time should win. That needs a small option in the results stage.
3. **Climb is a new detector** and needs testing with small kids.
4. **Fairness of running in place:** this relies on the speed cap and on the walk speed when stopped.
5. **A side-on character is new art** and must still look like our cube.
6. **Four lanes is busy:** keep set dressing to a minimum in two- to four-player play.
7. **Colour rule 0069** asks for one obstacle accent per world. This brief uses the three object colours instead, which needs the owner's OK.
8. **Saving ghosts on the PC:** a small position-over-time record for each profile and course. No camera picture is stored.

## Build order (after approval)
1. A decision record for the Course type and its end and results rules.
2. Side-on character poses (owner stills).
3. The course engine on the Run detectors, plus the climb detector.
4. The Backyard course, ghosts and the record board.
5. In LABS: stills of every zone, a full-round video, the test rig at 1, 2 and 4 players, then the owner's review.
