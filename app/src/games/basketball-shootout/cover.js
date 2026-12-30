import { drawPic, drawTheme } from '../../../kit/index.js';

/* Basketball Shootout: your own two hands on the ball, the hoop ahead on the beach */
export function cover(c, W, H){
  drawTheme(c, W, H, 'summer', { t: 0 });
  for (const part of ['hoop-front', 'hoop-front-net']) drawPic(c, part, W / 2, H * 0.4, H * 0.8);
  drawPic(c, 'basketball-hands', W / 2, H * 0.78, H * 0.62);
}
