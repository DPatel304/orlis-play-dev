/* The one standard for how screens and menus change (owner, 2026-12-06; docs/transition-audit).
     Page change (Home, Discover, All games, Profile, Create, sign-in ...): one crossfade, 0.3 s ease-out. The old page is held whole underneath while the new one fades in over it,
       then it is removed. Never paper white, black or a grey wash; nothing keeps moving after the fade ends.
     Overlay (profile sheet, Settings and its sub-pages, wardrobe, pause card, "Still there?", dialogs, toasts): in AND out with the same 0.2 s fade. One overlay at a time:
       a sub-page of Settings replaces Settings (it goes under, hidden), and Back closes the top one and shows the one it came from.
   The two lengths live here and in style.css (`--t-page`, `--t-overlay`: the same numbers; test/transitions.test.mjs keeps them equal). Exempt: the power-on signature (0089),
   Ready, Set, GO!, and the results stage's own choreography (0088). The way into and out of a game (0117, ui/loading/launch.js) is this page fade, through the Orlis backdrop.
   The operating system's reduced-motion setting and Calmer motion take away movement (slides, scales, zoom, drift) and keep these fades: neither turns a fade into a cut. */
export const PAGE_S = 0.3, OVERLAY_S = 0.2;
export const PAGE_MS = PAGE_S * 1000, OVERLAY_MS = OVERLAY_S * 1000;

/* Put `layer` over `under` (a layer it replaces: Settings under Trusted phones): `under` fades out as the new layer fades in, stays hidden while it is open, and comes back when it closes. */
export function placeOver(layer, under){
  if (!layer || !under || !under.isConnected) return layer;
  layer.__under = under;
  under.classList.add('under');
  return layer;
}

/* Close a layer with the overlay fade (it keeps its place, pointer-less, while it fades), then take it away and call done(). The layer it replaced comes back as it fades.
   Returns false when it was already closing (a second Escape does nothing). */
export function fadeOutLayer(layer, done){
  if (!layer || layer.__closing || !layer.isConnected) return false;
  layer.__closing = true;
  const under = layer.__under;
  if (under && under.isConnected) under.classList.remove('under');
  layer.classList.add('out');
  const end = () => { layer.remove(); if (done) done(); };
  if (typeof setTimeout === 'function') setTimeout(end, OVERLAY_MS + 20); else end();
  return true;
}
