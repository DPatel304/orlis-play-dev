/* Songs in games (0080): the registry matches the plan and the file, Pop Party follows the song's sections, only games with a song play
   one, and the player pauses, resumes and stops as the round does - and a song that can't play leaves the game running. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { SONGS, songFor, hasSong, createSongPlayer, DRIFT, BORROWED, PLAYS_THEME, THEME_SONGS, themeSong } from '../src/audio/songs.js';
import { THEMES } from '../src/toolbox/themes.js';
import { SONG_DATA } from '../src/audio/songs/data.js';
import { sectionsOf, sectionsOfTimes, songStages, gridsOf, secsOf } from '../tools/build-song.mjs';
import popParty, { SCHEDULE, ZONES, ROUND, FINALE } from '../src/games/pop-party/game.js';
import { GAMES, LABS } from '../src/games/index.js';
import { checkTimeline } from '../src/games/pacing.js';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const plan = (id) => JSON.parse(readFileSync(here(`../../docs/songs/${id}.plan.json`), 'utf8'));
/* a song with its own stage times (Rocket Race: the file has a countdown and freezes the plan does not know about): docs/songs/<id>.times.json */
const times = (id) => { try { return JSON.parse(readFileSync(here(`../../docs/songs/${id}.times.json`), 'utf8')); } catch (e) { return null; } };

/* An Ogg Opus file: the channels from its OpusHead, the length from the last page's granule position (48 kHz samples) less the pre-skip. */
function opus(file){
  const b = readFileSync(file);
  assert.equal(b.toString('latin1', 0, 4), 'OggS', 'an Ogg file');
  const h = b.indexOf('OpusHead');
  assert.ok(h > 0 && h < 100, 'the first packet is an Opus header');
  const channels = b[h + 9], preSkip = b.readUInt16LE(h + 10);
  const last = b.lastIndexOf('OggS');
  const granule = Number(b.readBigUInt64LE(last + 6));
  return { channels, secs: (granule - preSkip) / 48000, bytes: b.length };
}
/* the master is an mp3: its bit rate (kbit/s) from the first frame header */
function mp3Kbps(file){
  const b = readFileSync(file);
  let o = 0;
  if (b.toString('latin1', 0, 3) === 'ID3') o = 10 + ((b[6] << 21) | (b[7] << 14) | (b[8] << 7) | b[9]);
  while (o < b.length - 4 && !(b[o] === 0xff && (b[o + 1] & 0xe0) === 0xe0)) o++;
  return [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320][b[o + 2] >> 4];
}

test('the registry: every song has its sections from the plan, the plan\'s length, and a file of that length', () => {
  assert.ok(songFor('pop-party'));
  for (const [id, s] of Object.entries(SONGS)){
    const p = plan(id), tm = times(id), sections = tm ? sectionsOfTimes(tm) : sectionsOf(p);
    assert.deepEqual(s.sections, sections, `${id}: sections come from docs/songs/${id}.${tm ? 'times' : 'plan'}.json (rerun tools/build-song.mjs)`);
    assert.deepEqual(SONG_DATA[id].sections, sections);
    assert.equal(s.secs, tm ? tm.stages.at(-1).to : secsOf(p));
    /* the standard for every game's song: Opus (64 kbps, stereo) in an .ogg, about 0.8 MB per 90 s */
    const f = opus(here(`../src/audio/songs/${id}.ogg`));
    assert.ok(Math.abs(f.secs - s.secs) <= 0.2, `${id}.ogg is ${f.secs.toFixed(2)} s, declared ${s.secs} s`);
    assert.equal(f.channels, 2, 'stereo, not mono');
    assert.ok(f.bytes <= 0.85e6 * s.secs / 90, `${id}.ogg is ${f.bytes} bytes: over 0.85 MB per 90 s`);
    assert.ok(/\.ogg$/.test(s.src), "src is the file's address");
  }
  assert.deepEqual(songFor('pop-party').sections.map(s => s.t0), [0, 14, 26, 38, 52, 64, 78]);
  assert.equal(songFor('pop-party').secs, 90);
  /* the master stays in docs, at its own (higher) quality, and is not what the app carries */
  assert.ok(readdirSync(here('../../docs/songs/audio')).includes('pop-party.mp3'));
  assert.equal(mp3Kbps(here('../../docs/songs/audio/pop-party.mp3')), 192);
});

test('a song with its own stage times: Rocket Race\'s sections are the stages of its times file, and each song stage has the beat grid of the inner song carried over', () => {
  const tm = times('rocket-race'), d = SONG_DATA['rocket-race'];
  assert.ok(tm, 'there is a times file');
  assert.deepEqual(d.sections.map(s => [s.name, s.t0]), tm.stages.map(s => [s.name, s.from]));
  assert.equal(d.secs, 90, 'every game is a 90 s round');
  /* the song's own times are the cuts: a stage's start in the file less its start in the inner song is the countdown plus the freezes passed */
  const st = songStages(tm);
  assert.deepEqual(st.map(s => [s.stage, s.offset]), [['arms', 10], ['legs', 13], ['jumps', 16], ['body', 19], ['finale', 22]]);
  assert.deepEqual(st.map(s => s.inner0), [0, ...tm.songCuts]);
  /* the stage lengths in the file are the inner song's lengths (the freezes are the only addition) */
  st.slice(1, -1).forEach((s, k) => assert.ok(Math.abs((s.t1 - s.t0) - (tm.songCuts[k + 1] - tm.songCuts[k])) < 1e-6, `${s.stage} is as long in the file as in the song`));
  /* data.js has a grid per song stage, each a beat of the inner song's grid shifted by the stage's offset */
  assert.deepEqual(d.grids, gridsOf(tm, d.grids[0].firstBeat - 10));
  assert.equal(d.grids.length, 5);
  assert.ok(Math.abs(d.bpm - 140) < 0.5, 'the inner song is 140 bpm');
  assert.equal(d.firstBeat, d.grids[0].firstBeat);
  /* the freezes and the countdown have no grid (the music is not playing) */
  for (const s of tm.stages.filter(s => s.name === 'freeze' || s.name === 'countdown')) assert.ok(!d.grids.some(g => g.t0 < s.to && g.t1 > s.from), `${s.name} at ${s.from} has no grid`);
  /* the last big hit is in the finale */
  assert.ok(d.lastHit > 81.3 && d.lastHit < 90);
});

test('Pop Party follows the song: its round is the song, and its stages and surprises are on the song\'s sections', () => {
  const sec = songFor('pop-party').sections.map(s => s.t0);
  assert.equal(ROUND, songFor('pop-party').secs);
  assert.equal(popParty.secs, ROUND);
  /* first animal at the second section, giant at the third (zone 2, noon), rainbow at the fourth, parade at the fifth (zone 3, dusk),
     second animal at the sixth, the storm at the last */
  assert.deepEqual(SCHEDULE.filter(e => e.kind !== 'rainbow' || e.at < FINALE).map(e => [e.kind, e.at]),
    [['animal', sec[1]], ['giant', sec[2]], ['rainbow', sec[3]], ['parade', sec[4]], ['animal', sec[5]], ['storm', sec[6]]]);
  assert.deepEqual(ZONES.map(z => [z.id, z.t0]), [['morning', 0], ['noon', sec[2]], ['dusk', sec[4]], ['storm', sec[6]]]);
  assert.equal(FINALE, sec[6]);
  /* and every scheduled time but the closing rainbow is a section start */
  for (const e of SCHEDULE.filter(e => e.at < ROUND - 5)) assert.ok(sec.includes(e.at), `${e.kind} at ${e.at} is on a section`);
  /* the pacing rules still hold with these times */
  const r = checkTimeline(popParty.timeline());
  assert.ok(r.ok, 'the pacing checker passes');
});

test('a song already in place wins, and every other game with a theme plays its theme\'s default song (the owner, 2026-12-12)', () => {
  assert.equal(hasSong('pop-party'), true);
  const OWN = ['pop-party', 'keep-it-up', 'rocket-race', 'sky-painter', 'leaf-pile', 'glow-beats', 'ninja-course', 'turbo-cubo'];
  const all = [...GAMES, ...LABS];
  for (const g of all){
    if (OWN.includes(g.id)) assert.equal(songFor(g.id, g.theme), SONGS[g.id], `${g.id} keeps its own song`);
    else if (Object.hasOwn(BORROWED, g.id)) assert.equal(songFor(g.id, g.theme), SONGS[BORROWED[g.id]], `${g.id} keeps the song it borrows`);
    else if (Object.hasOwn(PLAYS_THEME, g.id)) assert.equal(songFor(g.id, g.theme), themeSong(PLAYS_THEME[g.id]), `${g.id} plays the ${PLAYS_THEME[g.id]} theme's song`);
    else if (g.theme && THEME_SONGS[g.theme]) assert.equal(songFor(g.id, g.theme), themeSong(g.theme), `${g.id} plays the ${g.theme} theme's song`);
    else assert.equal(hasSong(g.id, g.theme), false, `${g.id} has no song and no theme with one`);
  }
  assert.equal(songFor('apple-catch', 'spring'), songFor('leaf-pile'), 'Apple Catch plays Leaf Pile\'s song, not Spring\'s (owner, 2026-12-11)');
  assert.equal(songFor('ninja-course').loop, true, 'Ninja Course\'s song goes round for as long as the run does (owner, 2026-12-27)');
  assert.equal(songFor('ninja-course').seamless, true, '"repeats seamlessly without noticing" (owner, 2026-12-28)');
  /* each live theme's song: Autumn is Leaf Pile's (the owner), Spring Sky Painter's, and Summer and Winter their own, and Outer World Neon Night's old song (2026-12-14) */
  assert.deepEqual(Object.keys(THEME_SONGS).sort(), ['autumn', 'outer', 'spring', 'summer', 'winter']);
  assert.equal(themeSong('outer').src, SONGS['theme-neon'].src);
  for (const th of Object.keys(THEME_SONGS)) assert.ok(THEMES[th], `${th} is a theme (toolbox/themes.js)`);
  assert.equal(themeSong('autumn').src, SONGS['leaf-pile'].src);
  assert.equal(themeSong('spring').src, SONGS['sky-painter'].src);
  assert.equal(themeSong('winter').src, SONGS['theme-winter'].src);
  for (const th of Object.keys(THEME_SONGS)){ const s = themeSong(th); assert.equal(s.loop, true); assert.deepEqual(s.sections, [], 'a theme\'s song has no sections: nothing follows it'); }
  assert.equal(SONGS['leaf-pile'].loop, undefined, 'the song itself is untouched: Leaf Pile\'s own round does not loop it');
  /* games say which theme they are in, and only themes that exist */
  for (const g of all) if (g.theme) assert.ok(THEMES[g.theme], `${g.id}: theme "${g.theme}" is not in toolbox/themes.js`);
  for (const [id, th] of [['pips-way-home', 'winter'], ['snowman-rescue', 'winter'], ['save-the-harvest', 'spring'], ['leaf-pile', 'autumn'], ['keep-it-up', 'summer'], ['glow-beats', 'outer']])
    assert.equal(all.find(g => g.id === id).theme, th, `${id} is ${th}`);
  assert.equal(songFor('home'), null);
  assert.equal(songFor(undefined), null);
  for (const g of GAMES) assert.ok(hasSong(g.id, g.theme), `${g.name} is on Home with no music`);
  assert.equal(songFor('x', 'playroom'), null, 'a theme with no song yet leaves its games silent');
  assert.equal(songFor('constructor'), null, 'a name from Object.prototype is not a song');
  assert.equal(songFor('x', 'constructor'), null, 'nor a theme name from Object.prototype');
  /* the generated music and the home screen's chords stay off (sound.js, MUSIC.on, checked in client.test.mjs) */
  /* the shell starts the song only for the game's own id, with the round, and stops it when the round ends or the player leaves */
  const main = readFileSync(here('../src/main.js'), 'utf8');
  assert.match(main, /songPlayer\.prepare\(game\.id, game\.theme\)/);
  assert.match(main, /songPlayer\.start\(game\.id, game\.theme\)/);
  assert.match(main, /songPlayer\.follow\(played - \(played >= game\.lead \? game\.lead : 0\)\)/);
  assert.match(main, /songPlayer\.stop\(\)/);
  const sound = readFileSync(here('../src/audio/sound.js'), 'utf8');
  assert.match(sound, /songPlayer\.setVolume\(state\.vol, state\.muted\)/, 'the app\'s volume and mute reach the song');
  assert.match(sound, /music = \{[\s\S]*stop\(\)\{[^}]*songPlayer\.stop\(\)/, 'leaving a game stops the song');
});

/* a stand-in for an <audio> element: it plays by a clock the test moves */
function fakeAudio({ playFails = false, duration = 90 } = {}){
  const calls = [];
  const el = {
    calls, paused: true, ended: false, readyState: 4, currentTime: 0, volume: 1, duration, preload: '', loop: true,
    listeners: {},
    addEventListener(n, f){ (this.listeners[n] ||= []).push(f); },
    load(){ calls.push('load'); },
    play(){ calls.push('play'); if (playFails) return Promise.reject(new Error('NotAllowedError')); this.paused = false; return Promise.resolve(); },
    pause(){ calls.push('pause'); this.paused = true; },
    emit(n){ (this.listeners[n] || []).forEach(f => f()); },
    tick(s){ if (!this.paused) this.currentTime += s; }
  };
  return el;
}
const made = (opts) => { const el = fakeAudio(opts); return { el, player: createSongPlayer({ makeAudio: (src) => { el.src = src; return el; }, listen: false }) }; };

test('the player: opens the song ahead, starts it with the round from 0, pauses and resumes with the game, stops with the round', () => {
  const { el, player } = made();
  player.prepare('pop-party');
  assert.equal(el.src, songFor('pop-party').src);
  assert.equal(el.preload, 'auto'); assert.equal(el.loop, false);
  assert.ok(!el.calls.includes('play'), 'preparing does not play');
  el.currentTime = 5;                                   /* (a leftover position) */
  assert.equal(player.start('pop-party'), true);
  assert.equal(el.currentTime, 0); assert.equal(el.paused, false); assert.equal(player.playing, true);
  el.tick(10); assert.equal(el.currentTime, 10);
  player.pause(); assert.equal(el.paused, true); assert.equal(player.playing, false);
  el.tick(5); assert.equal(el.currentTime, 10, 'time stands still while paused');
  player.pause(); assert.equal(el.calls.filter(c => c === 'pause').length, 1, 'pausing twice pauses once');
  player.resume(); assert.equal(el.paused, false); assert.equal(el.currentTime, 10, 'resumes where it was');
  player.resume(); assert.equal(el.calls.filter(c => c === 'play').length, 2, 'resuming twice plays once more');
  player.stop(); assert.equal(el.paused, true); assert.equal(player.active, false); assert.equal(player.current, null);
  player.resume(); assert.equal(el.paused, true, 'a stopped song does not come back by itself');
});

test('the player: a game with no song gets none, and a song asked for while paused does not play until resumed', () => {
  const { el, player } = made();
  assert.equal(player.start('a-silent-game'), false);
  player.prepare('a-silent-game'); assert.equal(player.current, null);
  assert.equal(el.calls.length, 0);
  player.prepare('pop-party'); player.start('pop-party'); player.pause(); el.calls.length = 0;
  player.follow(0); player.setVolume(0.5, false);
  assert.equal(el.calls.length, 0, 'nothing plays while the game is paused');
});

test('the player: a theme\'s song loops, is left alone by the game clock, and a game with its own song still gets that', () => {
  const { el, player } = made();
  player.prepare('snowman-rescue', 'winter');
  assert.equal(el.src, themeSong('winter').src); assert.equal(el.loop, true, 'goes round again: a round may run past it');
  assert.equal(player.start('snowman-rescue', 'winter'), true); assert.equal(player.playing, true);
  el.currentTime = 30; assert.equal(player.follow(120), null, 'not held to the game\'s clock'); assert.equal(el.currentTime, 30); assert.equal(player.resyncs, 0);
  player.stop();
  const b = made(); b.player.start('leaf-pile', 'autumn');
  assert.equal(b.el.src, SONGS['leaf-pile'].src); assert.equal(b.el.loop, false, 'Leaf Pile plays its own song as before');
});

test('the player follows the game clock: within the drift it is left alone, past it it is moved back in step', () => {
  const { el, player } = made();
  player.start('pop-party');
  el.currentTime = 10.03;
  assert.ok(Math.abs(player.follow(10) - 0.03) < 1e-9);
  assert.equal(el.currentTime, 10.03, 'a few hundredths of drift is not touched');
  assert.equal(player.resyncs, 0);
  el.currentTime = 10 + DRIFT + 0.2;
  player.follow(10);
  assert.equal(el.currentTime, 10); assert.equal(player.resyncs, 1);
  el.currentTime = 9; player.follow(10.2);
  assert.equal(el.currentTime, 9, 'not twice within half a second');
  player.follow(12);
  assert.equal(el.currentTime, 12, 'behind: moved forward');
  el.currentTime = 1; el.seeking = true; player.follow(20);
  assert.equal(el.currentTime, 1, 'not while a move is still landing');
  assert.ok(DRIFT <= 0.1, 'the drift allowed is well inside what a child could notice');
  /* not started yet (the file is still opening): nothing to compare, nothing moved */
  const b = made(); b.player.start('pop-party'); b.el.paused = true; b.el.currentTime = 0;
  assert.equal(b.player.follow(0.5), null); assert.equal(b.el.currentTime, 0);
  const c = made(); c.player.start('pop-party'); c.el.readyState = 0;
  assert.equal(c.player.follow(3), null);
});

test('volume and mute: the element follows the app\'s settings, now and when they change', () => {
  const { el, player } = made();
  player.setVolume(0.4, false); player.prepare('pop-party');
  assert.equal(el.volume, 0.4);
  player.start('pop-party');
  player.setVolume(0.9, false); assert.equal(el.volume, 0.9);
  player.setVolume(0.9, true); assert.equal(el.volume, 0, 'muted');
  player.setVolume(0.9, false); assert.equal(el.volume, 0.9);
  player.setVolume(5, false); assert.equal(el.volume, 1, 'never above 1');
  player.setVolume(0, false); assert.equal(el.volume, 0);
});

test('a song that can\'t play leaves the game running, silently', async () => {
  /* autoplay blocked: play() is refused; nothing throws, and the game's clock is untouched */
  const a = made({ playFails: true });
  assert.doesNotThrow(() => { a.player.prepare('pop-party'); a.player.start('pop-party'); });
  await new Promise(r => setTimeout(r));
  assert.doesNotThrow(() => { a.player.follow(1); a.player.pause(); a.player.resume(); a.player.stop(); });
  /* the file is missing or broken: the element says so */
  const b = made();
  b.player.start('pop-party'); b.el.emit('error');
  assert.equal(b.player.failed, true); assert.equal(b.player.playing, false);
  assert.equal(b.player.follow(5), null);
  assert.doesNotThrow(() => { b.player.pause(); b.player.resume(); b.player.setVolume(0.5, false); b.player.stop(); });
  /* an element that can't even be made, or whose methods throw */
  const c = createSongPlayer({ makeAudio: () => { throw new Error('no audio here'); }, listen: false });
  assert.doesNotThrow(() => { c.prepare('pop-party'); assert.equal(c.start('pop-party'), false); c.follow(1); c.stop(); });
  const d = made(); d.el.play = () => { throw new Error('boom'); }; d.el.pause = () => { throw new Error('boom'); };
  assert.doesNotThrow(() => { d.player.start('pop-party'); d.player.pause(); d.player.resume(); d.player.stop(); });
  /* and Pop Party itself plays a whole round without any of it */
  const inst = popParty.create(1);
  for (let i = 0; i < 60 * 5; i++) inst.step(1 / 60, 1920, 1080);
  assert.ok(inst.t > 4.9);
});

test('starting again begins the song from its start: Play again after a round', () => {
  const { el, player } = made();
  player.prepare('pop-party'); player.start('pop-party'); el.tick(40); player.stop();
  player.prepare('pop-party'); el.currentTime = 40; player.start('pop-party');
  assert.equal(el.currentTime, 0);
});

/* Sky Painter's music (owner, 2026-12-02; 0084 gives a game its own sound): cozy ukulele and whistle, no lyrics, made from a prompt, so its plan has no sections;
   the music does not follow the gameplay, so there is no beat sync either. A song without sections has to be handled cleanly everywhere. */
test('a song with no sections (Sky Painter: a prompt, no lyrics) is handled cleanly: the plan, the data, the registry, the file and the player', async () => {
  const p = plan('sky-painter');
  assert.equal(p.sections, undefined, 'its plan has no sections');
  assert.deepEqual(sectionsOf(p), [], 'so there are none to lay out');
  assert.equal(secsOf(p), 90, 'its length is the plan\'s music_length_ms');
  const s = songFor('sky-painter');
  assert.ok(s && hasSong('sky-painter'));
  assert.deepEqual(s.sections, []); assert.deepEqual(SONG_DATA['sky-painter'].sections, []);
  assert.equal(s.secs, 90);
  const f = opus(here('../src/audio/songs/sky-painter.ogg'));
  assert.ok(Math.abs(f.secs - 90) <= 0.2 && f.channels === 2 && f.bytes <= 0.85e6, `Opus 64 kbps, stereo, 90 s: ${f.secs.toFixed(2)} s, ${f.bytes} bytes`);
  assert.ok(readdirSync(here('../../docs/songs/audio')).includes('sky-painter.mp3'), 'the master stays in docs');
  assert.equal(mp3Kbps(here('../../docs/songs/audio/sky-painter.mp3')), 192);
  /* the game is as long as its song and reads nothing of its sections or its beat */
  const { default: skyPainter } = await import('../src/games/sky-painter/game.js');
  assert.equal(skyPainter.secs, s.secs);
  const src = readFileSync(here('../src/games/sky-painter/game.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(src, /\.sections|SONG_DATA|songFor|beatAt/, 'the game follows no section and no beat');
  /* the player opens it ahead, starts it with the round, pauses with the game and stops with the round, as for any song */
  const { el, player } = made();
  player.prepare('sky-painter'); assert.equal(el.src, s.src);
  assert.equal(player.start('sky-painter'), true); assert.equal(el.paused, false);
  el.tick(5); player.follow(5); player.pause(); assert.equal(el.paused, true); player.resume(); assert.equal(el.paused, false);
  player.stop(); assert.equal(el.paused, true);
});

/* Leaf Pile's music (owner, 2026-12-02; 0084): a cozy autumn instrumental, made from a prompt like Sky Painter's, so no sections and no beat sync. Cubo's countdown plays over it (cues.js, 0085). */
test('Leaf Pile\'s song: no sections, Opus 64 kbps, 90 s, the game is as long as it is and follows neither a section nor a beat', async () => {
  const p = plan('leaf-pile');
  assert.equal(p.sections, undefined); assert.deepEqual(sectionsOf(p), []); assert.equal(secsOf(p), 90);
  const s = songFor('leaf-pile');
  assert.ok(s && hasSong('leaf-pile')); assert.deepEqual(s.sections, []); assert.equal(s.secs, 90);
  const f = opus(here('../src/audio/songs/leaf-pile.ogg'));
  assert.ok(Math.abs(f.secs - 90) <= 0.2 && f.channels === 2 && f.bytes <= 0.85e6, `Opus 64 kbps, stereo, 90 s: ${f.secs.toFixed(2)} s, ${f.bytes} bytes`);
  assert.ok(readdirSync(here('../../docs/songs/audio')).includes('leaf-pile.mp3'), 'the master stays in docs');
  const { default: leafPile } = await import('../src/games/leaf-pile/game.js');
  assert.equal(leafPile.secs, s.secs);
  const src = readFileSync(here('../src/games/leaf-pile/game.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(src, /\.sections|SONG_DATA|songFor|beatAt/, 'the game follows no section and no beat');
});
