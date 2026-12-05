# 0111: Balloons and blocks get their variety from patterns; scarlet joins the object colours
Status: Accepted (owner, 2026-12-05); amends 0078 (the object colours) and 0110 (Pop Party's balloons, now rebuilt)
Date: 2026-12-05

## Context
Since 0108 players have five colours (blue, green, yellow, pink, purple). Pop Party still drew its balloons in the old `touch` hues, several of them 11 to 28 delta E from a player colour (sky blue 11 from blue, mint 12 from green), so a balloon could read as "the blue player's balloon". Only three object colours cleared the 40 bar (orange, teal, cocoa), and three plain colours make a samey sky. Four looks were made for the owner (`docs/pop-party-balloons/`): A three rich colours, B the three with patterns, C cream with patterns, D five plain colours with scarlet and lime. A sweep of the hue wheel found a saturated scarlet (#ff1a1a) clears the bar (56 from pink); 0078's "red fails" was measured on a softer red (#ef4444, 34). Lime clears on paper (50 from yellow) but reads between yellow and green.

## Decision
1. **Scarlet is a fourth object colour:** `thing.scarlet` #ff1a1a (56 from pink, 107 from the sky, 42 from orange). Lime, cream, gold and silver are not object colours.
2. **Pop Party's balloons are look B plus scarlet (owner):** the game's own glossy balloon in orange, teal, cocoa and scarlet, with white patterns giving the variety (stripes, polka dots, stars, hearts, a band, a two-tone cap in a second object colour). No `touch` colour is used for a balloon. The giant and the rainbow balloon use only these four colours (the rainbow sweeps through them), never a player colour. Pop effects (shards, confetti from a balloon) follow the balloon's own colours.
3. **Stack It High's blocks follow the same rule:** blocks are the four object colours with the same patterns; no block is in a player colour.
4. Other games' catchables move to the object colours, with patterns for variety, when they are next worked on (0078 stands).

## Consequences
- The palette's `thing` group gains `scarlet`; the thing-colours test keeps every `thing` colour at least 40 from all five player colours.
- Pop Party and Stack It High get tests that none of their balloons or blocks use a `touch` or player colour.
- Small balloons with busy patterns can look fussy: patterns scale down or simplify on small balloons.
