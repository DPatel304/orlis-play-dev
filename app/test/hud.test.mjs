import test from 'node:test';
import assert from 'node:assert/strict';
import { hud, sayBubble, goalBar } from '../src/games/hud.js';

/* a canvas that only counts what's drawn */
const fakeCanvas = () => {
  const calls = [];
  const c = new Proxy({}, { get: (_, k) => k === 'measureText' ? () => ({ width: 100 }) : k === 'calls' ? calls : (...a) => { calls.push(k); }, set: () => true });
  return c;
};

test('the words and the bar every game shows are drawn one way, and go away on the results screen', () => {
  hud.quiet = false;
  let c = fakeCanvas(); sayBubble(c, 1600, 900, { text: 'Hello', t: 1 }); goalBar(c, 1600, 900, 0.5);
  assert.ok(c.calls.includes('fillText') && c.calls.filter(x => x === 'fill').length >= 3, 'a bubble with its words, and a bar with its fill');
  /* a hint that has done its job eases away */
  c = fakeCanvas(); sayBubble(c, 1600, 900, { text: 'Hello', t: 9, until: 7 });
  assert.equal(c.calls.length, 0, 'nothing is drawn after its time');
  /* the results screen: nothing from the game sits behind "Well played!" */
  hud.quiet = true;
  c = fakeCanvas(); sayBubble(c, 1600, 900, { text: 'Hello', t: 1 }); goalBar(c, 1600, 900, 0.5);
  assert.equal(c.calls.length, 0, 'quiet: no bubble, no bar');
  hud.quiet = false;
});

test('every game says what its score counts, for the line on the results', async () => {
  const { GAMES } = await import('../src/games/index.js');
  for (const g of GAMES) if (g.id !== 'last-known-position') assert.ok(g.unit, `${g.id} has a unit`);
});

test('every timed game is three minutes, so the games feel the same (Tower Defense has no clock: it runs until the castle falls)', async () => {
  const { GAMES } = await import('../src/games/index.js');
  for (const g of GAMES){
    if (g.id === 'last-known-position' || g.endless) continue;
    if (g.id === 'pop-party') { assert.equal(g.secs, 90, 'Pop Party is a short round of 90 s (0079)'); continue; }
    if (g.id === 'keep-it-up') { assert.equal(g.secs, 90, 'Keep It Up is a short round of 90 s, as long as its song (0079, 0080)'); continue; }
    if (g.id === 'rocket-race') { assert.equal(g.secs, 98.1, 'Rocket Race is a short round as long as its song: Cubo\'s countdown and four freezes make it 98.1 s (0079, 0085)'); continue; }
    if (g.id === 'ptero-flight') { assert.equal(g.secs, 90, 'Pterry Flight is a minute and a half (the playtest: arms out for 3 minutes was too long)'); continue; }
    if (g.id === 'sky-painter') { assert.equal(g.secs, 90, 'Sky Painter is a short round of 90 s (0079; the owner, 2026-12-02: it was 180 s, rewritten to the new round)'); continue; }
    if (g.id === 'leaf-pile') { assert.equal(g.secs, 90, 'Leaf Pile is a short round of 90 s (0079; the owner, 2026-12-02: it was 180 s, rewritten to the new round)'); continue; }
    assert.equal(g.secs, 180, `${g.id} is 3 minutes`);
  }
});
