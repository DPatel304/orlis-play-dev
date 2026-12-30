/* The lit tile comes to life (the owner, 2026-12-30: "Bring the highlighted tile to life", 0294): a game lit for a second plays a short silent clip of itself, once, over its cover.
   The clips are small films made by tools/cover-clips.mjs; one is loaded only when it is about to play, and only one is ever there. */
import { coverPics } from '../toolbox/covers.js';

let FILES = {};
try { FILES = import.meta.glob('../art/clips/*.webm', { eager: true, query: '?url', import: 'default' }); } catch { FILES = {}; }
export const CLIPS = Object.keys(FILES).map(f => f.slice(13, -5));      /* (the games with one in this app) */
export const giveClip = (id, url) => { FILES[`../art/clips/${id}.webm`] = url; };
export const clipOf = (id) => (coverPics(id) && FILES[`../art/clips/${id}.webm`]) || null;
export const CLIP_AFTER = 1;      /* seconds lit before it plays */

/* light(tile): this tile is lit now, or null for none; tick(clock): the page's clock */
export function tileClip(urlOf = clipOf){
  let tile = null, from = null, video = null;
  const drop = () => { if (video){ const v = video; video = null; v.classList.remove('on'); v.pause?.(); setTimeout(() => v.remove(), 300); } };      /* (it fades: clean-home.css .hclip) */
  return {
    light(t){ if (t === tile) return; drop(); tile = t; from = null; },
    tick(clock){
      if (!tile) return;
      from ??= clock; if (from < 0 || clock - from < CLIP_AFTER) return;
      from = -1;                   /* (once each time it is lit) */
      const url = tile.item.kind === 'game' && urlOf(tile.item.g.id); if (!url) return;
      const v = video = Object.assign(document.createElement('video'), { className: 'hclip', muted: true, playsInline: true, src: url });
      v.addEventListener('playing', () => v.classList.add('on')); v.addEventListener('ended', () => { if (video === v) drop(); }); v.addEventListener('error', () => v.remove());
      tile.el.appendChild(v); v.play?.()?.catch(() => {});
    }
  };
}
