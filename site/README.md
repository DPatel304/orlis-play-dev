# Orlis games showcase

A store-front site for every Orlis game: a front page (featured carousel, a row per mood), All games (filters by play style, moves and
world, and search) and a page per game (screenshot viewer, details, headline, three highlights, more like this). Layout ideas from console
store fronts; the look, words and pictures are Orlis's own.

- `index.html`, `style.css`, `app.js`: the site. Plain files, no build. Routes: `#` front page, `#all` / `#all-<mood>`, `#<game id>`.
- `copy.js`: the hand-written words for each game (headline, story, three highlights). A game with no entry still shows with its blurb.
- `media/` (not in git): made by `cd app && node tools/showcase-shots.mjs --out ../site/media`. For each game in the catalogue: the
  Home cover and its art, and three moments of real play (two scripted players, 3, 12 and 30 s after GO), plus `catalogue.js`. About 7 minutes.

Preview: `python3 -m http.server --directory site`, then open http://localhost:8000.
