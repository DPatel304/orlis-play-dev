# 0254: A problem on a family's TV reaches the owner
Status: Accepted (owner, 2026-12-24: "Yes" to the five beta fixes)
Date: 2026-12-25

## Context
The crash catcher (2026-12-13) writes problems down on the TV, where nobody but the family can see them. In the beta the owner has to know what broke without asking.

## Decision
- The app sends each problem to the server once, when a grown-up is signed in and the server is in reach; one that can't go waits and is tried again 30 seconds after the next start.
- It says which game, which build, where in the game, the error and its first line of code. Never a child's name, an avatar or a camera picture.
- It is a line in Activity (**Problems**) and a heads-up to the owner (`server/src/crashes.js`). The same problem from the same family counts once a day, at most 20 a day per family.

## Consequences
- The beta note says so ("the app tells us which game and what went wrong").
- Deleting a family (0252) deletes its problems too, because they are lines in the history.
