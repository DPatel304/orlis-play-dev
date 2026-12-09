#!/usr/bin/env node
/* Does this change need the owner's OK before it lands? (0138, docs/branching.md)

   Usage: node tools/risk-check.mjs <base> [head]     (defaults: head = HEAD)

   Prints one line per reason and exits 1 when the change is big or risky, 0 when it can land on green tests alone.
   Big or risky means any of:
     - it touches a shared system: anything in app/src a Home game uses, anything in app/src no LABS game owns alone,
       the app shell, the phone pad, the creator kit, the server, the build or CI;
     - it touches a Home game (any file a game in GAMES imports, directly or through other files);
     - it removes a file from app/src, or a game from Home or LABS, or changes what is on Home.
   Everything else (a LABS game's own files, a new game added to LABS, tests, docs, mockups, art) is not. */
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 << 20 });
const show = (rev, file) => { try { return git('show', `${rev}:${file}`); } catch { return null; } };

const INDEX = 'app/src/games/index.js';
const ALWAYS_SHARED = [
  /^server\//, /^app\/client\//, /^app\/pad\//, /^app\/pads\//, /^app\/kit\//,
  /^app\/index\.html$/, /^app\/package(-lock)?\.json$/, /^app\/vite[^/]*\.js$/, /^app\/fetch-assets\.mjs$/,
  /^\.github\//, /^tools\/risk-check\.mjs$/,
];

/* The import names in a list such as `export const GAMES = [a, b, makeStory(c)]`, and where each was imported from. */
function lists(src) {
  const from = {};
  for (const m of src.matchAll(/import\s+(\w+)\s+from\s+['"]([^'"]+)['"]/g)) from[m[1]] = m[2];
  const names = (key) => {
    const m = src.match(new RegExp(`export const ${key}\\s*=\\s*\\[([^\\]]*)\\]`));
    return m ? [...m[1].matchAll(/\b(\w+)\b/g)].map(x => x[1]).filter(n => from[n]) : [];
  };
  return { from, GAMES: names('GAMES'), LABS: names('LABS') };
}

/* Every file under app/src reachable by relative imports (static or dynamic, plain strings) from the given files. */
function reach(rev, starts) {
  const seen = new Set(), todo = [...starts];
  while (todo.length) {
    const file = todo.pop();
    if (seen.has(file)) continue;
    const src = show(rev, file);
    if (src == null) continue;
    seen.add(file);
    for (const m of src.matchAll(/(?:from\s+|import\s*\(\s*|import\s+)['"](\.{1,2}\/[^'"]+)['"]/g)) {
      const to = path.posix.normalize(path.posix.join(path.posix.dirname(file), m[1]));
      if (to.startsWith('app/src/')) todo.push(to);
    }
  }
  return seen;
}

export function check(base, head = 'HEAD') {
  const reasons = [];
  const changes = git('diff', '--name-status', '-M', base, head).trim().split('\n').filter(Boolean)
    .map(l => { const [s, ...p] = l.split('\t'); return { status: s[0], files: p }; });

  const games = (rev) => {
    const src = show(rev, INDEX) || '';
    const l = lists(src);
    const abs = (n) => path.posix.normalize(path.posix.join('app/src/games', l.from[n]));
    return { GAMES: l.GAMES.map(abs), LABS: l.LABS.map(abs) };
  };
  const was = games(base), now = games(head);

  // What is on Home, and what was taken out of LABS.
  if (was.GAMES.join() !== now.GAMES.join()) reasons.push('changes which games are on Home (GAMES in app/src/games/index.js)');
  for (const f of was.LABS) if (!now.LABS.includes(f) && !now.GAMES.includes(f)) reasons.push(`takes ${f} out of LABS`);

  // Files a Home game uses, at either end (so a file a Home game stops using still counts).
  const home = new Set([...reach(base, was.GAMES), ...reach(head, now.GAMES)]);
  const labsOnly = new Set([...reach(base, was.LABS), ...reach(head, now.LABS)].filter(f => !home.has(f)));

  let used;                                          // files the app reaches at all, worked out once if needed
  for (const { status, files } of changes) {
    for (const f of files) {
      if (status === 'D' && f.startsWith('app/src/')) { reasons.push(`removes ${f}`); continue; }
      if (status === 'R' && f === files[0] && f.startsWith('app/src/') && (home.has(f) || !labsOnly.has(f))) { reasons.push(`moves ${f}`); continue; }
      if (ALWAYS_SHARED.some(r => r.test(f))) { reasons.push(`touches shared ${f}`); continue; }
      if (f === INDEX) continue;                       // judged above, by what its lists did
      if (!f.startsWith('app/src/')) continue;         // tests, docs, mockups, art, tools
      if (home.has(f)) { reasons.push(`touches ${f}, which a Home game uses`); continue; }
      if (labsOnly.has(f)) continue;                   // a LABS game's own file
      const newGameFile = status === 'A' && /^app\/src\/(games|stories)\//.test(f);
      const unusedGameFile = /^app\/src\/(games|stories)\//.test(f) && !(used ??= reach(head, ['app/src/main.js'])).has(f);
      if (newGameFile || unusedGameFile) continue;     // a new file, or one no game lists any more
      reasons.push(`touches shared ${f}`);
    }
  }
  return [...new Set(reasons)];
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [base, head = 'HEAD'] = process.argv.slice(2);
  if (!base) { console.error('usage: node tools/risk-check.mjs <base> [head]'); process.exit(2); }
  const reasons = check(base, head);
  if (reasons.length) { console.log(reasons.map(r => `- ${r}`).join('\n')); process.exit(1); }
  console.log('Small change: no owner OK needed.');
}
