import { writeFileSync } from 'node:fs';
const zones = [
 { id: 'grey-streets', t0: 0, t1: 25, kind: 'zone', energy: 'warm' },
 { id: 'park-and-pond', t0: 25, t1: 50, kind: 'zone', energy: 'build' },
 { id: 'big-balloon', t0: 50, t1: 75, kind: 'zone', energy: 'peak' },
 { id: 'painted-town', t0: 75, t1: 90, kind: 'finale', energy: 'finale' } ];
const special = { 34: 'reach', 58: 'reach', 78: 'reach' };
const moments = [], cues = [];
for (let t = 2; t <= 86; t += 4){ const move = special[t] || 'side'; moments.push({ t, move, kind: 'action' }); cues.push({ t: t - 2, move }); }
for (const [t, what] of [[11, 'triple-paint'], [21, 'golden-fountain'], [32, 'car-parade'], [43, 'paint-buddy'], [54, 'big-balloon-arrives'], [65, 'balloon-giggles'], [76, 'balloon-all-colour'], [87, 'town-zoom-out']]) moments.push({ t, move: 'watch', kind: 'surprise', what });
moments.push({ t: 86.5, move: 'celebrate', kind: 'surprise' });
moments.sort((a, b) => a.t - b.t);
writeFileSync(process.argv[2], JSON.stringify({ secs: 90, short: true, zones, moments, moves: { main: 'side', extra: ['reach'] }, cues }, null, 1));
