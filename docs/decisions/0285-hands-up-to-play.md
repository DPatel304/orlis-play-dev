# 0285: Hands up to play, on the loading screen
Status: Accepted (owner, 2026-12-29; the other seconds are ours); amends [0091](0091-the-standard-round-start.md), [0200](0200-one-start-screen-name-and-players-on-how-to-play.md) and [0230](0230-a-window-on-the-game.md)
Date: 2026-12-29

## Context
Whoever stood in view at GO was playing, so with ten people in the room and four places the camera chose. The owner: "Should we add a 'hands up to play' screen after the loading screen?", then "I want it to seamlessly integrate into the current loading screen. I want it to be easy for four people to join, but also easy to start a game even if only 2 or 1 or 3 are joining for one round".

## Decision
1. **No new screen, and one thing at a time.** How to play first, about 5 seconds. Then the game in the window goes still and soft, and in front of it: "Hands up to play!" and four big grey Cubos with their hands up. Cubo waves beside it; "1–4 players" and the game's line have gone. (First the places stood under Cubo while the game played on: "it looks busy again". He picked this one, C, from four mockups, `hands-up/calmer/` in the project files.)
2. **A hand up takes a place** (one hand is enough, held half a second). The Cubo fills with the player's colour and copies them. Nobody else plays: standing, sitting or walking by takes nothing.
3. **It starts by itself:** 10 seconds after the last one joined (the owner: "10 seconds after the last person joins. Don't show a countdown until we are down to 5 seconds"), or almost at once with all four in. A hand up during How to play counts; the 10 seconds begin after it. OK on the remote starts it now.
4. **Nobody joins:** after 30 seconds (or OK) it starts with whoever is in view, as before.
5. **Play again** asks the same way, on the whole screen. It is skipped while exactly the same players are still standing there.
6. **Not asked:** the Board Game's own games (the board's players play them), a game with phones (the join card), a story, and play by mouse.
7. **Settings > Testing > Hands up to play** turns it off: whoever stands in view plays.

## Consequences
- The loading screen waits for people now; before, it never waited for anyone (0230).
- The tracker decides who has a place (`pose.openDoor`, `joined`, `closeDoor`); `app/src/ui/join-in.js` has the seconds and the drawing. While the places are open it looks for six people, not four.
- Someone who arrives after the places close waits for the next round, as after GO (0091).
