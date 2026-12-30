/* Every art slot picture, by path (read at build time, so a new file needs no code change); {} in Node or a Store game, which have no glob. */
let FOUND = {};
try { FOUND = import.meta.glob(['../assets/pictures/*.webp', '../games/*/art/*.webp'], { eager: true, query: '?url', import: 'default' }); } catch { FOUND = {}; }
export default FOUND;
