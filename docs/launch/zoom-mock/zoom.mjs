/* The zoom launch, as a MOCK (nothing here is in the app). Two pure functions of time (seconds since the video began), so any frame can be drawn alone:
     drawInto(c, t, A)   Home with the picked tile -> the tile zooms to fill the screen -> the cover is the loading screen -> it dissolves into How to play
                         -> Ready... Set... GO! -> the real game (pictures of the real Pop Party)
     drawBack(c, t, A)   the results stage -> Home pressed -> the screen shrinks back into its tile, Home un-dims
   A (the assets, made by zoom.html): plate (the REAL Home, a screenshot with the Pop Party tile picked), tile ({x,y,w,h,r}: the picked tile's rectangle and corner radius on
   that screenshot), art / shade / title (the full-bleed 1920x1080 cover of covers.js: the painted art, its dark foot, its title lettering, as three layers that add up to the cover),
   titleBox / nameBox (where the cover's title is, and where How to play's name goes), results (a real still of the results stage), real (the real play after GO).
   From the dissolve on, the pictures are the REAL app's start (real-start.mjs: How to play, Ready Set GO, play); only the game's name is drawn here, over them, so the cover's title can land in its place. */
import { color as pal, alpha as palAlpha } from '/src/games/assets/palette.js';
export const W = 1920, H = 1080;
const FONT = 'Outfit, ui-rounded, "Segoe UI", system-ui, sans-serif';
/* the real start's own numbers (app/src/games/round-start.js: START and SIZE), for the name that this mock draws over the real frames */
const START = { ready: 5.4, go: 6.8, dock: 0.5, away: 0.5 }, NAME = { y: [100, 58], s: [104, 70] };

/* ---------- the timeline of Into game (seconds) ---------- */
export const ZOOM_AT = 0.9;            /* the pick: Home stands still (z1) until here */
export const ZOOM = 0.75;              /* the tile grows to the whole screen */
export const LAND = ZOOM_AT + ZOOM;    /* the cover is full screen: the Orlis launch sting would strike here */
export const HOLD = 1.5;               /* the cover is the loading screen (the camera and the tracker start in this time) */
export const DISSOLVE_AT = LAND + HOLD;
export const DISSOLVE = 0.8;           /* the cover dissolves into How to play's world (the title moves to its place in the same time) */
export const DRIFT = 0.03;             /* the cover's slow zoom, 1.00 -> 1.03, over the hold and the dissolve */
export const intoEnd = (A) => DISSOLVE_AT + A.real.n / 30;
/* and of Back home */
export const BACK_PRESS = 0.55, SHRINK_AT = 0.9, SHRINK = 0.65, BACK_END = SHRINK_AT + SHRINK + 0.55;

/* the game's name in the title style (the same drawing as round-start.js's gameName) */
export function gameName(c, text, x, y, size){
  c.save(); c.translate(x, y); c.font = `900 ${Math.round(size)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.shadowColor = palAlpha('shade.ink', 0.4); c.shadowBlur = size * 0.14; c.shadowOffsetY = size * 0.06;
  c.lineWidth = size * 0.2; c.strokeStyle = pal('shade.ink'); c.strokeText(text, 0, 0);
  c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetY = 0;
  c.fillStyle = pal('earth.snow'); c.fillText(text, 0, 0);
  c.restore();
}

/* ---------- helpers ---------- */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);
const easeIn = (x) => Math.pow(clamp(x), 2.2);
const easeInOut = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
/* ease-out with a small overshoot (about 3 per cent of the way) */
const backOut = (x, s = 0.55) => { x = clamp(x); return 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2); };
const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

/* a picture drawn like CSS object-fit: cover into a rectangle with rounded corners (source rectangle sr optional) */
function fitInto(c, img, r, rad, alpha = 1, sr = null){
  if (alpha <= 0 || r.w < 1 || r.h < 1) return;
  const sx = sr ? sr.x : 0, sy = sr ? sr.y : 0, sw = sr ? sr.w : img.width, sh = sr ? sr.h : img.height;
  const k = Math.max(r.w / sw, r.h / sh), cw = r.w / k, ch = r.h / k;
  c.save(); c.globalAlpha *= alpha;
  c.beginPath(); c.roundRect(r.x, r.y, r.w, r.h, Math.max(0, rad)); c.clip();
  c.drawImage(img, sx + (sw - cw) / 2, sy + (sh - ch) / 2, cw, ch, r.x, r.y, r.w, r.h);
  c.restore();
}
const lerpRect = (a, b, k) => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), w: lerp(a.w, b.w, k), h: lerp(a.h, b.h, k) });
const FULL = { x: 0, y: 0, w: W, h: H };

/* Home behind: the real Home, and as the picked screen grows it recedes (a little smaller, a soft blur, dimmed). d: 0 = Home as it is, 1 = fully receded */
function homeBehind(c, A, d){
  c.save();
  const s = 1 - 0.05 * d;
  c.translate(W / 2, H / 2); c.scale(s, s); c.translate(-W / 2, -H / 2);
  if (d > 0.001) c.filter = `blur(${(8 * d).toFixed(2)}px)`;
  c.drawImage(A.plate, 0, 0, W, H);
  c.restore();
  c.fillStyle = `rgba(22,20,38,${(0.62 * d).toFixed(3)})`; c.fillRect(0, 0, W, H);
}

/* the picked screen as it grows from (or shrinks to) the tile. g: 0 = on the tile, 1 = the whole screen; content(c, rect, radius) paints what is inside */
function tileRect(A){ return { x: A.tile.x, y: A.tile.y, w: A.tile.w, h: A.tile.h }; }

/* ---------- the cover: the art with its slow drift, the dark foot, the title (the cover's own lettering) ---------- */
function drawCoverArt(c, A, rect, rad, alpha, drift){
  /* the art is a 16:9 picture; `drift` scales it about the middle of the rectangle */
  c.save(); c.globalAlpha *= alpha;
  c.beginPath(); c.roundRect(rect.x, rect.y, rect.w, rect.h, Math.max(0, rad)); c.clip();
  const k = Math.max(rect.w / W, rect.h / H) * (1 + drift), cw = W * k, ch = H * k;
  const x = rect.x + (rect.w - cw) / 2, y = rect.y + (rect.h - ch) / 2;
  c.drawImage(A.art, x, y, cw, ch);
  c.drawImage(A.shade, x, y, cw, ch);
  c.restore();
}
function drawCoverTitle(c, A, rect, rad, alpha, drift, morph = null){
  if (alpha <= 0) return;
  c.save(); c.globalAlpha *= alpha;
  c.beginPath(); c.roundRect(rect.x, rect.y, rect.w, rect.h, Math.max(0, rad)); c.clip();
  const k = Math.max(rect.w / W, rect.h / H) * (1 + drift), cw = W * k, ch = H * k;
  const x = rect.x + (rect.w - cw) / 2, y = rect.y + (rect.h - ch) / 2;
  if (morph == null) c.drawImage(A.title, x, y, cw, ch);
  else {
    /* the title lifts off the art and travels to where How to play's name goes: its middle to that middle, its width to that width, its tilt straightened */
    const b = A.titleBox, n = A.nameBox, kk = morph;
    const bx = x + (b.x + b.w / 2) * k, by = y + (b.y + b.h / 2) * k;           /* where the title's middle is now */
    const tx = lerp(bx, n.x + n.w / 2, kk), ty = lerp(by, n.y + n.h / 2, kk);
    const sc = lerp(k, n.w / b.w, kk);
    c.translate(tx, ty); c.rotate(lerp(0, 0.05, kk)); c.scale(sc, sc); c.translate(-(b.x + b.w / 2), -(b.y + b.h / 2));
    c.drawImage(A.title, 0, 0, W, H);
  }
  c.restore();
}

/* ---------- 1. Into the game ---------- */
export function drawInto(c, t, A){
  c.clearRect(0, 0, W, H);
  const tile = tileRect(A);
  if (t < DISSOLVE_AT){
    /* Home, the picked tile, then the grow */
    const p = clamp((t - ZOOM_AT) / ZOOM), e = backOut(p * p * (3 - 2 * p) * 0.5 + p * 0.5), g = e;   /* (a soft start, a quick middle, a small overshoot at the end) */
    homeBehind(c, A, easeOut(p));
    if (t >= ZOOM_AT){
      const rect = lerpRect(tile, FULL, g), rad = A.tile.r * (1 - smooth(0.0, 0.9, p)) * (p < 1 ? 1 : 0);
      /* the tile's own look (name over the art) gives way to the cover over the first part of the grow */
      c.save();
      const drift = t < LAND ? 0 : DRIFT * (t - LAND) / (HOLD + DISSOLVE);
      c.beginPath(); c.roundRect(rect.x, rect.y, rect.w, rect.h, Math.max(0, rad)); c.clip();
      fitInto(c, A.plate, rect, rad, 1, tile);
      const cv = smooth(0.0, 0.5, p);
      drawCoverArt(c, A, rect, rad, cv, drift);
      drawCoverTitle(c, A, rect, rad, smooth(0.3, 0.75, p), drift);        /* (the title comes in a little after the art, so it does not overlap the tile's own name) */
      c.restore();
    }
    return;
  }
  /* the cover dissolves into the real How to play (the world blurs in under it, the card and the avatars come in as they do in the app); the title travels to the name's place */
  const tl = t - DISSOLVE_AT, a = 1 - easeInOut(tl / DISSOLVE);
  const mk = easeInOut((tl - 0.05) / 0.7);
  const drift = DRIFT * (t - LAND) / (HOLD + DISSOLVE);
  const i = Math.min(A.real.n - 1, Math.floor(tl * 30 + 1e-6));
  c.drawImage(A.real.img(i), 0, 0, W, H);
  if (a > 0){
    drawCoverArt(c, A, FULL, 0, a, drift);
    drawCoverTitle(c, A, FULL, 0, a * (1 - clamp((mk - 0.5) / 0.5)), drift, mk);
  }
  /* the name: faded in as the title lands, then docked when Ready... begins and flown away on GO, exactly as round-start.js does it */
  const dk = easeInOut((tl - START.ready) / START.dock), away = tl < START.go ? 0 : easeIn((tl - START.go) / START.away);
  if (away < 1){
    c.save(); c.globalAlpha = clamp((mk - 0.5) / 0.5) * (1 - clamp((away - 0.35) / 0.65));
    c.translate(0, -away * 520);
    gameName(c, 'Pop Party', W / 2, lerp(NAME.y[0], NAME.y[1], dk), lerp(NAME.s[0], NAME.s[1], dk));
    c.restore();
  }
}

/* ---------- 2. Back home ---------- */
export function drawBack(c, t, A){
  c.clearRect(0, 0, W, H);
  const tile = tileRect(A);
  const q = clamp((t - SHRINK_AT) / SHRINK), e = easeInOut(q), g = 1 - e;      /* g: 1 = the whole screen, 0 = in the tile */
  homeBehind(c, A, g);
  if (q >= 1) return;
  const rect = lerpRect(tile, FULL, g), rad = A.tile.r * smooth(0.35, 1, q);
  c.save(); c.beginPath(); c.roundRect(rect.x, rect.y, rect.w, rect.h, Math.max(0, rad)); c.clip();
  /* the results frame gives way to the tile's own look in the middle of the shrink */
  const toTile = smooth(0.4, 0.9, q);
  fitInto(c, A.results, rect, rad, 1);
  fitInto(c, A.plate, rect, rad, toTile, tile);
  c.restore();
  /* the press: the Home button flashes just before it goes */
  const pk = clamp((t - BACK_PRESS) / 0.12) * (1 - clamp((t - SHRINK_AT) / 0.08));
  if (pk > 0){
    c.save(); c.globalAlpha = 0.55 * pk; c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(1010, 978, 208, 74, 37); c.fill(); c.restore();
  }
}
