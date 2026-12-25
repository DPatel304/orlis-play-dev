/* Looks for Commander Nova, Last Known Position's voice on the radio, to pick from (the owner, 2026-12-24: "We need to redraw nova for LKP"). Plain SVG in the Cubos' own style, 600 x 600, head and
   shoulders, with the ship's bridge behind: her feed shows the middle, from about 60 to 500 down. */
import { picture, rect, ball, line, plain, shine, tube, eye, cheeks, grin, INK } from './robot-rope-looks.js';

const star = (x, y, r, fill, more = '') => `<path d="M${[...Array(10).keys()].map(i => { const a = i * Math.PI / 5 - Math.PI / 2, d = i % 2 ? r * 0.48 : r; return `${(x + Math.cos(a) * d).toFixed(1)} ${(y + Math.sin(a) * d).toFixed(1)}`; }).join('L')}Z" fill="${fill}" ${more}/>`;
/* the flight suit: mint, a gold star, shoulder bars; and its orange collar, over the neck */
const suit = (p, top = 440) => { const mint = p('#C9F2D9', '#7CCBA4');
  return `<path d="M60 640 C60 530 120 ${top + 30} 220 ${top + 14} H380 C480 ${top + 30} 540 530 540 640Z" fill="${mint}"/>` + line(`M300 ${top + 50} V640`, 'stroke-width="5"')
    + [[118, -20], [482, 20]].map(([x, a]) => rect(x - 34, top + 48, 68, 20, 10, '#FFD04A', `transform="rotate(${a} ${x} ${top + 58})"`)).join('') + star(405, top + 100, 25, '#FFD04A', 'stroke-width="5"'); };
const collar = (p, top = 440) => `<path d="M206 ${top + 4} Q300 ${top + 48} 394 ${top + 4} L404 ${top + 42} Q300 ${top + 92} 196 ${top + 42}Z" fill="${p('#FF9A5C', '#EE6A2C')}"/>`;
/* the headset: a band over the head (rx, ry round x 300, y), a cup each side, the microphone by the mouth */
const band = (y, rx, ry) => { const d = `M${300 - rx} ${y} A${rx} ${ry} 0 0 1 ${300 + rx} ${y}`; return tube(d, '#3E4C8C', 17); };
const cups = (p, y, rx, mic = [214, 398]) => { const blue = p('#6F86D6', '#36458A');
  return tube(`M${300 - rx} ${y + 40} Q${300 - rx + 4} ${mic[1] + 6} ${mic[0]} ${mic[1]}`, '#3E4C8C', 9) + ball(mic[0], mic[1], 17, '#FF7A3D', 13)
    + [-1, 1].map(s => rect(300 + s * rx - 27, y - 52, 54, 104, 26, blue) + ball(300 + s * (rx + 3), y, 11, '#8CF7FF', undefined, 'stroke-width="5"')).join(''); };
const plaster = (x, y) => `<g transform="rotate(-18 ${x} ${y})">${rect(x - 25, y - 11, 50, 22, 11, '#FFE3B8', 'stroke-width="4"')}${rect(x - 8, y - 8, 16, 16, 4, '#F2BE84', plain)}</g>`;
const brows = (y, gap, col, w = 24) => [-1, 1].map(s => `<path d="M${300 + s * (gap - w)} ${y} Q${300 + s * gap} ${y - 16} ${300 + s * (gap + w)} ${y + 2}" stroke="${col}" stroke-width="11"/>`).join('');
const eyes = (y, gap, r) => eye(300 - gap, y, r) + eye(300 + gap, y, r);

/* the bridge behind her: soft blue, a round window on the stars */
const bridge = (p) => rect(-10, -10, 620, 620, 0, p('#8FC4EA', '#4E7DB8'), plain) + ball(300, 250, 268, '#35518F', undefined, 'stroke="#C6E2F6" stroke-width="16"')
  + [[88, 170, 6], [128, 96, 4], [474, 100, 6], [520, 190, 4], [66, 290, 4], [534, 300, 6]].map(([x, y, r]) => ball(x, y, r, '#FFF3C4', undefined, plain)).join('');
const look = (draw) => () => picture(600, 600, (p) => bridge(p) + draw(p));
export const NOVAS = {
  A: ['Nova the Cubo', look((p) => { const lilac = p('#D9C8FF', '#9C7BE6'), hair = p('#FFFFFF', '#C5CEE6');
    return suit(p) + rect(255, 400, 90, 60, 14, '#8A68D6') + collar(p) + rect(162, 132, 276, 290, 62, lilac)
      + `<path d="M158 246 C146 150 196 94 300 92 C404 94 454 150 442 246 C420 222 404 196 398 172 C350 206 262 210 214 184 C200 212 182 234 158 246Z" fill="${hair}"/>`
      + line('M398 172 C376 188 350 196 322 199', 'stroke-width="5"') + line('M250 116 C290 98 336 100 362 120', 'stroke-width="5" opacity=".35"')
      + brows(258, 62, '#8E9AC0') + eyes(304, 62, 28) + cheeks(196, 404, 346, 18) + grin(300, 340, 32) + plaster(404, 372) + band(260, 150, 178) + cups(p, 290, 150, [216, 394]); })],
  B: ['Nova, redrawn', look((p) => { const skin = p('#FFDDBE', '#F3B48A'), hair = p('#FFFFFF', '#BCC7E2'), back = p('#C5CEE6', '#94A1C8');
    return `<path d="M150 380 C110 200 180 84 300 84 C420 84 490 200 450 380 C440 410 400 420 380 400 H220 C200 420 160 410 150 380Z" fill="${back}"/>` + suit(p) + `<path d="M258 390 V452 Q300 486 342 452 V390Z" fill="#E9A47A"/>`
      + collar(p) + `<path d="M172 250 C172 150 230 116 300 116 C370 116 428 150 428 250 C428 356 374 426 300 426 C226 426 172 356 172 250Z" fill="${skin}"/>`
      + `<path d="M160 290 C140 160 190 84 296 80 C410 76 462 160 440 290 C424 268 412 238 408 206 C372 214 338 200 318 176 C290 212 232 232 192 226 C186 252 176 274 160 290Z" fill="${hair}"/>`
      + line('M318 176 C312 166 308 156 307 144', 'stroke-width="5"') + line('M222 130 C246 110 276 104 300 106', 'stroke-width="5" opacity=".35"')
      + brows(262, 60, '#8E9AC0') + eyes(302, 60, 27) + cheeks(208, 392, 342, 17) + line('M292 330 Q300 338 308 330', 'stroke="#C9794E" stroke-width="6"') + grin(300, 352, 32) + plaster(388, 368)
      + band(260, 148, 184) + cups(p, 290, 148, [222, 400]); })],
  C: ['Nova the star', look((p) => { const gold = p('#FFF0A0', '#FFB52E', 1);
    return suit(p) + `<g transform="translate(0 26)"><path d="M300 66 C326 66 344 140 366 162 C392 178 484 168 496 200 C508 236 432 276 420 306 C412 338 444 410 418 432 C388 446 336 440 300 440 C264 440 212 446 182 432 C156 410 188 338 180 306 C168 276 92 236 104 200 C116 168 208 178 234 162 C256 140 274 66 300 66Z" fill="${gold}"/>`
      + shine(280, 118, 10, 30, 14, 0.8) + brows(222, 56, '#D98A1E', 20) + eyes(260, 56, 30) + cheeks(196, 404, 306, 20) + grin(300, 300, 32) + band(236, 134, 96) + cups(p, 262, 146, [214, 362]) + '</g>' + collar(p, 446); })],
  D: ['Nova the owl', look((p) => { const plum = p('#A9B4F2', '#5A62B8'), face = p('#FFFFFF', '#DCE3F7'), beak = p('#FFC65A', '#F08A24');
    return suit(p) + `<g transform="translate(0 16)"><path d="M166 130 C158 96 160 74 172 62 C196 84 226 98 254 102 C284 94 316 94 346 102 C374 98 404 84 428 62 C440 74 442 96 434 130 C462 190 466 290 442 350 C420 408 366 434 300 434 C234 434 180 408 158 350 C134 290 138 190 166 130Z" fill="${plum}"/>`
      + `<path d="M300 200 C270 158 176 168 172 268 C168 352 232 408 300 408 C368 408 432 352 428 268 C424 168 330 158 300 200Z" fill="${face}" stroke-width="5"/>`
      + brows(214, 66, '#FFFFFF', 34) + ball(236, 276, 47, '#FFD04A') + ball(364, 276, 47, '#FFD04A') + eye(238, 278, 33) + eye(362, 278, 33)
      + `<path d="M272 324 Q300 308 328 324 Q322 346 300 368 Q278 346 272 324Z" fill="${beak}"/>` + line('M276 330 Q300 344 324 330', 'stroke-width="5"') + cheeks(208, 392, 344, 18) + band(240, 156, 160) + cups(p, 280, 158, [224, 384]) + '</g>' + collar(p); })]
};
