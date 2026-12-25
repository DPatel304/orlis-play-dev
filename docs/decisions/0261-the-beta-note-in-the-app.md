# 0261: The beta note is a screen in the app
Status: Accepted (owner, 2026-12-24: "Yes" to the five beta fixes); the exact words wait for the owner's yes
Date: 2026-12-25

## Context
The note approved on 2026-11-21 (0017) was never shown to anyone, and two lines of it were untrue: names and avatars are on the owner's server (0044), not on the
family's PC, and there is no "Send feedback" button.

## Decision
- A new family sees the note once, on one screen, after typing its email and before "Make an account". **I'm in** goes on.
- It says what is true: what our server keeps, what stays on the PC, that plays are counted and problems are sent (0260), and that we delete it all when asked (0252).
  The words are `BETA_NOTE` in `app/src/ui/account.js`; `docs/beta-terms.md` holds the same ones, and a test keeps them the same.
- Feedback is a reply to the invite email. The email also says what a family needs and how to get past the Windows warning (0068).

## Consequences
- 1 March 2027, the start of the beta, is a Monday; 0154 calls it a Sunday.
