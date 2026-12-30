# 0139: Changes land on main by pull request; tests gate every change; big ones wait for the owner; a "stable" tag
Status: Accepted; amended by 0305 ("stable" covers the games too)
Date: 2026-12-09

## Context
Work went straight to main. One bad change could break every game at once, and there was no marked "last good build"
to go back to. Orlis is pre-launch, LABS already keeps new games away from Home, and the owner does not want to approve
every small change.

## Decision
- Every change goes on its own short-lived branch and a pull request into main. Nobody pushes to main directly
  (branch protection).
- CI runs the app and server tests on every pull request (`.github/workflows/checks.yml`). A PR that passes merges itself
  (auto-merge, squash).
- Big or risky changes (shared systems, Home games, removing games or files, changing what is on Home) also need the
  owner's OK: the **Owner OK** check (`owner-ok.yml`, rules in `tools/risk-check.mjs`) holds them until the PR has the
  `owner approved` label, added only on the owner's yes.
- A `stable` tag marks the last build the owner played on the TV; it moves after a good playtest (the **Mark stable**
  workflow), leaving a dated `played-YYYY-MM-DD` tag. The TV can be rolled back by building the Windows app from `stable`.
- Before launch: a separate release branch, so the TV only gets promoted builds (not yet).

How-to: `docs/branching.md`.

## Consequences
Each change waits about seven minutes for the tests. Every Claude thread works on a branch and opens a PR. Parallel
threads can conflict at merge time instead of on main; the later PR is rebased and re-tested. Approval after a later
push stays on the PR, so a big PR that changes a lot after the owner's yes should be re-asked.

## Replaces
Pushing straight to main.
