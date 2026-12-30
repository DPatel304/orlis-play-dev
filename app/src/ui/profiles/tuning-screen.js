/* Settings > Tuning (owner only, where the Testing switches are): a slider for each number the owner may want to feel out by hand, grouped by area
   (the hands, then each play game). Each slider starts at today's value, shows the value it has and the one it started at, and has its own Reset.
   "Copy my tuning" puts the changed values on the clipboard as plain text for the owner to paste to the assistant. Kept on this PC only
   (tracking/tuning.js); nothing is sent anywhere. */
import { screen, h, orlisWord } from '../../toolbox/page.js';
import { fadeOutLayer, placeOver } from '../../toolbox/transition.js';
import { button, onPick } from '../../toolbox/cursor.js';
import { homeButton } from '../../toolbox/brand.js';
import { sfx } from '../../audio/sound.js';
import { toast } from '../../toolbox/toast.js';
import { TUNING, AREAS, tune, setTune, resetTune, resetAllTunes, changedTunes, tuningText } from '../../tracking/tuning.js';
import { copyText } from '../../toolbox/clip.js';

const num = (v) => String(+(+v).toFixed(4));
const build = () => typeof __BUILD__ === 'string' ? __BUILD__ : 'dev';

export function openTuning({ under = null } = {}){
  const s = screen('dim'); s.style.zIndex = 5; s.classList.add('setscreen', 'setsheet', 'tunescreen');
  const card = h('div', 'setcard');
  const close = () => { sfx.back?.(); fadeOutLayer(s); };
  placeOver(s, under);          /* (it replaces Settings, which comes back as this closes) */
  const home = homeButton(close, 'Settings'); home.classList.add('close');
  s.appendChild(home);
  const head = h('div', 'sethead'); head.append(orlisWord('Tuning', 'h2'));
  card.appendChild(head);
  const small = (label, fn, cls = '') => onPick(button(label, 'setbtn ' + cls), fn);

  const intro = h('div', 'tunehelp', 'Move a slider to feel the game differently. Hands change at once; a game uses its numbers from the next round. Kept on this PC only.');
  const bar = h('div', 'tunebar');
  const status = h('span', 'tunestatus');
  const copy = small('Copy my tuning', async () => {
    sfx.select?.();
    const ok = await copyText(tuningText({ build: build() }));
    toast(ok ? 'Tuning copied. Paste it to Claude.' : 'Could not copy: select the text on screen instead.', { ms: 4000, bad: !ok });
  }, 'go');
  const resetAll = small('Reset all', () => { sfx.select?.(); resetAllTunes(); refresh(); }, 'danger');
  bar.append(copy, resetAll, status);
  card.append(intro, bar);

  const rows = [];
  for (const area of AREAS){
    card.appendChild(h('div', 'setgroup', area));
    for (const t of TUNING.filter(x => x.area === area)){
      const r = h('div', 'setrow tunerow');
      const nm = h('span', 'setname', t.label); nm.appendChild(h('span', 'sethint', t.tip));
      const c = h('div', 'setctl');
      const sl = document.createElement('input');
      sl.type = 'range'; sl.min = t.min; sl.max = t.max; sl.step = t.step; sl.value = tune(t.key); sl.className = 'setslider'; sl.setAttribute('aria-label', t.label);
      const val = h('span', 'setval tuneval'), was = h('span', 'tunewas');
      const undo = small('Reset', () => { sfx.select?.(); resetTune(t.key); refresh(); });
      sl.addEventListener('input', () => { setTune(t.key, +sl.value); refresh(); });
      c.append(sl, val, was, undo);
      r.append(nm, c); card.appendChild(r);
      rows.push({ t, sl, val, was, undo, r });
    }
  }
  const refresh = () => {
    for (const { t, sl, val, was, undo, r } of rows){
      const v = tune(t.key), moved = v !== t.def;
      if (+sl.value !== v) sl.value = v;
      val.innerHTML = `${num(v)}${t.unit === 'x' ? ' x' : ''}<small>${t.unit && t.unit !== 'x' ? t.unit : ''}</small>`;
      was.textContent = moved ? `was ${num(t.def)}` : 'usual';
      undo.style.visibility = moved ? 'visible' : 'hidden';
      r.classList.toggle('changed', moved);
    }
    const n = changedTunes().length;
    status.textContent = n ? `${n} changed` : 'All at the usual values';
    resetAll.style.visibility = n ? 'visible' : 'hidden';
  };
  refresh();
  s.appendChild(card);
  return s;
}
