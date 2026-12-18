/* The Orlis games showcase: a front page (featured games, a row per mood), All games (filters and search) and a store page per game.
   One page, routed by the address's #: # (front page), #all or #all-<mood>, #<game id>. Plain script, no build: open index.html, or serve the folder. */
(() => {
  /* (the world a game's page names: the Home theme, except where the game's own world is a different one) */
  const WORLD_FIX = { 'ptero-flight': 'dino', 'glow-beats': 'neon' };
  const GAMES = (window.CATALOGUE || []).map(g => ({ ...g, theme: WORLD_FIX[g.id] || g.theme, copy: (window.COPY || {})[g.id] || null }))
    .map(g => ({ ...g, blurb: g.blurb || (g.copy ? g.copy.about.split(/(?<=[.!?])\s/)[0] : '') }));
  const byId = Object.fromEntries(GAMES.map(g => [g.id, g]));
  const view = document.getElementById('view');

  const MOOD = { move: 'Get moving', team: 'Play as a team', versus: 'Head to head', calm: 'Wind down' };
  const MOOD_LINE = { move: 'Jump, reach and run on the spot', team: 'Everyone on the same side', versus: 'Who gets the most?', calm: 'Gentle games to finish the day' };
  const MOVE = { reach: 'Reach', lean: 'Lean', jump: 'Jump', duck: 'Duck', clap: 'Clap', hug: 'Hug', run: 'Run', dance: 'Dance', freeze: 'Freeze', squat: 'Squat',
    flap: 'Flap', lift: 'Lift', wave: 'Wave', march: 'March', side: 'Side step', scrub: 'Scrub', sweep: 'Sweep', paddle: 'Paddle', pose: 'Pose', swing: 'Swing', crank: 'Crank', climb: 'Climb', balance: 'Balance' };
  const WORLD = { spring: 'Spring meadow', summer: 'Summer beach', autumn: 'Autumn woods', winter: 'Winter snow', outer: 'Strange planet', playroom: 'Playroom',
    candy: 'Candy town', neon: 'Neon night', sketchbook: 'Sketchbook', dino: 'Dino valley' };
  const FEATURED = ['pop-party', 'ptero-flight', 'white-water', 'tumble-town', 'big-swing', 'apple-catch', 'glow-beats', 'pips-way-home'].filter(id => byId[id]);

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const media = (g, f) => `media/${encodeURIComponent(g.id)}/${f}`;
  /* (shots that don't show the game well with two standing test players: Sky Painter's sky before anyone paints, Last Known Position's opening fade) */
  const HIDE_SHOTS = { 'sky-painter': [1, 2, 3], 'last-known-position': [1] };
  const shotsOf = (g) => Array.from({ length: g.shots || 0 }, (_, i) => i + 1).filter(k => !(HIDE_SHOTS[g.id] || []).includes(k)).map(k => media(g, `shot-${k}.jpg`));
  const picsOf = (g) => [media(g, 'cover.jpg'), ...shotsOf(g)];
  const moodTags = (g) => (g.moods || []).map(m => `<span class="tag ${esc(m)}">${esc(MOOD[m] || m)}</span>`).join('');
  const word = (k, map) => map[k] || (k ? k[0].toUpperCase() + k.slice(1).replace(/-/g, ' ') : '');
  const roundLine = (g) => g.endless || !g.secs ? 'No clock: play at your own pace' : g.secs >= 60 ? `About ${Math.round(g.secs / 60 * 2) / 2} minutes a round` : `${g.secs} seconds a round`;

  /* a card; hovering it plays its screenshots, like a store's capsule */
  const card = (g) => `<a class="card" href="#${esc(g.id)}" data-id="${esc(g.id)}">
      <div class="pic"><img src="${media(g, 'cover.jpg')}" alt="${esc(g.name)}" loading="lazy">${shotsOf(g).map(s => `<img class="shot" src="${s}" alt="" loading="lazy">`).join('')}</div>
      <div class="meta"><div class="name">${esc(g.name)}</div><p class="line">${esc(g.blurb)}</p><div class="tags">${moodTags(g)}</div></div></a>`;
  function hoverCards(root){
    root.querySelectorAll('.card').forEach(el => {
      const shots = [...el.querySelectorAll('img.shot')]; let t = null, k = -1;
      if (!shots.length) return;
      const step = () => { shots.forEach(s => s.classList.remove('on')); k = (k + 1) % shots.length; shots[k].classList.add('on'); };
      el.addEventListener('mouseenter', () => { step(); t = setInterval(step, 1100); });
      el.addEventListener('mouseleave', () => { clearInterval(t); k = -1; shots.forEach(s => s.classList.remove('on')); });
    });
  }

  /* ---------- the front page ---------- */
  function home(){
    const rows = Object.keys(MOOD).map(m => {
      const list = GAMES.filter(g => (g.moods || []).includes(m));
      return list.length ? `<section class="row"><div class="row-head"><h3>${esc(MOOD[m])}<small>${esc(MOOD_LINE[m])}</small></h3><a href="#all-${m}">See all ${list.length} &rsaquo;</a></div>
        <div class="strip">${list.map(card).join('')}</div></section>` : '';
    }).join('');
    view.innerHTML = `<div class="wrap fade">
      <section class="intro"><h1>Get up and <em>play</em> together</h1>
        <p>${GAMES.length} games for the whole family, played with your body in front of the TV. Reach, jump, lean and dance: the camera sees you, no controllers needed.</p></section>
      <section class="featured"><div class="label">Featured</div><div class="feat-host" style="position:relative"></div><div class="dots"></div></section>
      ${rows}
      <div class="backlink"><a class="btn" href="#all">Browse all ${GAMES.length} games</a></div>
    </div>`;
    carousel(view.querySelector('.feat-host'), view.querySelector('.dots'));
    hoverCards(view);
  }

  let timer = null;
  function carousel(host, dots){
    let i = 0;
    const show = (n) => {
      i = (n + FEATURED.length) % FEATURED.length;
      const g = byId[FEATURED[i]], shots = shotsOf(g);
      host.innerHTML = `<button class="arrow prev" aria-label="Previous">&lsaquo;</button><button class="arrow next" aria-label="Next">&rsaquo;</button>
        <div class="feat"><a class="big" href="#${esc(g.id)}"><img src="${media(g, 'cover.jpg')}" alt="${esc(g.name)}"></a>
        <div class="side"><h2>${esc(g.name)}</h2><p>${esc(g.blurb)}</p>
          <div class="thumbs">${shots.slice(0, 4).map(s => `<img src="${s}" alt="">`).join('')}</div>
          <div class="tags">${moodTags(g)}<span class="tag">1 to 4 players</span></div>
          <div class="go"><a class="btn" href="#${esc(g.id)}">See the game</a></div></div></div>`;
      const big = host.querySelector('.big img');
      host.querySelectorAll('.thumbs img').forEach(t => t.addEventListener('mouseenter', () => { big.src = t.src; }));
      host.querySelector('.thumbs')?.addEventListener('mouseleave', () => { big.src = media(g, 'cover.jpg'); });
      host.querySelector('.prev').onclick = () => { show(i - 1); restart(); };
      host.querySelector('.next').onclick = () => { show(i + 1); restart(); };
      dots.innerHTML = FEATURED.map((_, k) => `<button class="${k === i ? 'on' : ''}" aria-label="Featured ${k + 1}"></button>`).join('');
      dots.querySelectorAll('button').forEach((b, k) => b.onclick = () => { show(k); restart(); });
    };
    const restart = () => { clearInterval(timer); timer = setInterval(() => { if (!document.hidden && !host.matches(':hover')) show(i + 1); }, 6000); };
    show(0); restart();
  }

  /* ---------- All games ---------- */
  function all(mood){
    const state = { mood: MOOD[mood] ? mood : '', move: '', world: '', q: '' };
    const moves = [...new Set(GAMES.flatMap(g => g.moves || []))].sort();
    const worlds = [...new Set(GAMES.map(g => g.theme).filter(Boolean))].sort();
    const chips = (key, list, label) => `<div class="fgroup" data-key="${key}"><span>${label}</span><button class="chip" data-v="">All</button>${list.map(([v, t]) => `<button class="chip" data-v="${esc(v)}">${esc(t)}</button>`).join('')}</div>`;
    view.innerHTML = `<div class="wrap catalogue fade">
      <div class="label">Explore the catalogue</div>
      <div class="filters">
        ${chips('mood', Object.entries(MOOD), 'Play style')}
        ${chips('move', moves.map(m => [m, word(m, MOVE)]), 'Moves')}
        ${chips('world', worlds.map(w => [w, word(w, WORLD)]), 'World')}
        <label class="search"><input type="search" placeholder="Search games" value="${esc(state.q)}" aria-label="Search games"></label>
      </div>
      <p class="count"></p><div class="grid"></div></div>`;
    const grid = view.querySelector('.grid'), count = view.querySelector('.count');
    const draw = () => {
      view.querySelectorAll('.fgroup').forEach(gr => gr.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c.dataset.v === state[gr.dataset.key])));
      const q = state.q.trim().toLowerCase();
      const list = GAMES.filter(g => (!state.mood || (g.moods || []).includes(state.mood)) && (!state.move || (g.moves || []).includes(state.move))
        && (!state.world || g.theme === state.world) && (!q || (g.name + ' ' + g.blurb + ' ' + (g.copy ? g.copy.about : '')).toLowerCase().includes(q)));
      count.textContent = `${list.length} of ${GAMES.length} games`;
      grid.innerHTML = list.length ? list.map(card).join('') : `<div class="empty">No games match. Try fewer filters.</div>`;
      hoverCards(grid);
    };
    view.querySelectorAll('.fgroup').forEach(gr => gr.addEventListener('click', (e) => { const c = e.target.closest('.chip'); if (!c) return; state[gr.dataset.key] = c.dataset.v; draw(); }));
    view.querySelector('.search input').addEventListener('input', (e) => { state.q = e.target.value; draw(); });
    draw();
  }

  /* ---------- a game's page ---------- */
  function game(id){
    const g = byId[id]; if (!g) return all('');
    const pics = picsOf(g), shots = shotsOf(g), c = g.copy;
    const like = GAMES.filter(o => o.id !== g.id).map(o => [o, (o.moods || []).filter(m => (g.moods || []).includes(m)).length + (o.theme && o.theme === g.theme ? 1 : 0)])
      .sort((a, b) => b[1] - a[1]).slice(0, 4).map(([o]) => o);
    const feats = c ? c.feats.map(([t, d], k) => `<div class="feature"><div class="fpic"><img src="${shots.length ? shots[k % shots.length] : media(g, 'art.jpg')}" alt="" loading="lazy"></div>
        <div><div class="num">0${k + 1}</div><h3>${esc(t)}</h3><p>${esc(d)}</p></div></div>`).join('') : '';
    view.innerHTML = `<div class="fade">
      <section class="hero"><div class="bg" style="background-image:url('${media(g, 'art.jpg')}')"></div><div class="wrap">
        <div class="crumbs"><a href="#all">All games</a> &rsaquo; ${esc(g.name)}</div>
        <h1>${esc(g.name)}</h1>
        <div class="store">
          <div class="viewer"><div class="main"><img src="${pics[0]}" alt="${esc(g.name)}"></div>
            <div class="rail">${pics.map((p, k) => `<img src="${p}" alt="" class="${k ? '' : 'on'}">`).join('')}</div></div>
          <aside class="capsule"><img src="${media(g, 'art.jpg')}" alt="">
            <div class="body"><p class="blurb">${esc(g.blurb)}</p>
              <dl class="facts">
                <dt>Players</dt><dd>1 to 4, side by side</dd>
                <dt>Play style</dt><dd><div class="tags">${moodTags(g)}</div></dd>
                ${(g.moves || []).length ? `<dt>Moves</dt><dd><div class="tags">${g.moves.map(m => `<span class="tag">${esc(word(m, MOVE))}</span>`).join('')}</div></dd>` : ''}
                ${g.theme ? `<dt>World</dt><dd>${esc(word(g.theme, WORLD))}</dd>` : ''}
                <dt>Round</dt><dd>${esc(roundLine(g))}</dd>
                <dt>Needs</dt><dd>A TV and a camera. No controllers.</dd>
              </dl></div></aside>
        </div></div></section>
      ${c ? `<section class="wrap pitch"><h2>${esc(c.head)}</h2><p>${esc(c.about)}</p>
        <div class="points"><span class="tag">1 to 4 players</span>${moodTags(g)}</div></section>
      <section class="wrap features">${feats}</section>` : ''}
      <section class="wrap more"><div class="row-head"><h3>More like this</h3><a href="#all">All games &rsaquo;</a></div>
        <div class="grid">${like.map(card).join('')}</div></section></div>`;
    const main = view.querySelector('.viewer .main img'), rail = [...view.querySelectorAll('.viewer .rail img')];
    rail.forEach(t => t.addEventListener('click', () => { main.src = t.src; rail.forEach(r => r.classList.toggle('on', r === t)); }));
    hoverCards(view);
  }

  /* the address: #all (or #all-<mood>) for All games, #<game id> for a game, anything else the front page (plain #names, so a link to a game can be sent) */
  function route(){
    clearInterval(timer);
    const h = decodeURIComponent(location.hash.slice(1));
    const on = (n) => document.querySelectorAll('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === n));
    if (byId[h]){ on(''); game(h); document.title = `${byId[h].name}: Orlis Play`; }
    else if (h === 'all' || h.startsWith('all-')){ on('all'); all(h.slice(4)); document.title = 'All games: Orlis Play'; }
    else { on('home'); home(); document.title = 'Orlis Play: the games'; }
  }
  addEventListener('hashchange', () => { window.scrollTo(0, 0); route(); });
  route();
})();
