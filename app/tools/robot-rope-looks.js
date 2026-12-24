/* Looks for Robot Rope's two robots and its little aliens, to pick from (the owner, 2026-12-24: "I don't like the look for the robot or the alien creature"). Mock-ups only: plain SVG in the Cubos'
   own style (ink outline, soft light, clean shapes). Robots are 440 x 500 with the rope hand at (380, 204); aliens are 300 x 300. Both stand on the bottom edge. */
export const INK = '#2B2550';
let n = 0;
const wrap = (w, h, defs, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 2}" height="${h * 2}"><defs>${defs}</defs><g stroke="${INK}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round" fill="none">${body}</g></svg>`;
/* a picture made with its own soft colours: paint(light, dark) gives a fill from top to bottom */
export const picture = (w, h, draw) => { let defs = ''; const paint = (a, b, round) => { const id = 'g' + n++; defs += round ? `<radialGradient id="${id}" cx=".38" cy=".28" r=".85"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>` : `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`; return `url(#${id})`; }; const body = draw(paint); return wrap(w, h, defs, body); };
export const rect = (x, y, w, h, r, fill, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${more}/>`;
export const ball = (x, y, rx, fill, ry = rx, more = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
export const line = (d, more = '') => `<path d="${d}" ${more}/>`;
export const plain = 'stroke="none"', shine = (x, y, rx, ry, turn = -25, a = 0.5) => ball(x, y, rx, '#fff', ry, `${plain} opacity="${a}" transform="rotate(${turn} ${x} ${y})"`);
/* an arm: a thick line with an ink edge */
export const tube = (d, col, w = 24) => `<path d="${d}" stroke-width="${w + 11}"/><path d="${d}" stroke="${col}" stroke-width="${w}"/>`;
export const eye = (x, y, r, col = INK) => ball(x, y, r * 0.86, col, r, plain) + ball(x - r * 0.26, y - r * 0.36, r * 0.32, '#fff', undefined, plain) + ball(x + r * 0.26, y + r * 0.36, r * 0.15, '#fff', undefined, plain);
export const cheeks = (x1, x2, y, r, col = '#FF7FA3') => [x1, x2].map(x => ball(x, y, r, col, r * 0.62, `${plain} opacity=".6"`)).join('');
export const grin = (x, y, w) => `<path d="M${x - w} ${y} Q${x} ${y + w * 0.35} ${x + w} ${y} Q${x + w * 0.8} ${y + w * 1.25} ${x} ${y + w * 1.25} Q${x - w * 0.8} ${y + w * 1.25} ${x - w} ${y}Z" fill="#8E2A4E" stroke-width="5"/><path d="M${x - w * 0.5} ${y + w * 1.02} Q${x} ${y + w * 0.5} ${x + w * 0.5} ${y + w * 1.02} Q${x} ${y + w * 1.35} ${x - w * 0.5} ${y + w * 1.02}Z" fill="#FF7F9A" ${plain}/>`;
export const smile = (x, y, w) => line(`M${x - w} ${y} Q${x} ${y + w} ${x + w} ${y}`);

/* (40 of room at each side, for the hands) */
const robot = (draw) => picture(440, 500, (p) => `<g transform="translate(40 0)">${draw(p)}</g>`);
export const ROBOTS = {
  A: ['Block Bot', () => robot((p) => { const teal = p('#7FE9D8', '#2DB7AE'), deep = p('#3CC6BB', '#1E938F'), sun = p('#FFE07A', '#FFB92E');
    return tube('M108 292 Q58 318 66 372', '#2DB7AE') + ball(66, 384, 25, sun)
      + rect(112, 420, 52, 74, 16, deep) + rect(196, 420, 52, 74, 16, deep) + rect(100, 462, 72, 34, 16, sun) + rect(188, 462, 72, 34, 16, sun)
      + tube('M252 292 Q344 296 340 222', '#2DB7AE') + ball(340, 204, 27, sun)
      + rect(150, 226, 60, 40, 10, '#C9D4EA') + rect(94, 256, 172, 176, 40, teal) + rect(128, 300, 104, 74, 22, '#F3FBFF')
      + [[154, '#FF6B8A'], [180, '#FFC93C'], [206, '#4AA8FF']].map(([x, c]) => ball(x, 337, 10, c, undefined, 'stroke-width="4"')).join('') + shine(118, 284, 8, 16, 30)
      + line('M180 60 V32') + ball(180, 24, 17, sun) + rect(42, 128, 34, 62, 14, sun) + rect(284, 128, 34, 62, 14, sun)
      + rect(62, 58, 236, 178, 52, teal) + rect(88, 88, 184, 120, 38, '#26305E') + eye2(140, 138) + eye2(220, 138) + line('M156 166 Q180 190 204 166', 'stroke="#8CF7FF" stroke-width="8"') + shine(100, 78, 20, 8, -28); })],
  B: ['Egg Bot', () => robot((p) => { const white = p('#FFFFFF', '#D5DEF3'), coral = p('#FF9E8A', '#F2607A');
    return ball(180, 456, 42, p('#8F9BC9', '#4C568F', 1), 38) + line('M150 448 Q180 470 210 448', 'stroke-width="4" opacity=".5"')
      + tube('M84 280 Q30 300 40 354', '#F2607A', 22) + ball(40, 366, 24, white) + tube('M276 280 Q346 286 340 222', '#F2607A', 22) + ball(340, 204, 27, white)
      + `<path d="M180 214 C262 214 284 282 278 340 C272 402 232 434 180 434 C128 434 88 402 82 340 C76 282 98 214 180 214Z" fill="${white}"/>`
      + line('M83 356 Q180 396 277 356', `stroke="${INK}" stroke-width="5"`) + `<path d="M85 362 Q180 400 275 362 C264 410 226 431 180 431 C134 431 96 410 85 362Z" fill="${coral}" stroke-width="5"/>`
      + `<path d="M180 336 C150 316 150 290 166 288 C174 287 179 294 180 299 C181 294 186 287 194 288 C210 290 210 316 180 336Z" fill="${coral}" stroke-width="5"/>`
      + line('M122 70 Q104 40 82 38') + line('M238 70 Q256 40 278 38') + ball(78, 36, 14, coral) + ball(282, 36, 14, coral)
      + ball(180, 138, 122, white, 92) + ball(180, 144, 92, '#26305E', 60)
      + line('M122 150 Q142 118 162 150', 'stroke="#8CF7FF" stroke-width="11"') + line('M198 150 Q218 118 238 150', 'stroke="#8CF7FF" stroke-width="11"') + line('M168 168 Q180 180 192 168', 'stroke="#8CF7FF" stroke-width="7"')
      + shine(116, 76, 26, 10, -28, 0.95) + shine(118, 120, 12, 6, -40, 0.4) + shine(116, 262, 8, 20, 20, 0.95); })],
  C: ['Wind-up Bot', () => robot((p) => { const red = p('#FF8A73', '#E5434F'), cream = p('#FFF6DC', '#F6D9A0'), blue = p('#79BEFF', '#3B7FE0');
    return `<path d="M62 330 h42" stroke-width="16"/><path d="M62 330 h42" stroke="#FFC93C" stroke-width="6"/>` + ball(46, 304, 23, '#FFC93C') + ball(46, 356, 23, '#FFC93C') + ball(46, 304, 9, '#F3FBFF', undefined, 'stroke-width="4"') + ball(46, 356, 9, '#F3FBFF', undefined, 'stroke-width="4"')
      + rect(118, 410, 44, 60, 8, cream) + rect(198, 410, 44, 60, 8, cream) + `<path d="M96 494 Q92 450 134 450 H166 V494Z M264 494 Q268 450 226 450 H194 V494Z" fill="${blue}"/>`
      + tube('M256 290 Q344 300 340 222', '#3B7FE0', 24) + ball(340, 204, 27, cream)
      + `<path d="M112 238 H248 L270 410 Q270 424 256 424 H104 Q90 424 90 410Z" fill="${red}"/>` + `<path d="M130 268 H230 L238 342 H122Z" fill="${cream}" stroke-width="5"/>`
      + `<path d="M180 280 l8 17 19 2 -14 13 4 19 -17 -9 -17 9 4 -19 -14 -13 19 -2Z" fill="#FFC93C" stroke-width="4"/>` + [134, 164, 196, 226].map(x => ball(x, 386, 7, '#FFC93C', undefined, 'stroke-width="4"')).join('')
      + rect(150, 212, 60, 32, 8, cream) + `<path d="M150 56 L180 16 L210 56Z" fill="#FFC93C"/>` + rect(52, 120, 30, 50, 12, blue) + rect(278, 120, 30, 50, 12, blue)
      + `<path d="M76 116 Q76 52 140 52 H220 Q284 52 284 116 V190 Q284 218 256 218 H104 Q76 218 76 190Z" fill="${red}"/>`
      + ball(136, 120, 36, cream) + ball(224, 120, 36, cream) + eye(138, 122, 20) + eye(222, 122, 20) + grin(180, 170, 26) + cheeks(100, 260, 172, 14, '#FFC1A8') + shine(104, 74, 20, 8, -32); })],
  D: ['Bubble Bot', () => robot((p) => { const lil = p('#C9A9FF', '#8A63E0'), pink = p('#FFB4D6', '#F2709F'), sun = p('#FFE07A', '#FFB92E');
    return ['M116 480 a30 30 0 0 1 0 -52 H244 a30 30 0 0 1 0 52Z'].map(d => `<path d="${d}" fill="#4C568F"/>`).join('') + [122, 160, 200, 238].map(x => ball(x, 454, 14, sun, undefined, 'stroke-width="5"')).join('')
      + tube('M98 322 Q42 332 50 286', '#8A63E0') + ball(48, 270, 25, pink) + tube('M262 316 Q346 310 340 222', '#8A63E0') + ball(340, 204, 27, pink)
      + rect(88, 268, 184, 164, 66, lil) + ball(180, 352, 40, '#F3FBFF') + `<path d="M150 352 a30 30 0 0 1 60 0" stroke="#FF6B8A" stroke-width="9"/><path d="M161 354 a19 19 0 0 1 38 0" stroke="#FFC93C" stroke-width="8"/><path d="M171 355 a9 9 0 0 1 18 0" stroke="#4AA8FF" stroke-width="7"/>`
      + shine(112, 304, 9, 18, 28)
      + ball(180, 154, 126, '#E4F7FF', 122, 'opacity=".55" stroke="none"') + rect(112, 104, 136, 118, 46, pink) + line('M180 104 V74') + `<path d="M180 40 l7 14 15 2 -11 10 3 15 -14 -7 -14 7 3 -15 -11 -10 15 -2Z" fill="${sun}" stroke-width="5"/>`
      + eye(150, 154, 17) + eye(210, 154, 17) + smile(180, 176, 15) + cheeks(130, 230, 180, 12, '#FF4F86')
      + ball(180, 154, 126, 'none', 122) + rect(100, 252, 160, 30, 15, sun) + shine(98, 96, 15, 36, 38, 0.85) + shine(76, 150, 7, 13, 10, 0.8); })]
};
function eye2(x, y){ return ball(x, y, 15, '#8CF7FF', 21, plain) + ball(x - 4, y - 7, 5, '#fff', undefined, plain); }

const alien = (draw) => (a) => picture(300, 300, (p) => draw(p, a));
const PAIR = { mint: ['#B6F7C6', '#43C584', '#2A9A68'], pink: ['#FFC2DD', '#F2709F', '#C94A80'], sun: ['#FFE68C', '#FFB437', '#DD8720'], sky: ['#B5E4FF', '#4FA9F2', '#2B7CC9'], lilac: ['#DCC6FF', '#9A74E8', '#7450C4'], coral: ['#FFC0A6', '#FF7566', '#D64C4C'] };
export const ALIENS = {
  1: ['Gumdrops', ['mint', 'pink', 'sun', 'lilac'], alien((p, [l, m, d]) => { const f = p(l, m, 1);
    return line('M112 82 Q100 44 82 36') + line('M188 82 Q200 44 218 36') + ball(80, 32, 15, '#FFD84D') + ball(220, 32, 15, '#FFD84D')
      + ball(108, 280, 30, d, 15) + ball(192, 280, 30, d, 15) + tube('M56 196 Q24 180 30 150', m, 18) + tube('M244 196 Q276 180 270 150', m, 18)
      + `<path d="M150 66 C216 66 248 140 254 214 C258 262 226 278 150 278 C74 278 42 262 46 214 C52 140 84 66 150 66Z" fill="${f}"/>`
      + ball(150, 234, 58, '#fff', 34, `${plain} opacity=".35"`) + eye(114, 152, 25) + eye(186, 152, 25) + grin(150, 184, 21) + cheeks(80, 220, 190, 15) + shine(98, 98, 24, 11, -48, 0.65); })],
  2: ['Moon Bunnies', ['lilac', 'sun'], alien((p, [l, m, d]) => { const f = p(l, m, 1);
    const ear = (s) => `<g transform="translate(150 0) scale(${s} 1)"><path d="M26 106 C22 52 44 8 74 12 C104 18 92 78 66 116Z" fill="${f}"/><path d="M46 92 C46 56 58 32 72 34 C84 38 76 74 60 98Z" fill="#FFC9DE" ${plain}/></g>`;
    return ear(-1) + ear(1) + ball(106, 280, 34, m, 16) + ball(194, 280, 34, m, 16) + ball(150, 190, 108, f, 94)
      + ball(150, 232, 58, '#FFF7EA', 42, plain) + eye(108, 172, 26) + eye(192, 172, 26) + ball(150, 186, 8, '#FF6B8A', 6, plain) + smile(141, 196, 9) + smile(159, 196, 9) + cheeks(76, 224, 206, 16)
      + ball(94, 238, 17, m, 21) + ball(206, 238, 17, m, 21) + ball(150, 118, 9, '#fff', undefined, `${plain} opacity=".75"`) + shine(82, 134, 22, 10, -45, 0.6); })],
  3: ['Little Stars', ['sun', 'sky'], alien((p, [l, m]) => { const f = p(l, m, 1);
    return `<path d="M150 22 C170 22 182 74 198 92 C216 104 272 98 280 118 C288 138 240 168 232 190 C228 212 250 264 232 278 C214 290 176 252 150 252 C124 252 86 290 68 278 C50 264 72 212 68 190 C60 168 12 138 20 118 C28 98 84 104 102 92 C118 74 130 22 150 22Z" fill="${f}"/>`
      + eye(118, 146, 24) + eye(182, 146, 24) + grin(150, 176, 21) + cheeks(88, 212, 182, 14) + shine(138, 62, 8, 20, 14, 0.7) + ball(84, 224, 7, '#fff', undefined, `${plain} opacity=".5"`) + ball(214, 226, 9, '#fff', undefined, `${plain} opacity=".5"`) + ball(236, 124, 7, '#fff', undefined, `${plain} opacity=".5"`); })],
  4: ['Space Babies', ['mint', 'coral'], alien((p, [l, m, d]) => { const f = p(l, m, 1), suit = p('#FFFFFF', '#D5DEF3');
    return ball(112, 278, 28, d, 16) + ball(188, 278, 28, d, 16) + tube('M96 222 Q54 222 52 190', '#EDF2FC', 22) + tube('M204 222 Q246 222 248 190', '#EDF2FC', 22) + ball(52, 184, 15, m) + ball(248, 184, 15, m)
      + `<path d="M150 184 C200 184 212 226 208 252 C204 276 180 282 150 282 C120 282 96 276 92 252 C88 226 100 184 150 184Z" fill="${suit}"/>` + ball(150, 240, 17, '#FFD84D', undefined, 'stroke-width="5"')
      + ball(150, 108, 104, '#DDF5FF', 100, `${plain} opacity=".5"`) + line('M150 46 Q150 28 164 26') + ball(168, 27, 9, '#FFD84D', undefined, 'stroke-width="5"')
      + `<path d="M150 44 C206 44 230 78 226 112 C222 154 186 176 150 176 C114 176 78 154 74 112 C70 78 94 44 150 44Z" fill="${f}"/>`
      + eye(114, 110, 26) + eye(186, 110, 26) + smile(150, 138, 14) + cheeks(94, 206, 144, 13) + ball(150, 108, 104, 'none', 100) + rect(94, 190, 112, 20, 10, '#FFD84D') + shine(76, 62, 11, 26, 40, 0.9); })]
};
export const colours = PAIR;
