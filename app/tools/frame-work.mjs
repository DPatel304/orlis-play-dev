/* How much a game or a screen asks of the graphics each frame, counted in the page. Counts, not times, so a busy machine or one with no graphics card
   hardly moves them (in a game where things burst at random, like Pop Party, two runs can differ by almost two times: its limit allows for that). startCounting() and stopCounting() run in the page (tools/every-game.mjs); heavier() compares two counts (tools/games-check.mjs).
     draws   2D drawing calls       soft   the ones with a blur, a shadow or a filter (the slowest kind)
     gl      3D drawing calls       tris   triangles, in thousands                        all per frame */
export function startCounting(){
  const none = () => ({ draws: 0, soft: 0, gl: 0, tris: 0 });
  window.__work = none(); window.__frames = [];
  if (!window.__counting){
    window.__counting = true;
    const wrap = (P, names, see) => { for (const k of names){ const f = P && P[k]; if (f) P[k] = function(...a){ see(this, a, k); return f.apply(this, a); }; } };
    for (const P of [CanvasRenderingContext2D, OffscreenCanvasRenderingContext2D]) wrap(P.prototype, ['drawImage', 'fill', 'stroke', 'fillRect', 'strokeRect', 'fillText', 'strokeText', 'putImageData', 'getImageData'],
      (c, a, k) => { const w = window.__work; w.draws++; if (k === 'getImageData' || c.shadowBlur > 0 || (c.filter && c.filter !== 'none')) w.soft++; });
    for (const P of [WebGLRenderingContext, WebGL2RenderingContext]) wrap(P.prototype, ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced'],
      (c, a, k) => { const w = window.__work, inst = k.endsWith('Instanced') ? a.at(-1) : 1; w.gl++; w.tris += (k.startsWith('drawElements') ? a[1] : a[2]) * inst / 3000; });
    const tick = () => { if (window.__work.draws + window.__work.gl) window.__frames.push(window.__work); window.__work = none(); requestAnimationFrame(tick); }; requestAnimationFrame(tick);
  }
}
/* the middle one of the frames that drew: a busy machine skips frames, and a picture drawn once to be kept fills one frame, and neither moves the middle */
export const stopCounting = () => Object.fromEntries(['draws', 'soft', 'gl', 'tris'].map(k => { const v = window.__frames.map(f => f[k]).sort((a, b) => a - b); return [k, Math.round((v[v.length >> 1] || 0) * 10) / 10]; }));

const NAMES = { draws: '2D drawing calls', soft: 'blurred or shadowed drawing calls', gl: '3D drawing calls', tris: 'thousand triangles' };
/* what grew too much, and what is more than any game may ask, new or old, in words. limits: { draws: { factor, atLeast, most }, soft, gl, tris } (app/budget.json, work) */
export const heavier = (now, was, limits) => (now && was ? Object.keys(NAMES).filter(k => now[k] > was[k] * limits[k].factor && now[k] - was[k] > limits[k].atLeast).map(k => `${NAMES[k]} a frame ${was[k]} on main, ${now[k]} now`) : []);
const most = (limits, id, k) => limits.own?.[id]?.[k] ?? limits[k].most;
export const tooHeavy = (now, limits, id) => (now ? Object.keys(NAMES).filter(k => now[k] > most(limits, id, k)).map(k => `${now[k]} ${NAMES[k]} a frame, over the budget of ${most(limits, id, k)} (app/budget.json, work)`) : []);
