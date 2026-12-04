# 0101: Game controllers drive the menus like the remote: D-pad and stick move, A is OK, B is Back (by the button's label), Start pauses, Select opens the profile, L and R jump rows
Status: Accepted (owner, 2026-12-04: he will use an 8BitDo Micro as the remote); amends 0049 (Home is remote, keyboard and mouse only: a game controller is now one more remote)
Date: 2026-12-04

## Context
Orlis's menus answer to the keyboard and a plain TV remote that acts as one (`ui/remote.js`, and the screens' own key handlers). Nothing listened to game controllers. The owner wants a small controller, the 8BitDo Micro
(D-pad, A B X Y, L R, L2 R2, Start, Select, Home), to be the remote on the couch. 0049 says Home is "remote, keyboard and mouse only"; a controller is a remote, so this adds to that list and takes nothing from it.

## Decision
1. **The browser's Gamepad API, nothing to install, no setup.** `ui/gamepad.js` polls `navigator.getGamepads()` on animation frames (works in the Windows app's WebView2) and presses the same keys the remote already understands, at the page, so every screen that works with
   the keyboard works with a controller and no screen has a controller mode of its own. Focus shows as it does for the remote (`body.remote`) and goes back to the mouse look when the mouse moves, as today.
2. **The mapping.** D-pad and left stick (dead zone 0.5, the stronger way wins) = the arrow keys, with key repeat when held: 400 ms to the first repeat, then every 120 ms. **A = OK** (Enter). **B = Back** (Escape). **Start** = pause a game (and carry on from the
   pause card), the remote's Back in a game only; on menus Start does nothing. **Select** = the profile sheet (Cubo's face) on Home and All games. **L / R** = a whole row up / down on Home (the first tile of that row) and a section up / down on All games
   (its first tile, or its mood button); on other screens nothing (they reach the screens as PageUp / PageDown, which the keyboard also has).
3. **A and B by the button's label, not its place.** The standard mapping numbers buttons by place (0 = bottom, 1 = right). Xbox-style pads label the bottom one A; Nintendo-layout pads label the **right** one A and the bottom one B. So a Nintendo-layout pad's
   OK is button 1 and Back is button 0; every other pad's OK is 0 and Back is 1. The layout is told from the controller's id: **Nintendo layout** when the id has vendor `057e` (Nintendo: Switch Pro, Joy-Con) or `2dc8` (8BitDo), or says Nintendo, Switch, Joy-Con,
   Pro Controller or 8BitDo, unless it says XInput or Xbox; **standard layout** for everything else, including an id we do not know (when unsure: button 0 = OK, 1 = Back). A pad whose `mapping` is not "standard" (a raw DirectInput pad) has no agreed numbers:
   a Nintendo-style one is read with the numbers an 8BitDo gives in D-input mode (A 1, B 0, Select 10, Start 11, L 6, R 7, the D-pad as a hat on axis 9), any other with the standard numbers. **There is no "swap A and B" setting** (owner): detection has to be right.
4. **The camera plays the games.** While a round is on screen (no pause card, no "Still there?" card) only Start and B do anything; the D-pad, stick, A, Select, L and R are silent. On the pause card and everywhere else in a game's frame (How to play, results) the menus work as for the remote.
5. **Hot-plug and quiet.** A controller connected or removed mid-session just works (it appears in, or leaves, the next poll); no toast. A controller that has just been connected is ignored until its buttons are let go, so the press that woke it is not an OK.
6. **What is not verified without the hardware** (the owner should try): what the 8BitDo Micro reports in each mode. Expected: in its Switch mode it is a Switch Pro (`057e`), standard mapping, Nintendo layout; in its X-input mode Windows shows an Xbox 360 pad with no
   vendor, so it is read as an Xbox layout, and whether its button labelled A sends the XInput "A" or follows its place depends on the Micro's firmware; in D-input mode it is a raw pad (the best-guess numbers above). If A and B come out swapped in one mode, that mode's id
   is the thing to send us (open the app, and `navigator.getGamepads()[0].id` and `.mapping` in the developer tools tell it).

## Consequences
- A controller reaches everything the keyboard does today: Home and All games, the profile sheet and Settings, Discover and Store, Create, sign-in (as far as the keyboard works there), the launch, How to play and Ready-Set-GO (Back as the remote's), the results stage, the pause card.
- Keyboard PageUp / PageDown also jump rows and sections now.
- The camera still never runs on Home; a controller does not change that.

## Replaces
Nothing. Amends 0049's "remote, keyboard and mouse only" to "remote, keyboard, game controller and mouse".
