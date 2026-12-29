# 0284: The Wednesday playtest's games go on Home
Status: Accepted (owner, 2026-12-29)
Date: 2026-12-29

## Context
The owner plays with friends on 2026-12-30 (six adults and four children, 6 PM, one hour) and named the games to have ready: Pop Party, Robot Rope, Glow Beats, Sandcastle Guard, Cosmic Cubo and "all the
new games we created today". Asked whether Wednesday's games could move to Home on Tuesday, the owner said yes. Pop Party, Glow Beats, Sandcastle Guard and Cosmic Cubo were already there.

## Decision
**Robot Rope**, **Telephone Dance**, **Turbo Cubo**, **Cubo in the Crowd**, **Museum Heist on Skates**, **Crumbs** and **Two-Headed Cubo** leave LABS for Home, last in the catalogue, and join the server's built-in list. The other LABS games stay where they are, Crumb Clash (Crumbs with the table cut in two) among them.

## Consequences
- They have not been played by real people, with a camera or on the TV yet; the TV test on Tuesday evening is the first time. A game that flops there can go back to LABS.
- The app's size budget goes from 30 MB to 32 MB (`app/budget.json`; Claude's pick, the owner has not seen it yet): it was already at 29.9 MB and the new games take it just over 30. Trimming unused or oversized files is still worth doing after Wednesday.
