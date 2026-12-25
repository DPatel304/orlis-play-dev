# 0252: A family can be deleted from the management page
Status: Accepted (owner, 2026-12-24: "Yes" to the five beta fixes)
Date: 2026-12-24

## Context
The beta note promises "Ask and we'll delete your account", but the management page could only turn away someone still waiting to join.

## Decision
- **Families > a family > Delete this family** (asked twice). Never the owner's own family.
- It deletes the accounts, children's profiles, sign-ins, plays, hearts, wardrobe, made games, drafts and games sent in, the family's lines in the history and its place on the
  beta list (`server/src/forget.js`). Its games leave every other family's TV, and its TVs are signed out the next time they ask the server anything.
- The history keeps one line, "deleted a family", with no name.

## Consequences
- Copies stay in the server's own backups until newer ones push them out, as 0044 allows. Restoring an older backup brings the family back, so it has to be deleted again.
- What is on the family's own PC (downloaded games, scores, settings) goes when they uninstall Orlis Play.
