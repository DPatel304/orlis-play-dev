#!/usr/bin/env node
/* The Games and Home check (the safeguards, 2026-12-13; .github/workflows/games.yml). Judges what tools/every-game.mjs saw on this change
   against what it saw on main, and writes a summary in Markdown.

   Usage (from app/):
     node tools/games-check.mjs --head <pictures> [--base <pictures>] [--touches <json>] [--dist dist] [--base-dist <dist>] [--out <folder>] [--summary <file.md>] [--only <what was played>]

   Fails (exit 1) when:
     1. Home, All games or a game no longer plays cleanly (a page error, a console error, never reaching play, a blank picture) and it did on main;
     2. the change touches only some games' own folders, but Home, All games or another screen (the intro, loading, pause, results, Create, Who's playing, Settings) looks different (more than 1% of the picture: these are drawn the
        same every time, so any change is real);
     3. the app is over the performance budget (app/budget.json): its size, its biggest file, how much it grew, or a game that got much slower
        to start than on main.
   A game is never drawn exactly the same twice (its moving pieces land a few pixels apart), so a game's picture is compared from across the room
   (lookDiff: shrunk to 32 x 18): one that looks different is listed with a warning, and fails nothing.
   A change to Home, the kit, shared art or other shared code may change any picture: those are listed, never fail, and each one gets a
   before-and-after picture in <out> (for the person or Claude to look at). */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { heavier, tooHeavy } from './frame-work.mjs';
import { overLimit, unitSizes } from './sizes.mjs';
import { pictureDiff, lookDiff, sideBySide } from '../test/harness/picture-diff.mjs';

const arg = (k, d = null) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const HEAD = arg('head'), BASE = arg('base'), OUT = arg('out', 'games-check');
const touchesArg = arg('touches');
const touches = touchesArg ? JSON.parse(fs.existsSync(touchesArg) ? fs.readFileSync(touchesArg, 'utf8') : touchesArg) : { games: [], home: true, kit: true, shared: true };
const budget = JSON.parse(fs.readFileSync(new URL('../budget.json', import.meta.url), 'utf8'));
const CHANGED = { page: 0.01, game: 0.05, shown: { page: 0.001, game: 0.04 } };      /* (shown: on a kit change, the least that gets a before-and-after; below 0.04 a game is only moving) */       /* Home and All games: share of pixels; a game: lookDiff */
fs.mkdirSync(OUT, { recursive: true });

/* (one report.json, or a report-<n>.json from each machine that shared the games) */
const read = (dir) => {
  const files = dir && fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => /^report(-\d+)?\.json$/.test(f)) : [];
  return files.length ? { targets: files.flatMap(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).targets).sort((a, b) => a.n - b.n) } : null;
};
const head = read(HEAD), base = read(BASE);
if (!head) { console.error('no report.json in --head'); process.exit(2); }
const baseOf = new Map((base?.targets || []).map(t => [t.id, t]));
const ON_HOME = ['cubo-board'];   /* games whose own picture Home shows (not a cover): ui/menu/home.js, the wide spot */
const wide = touches.home || touches.kit || touches.shared;           /* a change that may change any picture */
const problems = [], notes = [], rows = [];

/* 1. plays cleanly */
for (const t of head.targets){
  const b = baseOf.get(t.id);
  if (!t.ok){
    if (b && !b.ok) notes.push(`${t.name} was already not playing cleanly on main: ${t.errors[0] || 'never reached play'}`);
    else problems.push(`**${t.name}** no longer plays cleanly: ${(t.errors.length ? t.errors : ['never reached play']).slice(0, 3).join('; ')}`);
  }
}

/* 2. pictures */
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch();
const sheets = [];
try {
  for (const t of head.targets){
    const b = baseOf.get(t.id), a = path.join(HEAD, `${t.id}.png`), bf = BASE && path.join(BASE, `${t.id}.png`);
    let changed = null;
    const kind = t.kind === 'game' ? 'game' : 'page';
    if (b && bf && fs.existsSync(bf) && fs.existsSync(a)) changed = kind === 'game' ? await lookDiff(browser, bf, a) : (await pictureDiff(browser, bf, a, path.join(OUT, `${t.id}-diff.png`))).changed;
    const own = touches.games.includes(t.id), differs = changed != null && changed > (t.id === 'screen-results' ? 0.02 : CHANGED[kind]);      /* (the results: the game behind them goes on, so a bird or a blink may land elsewhere) */
    /* a change to the kit or shared art: before and after for every picture that moved at all, and for the games it names, so a small change
       to shared art (a leaf, a tile) is still seen even when it is too small to count as "looks different" */
    const show = differs || (wide && changed != null && (own || changed > CHANGED.shown[kind]));
    const pct = (v) => kind === 'game' ? `${Math.round(v * 1000) / 10} look` : `${Math.round(v * 100)}%`;
    const looks = changed == null ? (b ? 'no picture' : 'new') : differs ? `**changed** (${pct(changed)})` : show ? `a little (${pct(changed)})` : 'same';
    rows.push({ t, b, looks, changed, own, differs });
    if (show){
      const out = path.join(OUT, `${t.id}-before-after.png`);
      await sideBySide(browser, bf, a, out, `${t.name}: ${differs ? (kind === 'game' ? 'looks different' : Math.round(changed * 100) + '% of the picture changed') : own ? 'changed here' : 'a little different'}`);
      sheets.push(out);
    }
    if (differs){
      /* Home shows a picture of these games itself (the box's wide spot is Cubo's Board Game, ui/menu/home.js BOARD): a change to one of them changes Home's picture too (the owner, 2026-12-15) */
      const homeShows = kind === 'page' && t.id === 'home' && touches.games.some(g => ON_HOME.includes(g));
      if (homeShows) notes.push(`Home looks different: it shows a picture of ${touches.games.filter(g => ON_HOME.includes(g)).join(', ')}, which this change touches. Have a look at home-before-after.png.`);
      else if (!wide && !own){
        if (kind === 'page') problems.push(`**${t.name}** looks different, but this change only touches ${touches.games.length ? touches.games.join(', ') : 'no game'}. Something shared moved: see ${t.id}-before-after.png in the pictures.`);
        else notes.push(`${t.name} looks a little different though this change does not touch it: probably its moving pieces, but have a look at ${t.id}-before-after.png.`);
      }
    }
  }
  for (const [id, b] of baseOf) if (!arg('only') && !head.targets.some(t => t.id === id)) notes.push(`${b.name} is no longer in the catalogue`);
} finally { await browser.close(); }

/* 3. the budget: sizes, and how long each game takes to start */
function sizes(dir){
  if (!dir || !fs.existsSync(dir)) return null;
  const files = fs.readdirSync(dir, { recursive: true }).map(f => path.join(dir, String(f))).filter(f => fs.statSync(f).isFile()).map(f => ({ f: path.relative(dir, f), n: fs.statSync(f).size }));
  const js = files.filter(x => x.f.endsWith('.js')).sort((a, b) => b.n - a.n), all = [...files].sort((a, b) => b.n - a.n);
  /* (what is fetched before Home can open: everything the page itself names) */
  const page = fs.readFileSync(path.join(dir, 'index.html'), 'utf8'), start = files.filter(x => page.includes(path.basename(x.f))).reduce((s, x) => s + x.n, 0);
  return { start, total: files.reduce((s, x) => s + x.n, 0), biggestJs: js[0] || { f: '-', n: 0 }, biggest: all[0] || { f: '-', n: 0 } };
}
const sh = sizes(arg('dist')), sb = sizes(arg('base-dist'));
const MB = (n) => (n / 1048576).toFixed(1) + ' MB', KB = (n) => Math.round(n / 1024) + ' KB';
const stripHash = (f) => f.replace(/-[A-Za-z0-9_-]{8}(\.\w+)$/, '$1');
if (sh){
  if (sh.total > budget.appTotalMB * 1048576) problems.push(`The app is ${MB(sh.total)}, over its budget of ${budget.appTotalMB} MB (app/budget.json).`);
  if (sh.biggestJs.n > budget.biggestJsKB * 1024) problems.push(`The biggest code file (${stripHash(sh.biggestJs.f)}) is ${KB(sh.biggestJs.n)}, over its budget of ${budget.biggestJsKB} KB.`);
  if (sh.biggest.n > budget.biggestFileMB * 1048576) problems.push(`${stripHash(sh.biggest.f)} is ${MB(sh.biggest.n)}, over the ${budget.biggestFileMB} MB budget for one file.`);
  if (sh.start > budget.startKB * 1024) problems.push(`Starting the app loads ${KB(sh.start)} before Home opens, over its budget of ${budget.startKB} KB. Load what Home does not need later (import() when it is used).`);
  if (sb && sh.total > sb.total * (1 + budget.growthPercent / 100)) problems.push(`The app grew by ${Math.round((sh.total / sb.total - 1) * 100)}% in this change (${MB(sb.total)} to ${MB(sh.total)}), more than ${budget.growthPercent}%.`);
}
/* (main's times usually come from the cache, made on another machine on another day: when this run's machine is slower, every game is slower by
   about the same factor. So each game is judged against main's time scaled by this run's machine: the median of now / main over all the games it played
   (never below 1, so a faster machine does not make the check stricter). A game slower than its fellows by slowerFactor still fails.) */
const machineOf = (shard) => {
  const both = rows.filter(r => r.t.shard === shard && r.b && r.t.ok && r.b.ok && r.b.ms > 0).map(r => r.t.ms / r.b.ms).sort((a, b) => a - b);
  return both.length ? Math.max(1, both[Math.floor(both.length / 2)]) : 1;
};
const machines = new Map(rows.map(r => [r.t.shard, machineOf(r.t.shard)]));
/* (a game that was flat on main and is 3D now cannot be as quick as its flat self on a machine with no graphics card: the ones named in the
   budget's newIn3D are judged against the 3D game named there, by the same factor. The owner said yes for these two only, 2026-12-22.) */
const like = rows.find(r => r.b?.ok && r.t.id === budget.newIn3D?.like)?.b.ms || 0;
for (const r of rows){
  if (!r.b || !r.t.ok || !r.b.ok) continue;
  const machine = machines.get(r.t.shard), was = budget.newIn3D?.games.includes(r.t.id) ? Math.max(r.b.ms, like) : r.b.ms;
  if (r.t.ms > was * machine * budget.slowerFactor + budget.slowerMs) problems.push(`**${r.t.name}** got much slower to start and play: ${(r.b.ms / 1000).toFixed(1)} s on main, ${(r.t.ms / 1000).toFixed(1)} s now${machine > 1.05 ? ` (this run's machine was ${machine.toFixed(1)}x slower than main's for every game)` : ''}.`);
}

/* how much each asks of the graphics every frame: counts, so no machine is too slow or too busy for them */
for (const r of rows) if (r.t.ok) for (const w of [...heavier(r.t.work, r.b?.work, budget.work), ...tooHeavy(r.t.work, budget.work, r.t.id)]) problems.push(`**${r.t.name}** would run slower: ${w}.`);
for (const u of overLimit()) problems.push(u.words);

/* the summary */
const scope = wide ? `This change touches ${[touches.home && 'Home', touches.kit && 'the kit or shared art', touches.shared && 'shared code'].filter(Boolean).join(', ')}, so any picture may change: changed ones are listed below with before-and-after pictures.`
  : touches.games.length ? `This change touches only ${touches.games.join(', ')}: Home, the other screens and every other game must look the same as on main.` : 'This change touches no game, Home or shared code.';
const md = [
  `## Games and Home ${problems.length ? '- problems' : '- all good'}`, '', scope, '',
  ...(arg('only') ? ['Only these were played: nothing else can have changed. Main plays every game after the merge.', ''] : []),
  ...(problems.length ? ['### Problems', ...problems.map(p => `- ${p}`), ''] : []),
  ...(notes.length ? ['### Notes', ...notes.map(p => `- ${p}`), ''] : []),
  '| | Plays cleanly | Looks | Start and 3 s of play |', '|---|---|---|---|',
  ...rows.map(r => `| ${r.t.name}${r.own ? ' (changed here)' : ''} | ${r.t.ok ? 'yes' : '**no**'} | ${r.looks} | ${(r.t.ms / 1000).toFixed(1)} s${r.b ? ` (main ${(r.b.ms / 1000).toFixed(1)} s)` : ''} |`),
  '', sh ? `App size ${MB(sh.total)}${sb ? ` (main ${MB(sb.total)})` : ''}; loaded before Home opens ${KB(sh.start)}; biggest code file ${KB(sh.biggestJs.n)}; budget in app/budget.json.` : '',
  `Nearest their own limit: ${unitSizes().slice(0, 5).map(u => `${u.id} ${Math.round(u.share * 100)}%`).join(', ')} (node tools/sizes.mjs lists every game and screen).`,
  sheets.length ? `\n${sheets.length} before-and-after picture(s) are in this run's **games-pictures** download.` : ''
].join('\n');
fs.writeFileSync(path.join(OUT, 'summary.md'), md + '\n');
fs.writeFileSync(path.join(OUT, 'result.json'), JSON.stringify({ problems, notes, changed: rows.filter(r => r.differs).map(r => r.t.id), wide, sheets: sheets.map(s => path.basename(s)) }, null, 1));
if (arg('summary')) fs.appendFileSync(arg('summary'), md + '\n');
console.log(md);
process.exit(problems.length ? 1 : 0);
