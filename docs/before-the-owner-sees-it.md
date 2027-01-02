# Before the owner sees it

Every new or reworked game passes this page before the owner is shown a picture, a video or a build. Each line is something they really
sent back (their words and dates are in `docs/owner-taste.md`), so a "no" here is a round they don't have to spend.

**Who judges:** a fresh helper that did not build the game and is not told what the builder thinks of it. Give it the film, one
sentence on what the game is and how it is moved, a frame each of Pop Party and Keep It Up, photos of the real thing if there is one (a
putter, a racket), and this page; nothing else. A first-moment film skips lines 4 and 16.
**How:** film the intro, then one whole round, with 1 player and with the most it takes, at normal speed, with a miss or a fall in it. Film
it in one go (`WHOLE=1` with `app/tools/robot-rope-video.mjs`): stretches from different rounds joined together look like jumps and wrong scores. The helper looks at it as
sheets, one picture a second, then four a second wherever something enters, falls, is held or changes:
`ffmpeg -i film.mp4 -vf "fps=1,scale=480:-1,tile=5x5" sheet%02d.jpg` (add `-ss 20 -t 6` and `fps=4` for the closer look).
**Answers:** yes, no, or "can't tell", each with the second it was seen. A "no" is fixed and looked at again by another fresh helper.
"Can't tell" from the film goes in the report to the owner as not checked; it is never counted as a yes.

## First, without being told
The helper writes these down before reading the questions. If it gets one wrong, the game needs explaining, and that is a "no".
- What do I do with my body? What am I trying to do? What just went wrong when somebody was out or missed?

## Safe and fair
1. **Safe side by side.** Nothing makes people in one room run, lunge or swing into each other. Judge the move asked for. If it might: turns, or more room between them.
2. **It is clear why.** A miss or being out has one cause, and you see it happen. Nothing else can put you out. (Puffy Bump)
3. **The skill is left to the player.** No line or dots show where to aim or how hard. (Cubo Putt)
4. **It works alone.** One player can start, play and finish, and a wait for a turn is short or has something to watch.

## Seen clearly
5. **The camera shows the whole place you play in,** and what is coming, from far enough back. What you can fall into is in view. (Puffy Bump, Big Swing, Racket Rally)
6. **Nothing on the screen needs explaining.** Every bar, number, line, ring and sign has a clear use in this game, or is gone. The row of player
   faces at the top left is in every game and doesn't count. (Puffy Bump's bar)
7. **Nothing big that isn't part of the play,** nothing floating, half sunk, piled up or in an even row. Crowds small and quiet. (Cubo Putt's volcano, Cubo Boxing)
8. **Beside Pop Party and Keep It Up it does not look rough:** big things to hit, a full and calm place, bright tops. Put a frame next to theirs.

## Cubo and things
9. **Cubo stays Cubo:** one size all through, whole, and where the play left him. He never pops in, or out of the sky. (Puffy Bump, Cubo Putt)
10. **Things are held and worn as in real life,** from every side they are seen: grip, stance, gloves the right way round. Check against a photo. (Cubo Putt, Cubo Boxing, Big Swing)
11. **It plays like the real thing** where there is one: real distances, a ball with real pace, bounces at true angles. (Racket Rally, Cubo Putt)

## Movement
12. **Smooth and not rushed.** What comes on, goes off or changes does so over a moment you can follow; nobody jumps from place to place. (Puffy Bump's penguins)
13. **Not slow where it should be quick.** The thing you hit has pace, and nothing drags for more than three seconds. (Racket Rally)
14. **The main move gets the biggest answer:** you would do it again with no score.

## Start and finish
15. **The intro shows how the game is played,** as a tiny round with no words, and brings on the characters, the players' own Cubos among them. (Puffy Bump, Cubo Boxing)
16. **It gets harder as it goes,** and is not over by half way.

## Keep it true
When the owner sends something back that this page would have let through, add it here as a question (or sharpen one) in the same pull
request as the line in `docs/owner-taste.md`. Merge two lines rather than letting the page grow past one screen or so: 16 questions is plenty.

**Tried once (2027-01-02):** a fresh helper, given this page without the game names, judged the first Cubo Putt film. It found all three things
the owner had sent back (the aim dots, how the putter is held, Cubo popping out of the sky).
