# 0262: Other families only get versions the owner has approved
Status: Accepted (owner, 2026-12-24: "Yes" to the five beta fixes)
Date: 2026-12-25

## Context
Every merge to main reaches the owner's TV within minutes: the beta app, the games feed and the server. The owner's server also serves the beta families, so they
would have got every game change too, before the owner had played it.

## Decision
| What | The owner's family | Other families |
|---|---|---|
| The app, with Home's games built in | Orlis Play Beta: every merge | Orlis Play: only when a build is released from the `stable` tag |
| Newer copies of games from the feed (0187) | yes, in minutes | no: the server hides them (`reach.canSee`, `server/src/app.js`) |
| Games families make and share (0249) | yes | yes, once the owner approves each one |
| The server (one for everyone) | one switch: **Settings > Automatic updates**. On: by itself, as before. Off: it waits for **Update now**. | the same server |

- To release: the owner says "build N was good", `stable` moves to it, and Orlis Play for Windows runs from that tag on channel `release` (`docs/branching.md`).
- Automatic updates are turned off on the day the first family is invited, not before.

## Consequences
- The release needs no branch of its own: `stable` is the branch point. A `release` branch is made from it only if a family needs a fix that main cannot give yet.
- A family's app is older than the server, so a server change must keep working with the last released app.
- Home's Featured row and the week's gifts, for other families, come from the owner's three picks and shared made games; feed games no longer fill an empty slot.
