/* A 3D game's picture goes straight to the screen: its own canvas is shown under the stage, and the stage is cleared to see it, so what the game and the shell draw
   next (scores, words) lands on top. Copying it onto the stage cost a whole screen of pixels, twice, every frame. */
export const under = { el: null, shown: false, copy: false };      /* the canvas under the stage; shown: this frame drew it; copy: the stage must hold the whole picture itself (main.js screenNow) */

/* show the 3D canvas `pic`, just rendered, as all of c (W x H). Anywhere but the plain stage (a blurred backdrop, a small window, a turned or faded picture) it is copied, as any picture is. */
export function show3D(c, pic, W, H){
  const m = c.canvas?.id === 'stage' && !under.copy && c.globalAlpha === 1 && c.getTransform();
  if (!m || m.b || m.c || m.e || m.f || Math.abs(m.a * W - c.canvas.width) > 1 || Math.abs(m.d * H - c.canvas.height) > 1){ c.drawImage(pic, 0, 0, W, H); return; }
  if (under.el !== pic){ under.el?.remove(); pic.className = 'under'; c.canvas.before(pic); under.el = pic; }
  c.clearRect(-1, -1, W + 2, H + 2); under.shown = true;
}

/* the end of a frame: a canvas it did not show comes off the page */
export function tidyUnder(){
  if (!under.shown){ under.el?.remove(); under.el = null; }
  under.shown = false;
}
