/* The THEME STARTER (the owner, 2026-12-12: "Theme start it is! Build it. That's the idea I had, and then new games also just pick from existing assets"; decision 0147).
   A new game names a theme and a camera view and gets its whole background at once: the sky, the painted layers, the trees, the ground, the palette names to draw
   its own things in, and a list of the theme's existing pieces it can stamp. New games pick from these pieces; they do not paint or code new scenery (0146).

     import { startTheme } from '../kit2d/index.js';
     const bg = startTheme('spring', 'side');            // 'side' | 'top' | '25d'  (3D: kit3d's startTheme3D)
     draw(c, W, H){ bg.draw(c, W, H, { t }); ... bg.stamp(c, 'tree', x, bg.groundY(W, H, x), H * 0.2); ... }

   bg.ready()             are the theme's pictures here? (when not, draw() returns false and the game draws its code fallback)
   bg.draw(c, W, H, o)    the whole background. side: sky, clouds, far / middle / near strips, trees (o.t the time, o.trees the game's own tree spots, o.sky / o.clouds false
                          to leave them out). 25d: the same with o.cam, the paper-theatre camera. top: the ground tile laid over the screen, o.scroll (screen heights) slides it.
   bg.groundY(W, H, x)    side and 25d: where the near ground's top is at x (a character's feet stand here)
   bg.stamp(c, kind, x, y, size, o)   one of the theme's pieces: side kinds 'tree', 'cloud', 'sun', 'moon' (y is a tree's foot, a cloud's middle); top kinds 'tree', 'bush',
                          'flowers', 'rock' (centred on x, y). size is in pixels (height). Returns false when that piece isn't in the theme or isn't here.
   bg.palette             palette names for this theme (sky, ground, leaf, accent): draw the game's own things in these so they sit in the scene.
   bg.pieces              the slot ids this view uses (themePieces() lists every theme's, for picking).
   THE THEME'S SONG: name the same theme in the game's metadata too (export default { id, name, theme: 'spring', ... }). A game with no song of its own then plays
   its theme's default song with no more work (audio/songs.js THEME_SONGS; the owner, 2026-12-12).
   Nothing here knows about any game. */
import { color } from '../games/assets/palette.js';
import { aiOn, pic, drawPic } from './art-slots.js';
import { ridgeAt } from './layered-ground.js';
import { THEMES, themeOn, drawTheme } from './themes.js';

export const VIEWS = ['side', 'top', '25d', '3d'];

/* what each theme has beyond its side-on strips: palette names, painted sky things, and its top-down set. A theme with no `top` has no top-down pieces yet,
   and one with no `three` no 3D place yet (kit3d/theme-starter-3d.js). */
export const THEME_KIT = {
  spring: { palette: { sky: 'sky.high', ground: 'meadow.grass', leaf: 'meadow.leaf', accent: 'toy.red' }, sky: { sun: 'sun', cloud: 'cloud-puffy' },
    top: { ground: 'grass-top', path: 'sand-top', tree: 'tree-top', bush: 'bush-top', flowers: 'bush-flower-top', rock: 'rock-top' }, three: 'spring' },
  summer: { palette: { sky: 'beach.sky', ground: 'beach.sand', leaf: 'meadow.fresh', accent: 'beach.umbrella' }, sky: { sun: 'sun', cloud: 'cloud-puffy' }, three: 'summer' },
  autumn: { palette: { sky: 'sky.high', ground: 'autumn.straw', leaf: 'autumn.amber', accent: 'autumn.rust' }, sky: { sun: 'sun', cloud: 'cloud-puffy' } },
  winter: { palette: { sky: 'sky.mid', ground: 'earth.snow', leaf: 'meadow.deep', accent: 'toy.red' }, sky: { sun: 'sun', cloud: 'cloud-puffy' } },
  neon: { palette: { sky: 'night.sky', ground: 'night.grass', leaf: 'space.nebula', accent: 'toy.pink' }, sky: { moon: 'moon', cloud: 'wisp' } }
};
const kitOf = (name) => THEME_KIT[name] || { palette: { sky: 'sky.high', ground: 'meadow.grass', leaf: 'meadow.leaf', accent: 'toy.red' }, sky: {} };
const TILE = 0.42;   /* a top-down ground tile, in screen heights (as the river games') */
const mod = (a, b) => ((a % b) + b) % b;

/* every theme's pieces, by view: what a new game can pick from */
export function themePieces(){
  const out = {};
  for (const name of Object.keys(THEMES)){
    const th = THEMES[name], k = kitOf(name);
    const side = [th.far, th.mid, th.near].filter(Boolean).map(l => l[0]).concat(th.tree ? [th.tree] : [], th.clouds.map(c => c[0]), Object.values(k.sky));
    out[name] = { side: [...new Set(side)], top: k.top ? Object.values(k.top) : [], three: !!k.three };
  }
  return out;
}

export function startTheme(name, view = 'side'){
  if (!THEMES[name]) throw new Error('startTheme: no theme "' + name + '" (themes: ' + Object.keys(THEMES).join(', ') + ')');
  if (!VIEWS.includes(view)) throw new Error('startTheme: no view "' + view + '" (views: ' + VIEWS.join(', ') + ')');
  if (view === '3d') throw new Error('startTheme: 3D themes come from kit3d (startTheme3D), so a 2D game never loads three.js');
  const th = THEMES[name], k = kitOf(name), top = view === 'top';
  if (top && !k.top) throw new Error('startTheme: "' + name + '" has no top-down pieces yet');
  const pieces = themePieces()[name][top ? 'top' : 'side'];
  const near = th.near || th.mid;
  return {
    name, view, palette: { ...k.palette }, pieces,
    ready(){ return top ? Object.values(k.top).every(id => aiOn(id)) : themeOn(name); },
    draw(c, W, H, o = {}){
      if (!top) return drawTheme(c, W, H, name, view === '25d' ? o : { ...o, cam: undefined });
      const im = aiOn(k.top.ground) && pic(k.top.ground);
      if (!im){ c.fillStyle = color(k.palette.ground); c.fillRect(0, 0, W, H); return false; }
      const s = H * TILE, off = mod((o.scroll || 0) * H, s);
      for (let y = -s + off; y < H; y += s) for (let x = 0; x < W; x += s) c.drawImage(im, x, y, s + 1, s + 1);
      return true;
    },
    groundY(W, H, x){
      if (top || !near) return H;
      const [id, bottom, h, shift, wide] = near;
      return ridgeAt(id, W, H, x, bottom, h, { shift, wide });
    },
    stamp(c, kind, x, y, size, o = {}){
      if (top){
        const id = k.top[kind]; if (!id || !aiOn(id)) return false;
        return drawPic(c, id, x, y, size, o);
      }
      const id = kind === 'tree' ? th.tree : kind === 'cloud' ? k.sky.cloud || (th.clouds[0] && th.clouds[0][0]) : k.sky[kind];
      if (!id || !aiOn(id)) return false;
      return drawPic(c, id, x, kind === 'tree' ? y - size / 2 : y, size, o);
    }
  };
}
