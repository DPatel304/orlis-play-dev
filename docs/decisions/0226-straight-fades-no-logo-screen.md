# 0226: Straight fades between every screen, with no logo screen
Status: Accepted (owner, 2026-12-23)
Date: 2026-12-23
## Context
The owner: "how can we change loading screens and ending screens so that it all flows more seemlessly". Filmed, the plain Orlis logo screen (0117) came up three times in one visit:
after picking a game, on Play again and on the way Home. He was shown three directions as clips (project files `orlis/flow-ideas/`): A straight fades, B the children carried
through every screen, C the intro's doors. He picked A.
## Decision
1. **Into a game:** the screen fades (0.3 s) to How to play's own ground, the soft Orlis wash with the game's name and how many play already on it. That is the loading screen, for as
   long as the camera needs; there is no least time any more. Then Cubo comes in at once and the wash fades into the game's blurred world.
2. **Play again:** the end screen stays until the new round is there, then fades straight into its blurred world and Ready... Set... GO!.
3. **Home and Back to Create:** the screen as it was fades straight into the next.
4. The wash has no logo. The logo is for the power-on intro.
5. **The end screen does not zoom in:** the game's world stays exactly where it was and only blurs, as it does at the start.
## Consequences
- `launch.begin({ g })` draws the name; `launch.cover` and `launch.reveal` replace `launch.leave`; the holds (`FADE.hold`, `holdAgain`, `holdOut`, `launch.held`) are gone.
- How to play's moments are 0.3 s earlier, since the name no longer has to arrive: a child reads it for as long as before.
- A game that is not ready to show before GO (`startOnBackdrop`) keeps the wash until GO, on Play again too.
## Replaces
Amends 0117 (the backdrop between every screen, the logo on it, its least holds) and 0200 (the name only on How to play). The fades' lengths (0113, 0118) stand.
