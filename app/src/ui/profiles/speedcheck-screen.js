/* The Speed check's screens (Settings > Testing > Speed check, owner only): a start card, a small progress panel over the game while it runs
   (Esc stops), and one result card with the plain-text report, copied for the owner to paste to the assistant. The runner and the report are
   in speedcheck.js. Nothing is sent anywhere. */
import { screen, h, orlisWord } from '../../toolbox/page.js';
import { fadeOutLayer, placeOver } from '../../toolbox/transition.js';
import { button, onPick } from '../../toolbox/cursor.js';
import { homeButton } from '../../toolbox/brand.js';
import { sfx } from '../../audio/sound.js';
import { toast } from '../../toolbox/toast.js';
import { copyText } from '../../toolbox/clip.js';
import { runSpeedCheck, summarise, verdict, SPEED_GAMES, SECS } from './speedcheck.js';
import { verdict3d, SECS_3D } from './speedcheck3d.js';

const small = (label, fn, cls = '') => onPick(button(label, 'setbtn ' + cls), fn);
const esc = (t) => String(t).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
let running = false;

export function openSpeedCheck({ under = null, reopen = null } = {}){
  if (running) return null;
  const s = screen('dim'); s.style.zIndex = 5; s.classList.add('setscreen', 'setsheet', 'speedscreen');
  const card = h('div', 'setcard');
  const close = () => { sfx.back?.(); fadeOutLayer(s); };           /* (Settings, which it replaced, fades back as it goes) */
  placeOver(s, under);
  const home = homeButton(close, 'Settings'); home.classList.add('close');
  s.appendChild(home);
  const head = h('div', 'sethead'); head.append(orlisWord('Speed check', 'h2'));
  const mins = Math.ceil(SPEED_GAMES.length * (SECS + 5) / 60);
  const body = h('div', 'speedintro');
  body.innerHTML = `<p>Plays each of the ${SPEED_GAMES.length} games for about ${SECS} seconds with test players, camera off. About ${mins} minutes.</p>
    <p>If a camera is connected, it then does a second pass with the camera looking too. About ${mins} minutes more.</p>
    <p>Last, a 3D check: the playroom with four runners, drawn in 3D for about ${SECS_3D} seconds, to see whether this PC runs 3D smoothly.</p>
    <p>Keep this window in front and leave the computer alone. At the end you get one card, and the report is copied: paste it to Claude. Nothing is sent anywhere.</p>`;
  const bar = h('div', 'tunebar');
  bar.append(small('Start', () => { sfx.select?.(); if (under) under.remove(); fadeOutLayer(s); go(reopen); }, 'go'), small('Not now', close));
  card.append(head, body, bar); s.appendChild(card);
  return s;
}

async function go(reopen = null){
  running = true;
  const panel = h('div', 'speedpanel'); panel.setAttribute('role', 'status');
  panel.innerHTML = '<b>Speed check</b><span class="spwhat">Starting…</span><span class="spbar"><i></i></span><span class="spleft"></span><span class="spkey">Press Esc to stop</span>';
  const stop = document.createElement('button'); stop.className = 'spstop'; stop.textContent = 'Stop'; panel.appendChild(stop);
  document.body.appendChild(panel);
  let halted = false;
  const onKey = (e) => { if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); halted = true; } };
  addEventListener('keydown', onKey, true); stop.addEventListener('click', () => { halted = true; });
  const q = (c) => panel.querySelector(c);
  const onProgress = (st) => {
    const three = st.phase === '3d';
    q('.spwhat').textContent = three ? `3D check: the playroom with four runners, game ${st.done + 1} of ${st.total}` : `${st.name} (camera ${st.pass}), game ${st.done + 1} of ${st.total}`;
    const per = 1 / st.total, inGame = three ? 1 - st.left / (SECS_3D + 1.5) : st.phase === 'play' ? 1 - st.left / (SECS + 2) : 0;
    q('.spbar i').style.width = Math.round(100 * Math.min(1, (st.done + Math.max(0, inGame)) * per)) + '%';
    q('.spleft').textContent = st.phase === 'play' || three ? `${st.left} s left in this game` : 'Getting the game ready…';
  };
  let res = null, err = null;
  try { res = await runSpeedCheck({ onProgress, stopped: () => halted, ids: window.__speedGames, secs: window.__speedSecs });   /* (__speedGames, __speedSecs: handles for tools/tuning-shots.mjs, to run a few games or a short check) */ }
  catch (e){ err = e; }
  removeEventListener('keydown', onKey, true); panel.remove(); running = false;
  if (err){ toast(`Speed check could not run: ${err.message || err}`, { ms: 6000, bad: true }); return; }
  showResult(res, halted, reopen);
}

/* the result card: a row a game, camera off and on side by side, and the report to copy */
export function showResult(res, stopped = false, reopen = null){
  const s = screen('dim'); s.style.zIndex = 5; s.classList.add('setscreen', 'setsheet', 'speedscreen', 'speedresult');
  const card = h('div', 'setcard');
  const close = () => { sfx.back?.(); fadeOutLayer(s); if (reopen) reopen(); };      /* (back to Settings, where it started) */
  const home = homeButton(close, 'Settings'); home.classList.add('close');
  s.appendChild(home);
  const head = h('div', 'sethead'); head.append(orlisWord(stopped ? 'Speed check (stopped)' : 'Speed check', 'h2'));
  card.appendChild(head);
  const by = new Map();
  for (const r of res.runs){ if (!by.has(r.id)) by.set(r.id, { name: r.name }); by.get(r.id)[r.pass] = { r, s: r.error ? null : summarise(r) }; }
  const cell = (x) => {
    if (!x) return '<td class="spna">-</td>';
    if (!x.s) return `<td class="spna" title="${esc(x.r.error || '')}">no result</td>`;
    const v = verdict(x.s);
    return `<td class="sp-${v}"><b>${x.s.fps.toFixed(0)}</b> fps<small>${v}</small></td>`;
  };
  const rows = [...by.values()].map(g => {
    const x = g.off && g.off.s ? g.off.s : g.on && g.on.s;
    return `<tr><th>${esc(g.name)}</th>${cell(g.off)}${res.camera ? cell(g.on) : ''}<td>${x ? `${x.typical.toFixed(1)} / ${x.p95.toFixed(1)} ms` : '-'}</td><td>${x ? `${x.draw.avg.toFixed(1)} ms` : '-'}</td><td>${x ? x.slow30 : '-'}</td></tr>`;
  }).join('');
  const t = h('div', 'speedtable');
  t.innerHTML = `<table><thead><tr><th>Game</th><th>Camera off</th>${res.camera ? '<th>Camera on</th>' : ''}<th>Frame: typical / slowest 5%</th><th>Draw</th><th>Stutters</th></tr></thead><tbody>${rows}</tbody></table>`;
  const th = res.three, t3 = h('div', 'tunehelp');
  t3.textContent = !th ? '' : th.ok && th.stats ? `3D playroom: ${th.stats.fps.toFixed(0)} frames a second, ${verdict3d(th)}; picture quality tier ${th.tier} of 0 to ${th.tiers - 1}.` : `3D playroom: ${th.reason || 'no result'}`;
  const sub = h('div', 'tunehelp', res.camera ? 'Both passes done.' : `Camera pass not done: ${res.cameraNote || 'no camera'}.`);
  const status = h('span', 'tunestatus', 'Copying the report…');
  const bar = h('div', 'tunebar');
  const copy = small('Copy report', async () => {
    sfx.select?.();
    const ok = await copyText(res.text); status.textContent = ok ? 'Report copied. Paste it to Claude.' : 'Could not copy: select the text below.';
  }, 'go');
  bar.append(copy, small('Close', close), status);
  const pre = h('pre', 'speedtext'); pre.textContent = res.text;
  card.append(sub, t3, t, bar, pre); s.appendChild(card);
  copyText(res.text).then(ok => { status.textContent = ok ? 'Report copied. Paste it to Claude.' : 'Press Copy report.'; });
  return s;
}
