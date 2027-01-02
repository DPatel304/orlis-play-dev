/* The lit tile comes to life (the owner, 2026-12-30: "Bring the highlighted tile to life", 0294): a game lit for a second plays a short silent clip of itself, once, over its cover.
   The clips are small films made by tools/cover-clips.mjs; one is loaded only when it is about to play (downloaded, the first time, in an app that does not carry it), and only one is ever there. */
import { clipOf, coverPics, wanted } from '../../toolbox/covers.js';

export const CLIP_AFTER = 1;      /* seconds lit before it plays */

/* light(tile): this tile is lit now, or null for none; tick(clock): the page's clock */
export function tileClip(urlOf = clipOf, fetched = (id) => coverPics(id) && wanted(`clip/${id}`)){
  let tile = null, from = null, video = null;
  const drop = () => { if (video){ const v = video; video = null; v.classList.remove('on'); v.pause?.(); setTimeout(() => v.remove(), 300); } };      /* (it fades: ui/menu/home.css .hclip) */
  return {
    light(t){ if (t === tile) return; drop(); tile = t; from = null; },
    tick(clock){
      if (!tile) return;
      from ??= clock; if (from < 0 || clock - from < CLIP_AFTER) return;
      from = -1;                   /* (once each time it is lit) */
      if (tile.item.kind !== 'game') return;
      const t = tile, id = t.item.g.id, url = urlOf(id);
      if (url) play(url); else Promise.resolve(fetched(id)).then(came => { if (came && t === tile && !video) play(urlOf(id)); });
    }
  };
  function play(url){
    const v = video = Object.assign(document.createElement('video'), { className: 'hclip', muted: true, playsInline: true, src: url });
    v.addEventListener('playing', () => v.classList.add('on')); v.addEventListener('ended', () => { if (video === v) drop(); }); v.addEventListener('error', () => v.remove());
    tile.el.appendChild(v); v.play?.()?.catch(() => {});
  }
}
