/* The Create tab (decisions 0057, 0059; the look is docs/create-mockup.html): a big "Make a game" banner with Cubo, filling the screen's width,
   and under it the family's three slots. A filled slot shows the game's cover (its world and piece) with the maker's face and opens
   Play / Change / Remove (Remove asks "Sure?"); an empty one is dashed. With all three used, "Make a game" says so and starts nothing.

   This is Cubo's Create's start screen (decision 0060): the banner is Cubo waving you in ("Touch and hold Cubo to start"; the page reads
   the hands, and calls hold(progress) so a ring fills round him), and the games row is the three slots.

   createHome({ items, onMake(), onPlay(c), onChange(c), onRemove(c), message }) gives the element to put on the page; list changes call
   its update(items), tick(dt) animates Cubo, nope() shakes the banner (slots full). The remote's arrows and OK, and the mouse, work on every button here. */
import { button, onPick } from './cursor.js';
import { h, screen } from './screens.js';
import { sfx } from '../audio/sound.js';
import { icon } from './brand.js';
import { cuboFigure } from './avatar-art.js';
import { reduced } from './reduced.js';
import { madeCover } from '../create/made-game.js';
import { makerFace, makerName } from '../create/maker.js';
import { slotsOf, usedOf, MAX_SLOTS, makeCard } from '../create/slots.js';

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* where a game is on its way to every family (0249): the server's word, on its card */
const SHARED = { waiting: 'Being checked, then every family can play it', live: 'Every family can play it' };

export function createHome({ items = [], onMake = () => {}, onPlay = () => {}, onChange = () => {}, onRemove = async () => {}, say = () => {} } = {}){
  const root = h('div', 'chome');
  let list = items, pop = null;

  /* ---------- the big card ---------- */
  function make(){
    const card = makeCard(list);
    if (!card.starts){ nope(); return; }      /* (the landing's own line says why, once: no toast repeats it) */
    sfx.select(); onMake();
  }
  const hero = onPick(button('', 'chero'), make);
  hero.classList.add('focus');
  const heroLbl = hero.querySelector('.lbl');
  /* Cubo, the whole of him, waving you in (his canvas is drawn by tick; the ring round him fills as a hand is held on him) */
  const cubo = h('span', 'chcubo'), cv = document.createElement('canvas'); cv.width = 512; cv.height = 512; cv.setAttribute('aria-hidden', 'true');
  cubo.append(h('span', 'chring'), cv);
  heroLbl.append(cubo, h('span', 'chtext'));
  let clock = 0;
  const heroText = heroLbl.querySelector('.chtext');

  /* ---------- our games: the three slots ---------- */
  const lab = h('div', 'crowlab'); lab.innerHTML = '<b>Our games</b><small></small>';
  const slots = h('div', 'cslots');

  function slotButton(s){
    if (s.kind === 'empty'){
      const b = onPick(button(`<span class="cplus">${icon('plus')}</span><span>Make a game</span>`, 'cslot empty'), make);
      b.setAttribute('aria-label', 'Make a game');
      return b;
    }
    const c = s.c, b = onPick(button('', 'cslot full'), () => { sfx.select(); open(c); });
    b.setAttribute('aria-label', `${c.name}: play, change or remove`);
    const url = madeCover(c, 720, 720, { title: true });      /* (a square cover with its name in the art, as Home's tiles, 0100) */
    if (url) b.style.backgroundImage = `url(${url})`;
    b.querySelector('.lbl').replaceWith(h('span', 'cslotname'));
    b.querySelector('.cslotname').textContent = c.name;
    const by = h('span', 'cby'); by.appendChild(makerFace(c.makerId, 96)); b.appendChild(by);
    if (c.pending) b.appendChild(h('span', 'cwait', 'Saving…'));
    return b;
  }

  /* ---------- a game opened: Play / Change / Remove ---------- */
  function closePop(){ if (pop){ pop.remove(); pop = null; } }
  function open(c){
    closePop();
    pop = screen('dim fpopwrap'); pop.style.zIndex = 6;
    const card = h('div', 'fpop cgamepop');
    const head = h('div', 'cgphead');
    const pic = h('div', 'cgpcover'); const url = madeCover(c); if (url) pic.style.backgroundImage = `url(${url})`;
    const names = h('div', 'cgpnames'); names.append(h('h2', ''), h('p', 'cgpby'));
    names.querySelector('h2').textContent = c.name;
    const by = names.querySelector('.cgpby'); by.append(makerFace(c.makerId, 64)); by.append(`Made by ${makerName(c.makerId) || 'us'}`);
    names.append(h('p', 'cgpby cgpat', SHARED[c.shared] || 'Only your family plays it'));
    head.append(pic, names);
    const btns = h('div', 'cgpbtns');
    const rm = onPick(button('Remove', 'setbtn danger'), async () => {
      if (!rm.classList.contains('sure')){ sfx.select(); rm.classList.add('sure'); rm.querySelector('.lbl').textContent = 'Sure? Remove'; return; }
      try { await onRemove(c); } catch (e){ say(e.message || 'That didn’t work.', true); return; }
      sfx.back?.(); closePop();
    });
    btns.append(
      onPick(button(`${icon('play')}<span>Play</span>`, 'setbtn go focus'), () => { closePop(); onPlay(c); }),
      onPick(button(`${icon('pencil')}<span>Change</span>`, 'setbtn'), () => { closePop(); onChange(c); }),
      rm);
    card.append(head, btns);
    pop.appendChild(card);
    pop.addEventListener('pointerdown', (e) => { if (e.target === pop){ sfx.back?.(); closePop(); } });
  }

  function draw(){
    const card = makeCard(list);
    hero.classList.toggle('full', card.full);
    heroText.innerHTML = `<b>Make a game</b><span>${esc(card.full ? card.line : 'Touch and hold Cubo to start')}</span>`;      /* (0102: the landing's own words; the builder's spoken line is the flow's) */
    hero.setAttribute('aria-label', card.full ? `Make a game. ${card.line}` : 'Make a game');
    lab.querySelector('small').textContent = `${usedOf(list)} of ${MAX_SLOTS}`;
    slots.innerHTML = '';
    for (const s of slotsOf(list)) slots.appendChild(slotButton(s));
  }
  draw();

  /* Cubo waves (still, with reduced motion) */
  function tick(dt){
    clock += dt;
    if (root.classList.contains('hide')) return;          /* (the page is hidden - Cubo's Create has the screen - and nobody can see him wave) */
    const c = cv.getContext && cv.getContext('2d');
    if (!c) return;
    c.clearRect(0, 0, cv.width, cv.height);
    cuboFigure(c, cv.width / 2, cv.height * 0.97, cv.height * 0.92, reduced() ? 'stand' : 'wave', reduced() ? 0 : clock, null, { talk: false });
  }
  const hold = (k) => { hero.style.setProperty('--hold', `${Math.round(Math.max(0, Math.min(1, k)) * 100)}%`); hero.classList.toggle('held', k > 0); };
  const nope = () => { sfx.back?.(); hero.classList.add('shake'); setTimeout(() => hero.classList.remove('shake'), 500); };

  root.append(hero, lab, slots);
  Object.defineProperty(root, 'open', { get: () => !!pop });
  /* where Cubo is on the banner (a hand held on him starts it) */
  const cuboRect = () => (hero.isConnected && !hero.classList.contains('hide') ? cubo.getBoundingClientRect() : null);
  return Object.assign(root, { update(next){ list = next; draw(); }, closePop, tick, hold, nope, cuboRect });
}
