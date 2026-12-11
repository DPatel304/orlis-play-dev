# 0141: The owner's OK is paused: every PR lands on green tests
Status: Accepted
Date: 2026-12-11

## Context
Under 0139, big or risky PRs (shared systems, Home games, removals) waited for the `owner approved` label. During the
split of games from the platform (0140) that held four PRs in a row, none of which changed how a game plays, and the
owner found the label step slowed the work. GitHub's own Approve button can't replace it: Claude opens PRs under the
owner's account, and GitHub doesn't let anyone approve their own PR.

## Decision
- For now, no PR needs the owner's OK (the owner, 2026-12-11: "for now, can we get rid of the approval completely?").
- Every PR still goes through a branch and the tests (App tests, which also builds the app, pad and Store games, and
  Server tests) and merges itself when they pass.
- The **Owner OK** check stays as a required check but always passes. It still names big or risky changes in its run's
  summary, for information.
- Claude still tells the owner in the project thread about big changes. The `stable` tag stays the way to roll back.
- The gate comes back by reverting `.github/workflows/owner-ok.yml`, or narrowed (removals, sandbox and security, server
  data, CI) as the safety guards plan proposed, when the owner asks.

## Consequences
Shared code, the kit and Home games change on green tests alone, so the tests carry the whole load: the safety guards
(old games keep running, the frozen-game watchdog, the build check) matter more. A bad change is caught on the TV and
rolled back with `stable`.

## Replaces
The owner's-OK part of 0139 (paused, not removed). The rest of 0139 stands.
