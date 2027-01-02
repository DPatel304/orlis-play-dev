# 0322: Failed downloads, frozen games and stutters are noted on the device only
Status: Accepted (Claude, 2027-01-02, for the owner's 500-game goal); beside 0260, which stays as it is
Date: 2027-01-02

## Context
With hundreds of downloaded games, the next question after "it did not work" is which game and why. Only crashes were written down (0260). Nothing more may leave the device before the lawyer's check on children's privacy.

## Decision
- A second list, `orlis_notes` (`app/src/services/crash.js`), holds the last 20: a download that did not work, a downloaded game that stopped answering, and a round that stuttered (more than 1 in 20 frames slower than 20 a
  second) or stood still for a second or more. Each says when, which game and why, never who played.
- **It is never sent.** It is a list of its own, so what 0260 sends cannot pick it up, and a test holds that.
- The owner sees it at the end of the report R copies, or with `window.__notes.list()`.

## Replaces
Nothing.
