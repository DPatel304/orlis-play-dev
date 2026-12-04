# 0105: The owner's things are for the owner playing; the smoothness line leaves the results screen; made games are in their mood rows; titles and pop-outs never meet
Status: Accepted (owner, 2026-12-04: "Yes" to the screen tour's small fixes); amends 0055 (Waiting for your OK), 0098 (made games, titles), 0100 (pop-outs), 0087 (the clock) and the owner's smoothness line on the results screen
Date: 2026-12-04

## Context
The screen tour (`docs/tour/`) showed a child playing on the owner's account seeing the owner's rows: Discover's "Waiting for your OK / Try it" and the whole camera and tracking wall in Settings (Tuning, Speed check, Two cameras, Record tracking, Show tracking details, and the rest of Testing). It was not `?debug`: the checks asked for the account's `owner` role, which says who signed in to the PC, not who is playing. The tour also showed the owner's "Smoothness: ... frames a second" line on the family's results screen, a made game in no mood row, a pop-out covering a row's small title, and Pop Party's red last-ten-seconds clock over a balloon.

## Decision
1. **The owner is the owner playing.** `account.isOwner`: the signed-in account has the owner role and the profile playing is that account's own grown-up (not a child, not another account's grown-up; with no profile chosen yet the role decides). Everything that was "the owner's" is for that: Discover's Waiting for your OK row, Settings' Testing group (Mode aside, which only a build without a fixed mode shows), the test games, the owner's keys (G, Shift+G, H, R), the tracking readout and recording. A child or another profile sees in Settings only Volume, Display (Window / Big Picture), Calmer motion, Updates (the app), Trusted phones (the list; grown-ups manage it) and, in a build without a fixed mode, Mode.
2. **How smoothly a round ran is the owner's, kept quiet.** It is no longer on the results screen. The owner's Settings > Testing has "Last round": "Ran at N frames a second", with the full line (average, the slowest 5%, the stage) under it. The report (R, `makeReport`) is unchanged.
3. **Made games are in their mood rows too.** A made game whose recipe maps to moods (0098's `madeMoods`: Collect or Dodge is Get moving; Together is Play as a team; Who wins? is Head to head) is in the matching mood rows on Home and sections on All games as well as in Made by us, in the same stable order as every other game (latest played first, then by name).
4. **A pop-out never covers a row's title.** When the lit tile is the first of its row, the row's small title slides right until it is clear of every piece of the pop-out it would touch (worked out from the cover recipe and the lit tile's rise and growth, `ui/popout.js` `titleShift`), and slides back when the tile loses the light. The screen tour measures it in the real page for every live game first in every row it is in.
5. **The last ten seconds' clock has a soft white backing** under the ring and numbers, so the grown red clock reads over a balloon, a cloud or a bright sky.
6. **A packaged game that uses a song loads.** `import.meta.url` is given an address in the packaged script (nothing is fetched from it; the app plays a game's song and cues itself), so Pop Party's package no longer fails with "Invalid URL". Pop Party's package is version 1.4.
7. Smaller: when the server's answer arrives while Home is held for the challenge cards, Home is drawn again once they have gone, with the lit tile kept; "Make an account" says in one line what Invite code and Username are for; the Name step's wheel says "Jump to spin!" as Cubo does; Create's Groups tray stops above Cubo's head; one child alone on camera in a family of several is named on the results stand (two or more cannot be told apart without the line-up, 0073, so they stay "Player N").

## Consequences
- A family PC signed in as the owner is safe to hand to a child: nothing of the owner's shows.
- The owner no longer sees the smoothness numbers after each round; they are one Settings screen away.
- Children's names on the stands for a family with several children still wait for the line-up (0073, Phase 2).

## Replaces
0055's "only the owner sees any of it" now means the owner playing; the owner's results-screen line (no record number); nothing else is superseded.
