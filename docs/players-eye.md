# A player's eye: finding what looks weird before he does

`docs/before-the-owner-sees-it.md` asks if a game is right. This page is how to *look*: most of what the owner sends back shows for under a
second, or only between two pictures. Every line below is a kind of thing he really sent back (his words: `docs/owner-taste.md`).

## How
1. `cd app && node tools/eye.mjs <id> <folder>` and again with `--who 1a` (one grown-up, lost by the camera for six seconds). Each plays one
   whole round and leaves a film, sheets (one picture a second), and a row of close-ups for each thing that jumped, popped or changed size.
2. **Look at every sheet**, then every close row. A row is a question: a popped balloon should go, a Cubo should not.
3. **A fresh helper** that did not build the game gets the folder, one sentence on the game, the list below and a Pop Party sheet; nothing
   about what the builder thinks. It names at least five things, each with its second, what it sees, and how sure it is. It cuts closer itself where
   something is small or quick: `ffmpeg -ss 12 -t 2 -i film.mp4 -vf "fps=4,crop=..." ...`
4. **Then the same helper goes round the things, one by one.** It writes a list of every character, every thing held or worn, every animal and tool, every
   line, number and sign; asks for big stills where each is best seen (`--look 3.5,12,40`), crops it to fill the picture, and answers in words, before judging:
   *which way does it face, which side is its front, where do the hands hold it, where is the wrist or the heel, what is it for?* Then: is that how it is in
   real life, and would the game be worse without it? (The first try at this page missed gloves worn backwards and aim dots, because nobody asked.)
5. Check each find in the picture or the code before changing anything. Fix it, run step 1 again and look at the same seconds.

## What to look for
1. **Size.** A thing is one size all game, and right beside its neighbors. (Cubo in Puffy Bump)
2. **Popping.** Nothing appears or vanishes whole: it walks, falls, grows or fades. Look at the first and last second of each turn. (Cubo Putt's Cubo from the sky)
3. **Standing.** Feet and trunks touch the ground with a shadow right under them: not floating, not half sunk, not on a slope's edge. (leaf piles, the basket, Goalie Rush's bushes)
4. **Overlap.** No two things in one spot, no one drawn through another, and the near one is in front. (lily pads, trees, a house over the board)
5. **Facing.** No face on the back of a head; who walks away is seen from behind; gloves, tools and animals are the right way round. (Cubo Boxing's gloves)
6. **Holding.** Hands are on the thing, where people really hold it. (the bat, the putter)
7. **Moving.** Feet don't slide, arms don't kink or twitch, nobody jumps from place to place, and a thing that hits has hit. (Robot Rope's arms, bumping karts)
8. **Repeats.** Nothing in an even row, and no two alike side by side. (the hedge row, mushrooms)
9. **Belonging.** Same light, same season, same style, clean joins. (a sunny cave at night, fence steps)
10. **No use.** Each line, ring, bar, sign, bubble and far-off thing has a job here. (the gold line, the volcano)
11. **The view.** Everything you play with is in it and nothing blocks it; not cut by the edge, not too small to see from the sofa.
12. **Words and numbers.** Nothing clipped, covered, or over what you look at.
13. **Empty or stuck.** No dead corner, no wait over three seconds, and it still makes sense while the camera has lost somebody.

**Tried on three old builds whose faults we knew (2027-01-02):** Puffy Bump (Cubo changing size, penguins coming and going at once), Cubo Putt's
first putt (Cubo from the sky, the putter, the aim dots) and Cubo Boxing (gloves on backwards). Step 3 alone found three of the six; with step 4
a new helper found the gloves and the dots too. Nobody saw that Cubo *held* the putter wrongly: for a sport or a tool, give the helper a photo of the real thing.
