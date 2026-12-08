import { writeFileSync } from 'node:fs';
const zones = [
 { id: 'sunny-sky', t0: 0, t1: 25, kind: 'zone', energy: 'warm' },
 { id: 'cloud-bank', t0: 25, t1: 50, kind: 'zone', energy: 'build' },
 { id: 'grumbles', t0: 50, t1: 75, kind: 'zone', energy: 'peak' },
 { id: 'rainbow', t0: 75, t1: 90, kind: 'finale', energy: 'finale' } ];
const special = { 22: 'reach', 34: 'reach', 46: 'reach', 58: 'clap', 66: 'clap', 70: 'reach', 78: 'clap', 82: 'reach' };
const moments = [], cues = [];
for (let t = 2; t <= 86; t += 4){ const move = special[t] || 'side'; moments.push({ t, move, kind: 'action' }); cues.push({ t: t - 2, move }); }
for (const [t, what] of [[11, 'triple-star'], [21, 'super-star-glows'], [32, 'balloon-snake'], [43, 'star-buddy'], [54, 'grumbles-arrives'], [65, 'grumbles-giggles'], [76, 'grumbles-smiles'], [87, 'rainbow-arch']]) moments.push({ t, move: 'watch', kind: 'surprise', what });
moments.push({ t: 86.5, move: 'celebrate', kind: 'surprise' });
moments.sort((a, b) => a.t - b.t);
writeFileSync(process.argv[2], JSON.stringify({ secs: 90, short: true, zones, moments, moves: { main: 'side', extra: ['reach', 'clap'] }, cues }, null, 1));
