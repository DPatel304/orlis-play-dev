# Plays and hearts: what goes to the Orlis Server (2026-12-16)

The owner asked for favourites and play counts, and for plays tracked across the server. This page says exactly what is sent, so the privacy
notice can say it plainly before launch. It is a map, not a decision record; the decisions behind it are 0007 (accounts and data), 0044 (no
child identity) and 0014 (the internet is for the Store, sign-in and updates only).

## What is sent

Only while a grown-up's account is signed in, and only to the family's own Orlis Server (the owner's laptop, on the home Wi-Fi or Tailscale).

| When | What | Kept as |
|---|---|---|
| A round ends (`POST /api/plays`, already built) | the game's id, the best score, how many seconds, how many players (1 to 4) | `plays`: the family (household id), the grown-up account signed in, the game, the numbers, the time |
| A heart is pressed or let go (`POST /api/hearts`, new) | the game's id, on or off | `hearts`: the family (household id), the game, when |

Never sent: a child's nickname, profile, avatar or which child played or pressed the heart; anything from the camera; anything typed.
A family's hearts are deleted with the family (`ON DELETE CASCADE`).

On the TV itself, in the app's local storage and sent nowhere: how often each game was started, finished and played again (`orlis.started`, `orlis.finished`, `orlis.again`;
`orlis.plays` is the older count) and the hearted games (`orlis.hearts`). They are for Home's favorites, the play count on the lit tile and the owner's Game counts page (0320).

## Who sees it

Only the owner, on the management page (Games: Plays 7d, Families 7d, Plays all time, Hearts; a game's own page; Families: each family's
plays). Families see only their own TV's counts and hearts.

## What the privacy notice should say (to check with the lawyer before launch, as 0044 asks)

Suggested line for the beta note (`docs/beta-terms.md`), for the owner to approve:

> **We count plays, not people.** When a round ends, Orlis tells our server which game was played, for how long and by how many players,
> and which games your family hearted. Never names, avatars or camera pictures.

Points for the full policy (COPPA and the UK Children's Code both apply to a product children use):

- The counts are tied to the grown-up's account and household, not to a child. Say that, and that a parent can ask for them to be deleted
  with the account.
- Say how long plays are kept. Today they are kept with no end date; a limit (for example, 13 months, then only per-game totals) would be
  simpler to defend.
- If counts are ever shown publicly (a "played 1,200 times" on a game, as Roblox does), show only totals across all families, never one family's.
- If plays are ever sent to a server Orlis runs on the internet (Phase 2), that is a new use under 0014 and needs its own record and a
  line in the notice before it ships.
