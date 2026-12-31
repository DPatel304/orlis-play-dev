/* The Windows app's own window (a box has none to close), and full screen in a browser. */
export const appWindow = () => { const w = typeof window !== 'undefined' && !window.ORLIS_BOX && window.__TAURI__ && window.__TAURI__.window; return w && w.getCurrentWindow ? w.getCurrentWindow() : null; };

export function toggleFullscreen(){
  /* the Windows app is always full screen (the owner, 2026-12-16): nothing to switch there; in a browser, its own full screen (F) */
  if (typeof window !== 'undefined' && window.orlisDisplay) return;
  if (document.fullscreenElement) document.exitFullscreen?.();
  else document.documentElement.requestFullscreen?.().catch(() => {});
}
