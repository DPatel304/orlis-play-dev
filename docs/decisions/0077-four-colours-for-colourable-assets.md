# 0077: Phase 1 has four colours for colourable assets: the band colours
Status: Accepted in part (2026-12-01); its colours for things are replaced by 0078
Date: 2026-12-01

## Context
The asset library (0076) listed each balloon colour, each player colour and each hand-orb colour as a separate asset. The owner asked that a shape be one asset, and that Phase 1 use four colours only.

## Decision
- **One asset per shape.** A colourable asset (the balloon, the cube character, the hand orb, and the balloon animals where their drawing can be recoloured) is one card in the library, with its colour options shown as dots.
- **Its colours are the four band colours** of 0073, and only those: blue `fav.sky`, green `fav.green`, yellow `fav.yellow`, pink `fav.pink`.
- Assets with fixed colours (the teddy, the sun, a tree...) keep their own palette colours.

## Consequences
- The library goes from 48 cards to about 38, one per shape.
- **Not yet decided:** whether games' things to catch (Pop Party's balloons, today in the eight `touch` colours) also move to the four colours. A balloon in a player's colour can be confused with that player's hand orb or read as "theirs". This is decided per game, with the owner.
