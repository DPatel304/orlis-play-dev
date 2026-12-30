/* What the cards over a game share (pause, results): the card and its big buttons. */
import { button, onPick } from './cursor.js';
import { icon } from './brand.js';
import { screen, h } from './page.js';

/* The big buttons carry a picture, so a child who can't read knows which is which: round again, keep playing, home. Each has the hand
   ring (cursor.js fills it, in the colour of whoever waves) and is the one size everywhere. */
export const bigButton = (name, label, cls, fn) => onPick(button(`${icon(name)}<span>${label}</span>`, 'cbtn ringed ' + cls), fn);

/* a card, flat white, over the game: the small kicker, then what it has to say */
export function card(cls){
  const s = screen(cls + ' gamecard');
  const c = h('div', 'gcard');
  s.appendChild(c);
  return { s, c };
}
