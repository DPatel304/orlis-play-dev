/* Single camera against two cameras on the synthetic two-view rig (tools/playtest/twoview.mjs, twocmp.mjs); the numbers behind docs/two-cameras.md.

     cd app && node tools/twocam-sim.mjs [--seeds 1,2,3] [--only hidden-child,crossing] [--calibrated] [--json out.json] [--md]
       --calibrated   start from the true layout (as after the walk-around step); default: the layout the owner is asked for (1 m, parallel), with the
                      tracker's own slow refinement while it plays
   No camera, no picture: points only. Deterministic for a seed. */
import '../test/harness/browser.mjs';
import { register } from 'node:module';
import { writeFileSync } from 'node:fs';
register('../test/harness/hooks.mjs', import.meta.url);

const argv = process.argv.slice(2);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : true); };
const { pose } = await import('../src/tracking/pose.js');
const rig = await import('./playtest/rig.mjs');
const cmp = await import('./playtest/twocmp.mjs');
const seeds = String(opt('seeds', '1,2,3')).split(',').map(Number), only = opt('only') ? String(opt('only')).split(',') : null, calibrated = opt('calibrated') === true ? 'truth' : (opt('calibrated') || 'walk');
const fx = (v, d = 1) => v == null || !Number.isFinite(v) ? '-' : (Math.round(v * 10 ** d) / 10 ** d).toString();
const sum = (a, f) => a.reduce((s, x) => s + (f(x) || 0), 0);
const mean = (a, f) => { const v = a.map(f).filter(x => x != null && Number.isFinite(x)); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };

const on = (opt('switches') && opt('switches') !== true ? String(opt('switches')).split(',') : []);
const results = { seeds, calibrated, switches: on, scenarios: [], schedule: cmp.scheduleTable() };
const lines = [];
const log = (s = '') => { lines.push(s); console.log(s); };

log('## The schedule alone (30 fps cameras, 14 s per mode)\n');
log('| mode | camera A looks/s | camera B looks/s | cost vs one camera |\n|---|---|---|---|');
for (const r of results.schedule) log(`| ${r.mode} | ${fx(r.A)} | ${fx(r.B)} | ${fx(r.cost, 2)}x |`);

for (const sc of cmp.scenarios(rig)){
  if (only && !only.includes(sc.id)) continue;
  const rows = [];
  for (const dual of [false, true]) rows.push({ dual, rs: seeds.map(seed => cmp.run({ pose, rig, sc, seed, dual, calibrated, on })) });
  results.scenarios.push({ id: sc.id, lineup: sc.lineup, secs: sc.secs, rows: rows.map(r => ({ dual: r.dual, rs: r.rs.map(({ tc, ...x }) => x) })) });
  log(`\n### ${sc.id} (${sc.lineup}, ${sc.secs} s, ${seeds.length} seeds)\n`);
  log(`| | hidden-child loss | identity swaps (wrong-who looks) | dropouts | wrist error (H) | wrist jitter drawn (H/s) | lag vs truth (ms) | looks/s A | looks/s B | longest gap between looks (ms) |`);
  log(`|---|---|---|---|---|---|---|---|---|---|`);
  for (const { dual, rs } of rows){
    log(`| ${dual ? 'two cameras' : 'one camera'} | ${sc.window ? fx(mean(rs, r => r.hiddenLoss) * 100, 0) + '%' : '-'} | ${sum(rs, r => r.swaps)} (${sum(rs, r => r.wrongLooks)}) | ${sum(rs, r => r.dropouts)} | ${fx(mean(rs, r => r.wristErr), 4)} | ${fx(mean(rs, r => r.jitterDrawn), 3)} | ${sc.lag ? fx(mean(rs, r => r.lagMs), 0) : '-'} | ${fx(mean(rs, r => r.looksA))} | ${fx(mean(rs, r => r.looksB))} | ${fx(mean(rs, r => r.maxGapMs), 0)} |`);
  }
  const d = rows[1].rs;
  const st = d.map(r => r.final && r.final.stats).filter(Boolean);
  log(`\ntwo cameras: ended ${d.map(r => r.final.status).join(', ')}; calibration error ${d.map(r => r.final.err == null ? '-' : fx(r.final.err * 100, 2) + '%').join(', ')}; joints filled in from B ${sum(st, s => s.filled)}, fused ${sum(st, s => s.fused)}, bodies added from B ${sum(st, s => s.bOnly)}`);
  const mt = {}; for (const r of d) for (const [k, v] of Object.entries(r.modes || {})){ mt[k] = mt[k] || { A: 0, B: 0 }; mt[k].A += v.A; mt[k].B += v.B; }
  log(`looks by mode (all seeds): ` + Object.entries(mt).map(([k, v]) => `${k} A ${v.A} B ${v.B}`).join('; '));
}
if (opt('json') && opt('json') !== true) writeFileSync(String(opt('json')), JSON.stringify(results, null, 1));
