/* The pacing checker (decision 0070), from the command line: reads a game's timeline and reports every rule it breaks.

     cd app && node tools/pacing-check.mjs tiny-dash          # the game's own timeline (a game exports `timeline()`; every Run game does)
     node tools/pacing-check.mjs path/to/timeline.json        # a timeline in a file (a Game Brief's table, before the game is built)
     node tools/pacing-check.mjs rules                        # the table of rules and their numbers
     node tools/pacing-check.mjs list                         # the games that can be checked
     node tools/pacing-check.mjs tiny-dash --json             # the report as data;  --timeline prints the timeline itself;  --all lists every broken spot (else the first 8 of each rule)

   Exit code 1 if any rule fails (warnings do not fail). The format of a timeline and the rules: src/games/pacing.js and docs/game-recipe.md. Not a test; it changes nothing. */
import '../test/harness/browser.mjs';
import { register } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
register('../test/harness/hooks.mjs', import.meta.url);

const { checkTimeline, formatReport, rulesTable } = await import('../src/games/pacing.js');
const argv = process.argv.slice(2), flag = (n) => argv.includes('--' + n);
const what = argv.find(a => !a.startsWith('--'));

if (!what || what === 'help' || flag('help')){ console.log('usage: node tools/pacing-check.mjs <game-id | timeline.json | rules | list> [--json] [--timeline] [--all]'); process.exit(what ? 0 : 2); }
if (what === 'rules'){ console.log(rulesTable()); process.exit(0); }

const { GAMES, LABS, byId } = await import('../src/games/index.js');
const withTimeline = () => [...GAMES, ...LABS].filter(g => typeof g.timeline === 'function').map(g => g.id);
if (what === 'list'){ console.log(withTimeline().join('\n') || '(no game exports a timeline yet)'); process.exit(0); }

let name = what, tl;
if (/\.json$/.test(what) && existsSync(resolve(what))){
  tl = JSON.parse(readFileSync(resolve(what), 'utf8')); name = what;
} else {
  const g = byId(what);
  if (!g){ console.error(`no game "${what}" and no file of that name`); process.exit(2); }
  if (typeof g.timeline !== 'function'){ console.error(`${what} has no timeline yet (games that do: ${withTimeline().join(', ') || 'none'})`); process.exit(2); }
  tl = g.timeline();
}
if (flag('timeline')){ console.log(JSON.stringify(tl, null, 1)); process.exit(0); }
const report = checkTimeline(tl);
console.log(flag('json') ? JSON.stringify(report, null, 1) : formatReport(name, report, { all: flag('all') }));
process.exit(report.ok ? 0 : 1);
