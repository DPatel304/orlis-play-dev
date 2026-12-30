/* The draw log: where each painted piece and each touchable landed on the screen, for the layout check (tools/layout-check.mjs,
   toolbox/layout-check.js; the owner, 2026-12-17: "what I really want to avoid is any bugs in the final product: overlapping assets,
   weird placement of things").

   Off (the default) it costs one test of a boolean per painted piece and does nothing. The layout check turns it on in the page and reads
   it back once a frame. It never changes what is drawn.

   A frame's log:
     pieces   [{ id, kind, x0, y0, x1, y1, n }]: every painted piece drawn on the screen this frame, in drawing order. x and y are shares of
              the screen (0..1, top left), the box the picture fills. kind 'touch' for a piece drawn to be touched (drawPop, 0161), else
              'piece'. n: its place in the drawing order. Pieces painted into an offscreen picture (a sprite, a bake) are not logged: only
              what reaches the screen's own canvas.
     targets  [{ x, y, r }]: what the game told the hand glow a hand can touch this frame (Avatars.targets: x, y shares, r in screen heights).
     hud      { name: { x0, y0, x1, y1 } }: what the shell drew over the game this frame (score pills, chips, bars, the badge, the clock), shares
              of the screen. The words bubble is left out: it eases away after the first seconds. */
export const drawLog = {
  on: false,
  frame: -1,
  pieces: [],
  targets: [],
  hudRects: {},
  /* a new frame (the page's clock has moved on since the last entry): the log of the one before is dropped, so what is left to read
     is always the last whole frame */
  tick(){ const now = typeof performance !== 'undefined' ? performance.now() : Date.now(); if (now !== this.frame){ this.frame = now; this.pieces = []; this.targets = []; this.hudRects = {}; } },
  piece(c, id, x, y, w, h, o = {}, kind = 'piece'){
    if (!this.on) return;
    this.tick();
    const cv = c && c.canvas;
    if (!cv || !cv.isConnected || !cv.width || !cv.height || typeof c.getTransform !== 'function') return;
    const m = c.getTransform();
    const sx = Math.abs(o.sx || 1), sy = Math.abs(o.sy || 1), hw = (w * sx) / 2, hh = (h * sy) / 2;
    const xs = [], ys = [];
    for (const [px, py] of [[x - hw, y - hh], [x + hw, y - hh], [x - hw, y + hh], [x + hw, y + hh]]){
      xs.push((m.a * px + m.c * py + m.e) / cv.width); ys.push((m.b * px + m.d * py + m.f) / cv.height);
    }
    const a = o.alpha == null ? 1 : o.alpha;
    if (a * (c.globalAlpha == null ? 1 : c.globalAlpha) < 0.15) return;          /* (all but faded out: not something anyone sees) */
    this.pieces.push({ id: String(id), kind, x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys), n: this.pieces.length });
  },
  hudPiece(name, r, W, H){
    if (!this.on || !r || !W || !H) return;
    this.tick();
    this.hudRects[name] = { x0: r.x / W, y0: r.y / H, x1: (r.x + r.w) / W, y1: (r.y + r.h) / H };
  },
  target(list){
    if (!this.on || !Array.isArray(list)) return;
    this.tick();
    for (const t of list) if (t && Number.isFinite(t.x) && Number.isFinite(t.y)) this.targets.push({ x: t.x, y: t.y, r: Number(t.r) || 0.04 });
  }
};
