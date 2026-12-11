# 0142: Shorter waits between turns in Big Swing and Tumble Town
Status: Accepted
Date: 2026-12-11

## Context
The four-player playtest found children waiting 2 to 4 minutes between turns in Big Swing and Tumble Town. Big Swing
had already gone to two turns each for three or four children (PR 52), but with four pretend children a child still
waited about 75 s between turns, and in Tumble Town the last child waited over two minutes for their only shot.
Dharmesh asked for shorter waits (2026-12-11, "All of the above please"), keeping Big Swing's wind-up and the camera
that follows the ball (0129).

## Decision
- **Big Swing, three or four batting:** shorter turns of two balls, three turns each (six balls each, as before).
  One or two batting keep 0129's three balls a turn, three turns. With two or more batting the still pauses between
  balls are shorter (`BRISK`); the wind-up and the camera's flight with the ball are unchanged.
- **Big Swing, the bench:** a waiting child can swing along at the batter's ball. Their bench figure swooshes, and a
  swing that would have hit gets a gold sparkle. Nothing is scored.
- **Tumble Town, two or more children:** the walks between stations are quicker, a stage nobody fills ends sooner,
  and the crash hands over sooner once the town is quiet. Shots per child are unchanged.
- **Tumble Town, everybody jump:** in the crash, a waiting child's jump rumbles the town too (one bench rumble every
  0.8 s at most), and their bench figure hops. The points stay the shooter's.
- Measured with pretend players (`app/tools/turn-waits.mjs`), four children: Big Swing 75 s to 45 s between turns;
  Tumble Town's last child's first shot 133 s to 124 s, with the bench now playing during every crash.

## Consequences
Big Swing with three or four children shows two ball dots a turn. Tumble Town's wait is still about two minutes for
the last of four children, because one shot (wind-up, ten-second flight, crash) is about 40 s. Shortening the flight
or giving four children a shared shot would go further, and is the owner's call.

## Replaces
Amends 0129 (three balls a turn) for three or four batting. The rest of 0129 stands.
