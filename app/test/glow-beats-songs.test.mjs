/* Glow Beats' song picker (owner, 2026-12-17): the game lists its songs for the picker, is made with the picked one, and every song gets a chart on its own beat grid that meets the pacing rules. */
import test from 'node:test';
import assert from 'node:assert/strict';
import game, { SONG_LIST, planFor, timeline, buildChart } from '../src/games/glow-beats/game.js';
import { checkTimeline } from '../src/games/pacing.js';
import { songFor, songById, pickSong, pickedSong, clearPick } from '../src/audio/songs.js';

test('the picker lists five songs, each a registered song at 120 bpm with a name and a colour; Glow Glow (the game\'s own) first', () => {
  assert.equal(game.songs, SONG_LIST);
  assert.equal(SONG_LIST.length, 5);
  assert.equal(SONG_LIST[0].id, 'glow-beats');
  for (const s of SONG_LIST){
    assert.ok(songById(s.id), s.id);
    assert.ok(s.name && !s.name.includes('!'));
    assert.match(s.colour, /^[a-z]+\.[a-zA-Z]+$/);
    assert.ok(Math.abs(songById(s.id).bpm - 120) < 0.5, s.id);
  }
});

test('Glow Glow keeps the owner\'s chart exactly; the two new songs (same shape) get the same dance on their own grids', () => {
  assert.deepEqual(planFor('glow-beats').chart.map(e => [e.beat, e.beatTime, e.spot]), buildChart().map(e => [e.beat, e.beatTime, e.spot]));
  for (const id of ['glow-sky-high', 'glow-moon-bounce']){
    const P = planFor(id), own = planFor('glow-beats');
    assert.equal(P.round, 90);
    assert.deepEqual(P.chart.map(e => [e.beat, e.spot, e.hold]), own.chart.map(e => [e.beat, e.spot, e.hold]), id);
    assert.deepEqual(P.schedule.map(s => s.kind), own.schedule.map(s => s.kind));
  }
});

test('every song: pads on its own beats, the last pad by 88.5 s, the ending phrase last, and the pacing rules pass', () => {
  for (const { id } of SONG_LIST){
    const P = planFor(id), song = songById(id);
    assert.ok(P.chart.length > 60, id);
    for (const e of P.chart){
      const k = (e.beatTime - song.firstBeat) / P.spb;
      assert.ok(Math.abs(k - Math.round(k)) < 1e-3, `${id} beat ${e.beat}`);
      assert.ok(e.beatTime <= 88.5, `${id} ends late`);
    }
    const last = P.chart.filter(e => !e.hold).slice(-2);
    assert.equal(last[0].move, 'high', id);   /* (arms up into the celebration) */
    const r = checkTimeline(timeline(id));
    assert.ok(r.ok, id + ': ' + JSON.stringify(r.rules.filter(x => x.status === 'fail')).slice(0, 600));
    assert.ok(r.rules.every(x => x.status === 'pass'), id + ' warns: ' + JSON.stringify(r.rules.filter(x => x.status !== 'pass')).slice(0, 600));
  }
});

test('a picked song is the one the player plays and the game is made with; an unknown pick is ignored; clearing goes back', () => {
  assert.equal(pickSong('glow-beats', 'glow-sky-high'), 'glow-sky-high');
  assert.equal(songFor('glow-beats'), songById('glow-sky-high'));
  const g = game.create(2);
  assert.equal(g.song, 'glow-sky-high');
  assert.equal(game.create(2, { song: 'pop-party' }).song, 'pop-party');
  assert.equal(pickSong('glow-beats', 'nope'), null);
  assert.equal(pickedSong('glow-beats'), null);
  clearPick('glow-beats');
  assert.equal(songFor('glow-beats'), songById('glow-beats'));
  assert.equal(game.create(1).song, 'glow-beats');
});

test('a round on another game\'s song runs to the end, its pads flying in on the song\'s own beat', () => {
  for (const id of ['pop-party', 'glow-moon-bounce']){
    const g = game.create(1, { song: id });
    let seen = 0;
    for (let t = 0; t < 91; t += 1 / 30){ g.step(1 / 30, 1920, 1080); seen = Math.max(seen, g.ptr); }
    assert.equal(seen, g.chart.length, id);
    assert.ok(g.over);
  }
});
