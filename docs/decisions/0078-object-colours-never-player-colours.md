# 0078: Things in the world never use a player's colour; colourable things use purple, orange or teal
Status: Accepted (2026-12-01); supersedes 0077's colours for things; amended by 0108 (players pick from five colours; purple leaves the object colours); amended by 0111 (scarlet is a fourth object colour)
Date: 2026-12-01

## Context
0077 gave colourable assets the four band colours. Talking it through, the owner saw the clash: a blue balloon blends with the blue player's hand orb and reads as "the blue player's balloon". So the four band colours belong to the players alone.

## Decision
- **Player colours are for players.** The four band colours of 0073 (blue, green, yellow, pink) are used only by what IS a player: the cube character, the hand orbs, the score pills.
- **Colourable things (balloons, and any future catchable or prop with colour options) use three object colours,** chosen to sit far from every player colour (at least 40 delta E, the bar of 0069):
  - **purple** `#a855f7`: 68 from blue;
  - **orange** `#ff8a3d`: 47 from yellow;
  - **teal** `#14b8a6`: 46 from green.

  They live in the palette as a new `thing` group (`thing.purple`, `thing.orange`, `thing.teal`). No fourth bright colour clears the bar: red is 34 from pink, and white fades into a pale sky.
- **0077's one-asset-per-shape stands.** The library's character and hand orb show the four player colours. The balloon shows the three object colours.
- Assets with their own fixed colours (the teddy, the sun...) keep them, but should avoid looking like a player colour where they are things to catch.

## Consequences
- A test keeps every `thing` colour at least 40 from every band colour.
- Games move their catchables to the object colours when they are next worked on. Pop Party's balloons are eight `touch` colours today, several of them near a player colour; it changes when Pop Party is rebuilt from the set, with the owner's look.
- If players 5 to 8 on phones (0004) ever get on-screen colours, those must avoid the object colours too.
