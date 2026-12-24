# 0240: Three titles to pick from, out of a bigger word bank
Status: Accepted (owner, 2026-12-24); amends 0060, 0061 and 0099 (their wheel of names)
Date: 2026-12-24

## Context
Create's names came from a wheel spun by jumping: at most 21 names, out of 150 different words. The owner: "automatically generate three titles
and the family simply picks from those options", and a bigger word bank.

## Decision
- The Name step shows **three title cards**. Holding one (or OK on the remote) keeps it and plays. No wheel, no jump, no arms up.
- Titles are made from the picks: one about what you do, one about the things, one about the place, each with a describing word of another mood.
  The same picks give the same three. A game being changed keeps its own title as the first.
- The **word bank** is `app/src/create/words.js`: about 920 words, by mood, place, job and event, besides the things' own names. Every word must be kind
  beside any thing (the rules are at the top of the file), and passes the word filter.
- The server keeps a title only if it is one of the three for those picks, or the game's own.

## Consequences
- Nothing can be typed or spelled out in a title, and there is no word by word picking (0239 expected it).
- Lines a game says while it plays, and level names, are not in the bank yet; they come with rule cards and levels.

## Replaces
The wheel of names in 0060, 0061 and 0099.
