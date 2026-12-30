/* The Windows app's art-files.js (client/build-web.mjs swaps it in): only each slot's own picture. The other tries (<slot>~<n>.webp,
   3.4 MB) are for choosing in the Art picker, which keeps them in `npm run dev` and the web build. */
let FOUND = {};
try { FOUND = import.meta.glob(['../assets/pictures/*.webp', '../games/*/art/*.webp', '!../**/*~*.webp'], { eager: true, query: '?url', import: 'default' }); } catch { FOUND = {}; }
export default FOUND;
