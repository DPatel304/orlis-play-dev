# The monthly cleanup

Once a month Claude keeps the app small and tidy (the owner, 2026-12-30: "clean code, less lines of code when possible, lightweight, low storage"). It changes nothing anyone sees or hears.

1. **List:** in `app/`, `node tools/cleanup.mjs` (unused imports, exports, files and styles; repeated blocks; who is near its size limit) and `node tools/asset-use.mjs` (files nobody uses, at the end).
2. **Delete** what nothing uses, and what only it used, until the list stops changing. A line is worth a look, not proof: a name put together from pieces (`'mr' + n`) is missed.
   Keep: names on the kit's list (`app/kit/names.json`, 0312), what only the tests call to check something real, and drawings waiting in a LABS game that is still being made.
3. **Share** a block that is in two places, when the shared version is shorter and just as clear. Two games' rules that only look alike stay apart (0151).
4. **Shrink** the one nearest its limit in `app/budget.json`. Lower a limit that has room to spare; never raise one here.
5. **Check:** the tests, and the Games and Home pictures: every screen and game looks the same as before.
6. **Send** one pull request (`Shared on purpose: the monthly cleanup, only unused code`), and tell the owner in two lines what got smaller. Nothing worth doing: say so, no pull request.
