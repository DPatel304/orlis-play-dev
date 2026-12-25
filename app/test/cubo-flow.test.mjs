/* Cubo's Create as a state machine (decisions 0060, 0242): the game is already playing with four cards round Cubo; a card opens its fan of choices, a pick
   changes the game at once, Play leads to three names, a name plays. Back, the remote's arrows, slots full, a game being changed. */
import test from 'node:test';
import assert from 'node:assert/strict';
const F = await import('../src/create/cubo-flow.js');
const { isGoodName, build, gameJob, choices, defaultPicks, MAX_THINGS } = await import('../src/create/recipe.js');
const { FULL_LINE } = await import('../src/create/slots.js');

const go = (s, ...evs) => { const fx = []; for (const e of evs){ const r = F.reduce(s, typeof e === 'string' ? { t: e } : e); s = r.state; fx.push(...r.fx); } return { s, fx }; };
const says = (fx) => fx.filter(f => f.say).map(f => f.say);
const key = (k) => ({ t: 'key', key: k }), open = (id) => ({ t: 'open', id }), thing = (id) => ({ t: 'thing', id }), nudge = (key, by) => ({ t: 'nudge', key, by });
const make = () => go(F.newFlow(), 'ok').s;
const ids = (s) => s.picks.things.map(t => t.id), items = (s) => F.itemsOf(s).map(i => i.id), lit = (s) => F.focusOf(s).id;
const mixed = () => go(make(), { t: 'mix', id: 'keepup' }).s;
const { openAt, TOP } = await import('../src/create/levels.js');
const GAME = { id: 'c9', name: 'Super Bee Party', picks: { things: [{ id: 'bee', job: 'collect' }, { id: 'frog', job: 'collect' }], where: 'beach', speed: 5, many: 4 } };

test('one touch from the start to a whole game: nothing has to be answered, Play and a name play it', () => {
  assert.deepEqual(F.STEPS, ['start', 'make', 'name', 'play']);
  let s = F.newFlow(); assert.equal(s.step, 'start'); assert.equal(s.say, F.LINES.start);
  let r = go(s, 'ok'); assert.equal(r.s.step, 'make'); assert.deepEqual(says(r.fx), [F.LINES.make]);
  assert.deepEqual(items(r.s), ['place', 'things', 'game', 'speed', 'play']);
  assert.ok(build(r.s.picks), 'what it opens on is a game already');
  r = go(r.s, 'go'); assert.equal(r.s.step, 'name'); assert.deepEqual(says(r.fx), [F.LINES.name]);
  assert.equal(new Set(r.s.names).size, 3); assert.ok(r.s.names.every(isGoodName));
  assert.equal(go(r.s, { t: 'title', ix: 3 }).s.step, 'name', 'there is no fourth');
  const name = r.s.names[2]; r = go(r.s, { t: 'title', ix: 2 });
  assert.equal(r.s.step, 'play'); assert.deepEqual(says(r.fx), [F.LINES.play]);
  const { play } = r.fx.find(f => f.play); assert.equal(play.name, name); assert.equal(play.picks.name, name); assert.equal(play.id, null);
  assert.equal(go(r.s, 'saved-failed').s.step, 'name', 'a play that did not save goes back to the names');
});

test('a place or a kind of game changes the game and closes its fan; the card it came from is lit', () => {
  let r = go(make(), open('place')); assert.deepEqual(items(r.s), choices.where.map(w => w.id)); assert.equal(lit(r.s), r.s.picks.where, 'the one it has is lit');
  r = go(r.s, { t: 'place', id: 'beach' }); assert.equal(r.s.picks.where, 'beach'); assert.equal(r.s.open, null); assert.equal(lit(r.s), 'place'); assert.ok(r.fx.some(f => f.cheer));
  r = go(r.s, open('game')); assert.deepEqual(items(r.s), ['collect', 'keepup', 'stack', 'mix', 'rules', 'extras']);
  assert.equal(go(r.s, { t: 'job', id: 'dodge' }).s.open, 'game', 'Dodge can not be picked (0241)');
  r = go(r.s, { t: 'job', id: 'stack' }); assert.equal(gameJob(r.s.picks), 'stack'); assert.equal(r.s.open, null); assert.equal(lit(r.s), 'game');
  assert.equal(F.titleFor(go(r.s, open('things')).s), 'What do we stack?', 'the question follows the kind of game');
});

test('the first game (0243): Cubo asks for one of two places, then one of three things, then only Play is left', () => {
  let r = go(F.newFlow({ first: true }), 'ok'); assert.equal(r.s.open, 'place'); assert.deepEqual(items(r.s), F.GUIDE.place); assert.deepEqual(says(r.fx), [F.LINES.place]);
  r = go(r.s, { t: 'place', id: 'beach' }); assert.equal(r.s.picks.where, 'beach'); assert.deepEqual(items(r.s), F.GUIDE.things); assert.deepEqual(says(r.fx), ['What falls down?']);
  r = go(r.s, thing('star')); assert.deepEqual(ids(r.s), ['star']); assert.deepEqual(items(r.s), ['play']); assert.deepEqual(says(r.fx), [F.LINES.first]);
  let b = go(r.s, 'back').s; assert.equal(b.open, 'things'); assert.deepEqual(ids(go(b, thing('beachball')).s), ['beachball'], 'another one instead, not a second');
  b = go(b, 'back').s; assert.equal(b.open, 'place'); assert.equal(go(b, 'back').s.step, 'start');
  r = go(r.s, 'ok'); assert.equal(r.s.step, 'name'); assert.equal(r.s.names.length, 3); assert.deepEqual(items(go(r.s, 'back').s), ['play']);
  const play = go(r.s, 'ok').fx.find(f => f.play).play; assert.equal(play.picks.where, 'beach'); assert.ok(build(play.picks));
  assert.equal(F.newFlow({ first: true, creation: GAME }).first, false, 'changing a game is never the guided one');
});

test('things: a group opens inside, the first pick takes the place of the one the game came with, five at most, one at least', () => {
  let s = go(make(), open('things')).s;
  assert.deepEqual(items(s), [...choices.what.map(g => g.id), 'done']);
  s = go(s, { t: 'group', id: 'animals' }, thing('bee')).s; assert.deepEqual(ids(s), ['bee'], 'the first pick replaces the apple'); assert.equal(s.group, 'animals', 'and the fan stays open for more');
  s = go(s, thing('frog')).s; assert.deepEqual(ids(s), ['bee', 'frog']);
  s = go(s, thing('bee')).s; assert.deepEqual(ids(s), ['frog'], 'held again, it is out');
  const last = go(s, thing('frog')); assert.deepEqual(ids(last.s), ['frog'], 'a game needs one thing'); assert.ok(last.fx.some(f => f.msg));
  s = go(s, ...['apple', 'pear', 'banana', 'orange', 'cherry'].map(thing)).s;
  assert.equal(ids(s).length, MAX_THINGS); assert.ok(!ids(s).includes('frog') && ids(s).includes('cherry'), 'with five in, the oldest makes room');
  assert.ok(s.picks.things.every(t => t.job === 'collect'), 'every thing has the game’s one job');
  assert.equal(go(s, thing('nothing')).s, s, 'not an Orlis piece: nothing');
  /* More turns the pages, round to the first; every thing is on one of them */
  const seen = new Set(), pages = Math.ceil(choices.what[1].pieces.length / F.PAGE); let p = go(s, { t: 'group', id: 'animals' }).s;
  for (let i = 0; i < pages; i++){ items(p).forEach(x => seen.add(x)); p = go(p, 'more').s; assert.equal(lit(p), 'more'); }
  assert.equal(p.page, 0); for (const x of choices.what[1].pieces) assert.ok(seen.has(x.id), x.id);
  s = go(p, 'done').s; assert.equal(s.open, null); assert.equal(lit(s), 'things');
});

test('speed: faster, slower, more, fewer, a step at a time and never past the ends', () => {
  let s = go(make(), open('speed')).s; const was = s.picks.speed;
  let r = go(s, nudge('speed', 1)); assert.equal(r.s.picks.speed, was + 1); assert.equal(r.s.open, 'speed', 'the fan stays open'); assert.ok(r.fx.some(f => f.cheer));
  r = go(r.s, ...Array(12).fill(nudge('speed', 1))); assert.equal(r.s.picks.speed, choices.rules.speed.steps - 1);
  r = go(r.s, nudge('speed', 1)); assert.deepEqual(r.fx, [], 'at the end nothing happens');
  r = go(r.s, ...Array(12).fill(nudge('many', -1))); assert.equal(r.s.picks.many, 0);
  assert.equal(F.hintFor(r.s), `${choices.rules.speed.labels.at(-1)}, ${choices.rules.many.labels[0]}`, 'the hint says where they are');
  assert.equal(go(r.s, nudge('minutes', 1)).s, r.s, 'nothing else');
});

test('extras, inside Game: a bomb in and out, bigger and smaller, who wins; the fan stays open, and Back is one step', () => {
  let r = go(make(), open('extras')); assert.deepEqual(items(r.s), ['bomb', 'versus', 'size1', 'size-1', 'boss', 'done']);
  r = go(r.s, { t: 'flip', key: 'bomb' }, { t: 'flip', key: 'mode' }, nudge('size', 1));
  assert.deepEqual([r.s.picks.bomb, r.s.picks.mode, r.s.picks.size, r.s.open], [true, 'versus', 3, 'extras']); assert.equal(F.hintFor(r.s), 'Big'); assert.ok(build(r.s.picks));
  r = go(r.s, { t: 'flip', key: 'bomb' }, { t: 'flip', key: 'mode' }); assert.deepEqual([r.s.picks.bomb, r.s.picks.mode], [false, 'together']);
  assert.equal(lit(go(r.s, 'done').s), 'game'); r = go(r.s, 'back'); assert.equal(r.s.open, 'game'); assert.equal(lit(r.s), 'extras');
  assert.ok(!items(go(make(), { t: 'job', id: 'keepup' }, open('extras')).s).includes('bomb'), 'no bomb in a Keep up game: there is nothing to avoid it with');
});

test('Mix two, inside Game (0253): a second kind joins with a thing of its own, Things asks whose first, and held again it goes', () => {
  const kinds = (s) => s.picks.things.map(t => `${t.job}-${t.id}`), pickIn = (s, kind, group, ...list) => go(s, open('things'), { t: 'kind', id: kind }, { t: 'group', id: group }, ...list.map(thing)).s;
  let s = go(make(), open('game'), open('mix')).s; assert.deepEqual(items(s), ['keepup', 'stack', 'done']); assert.equal(lit(go(s, 'back').s), 'mix');
  let r = go(s, { t: 'mix', id: 'keepup' }); s = r.s; assert.deepEqual(kinds(s), ['collect-apple', 'keepup-beachball']); assert.equal(s.open, null); assert.equal(lit(s), 'game'); assert.ok(r.fx.some(f => f.cheer));
  assert.deepEqual(F.itemsOf(go(s, open('game')).s).filter(i => i.on).map(i => i.id), ['collect', 'keepup', 'mix']);
  r = go(s, open('things')); assert.deepEqual(items(r.s), ['collect', 'keepup', 'done']); assert.equal(go(r.s, { t: 'group', id: 'food' }).s.group, null);
  r = go(r.s, { t: 'kind', id: 'keepup' }); assert.equal(F.titleFor(r.s), 'What stays up?'); assert.equal(items(r.s)[0], 'food'); assert.equal(lit(go(r.s, 'back').s), 'keepup');
  s = pickIn(s, 'keepup', 'toys', 'balloon'); assert.deepEqual(kinds(s), ['collect-apple', 'keepup-balloon'], 'the first one picked of a kind takes the place of the one the game put in');
  s = pickIn(s, 'collect', 'animals', 'bee', 'frog', 'duck', 'bird'); assert.deepEqual(kinds(s), ['collect-bee', 'collect-frog', 'collect-duck', 'collect-bird', 'keepup-balloon']);
  assert.deepEqual(kinds(pickIn(s, 'collect', 'food', 'pear')), ['collect-frog', 'collect-duck', 'collect-bird', 'collect-pear', 'keepup-balloon'], 'five in: room is made, but never by the last of a kind');
  r = go(pickIn(s, 'collect', 'toys'), thing('balloon')); assert.deepEqual(kinds(r.s), kinds(s)); assert.ok(r.fx.some(f => f.msg), 'the last ball stays a ball');
  s = go(s, { t: 'mix', id: 'stack' }).s; assert.deepEqual(kinds(s).slice(-1), ['stack-block'], 'another second kind takes its place'); assert.equal(s.picks.things.length, 5);
  assert.deepEqual(kinds(go(s, { t: 'mix', id: 'stack' }).s), kinds(s).slice(0, 4), 'held again, it goes');
  assert.ok(go(s, { t: 'job', id: 'keepup' }).s.picks.things.every(t => t.job === 'keepup'), 'one kind picked: one kind again');
  /* changed later, below the level: it is still mixed */
  s = F.newFlow({ opens: openAt(2), creation: { ...GAME, picks: s.picks } }); assert.ok(items(go(s, open('game')).s).includes('mix')); assert.equal(items(go(s, open('things')).s).length, 3);
});

test('Rules, inside Game (0257): what a touch does to a thing; Cubo says the whole rule, held again it goes, Back is one step', () => {
  const rule = (touch) => ({ t: 'rule', touch }), touch = (s) => s.picks.things.map(t => t.touch);
  let r = go(make(), open('rules')); assert.deepEqual(items(r.s), ['turn', 'grow', 'split', 'done'], 'one thing in the game: it is the one'); assert.equal(F.hintFor(r.s), 'When I touch the apple, it…');
  r = go(r.s, 'turning', { t: 'group', id: 'animals' }); assert.equal(F.titleFor(r.s), 'What does it turn into?'); r = go(r.s, rule('bunny'));
  assert.deepEqual(touch(r.s), ['bunny']); assert.deepEqual(says(r.fx), ['When I touch the apple, it turns into a bunny!']); assert.equal(items(r.s)[0], 'turn'); assert.equal(F.itemsOf(r.s)[0].piece, 'bunny');
  r = go(r.s, rule('grow')); assert.deepEqual(touch(r.s), ['grow'], 'one rule for a thing'); r = go(r.s, rule('grow')); assert.deepEqual(touch(r.s), [undefined]); assert.deepEqual(says(r.fx), []);
  assert.ok(!items(go(r.s, 'turning', { t: 'group', id: 'food' }).s).includes('apple')); assert.equal(go(r.s, rule('nonsense')).s.picks.things[0].touch, undefined);
  const path = ['turning', { t: 'group', id: 'food' }].reduce((s, e) => go(s, e).s, r.s); assert.equal(go(path, 'back').s.group, null); assert.equal(go(path, 'back', 'back').s.turning, false); assert.equal(go(path, 'back', 'back', 'back').s.open, 'game'); assert.equal(lit(go(path, 'back', 'back', 'back').s), 'rules');
  /* more things: which one first; a ball does not split */
  r = go(mixed(), open('rules')); assert.deepEqual(items(r.s), ['apple', 'beachball', 'done']); assert.equal(F.titleFor(r.s), 'When I touch the…');
  r = go(r.s, { t: 'ruled', id: 'beachball' }); assert.deepEqual(items(r.s), ['turn', 'grow', 'done']); r = go(r.s, rule('grow')); assert.deepEqual(touch(r.s), [undefined, 'grow']);
  assert.equal(lit(go(r.s, 'back').s), 'beachball'); assert.equal(lit(go(r.s, 'done').s), 'game');
  /* a game with a rule keeps its cards below the level */
  assert.ok(items(go(F.newFlow({ opens: openAt(2), creation: { ...GAME, picks: r.s.picks } }), open('game')).s).includes('rules'));
});

test('Boss, inside Extras (0258): any piece is the giant at the end; held again it goes, and Back is one step', () => {
  const boss = (id) => ({ t: 'boss', id });
  let r = go(make(), open('extras'), open('boss')); assert.deepEqual(items(r.s), [...choices.what.map(g => g.id), 'done']); assert.equal(F.titleFor(r.s), 'Who is the boss?');
  assert.equal(go(r.s, 'back').s.open, 'extras'); assert.equal(lit(go(r.s, 'back').s), 'boss');
  r = go(r.s, { t: 'group', id: 'animals' }, boss('duck')); assert.equal(r.s.picks.boss, 'duck'); assert.equal(r.s.open, 'extras'); assert.equal(lit(r.s), 'boss'); assert.equal(F.focusOf(r.s).piece, 'duck');
  assert.deepEqual(says(r.fx), ['Level 1, level 2, then a giant duck!']); assert.equal(build(r.s.picks).boss, 'duck');
  assert.equal(go(r.s, open('boss'), boss('duck')).s.picks.boss, undefined); assert.equal(go(r.s, open('boss'), boss('nobody')).s.picks.boss, 'duck'); assert.equal(go(r.s, boss('bee')).s.picks.boss, 'duck');
  assert.ok(items(go(F.newFlow({ opens: openAt(2), creation: { ...GAME, picks: r.s.picks } }), open('extras')).s).includes('boss'), 'a game that has one keeps the card');
});

test('Cubo’s level opens more (0243): the cards, places, kinds and things of each level, and nothing closed can be picked', () => {
  const at = (level, creation = null) => { const s = F.newFlow({ opens: openAt(level), creation }); return creation ? s : go(s, 'ok').s; };
  const count = (s, id) => items(go(s, open(id)).s).length;
  assert.deepEqual([2, 3, 4, 5].map(n => count(at(n), 'place')), [2, 4, 4, 6]);
  assert.deepEqual(items(go(at(2), open('game')).s), ['collect', 'keepup']);
  for (const [id, from] of [['extras', 4], ['mix', 6], ['rules', 7]]) for (let n = 2; n <= TOP; n++) assert.equal(items(go(at(n), open('game')).s).includes(id), n >= from, `${id} at ${n}`);
  assert.equal(go(at(6), open('rules')).s.open, null);
  for (let n = 4; n <= TOP; n++) assert.equal(items(go(at(n), open('extras')).s).includes('boss'), n >= 8);
  assert.equal(go(at(5), { t: 'mix', id: 'keepup' }).s.picks.things.length, 1);
  assert.deepEqual(items(go(at(2), open('things'), { t: 'group', id: 'food' }).s), ['apple', 'pear', 'strawberry', 'done'], 'one page: no More');
  assert.equal(go(at(2), { t: 'place', id: 'snow' }).s.picks.where, 'meadow'); assert.equal(go(at(2), open('extras')).s.open, null); assert.equal(gameJob(go(at(2), { t: 'job', id: 'stack' }).s.picks), 'collect');
  /* a game already made keeps all its pieces */
  const old = at(2, { ...GAME, picks: { things: [{ id: 'seedling', job: 'stack' }], where: 'autumn', bomb: true } });
  assert.ok(items(go(old, open('place')).s).includes('autumn')); assert.deepEqual(items(go(old, open('game')).s), ['collect', 'keepup', 'stack', 'extras']);
  assert.ok(items(go(old, open('things'), { t: 'group', id: 'nature' }).s).includes('seedling'));
});

test('Back goes out a step at a time and keeps the picks; on a game being changed it leaves', () => {
  let r = go(make(), open('things'), { t: 'group', id: 'toys' }, thing('balloon'), 'back');
  assert.equal(r.s.group, null, 'out of the group first'); assert.equal(lit(r.s), 'toys');
  r = go(r.s, 'back'); assert.equal(r.s.open, null); assert.equal(lit(r.s), 'things'); assert.deepEqual(ids(r.s), ['balloon']);
  assert.equal(go(r.s, 'go', 'back').s.step, 'make'); assert.equal(lit(go(r.s, 'go', 'back').s), 'play');
  r = go(r.s, 'back'); assert.equal(r.s.step, 'start'); assert.ok(go(r.s, 'back').fx.some(f => f.exit));
  assert.ok(go(F.newFlow({ creation: GAME }), 'back').fx.some(f => f.exit));
});

test('Change it: opens on the game itself, playing, keeps its picks and its name, and saves back into the same slot', () => {
  let s = F.newFlow({ creation: GAME, full: true });
  assert.equal(s.step, 'make'); assert.equal(s.full, false, 'changing a game you already have is allowed'); assert.equal(s.picks.where, 'beach'); assert.equal(s.picks.speed, 5);
  s = go(s, open('things'), { t: 'group', id: 'food' }, thing('apple')).s; assert.deepEqual(ids(s), ['bee', 'frog', 'apple'], 'its own things stay');
  let r = go(s, 'done', 'go'); assert.equal(r.s.names[0], GAME.name, 'its own name is the first of the three');
  r = go(r.s, 'ok'); assert.equal(r.fx.find(f => f.play).play.id, 'c9');
  /* a Dodge game made before 0241: it still plays, and a kind can be picked for it */
  const old = F.newFlow({ creation: { ...GAME, picks: { ...GAME.picks, things: [{ id: 'bee', job: 'dodge' }] } } });
  assert.equal(gameJob(old.picks), 'dodge'); assert.ok(F.titleFor(go(old, open('things')).s)); assert.equal(gameJob(go(old, open('game'), { t: 'job', id: 'collect' }).s.picks), 'collect');
});

test('slots full: Cubo says so and nothing starts; a slot freed while the start screen waits lets it', () => {
  const r = go(F.newFlow({ full: true }), 'ok');
  assert.equal(r.s.step, 'start'); assert.ok(r.fx.some(f => f.full)); assert.deepEqual(says(r.fx), [FULL_LINE]);
  assert.equal(go(r.s, { t: 'full', full: false }, 'ok').s.step, 'make');
  assert.equal(go(F.newFlow(), { t: 'full', full: true }, 'ok').s.step, 'start');
});

test('the remote: arrows go to the nearest thing that way, and reach every one from any other; OK does what a held hand does', () => {
  let s = make(); assert.equal(lit(s), 'place');
  const walk = (s, ...ks) => go(s, ...ks.map(key)).s;
  assert.equal(lit(walk(s, 'down')), 'things'); assert.equal(lit(walk(s, 'right')), 'play'); assert.equal(lit(walk(s, 'right', 'right')), 'game'); assert.equal(lit(walk(s, 'right', 'right', 'down')), 'speed');
  assert.equal(lit(walk(s, 'left')), 'place', 'nothing that way: it stays');
  const steps = [s, ...F.CARDS.map(c => go(s, open(c[0])).s), go(s, open('extras')).s, go(s, open('mix')).s, go(mixed(), open('things')).s, go(s, open('rules')).s, go(mixed(), open('rules')).s, go(s, open('rules'), 'turning', { t: 'group', id: 'food' }).s, go(s, open('boss')).s, go(s, open('things'), { t: 'group', id: 'food' }).s, go(s, 'go').s];
  for (const st of steps){
    const list = F.itemsOf(st); assert.equal(new Set(list.map(i => i.at)).size, list.length, 'a place each'); assert.ok(list.every(i => F.SPOTS[i.at]));
    for (let from = 0; from < list.length; from++){
      const seen = new Set([from]), todo = [from];
      while (todo.length){ const i = todo.pop(); for (const k of ['left', 'right', 'up', 'down']){ const j = F.nextIx(list, i, k); if (!seen.has(j)){ seen.add(j); todo.push(j); } } }
      assert.equal(seen.size, list.length, `${st.open || st.step}: all of it from ${list[from].id}`);
    }
  }
  s = go(walk(s, 'right'), 'ok').s; assert.equal(s.step, 'name'); assert.equal(lit(walk(s, 'right', 'right')), 'title-2');
  assert.deepEqual(F.newFlow().picks, defaultPicks()); assert.equal(F.focusOf(F.newFlow()), null, 'the start screen is the page’s');
});

test('every view has one big question and one short line of hint', () => {
  const s = make();
  for (const st of [s, ...F.CARDS.map(c => go(s, open(c[0])).s), go(s, open('extras')).s, go(s, open('mix')).s, go(mixed(), open('things')).s, go(s, open('rules')).s, go(mixed(), open('rules')).s, go(s, open('rules'), 'turning').s, go(s, open('boss')).s, go(s, 'go').s]){
    assert.ok(F.titleFor(st) && F.lineFor(st)); assert.ok(F.titleFor(st).length <= 24); assert.ok(F.hintFor(st).split(' ').length <= 10, F.hintFor(st));
  }
  assert.equal(F.titleFor(F.newFlow()), '');
});
