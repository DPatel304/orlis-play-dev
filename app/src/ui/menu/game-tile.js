/* What every game's tile wears, on Home and on the wall (game-wall.js): its colours and name, the heart, who made it, a PlayPad mark, and a download mark on another family's game not here yet. */
import { h } from '../../toolbox/page.js';
import { icon } from '../../toolbox/brand.js';
import { iconEl } from '../../toolbox/icons.js';
import { iconOf } from '../../toolbox/game-icon.js';
import { needsTablet } from './home-model.js';
import { hearted, toggleHeart } from '../../toolbox/hearts.js';
import { makerFace } from '../../create/maker.js';
import { sfx } from '../../audio/sound.js';
import { color } from '../../games/assets/palette.js';

/* item: { kind, g, made };  busy(): a game is being picked, so a click on the heart does nothing */
export function dressTile(el, { kind, g, made }, busy = () => false){
  const { cols } = iconOf(g);
  el.style.setProperty('--c1', cols[0]); el.style.setProperty('--c2', cols[1] || cols[0]);
  el.querySelector('.hname').textContent = g.name;
  if (g.name.length > 15) el.classList.add('hlong');      /* (long names a touch smaller, so they never run to a third line) */
  /* the heart (hearts.js): shown on a hearted game; with a mouse, a faint one shows on the tile under the pointer and a click on it hearts the game without starting it */
  if (kind === 'game' && !g.discover){
    const hb = h('span', 'hheart'); hb.setAttribute('role', 'button'); hb.innerHTML = icon('heart');
    const paintHeart = () => { const on = hearted(g.id); el.classList.toggle('loved', on); hb.setAttribute('aria-label', on ? `Loved: ${g.name}` : `Love ${g.name}`); hb.setAttribute('aria-pressed', on ? 'true' : 'false'); };
    const press = (e) => { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); };
    hb.addEventListener('pointerdown', press, true); hb.addEventListener('pointerup', press, true);
    hb.addEventListener('click', (e) => { press(e); if (busy()) return; toggleHeart(g.id); paintHeart(); sfx.select?.(); }, true);
    paintHeart(); el.appendChild(hb);
  }
  if (made && !g.made.shared){ const by = h('span', 'mkby'); by.setAttribute('aria-label', 'Made by us'); by.appendChild(makerFace(g.made.makerId, 96)); el.appendChild(by); }
  if (needsTablet(g)){ const b = h('span', 'tabmark'); b.setAttribute('role', 'img'); b.setAttribute('aria-label', 'Needs an Orlis PlayPad'); b.appendChild(iconEl('tabletgrip', 96, color('shade.ink'))); el.appendChild(b); }
  if (kind === 'game' && g.discover) el.insertAdjacentHTML('beforeend', `<span class="getpill dl" aria-label="Downloads when played">${icon('get')}</span><span class="gotbar"><i></i></span>`);
}
