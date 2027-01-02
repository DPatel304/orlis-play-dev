/* Game counts (Settings > Testing, the owner's alone): one table of how each game does on this TV (services/game-counts.js). Nothing is sent anywhere. */
import { screen, h, orlisWord } from '../../toolbox/page.js';
import { fadeOutLayer, placeOver } from '../../toolbox/transition.js';
import { homeButton } from '../../toolbox/brand.js';
import { sfx } from '../../audio/sound.js';
import { byId } from '../../games/index.js';
import { creations } from '../../create/creations.js';
import { gameCounts } from '../../services/game-counts.js';

const share = (n, of) => (of ? `${n} (${Math.min(100, Math.round(100 * n / of))}%)` : String(n));

export function openCounts({ under = null } = {}){
  const s = screen('dim'); s.style.zIndex = 5; s.classList.add('setscreen', 'setsheet');
  const card = h('div', 'setcard'), head = h('div', 'sethead'), wrap = h('div', 'speedtable'), table = h('table'), body = h('tbody');
  placeOver(s, under);
  /* (the page has no buttons to step through, so the remote's Up and Down scroll it) */
  const keys = (e) => { const d = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (d) s.scrollBy({ top: d * s.clientHeight / 3, behavior: 'smooth' }); };
  const home = homeButton(() => { removeEventListener('keydown', keys); sfx.back?.(); fadeOutLayer(s); }, 'Settings'); home.classList.add('close');
  addEventListener('keydown', keys);
  const line = (cells, top = false) => { const r = h('tr'); cells.forEach((t, i) => { const c = h(i && !top ? 'td' : 'th'); c.textContent = t; r.appendChild(c); }); return r; };
  const names = new Map(creations.items.map(c => ['made:' + c.id, c.name])), top = h('thead'), all = gameCounts();
  top.appendChild(line(['Game', 'Started', 'Finished', 'Played again', 'Heart'], true));
  for (const g of all) body.appendChild(line([byId(g.id)?.name || names.get(g.id) || g.id, String(g.started), share(g.finished, g.started), share(g.again, g.finished), g.heart ? 'Yes' : '']));
  head.append(orlisWord('Game counts', 'h2')); table.append(top, body); wrap.append(table);
  card.append(head, h('div', 'tunehelp', all.length ? 'Totals on this TV only, never who played.' : 'Play a game and its counts show here.'), ...(all.length ? [wrap] : []));
  s.append(home, card);
  return s;
}
