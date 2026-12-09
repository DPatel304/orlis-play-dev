# 0138: Paint Plane has three lives: a child popped three times is out for the round, and when everyone is out the round ends
Status: Accepted (owner, 2026-12-09: "Let's do three lives and then the game is over"; picked "Each kid 3 lives, out kids watch"); an exception, for Paint Plane only, to "nobody is out, no fail" (0013, 0070, rule 6 of the new-game skill) and amends 0132 (pop and come back, everything kept)

## Context
Since 0132 a pencil hit by an aimed crumb or flying into an eraser popped and came back 2 s later, without limit. The owner wants it to count: three lives, then the game is over. With several children, each has their own three.

## Decision
1. **Three lives each** (`spec.lives`, a new Scroll option that works with `knockOut`). Each pop takes one; while lives are left the pencil comes back as before (2 s, then 3 s blinking safe). Three small red hearts beside the pencil show what is left; a lost one is a faint outline.
2. **The third pop and that pencil is out for the round**: it does not come back or fire; the child keeps their score and watches.
3. **When every child playing is out, the round is over** (`inst.over`): the shell's own "Finished!" and results, exactly as at the end of time (0087, 0088, 0112). No game-over screen of its own, no words.
4. **Gentler, so three lives last** (the rig's lone child was popped about 24 times a round): the first 30 s of erasers just drift down and nothing fires back until 0:30; crumbs fire back half as often (every 6-9 s, one at a time, slower, less aimed); a falling crumb only boings, only an aimed one pops; flying into an eraser counts only on the pencil's thin body (`pod.hit` 0.022, `knockOut.touch` 0.2); 3 s safe after coming back.

## Consequences
- `app/test/paint-plane.test.mjs` checks three lives, out for good after the third, an out pencil firing nothing, the round ending when all are out, and the gentler settings; pacing passes.
- Rig (stand-in children, 4 seeds): a child alone lasts about 1:00-1:25 of the 3:00; two children: two of four rounds run the full 3:00; four children: every round runs the full 3:00, most children losing 0-1 lives. Real children on the TV are not checked yet; the lone child may still find it hard.
