# 0249: Sharing made games with every family, as built
Status: Accepted (owner, 2026-12-24: "yes" to building sharing now); builds 0238, amends 0056, 0057 and 0090
Date: 2026-12-24

## Context
0238 planned that every finished made game reaches Discover after automatic checks and the owner's play, after the beta. The owner asked for it now.

## Decision
1. **A grown-up says yes once** (Settings, "Who plays our games": Only us or Every family; off until then). After that every game the family saves goes by itself. No, or a removed game, takes theirs off every other TV.
2. **Automatic checks** (`server/src/made-checks.js`): the server builds the game from the picks; the title is made only of Orlis's words; only Create's pieces and places, inside the engine's limits; a pretend child and grown-up play
   the whole round, which must not break, must have things to touch, and must not be too crowded or stay empty. A game that fails stays with its family.
3. **The owner plays every game.** It waits in Home's "Waiting for your OK" row (only on the owner's own TV). After 20 seconds of Try it, it can be published or rejected on the management page, in the same queue as creators' games.
4. **The approved copy is frozen.** A change is a new version: checked and played again, while the old one stays.
5. **Home shows them in "From other families"**, under Jump back in, "Made by an Orlis family": no family or child is named. They are played like the family's own, and hidden in Choose games like any game.
6. **One report** (Settings > Choose games, so a grown-up's act) takes the game off every TV and back to the owner, who plays it again. The owner can also take a game off, or stop a family's games being shared.

## Consequences
- Off means off at once on a connected TV; a round being played finishes. Nothing of another family's game is kept on a TV.
- Not built, still planned in 0238: the AI look at a game's pictures (it costs money for each game, so the owner decides who pays), the second moderator, a small first audience, and the spooky label (Create has no spooky pieces yet).
- Before families outside the beta join: the children's-privacy check with a lawyer (0044).

## Replaces
"After the beta" in 0238, "made games stay in the family" in 0056, and "Publishing to Discover waits for Phase 2" in 0057. 0090 gains one source: another family's made game, approved by the owner.
