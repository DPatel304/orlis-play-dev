# Telephone Dance

The whisper game, danced (the owner, 2026-12-29, after the social media trend). On Home since 2026-12-29 (0284), for the owner's playtest with friends. Base game: Dance Like Cubo (the cube kids, reading a body as angles);
this one is about remembering and passing on, not copying live, and it is a beach by day.

**Pitch.** Everyone faces away. Cubo shows the first child a silly four-second dance, once. They dance it from memory, the next child is called, turns round and sees only that, and so on down
the line. Then everybody looks: every version side by side.

## The Game Brief
- **Players:** 1-4. Always five turns, left to right and round again, so with four the first child finds out what became of their dance. Alone, a child whispers to themselves: they watch Cubo, then only their own last try.
- **A dance:** four moves of a second each, one of each kind (`MOVES` in `dance.js`), new every round. Only shapes the camera reads well.
- **Whose turn:** called aloud ("Pink's turn!", the board game's recorded voice), because they are facing away. The tap on the shoulder is theirs to do.
- **Nothing lost:** no loser and no winner. The family gets how much of what each child saw they remembered, averaged over the turns (it was how much of Cubo's dance is left at the end: with the rig's dancers that was 1% in 14 rounds of 15, grown-ups or children); the turn that changed it most wears a crown. A child who is out of view when it is their go passes the dance on as it was.
- **Theme:** Summer, side view. **Song:** Glow Beats' Sky High (120 bpm). No new art, song or voice.

| Time | What happens | Surprise |
|---|---|---|
| 0:00-1:00 | Five turns of 12 s: called and turning round (3 s), watching (4 s), ready (1 s, two beeps), dancing (4 s, a white line round their ring runs out) | Something strolls past while the dance is being learnt: butterfly, crab, ball, seagull, crab |
| 1:00-1:10 | The reveal: Cubo's dance (the star) and all five after it, danced together twice | The crown drops on the funniest change, 1:05 |
| 1:10-1:15 | That change close up: what they saw, and what they made of it | |
| 1:15-1:30 | The party: everyone dances the last version, live | Confetti at 1:15 and 1:27 |

`node tools/pacing-check.mjs telephone-dance` passes every rule.

## How a dance is kept
Twenty times a second, the directions of the arms (upper and lower), legs and lean, and how far the hips have gone to the side, up or down, in the child's own torso lengths (`read` in `dance.js`).
It stays in memory until the round ends; the camera's picture is never kept. A crouch is seen as low hips and drawn as bent knees.
Not caught: hands, faces, turning on the spot, and an arm pointed at the TV (it looks short).

Made-up body points with a made-up wobble, 60 dances each: a grown-up's arms come back within 3 degrees, a small child's within 8, and with a heavy wobble and a slow camera within 17. That checks the
sums, not the camera.

## Not checked yet
- Real people in front of a real camera, above all just after they have turned round.
- Whether the tracker keeps everybody's place while they face away (it is meant to: a player stays in whichever way they face).
- Whether four seconds is too much to remember for a small child, and whether three seconds is enough to tap and turn.
- Nothing stops a child from peeking.

## Where it is
`app/src/games/telephone-dance/`: `dance.js` (the numbers), `game.js` (the round), `art.js` (the picture). Tests: `app/test/telephone-dance.test.mjs`. Rig brain: `telephone-dance` in `app/tools/playtest/rig.mjs`.

Pictures: `a-turn.jpg`, `the-reveal.jpg`, `three-looks.jpg` (Summer, picked for now; Autumn; Outer World).
