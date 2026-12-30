/* What a game is shown by: its line, its icon and its look, from what its orlis.json says. */
import { about } from '../games/index.js';
import { h } from './page.js';

/* A line about a game: its own `blurb`, or its Store entry's. */
export const blurbOf = (g) => about(g).blurb || g?.store?.blurb || '';
/* The pictures a game's icon can be (`icon: { cols, glyph }`), in the cube's style: a rounded square in two colours, a simple white picture on it. */
const GLYPHS = {
  balloon: '<path d="M50 14c15 0 25 11 25 26 0 17-14 30-25 33-11-3-25-16-25-33 0-15 10-26 25-26z" fill="#fff"/><path d="M46 73h8l-4 6z" fill="#fff"/><path d="M50 79c-5 6 5 9 0 16" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="41" cy="31" rx="5" ry="8" transform="rotate(-25 41 31)" fill="#000" opacity=".12"/>',
  rocket: '<path d="M50 10c11 9 16 24 16 40 0 9-2 17-5 24H39c-3-7-5-15-5-24 0-16 5-31 16-40z" fill="#fff"/><circle cx="50" cy="40" r="7" fill="#000" opacity=".16"/><path d="M34 56l-11 16 13-3zM66 56l11 16-13-3z" fill="#fff"/><path d="M43 78h14l-7 12z" fill="#fff" opacity=".8"/>',
  boat: '<path d="M18 60h64l-10 16H28z" fill="#fff"/><path d="M50 18v38H24z" fill="#fff"/><path d="M54 26v30h20z" fill="#fff" opacity=".85"/>',
  note: '<ellipse cx="38" cy="72" rx="12" ry="9" transform="rotate(-20 38 72)" fill="#fff"/><path d="M47 70V20l26 8v12l-20-6v36" fill="#fff"/>',
  bear: '<circle cx="30" cy="30" r="11" fill="#fff"/><circle cx="70" cy="30" r="11" fill="#fff"/><ellipse cx="50" cy="55" rx="30" ry="27" fill="#fff"/><ellipse cx="50" cy="66" rx="12" ry="9" fill="#000" opacity=".14"/><path d="M36 50q4-4 8 0M56 50q4-4 8 0" stroke="#000" stroke-opacity=".35" stroke-width="3" fill="none" stroke-linecap="round"/>',
  leaf: '<path d="M22 74C22 40 46 20 80 20c0 34-20 58-54 58z" fill="#fff"/><path d="M24 76L66 34" stroke="#000" stroke-opacity=".18" stroke-width="4" stroke-linecap="round"/>',
  blocks: '<rect x="30" y="58" width="40" height="24" rx="6" fill="#fff"/><rect x="34" y="36" width="32" height="22" rx="6" fill="#fff" opacity=".9"/><rect x="38" y="16" width="24" height="20" rx="5" fill="#fff" opacity=".8"/>',
  brush: '<path d="M70 14l16 16-30 30-16-16z" fill="#fff"/><path d="M38 46l16 16c-4 12-14 20-30 22 2-16 8-30 14-38z" fill="#fff" opacity=".85"/>',
  paw: '<ellipse cx="50" cy="64" rx="20" ry="16" fill="#fff"/><ellipse cx="26" cy="46" rx="8" ry="11" fill="#fff"/><ellipse cx="42" cy="32" rx="8" ry="11" fill="#fff"/><ellipse cx="58" cy="32" rx="8" ry="11" fill="#fff"/><ellipse cx="74" cy="46" rx="8" ry="11" fill="#fff"/>',
  apple: '<path d="M50 30c-14-10-32-2-32 20 0 20 14 36 24 36 4 0 6-2 8-2s4 2 8 2c10 0 24-16 24-36 0-22-18-30-32-20z" fill="#fff"/><path d="M50 30c0-10 4-18 12-22" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/><ellipse cx="36" cy="48" rx="5" ry="9" transform="rotate(20 36 48)" fill="#000" opacity=".12"/>',
  book: '<path d="M50 28c-9-8-22-10-34-7v52c12-3 25-1 34 7 9-8 22-10 34-7V21c-12-3-25-1-34 7z" fill="#fff"/><path d="M50 28v52" stroke="#000" stroke-opacity=".18" stroke-width="3"/>',
  wing: '<path d="M50 52C40 36 22 30 8 34c10 4 16 12 18 22 6-6 14-8 24-4zM50 52c10-16 28-22 42-18-10 4-16 12-18 22-6-6-14-8-24-4z" fill="#fff"/><ellipse cx="50" cy="58" rx="7" ry="14" fill="#fff"/><path d="M46 44l4-16 4 16z" fill="#fff"/>',
  ball: '<circle cx="50" cy="50" r="34" fill="#fff"/><path d="M50 16v68M16 50h68M26 26l48 48M74 26L26 74" stroke="#000" stroke-opacity=".16" stroke-width="4" fill="none"/><circle cx="50" cy="50" r="7" fill="#000" opacity=".14"/>',
  pose: '<rect x="14" y="10" width="72" height="80" rx="10" fill="white" opacity=".35"/><circle cx="50" cy="26" r="9" fill="white"/><path d="M50 38v24M50 44L30 26M50 44l20-18M50 62l-14 20M50 62l14 20" stroke="white" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
  sprint: '<circle cx="58" cy="22" r="10" fill="white"/><path d="M52 36h14l6 18-10 6 8 22h-10l-8-18-8 12-10-6 14-22z" fill="white"/><path d="M18 40h16M12 54h20M20 68h14" stroke="white" stroke-width="5" stroke-linecap="round" opacity=".8"/>',
  star: '<path d="M50 14l11 24 26 3-19 18 5 26-23-13-23 13 5-26-19-18 26-3z" fill="#fff"/>',
  tower: '<path d="M30 30h8v-8h8v8h8v-8h8v8h8v14H30z" fill="#fff"/><path d="M34 44h32v36H34z" fill="#fff"/><path d="M45 80V64a5 5 0 0 1 10 0v16z" fill="#000" opacity=".15"/>'
};
/* A game's icon: its own, or the one its Store entry gave it (a picture
   drawn in simple shapes - anything that could run code is turned away). */
const safeSvg = (svg) => typeof svg === 'string' && svg.length < 4000 && !/<\s*script|\bon\w+\s*=|javascript:|<\s*foreign|href/i.test(svg) ? svg : null;
export const iconOf = (g) => {
  const { cols, glyph } = about(g).icon || g.store?.icon || {}, two = cols?.length === 2 ? cols : [g.accent, g.accent];
  return GLYPHS[glyph] ? { cols: two, glyph } : { cols: two, glyph: 'balloon', svg: safeSvg(glyph) };
};
export { GLYPHS };

/* A game's look - in the Store, and on Home: its icon, and its art - the icon's colours,
   big and soft, with its picture - for anywhere it isn't playing itself. */
export function looks(g){
  const ic = iconOf({ id: g.id, accent: (g.icon && g.icon.cols && g.icon.cols[0]) || '#6d5efc', store: { icon: g.icon || { cols: [] } } });
  const glyph = ic.svg || GLYPHS[ic.glyph] || GLYPHS.balloon;
  const icon = (cls = 'sicon') => {
    const d = h('div', cls, `<svg viewBox="0 0 100 100" aria-hidden="true">${glyph}</svg>`);
    d.style.setProperty('--c1', ic.cols[0]); d.style.setProperty('--c2', ic.cols[1] || ic.cols[0]);
    return d;
  };
  const art = (cls = 'sart') => {
    const d = h('div', cls, `<svg class="g" viewBox="0 0 100 100" aria-hidden="true">${glyph}</svg>`);
    d.style.setProperty('--c1', ic.cols[0]); d.style.setProperty('--c2', ic.cols[1] || ic.cols[0]);
    return d;
  };
  return { icon, art, accent: ic.cols[0] };
}
