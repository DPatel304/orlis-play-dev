/* The page's own small pieces: a screen in #ui, an element, and the words Orlis itself says in its one lettering. */
const ui = () => document.getElementById('ui');

export function clearUI(){ ui().innerHTML = ''; }

export function screen(cls = ''){
  const d = document.createElement('div');
  d.className = 'screen ' + cls;
  ui().appendChild(d);
  return d;
}

export function h(tag, cls, html){
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
}

/* The words Orlis itself says, in one lettering, white with an ink outline (decision 0102; clean-screens.css `.orlis-word`). One shared lettering: Paused, Still there?, Settings, the sign-in headings and the family's name on "Who's playing?" use it (the text is set as text, never as markup).
   A heading passes its own tag ('h2') so it stays a heading; setWord() changes the words of one already drawn. */
export function orlisWord(text, tag = 'div'){
  const w = h(tag, 'orlis-word'); const s = h('span'); s.textContent = text; w.setAttribute('data-t', text); w.appendChild(s);
  return w;
}
export function setWord(w, text){ w.setAttribute('data-t', text); const s = w.querySelector('span'); if (s) s.firstChild ? (s.firstChild.nodeValue = text) : (s.textContent = text); }
