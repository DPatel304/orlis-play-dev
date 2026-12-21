# Learning from the family's sessions on the TV

The beta plan's biggest risk is that every number so far comes from the playtest rig's made-up bodies (docs/plan-beta.md, Risks). This is
how real play on the owner's TV feeds back into the games, with two things: the bodies the rig plays with, and the games kids leave.
Owner's go-ahead: 2026-12-19, in the "Improve the game dev process" thread.

## 1. Real bodies for the rig
**On the TV: nothing to do** (the owner, 2026-12-20: "anytime I play a full round with more than one person, record ... and save those
automatically. Ignore everything else"). On the owner's account, every round that plays to its end with two or more players is saved by
itself, body points only (never the picture), one file per round, into `Documents\Orlis Play\Recordings` on the TV PC
(`saveRound` in `app/src/tracking/recorder.js`, `recording_save` in the Windows app). Rounds that are left early or played alone are
dropped. It switches itself off after 10 sessions (days with a saved round; the owner, 2026-12-20: "Once you've recorded 10 good
sessions, then turn off this auto record feature"; `autoRecordOn` in `recorder.js`). About 5 full rounds over 2 or 3 sessions, with reaching games among them, is enough; then tell Claude "there are new recordings",
and Claude copies them from the PC into `.family/` in a copy of the repo.

**What Claude does with them** (from `app/`):
- `node tools/family-bodies.mjs ../.family/*.json.gz` measures each grown-up's and child's height in the picture, where their feet stand
  and how far their arms reach, and writes `../.family/family-bodies.json` (numbers only). It prints them beside the rig's own.
- `node tools/playtest.mjs --games <id> --lineups 1c,2m,4m --family` plays the rig with those bodies, so a game's reach and share of
  touches are judged on the family's real sizes. Its numbers go to `../.family/results.json`.
- `node tools/replay.mjs <recording>` replays the tracker itself on the same file, as before.

**Privacy.** `.family/` is in `.gitignore`: neither the recordings nor the measured numbers are committed, because the repository is
public. If the repository goes private, the measured numbers (not the recordings) could be committed so CI uses them too; that is the
owner's call. Hops aren't measured yet (the measure looks at one picture at a time).

## 2. Games the kids leave early
When a round is left before its end (Home from the pause card, or "Still there?" with nobody there) after at least 5 seconds, the app
tells the server, which counts it apart from plays. The management page's **Games** list has a **Left early 7d** column, sortable. A game
that kids leave often is the one to look at next, with no note from anyone. Counts only (game, family, seconds, when), kept 60 days like
plays.
