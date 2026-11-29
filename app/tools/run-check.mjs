/* Numbers for the run-in-place detector (src/tracking/run-in-place.js, docs/tiny-dash.md), on the playtest rig's bodies through the real tracker.

     cd app && node tools/run-check.mjs                    # the whole table
     node tools/run-check.mjs --jitter 0.006               # with more camera noise (picture widths, one sigma; the rig's usual is 0.0018)
     node tools/run-check.mjs --feetcut                    # the feet cut off by the frame (knees and hips only)
     node tools/run-check.mjs --json out.json

   Per body (an adult and a child) and move:
   - run, jog (the ones it must see): how long after the move began run was first >= 0.1 (median and worst of the trials), how long after it ended
     `stopped` came true (worst: the move is ended at 12 different moments of the step cycle), the steps a second it measured against the one the rig was
     told to do, and the mean `run`;
   - the others (jump, squat, sway, and more: it must NOT see them; the march is the border: 1.5 steps a second for the adult, 2.2 for the child): the share of looks that said running (run >= 0.1) in 3 minutes of the move.
   Not a test (test/run-in-place.test.mjs is); changes nothing. */
import '../test/harness/browser.mjs';
import { register } from 'node:module';
import { writeFileSync } from 'node:fs';
register('../test/harness/hooks.mjs', import.meta.url);
const { trial, detectDelay, stopDelay, runShare, restShare, meanRun, meanSteps, FEET_CUT, RUNNING } = await import('./playtest/run-check.mjs');

const argv = process.argv.slice(2);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : true); };
const jitter = opt('jitter') ? +opt('jitter') : undefined, feetcut = !!opt('feetcut');
const r2 = (v) => v == null ? null : Math.round(v * 100) / 100;
const med = (a) => { a = a.filter(v => v != null).sort((x, y) => x - y); return a.length ? a[Math.floor((a.length - 1) / 2)] : null; };
const max = (a) => a.some(v => v == null) ? null : Math.max(...a);
const TRUE = { adult: { run: 3.2, jog: 2.4 }, child: { run: 3.6, jog: 2.7 } };

const rows = [];
for (const kind of ['adult', 'child']){
  const camera = feetcut ? FEET_CUT[kind] : null;
  for (const move of ['run', 'jog']){
    const det = [], stop = [], sps = [], mr = [], share = [], rest = [];
    for (let k = 0; k < 12; k++){
      const r = trial({ kind, move, seed: 1 + (k % 3), secs: 6 + k * 0.083, jitter, camera });      /* (twelve moments of the step cycle to stop at) */
      det.push(detectDelay(r)); stop.push(stopDelay(r)); sps.push(meanSteps(r)); mr.push(meanRun(r)); share.push(runShare(r, 0.6)); rest.push(restShare(r));
    }
    rows.push({ kind, move, kindOf: 'seen', detectMedian: r2(med(det)), detectWorst: r2(max(det)), stopMedian: r2(med(stop)), stopWorst: r2(max(stop)), steps: r2(med(sps)), stepsTrue: TRUE[kind][move],
      meanRun: r2(med(mr)), shareRunning: r2(med(share)), runningWhileStanding: r2(Math.max(...rest)) });
  }
  for (const move of ['jump', 'tuckjump', 'squat', 'sway', 'lean', 'bend', 'flap', 'tiptoe', 'reach', 'march', 'stand']){
    let n = 0, bad = 0, hopsN = 0;
    for (const seed of [1, 2, 3]){
      const r = trial({ kind, move: move === 'stand' ? null : move, seed, secs: 180, jitter, camera });
      const a = r.frames.filter(f => f.t >= r.t0 && f.t < r.t1);
      n += a.length; bad += a.filter(f => f.run >= RUNNING).length;
    }
    rows.push({ kind, move, kindOf: move === 'march' ? 'march' : 'not-run', shareRunning: r2(bad / n), looks: n });
  }
}
console.log(`${feetcut ? 'FEET CUT OFF  ' : ''}jitter ${jitter ?? 'rig default 0.0018'}   running = run >= ${RUNNING}`);
console.log('SEEN   body   move  detect(med/worst s)  stop(med/worst s)  steps/s (true)   mean run  share running');
for (const r of rows.filter(r => r.kindOf === 'seen')) console.log(' ', r.kind.padEnd(6), r.move.padEnd(5), `${r.detectMedian}/${r.detectWorst}`.padEnd(19), `${r.stopMedian}/${r.stopWorst}`.padEnd(18), `${r.steps} (${r.stepsTrue})`.padEnd(15), String(r.meanRun).padEnd(9), r.shareRunning);
console.log('NOT RUN  body   move       share of looks saying running (3 min x 3 seeds)');
for (const r of rows.filter(r => r.kindOf === 'not-run')) console.log(' ', r.kind.padEnd(6), r.move.padEnd(9), (100 * r.shareRunning).toFixed(2) + ' %');
console.log('MARCH (knee lifts at a walking beat: the adult\'s 1.5 steps a second, the child\'s 2.2): under about 2 steps a second is walking, above it a slow jog');
for (const r of rows.filter(r => r.kindOf === 'march')) console.log(' ', r.kind.padEnd(6), r.move.padEnd(9), (100 * r.shareRunning).toFixed(2) + ' % of looks say running');
if (opt('json')) writeFileSync(String(opt('json')), JSON.stringify({ jitter: jitter ?? 0.0018, feetcut, rows }, null, 1));
