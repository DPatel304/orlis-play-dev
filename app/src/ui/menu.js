import { button, onPick } from './cursor.js';
import { screen, h, orlisWord } from './screens.js';
import { audio, sfx } from '../audio/sound.js';
import { account } from './account.js';
import { appMode } from './mode.js';
import { icon, homeButton } from './brand.js';
import { faceOf } from './avatar-maker.js';
import { HANDS, handsMode, setHandsMode } from './handshow.js';
import { testGamesOn, setTestGames, trackingSwitchOn, setTrackingSwitch, shortRoundsOn, setShortRounds, handsUpOn, setHandsUp, SHORT_ROUND_SECS } from './testing.js';
import { pose } from '../tracking/pose.js';
import { saveRecording } from '../tracking/recorder.js';
import { toast } from './toast.js';
import { openTuning } from './tuning-screen.js';
import { openSpeedCheck } from './speedcheck-screen.js';
import { color } from '../games/assets/palette.js';
import { homeLook, setHomeLook, LOOKS } from './home-theme.js';
import { fadeOutLayer, placeOver } from './transition.js';
import { lastRound } from './smoothness.js';
import { openWardrobe } from './wardrobe.js';
import { isFamilyHidden, setFamilyHidden, familyHidden } from './family-hidden.js';
import { GAMES } from '../games/index.js';
import { week } from './week.js';
import { creations } from '../create/creations.js';
import { level } from './family-level.js';
import { icon as drawAccessoryIcon } from './accessories.js';

/* What the home page (home.js) and the other pages share: a line about each game, each game's icon and look, what was played lately,
   how many can play, Settings, and the profile sheet behind the profile face. */

/* A line about each game. */
export const BLURB = {
  'sandcastle-guard': 'Dig, roll your arms and wiggle to keep the crabs off your sandcastle',
  'two-headed-cubo': 'You are one arm and one leg each: get dressed, eat and hop to the car!',
  'two-headed-cubo-painted': 'The 3D morning with painted colours and ink lines: one arm and one leg each!',
  'turbo-cubo-painted': 'The dinosaur jungle race with painted colours and ink lines: hands out to go, lean to steer!',
  'big-sticky': 'Roll your ball over everything: whatever is small enough sticks. Whose gets the biggest?',
  'crumbs': 'Giants are eating right over you: sweep up their crumbs before they cover you. How long can you last?',
  'crumb-clash': 'Sweep your crumbs over to the other side, before they cover yours!',
  'goalie-rush': 'The bears keep kicking and kicking: block every ball you can!',
  'telephone-dance': 'Watch the dance once, dance it for the next player, and see what is left at the end!',
  'turbo-cubo': 'Hands out to go, lean to steer: race your kart through a dinosaur jungle!',
  'boo-who': 'Your arm is a flashlight: shine it on the ghosts and see who is under the sheet!',
  'museum-heist': 'Skate out with the vase together, and both jump to catch it if it slips!',
  'crowd-cubo': 'Hide in a crowd of Cubos, or find the three who are hiding',
  'puff-up': 'Squat to pump your balloon up until it lifts you off the ground',
  'pop-party': 'Reach up and pop the balloons before they float away',
  'last-known-position': 'Run, jump and explore a strange planet',
  'rocket-race': 'Wiggle to fly your rocket up through the sky to the moon!',
  'sleepy-bear': 'Dance to the music - then freeze before the bear peeks!',
  'leaf-pile': 'Sweep the autumn leaves into a big pile - then jump in!',
  'stack-it-high': 'Build the tallest tower together, and mind it does not topple',
  'sky-painter': 'Paint the sky with your arms - what’s hiding there?',
  'animal-gym': 'Move like the animals: stretch, hop, flap, squat and stomp',
  'keep-it-up': 'Keep the big beach ball floating up together',
  'ptero-flight': 'Spread your arms like wings and glide over a world of dinosaurs',
  'save-the-harvest': 'Pick the fruit before the cheeky raven gets it!',
  'tiny-dash': 'Run, jump and duck through a giant playroom, all the way to the toy box!',
  'ninja-course': 'Jump, duck and swing through the treetops as it gets faster and faster. How long can you last?',
  'strike-a-pose': 'Be a toy robot in the factory: make each test\'s shape with your body and get built, part by part!',
  'mirror-me': 'Dance with Cubo, and copy his pose when the music stops!',
  'white-water': 'Everybody paddles one oar of one big raft - lean together, boink the bouncy things, a hippo and a crocodile!',
  'glow-beats': 'Tap the glowing pads right on the beat of the song',
  'big-swing': 'Swing the bat and send the balls flying over the fence',
  'paint-plane': 'Fly through space and splat the silly aliens with paint!',
  'robot-rope': 'Two robots turn a long rope: jump it together, and see how many you can clear!',
  'move-train': 'Ride the train together: roll your arms to drive it, duck under the low bridges and ring the bells!',
  'apple-catch': 'Hold one big basket together and lean to catch the falling apples',
  'lost-alien-ship': 'Fix a friendly alien\'s ship room by room with your bodies, then wave it off home!',
  'pips-way-home': 'Watch a puppet show about Pip the baby penguin, and join in to bring Pip home',
  'tumble-town': 'Crank, run and raise your arms to fire a trebuchet, lean to steer, and tumble a whole candy town',
  'snowman-rescue': 'Jump to roll, lean to go, and build the snowman before the sun gets high!',
  'ice-hop': 'Step to the ice with the matching picture before the rest goes splash!',
  'basketball-shootout': 'Hold the ball in both hands, push it up at the hoop, and score all the baskets you can!'
};
/* Each game's icon, in the cube's style: a rounded square in two colours,
   a simple white picture on it. */
export const ICONS = {
  'two-headed-cubo': { cols: [color('thing.teal'), color('spring.leaf')], glyph: 'ball' },
  'two-headed-cubo-painted': { cols: [color('thing.teal'), color('spring.leaf')], glyph: 'ball' },
  'turbo-cubo-painted': { cols: [color('outer.coral'), color('dusk.high')], glyph: 'sprint' },
  'big-sticky': { cols: [color('touch.mint'), color('thing.orange')], glyph: 'ball' },
  'crumbs': { cols: [color('thing.teal'), color('thing.orange')], glyph: 'pose' },
  'crumb-clash': { cols: [color('thing.orange'), color('thing.scarlet')], glyph: 'pose' },
  'goalie-rush': { cols: [color('meadow.fresh'), color('thing.scarlet')], glyph: 'ball' },
  'telephone-dance': { cols: [color('thing.orange'), color('touch.lagoon')], glyph: 'pose' },
  'crowd-cubo': { cols: [color('thing.teal'), color('sky.mid')], glyph: 'blocks' },
  'turbo-cubo': { cols: [color('outer.coral'), color('dusk.high')], glyph: 'sprint' },
  'boo-who': { cols: [color('sea.deep'), color('sky.sun')], glyph: 'star' },
  'museum-heist': { cols: [color('sea.deep'), color('thing.scarlet')], glyph: 'sprint' },
  'puff-up': { cols: [color('thing.teal'), color('autumn.amber')], glyph: 'balloon' },
  'pop-party': { cols: ['#ff7eb3', '#ffa25a'], glyph: 'balloon' },
  'last-known-position': { cols: ['#7fb8c9', '#b4c79a'], glyph: 'rocket' },
  'rocket-race': { cols: [color('touch.grape'), color('touch.tangerine')], glyph: 'rocket' },
  'sleepy-bear': { cols: ['#b07a4f', '#f2c48a'], glyph: 'bear' },
  'leaf-pile': { cols: ['#e07b39', '#f2c14e'], glyph: 'leaf' },
  'stack-it-high': { cols: ['#4fb3a8', '#a98bff'], glyph: 'blocks' },
  'sky-painter': { cols: ['#5b8fd6', '#9fd8e6'], glyph: 'brush' },
  'animal-gym': { cols: ['#34b27b', '#ffd35c'], glyph: 'paw' },
  'keep-it-up': { cols: ['#4da3ff', '#ff7eb3'], glyph: 'ball' },
  'ptero-flight': { cols: ['#e0915b', '#6fc3c0'], glyph: 'wing' },
  'save-the-harvest': { cols: ['#e0603a', '#ffd35c'], glyph: 'apple' },
  'tiny-dash': { cols: [color('touch.tangerine'), color('touch.skyBlue')], glyph: 'sprint' },
  'ninja-course': { cols: [color('thing.orange'), color('thing.teal')], glyph: 'sprint' },
  'strike-a-pose': { cols: [color('touch.lagoon'), color('touch.sunflower')], glyph: 'pose' },
  'mirror-me': { cols: [color('thing.scarlet'), color('thing.teal')], glyph: 'pose' },
  'white-water': { cols: [color('thing.orange'), color('touch.lagoon')], glyph: 'boat' },
  'glow-beats': { cols: [color('touch.grape'), color('touch.bubblegum')], glyph: 'note' },
  'big-swing': { cols: [color('thing.orange'), color('thing.teal')], glyph: 'ball' },
  'paint-plane': { cols: [color('touch.tangerine'), color('touch.lagoon')], glyph: 'wing' },
  'robot-rope': { cols: [color('thing.orange'), color('touch.skyBlue')], glyph: 'pose' },
  'move-train': { cols: [color('toy.red'), color('toy.blue')], glyph: 'sprint' },
  'apple-catch': { cols: [color('thing.scarlet'), color('meadow.fresh')], glyph: 'apple' },
  'lost-alien-ship': { cols: [color('thing.orange'), color('thing.teal')], glyph: 'rocket' },
  'pips-way-home': { cols: [color('fav.sky'), color('thing.scarlet')], glyph: 'sprint' },
  'tumble-town': { cols: [color('thing.orange'), color('sea.far')], glyph: 'ball' },
  'snowman-rescue': { cols: [color('sky.high'), color('thing.scarlet')], glyph: 'tower' },
  'ice-hop': { cols: [color('sea.far'), color('sky.bright')], glyph: 'sprint' },
  'basketball-shootout': { cols: [color('thing.orange'), color('beach.sky')], glyph: 'ball' }
};
const GLYPHS = {
  balloon: '<path d="M50 14c15 0 25 11 25 26 0 17-14 30-25 33-11-3-25-16-25-33 0-15 10-26 25-26z" fill="#fff"/><path d="M46 73h8l-4 6z" fill="#fff"/><path d="M50 79c-5 6 5 9 0 16" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="41" cy="31" rx="5" ry="8" transform="rotate(-25 41 31)" fill="#000" opacity=".12"/>',
  rocket: '<path d="M50 10c11 9 16 24 16 40 0 9-2 17-5 24H39c-3-7-5-15-5-24 0-16 5-31 16-40z" fill="#fff"/><circle cx="50" cy="40" r="7" fill="#000" opacity=".16"/><path d="M34 56l-11 16 13-3zM66 56l11 16-13-3z" fill="#fff"/><path d="M43 78h14l-7 12z" fill="#fff" opacity=".8"/>',
  boat: '<path d="M18 60h64l-10 16H28z" fill="#fff"/><path d="M50 18v38H24z" fill="#fff"/><path d="M54 26v30h20z" fill="#fff" opacity=".85"/>',
  note: '<ellipse cx="38" cy="72" rx="12" ry="9" transform="rotate(-20 38 72)" fill="#fff"/><path d="M47 70V20l26 8v12l-20-6v36" fill="#fff"/>',
  bear: '<circle cx="30" cy="30" r="11" fill="#fff"/><circle cx="70" cy="30" r="11" fill="#fff"/><ellipse cx="50" cy="55" rx="30" ry="27" fill="#fff"/><ellipse cx="50" cy="66" rx="12" ry="9" fill="#000" opacity=".14"/><path d="M36 50q4-4 8 0M56 50q4-4 8 0" stroke="#000" stroke-opacity=".35" stroke-width="3" fill="none" stroke-linecap="round"/>',
  leaf: '<path d="M22 74C22 40 46 20 80 20c0 34-20 58-54 58z" fill="#fff"/><path d="M24 76L66 34" stroke="#000" stroke-opacity=".18" stroke-width="4" stroke-linecap="round"/>',
  blocks: '<rect x="30" y="58" width="40" height="24" rx="6" fill="#fff"/><rect x="34" y="36" width="32" height="22" rx="6" fill="#fff" opacity=".9"/><rect x="38" y="16" width="24" height="20" rx="5" fill="#fff" opacity=".8"/>',
  brush: '<path d="M70 14l16 16-30 30-16-16z" fill="#fff"/><path d="M38 46l16 16c-4 12-14 20-30 22 2-16 8-30 14-38z" fill="#fff" opacity=".85"/>',
  paw: '<ellipse cx="50" cy="64" rx="20" ry="16" fill="#fff"/><ellipse cx="26" cy="46" rx="8" ry="11" fill="#fff"/><ellipse cx="42" cy="32" rx="8" ry="11" fill="#fff"/><ellipse cx="58" cy="32" rx="8" ry="11" fill="#fff"/><ellipse cx="74" cy="46" rx="8" ry="11" fill="#fff"/>',
  apple: '<path d="M50 30c-14-10-32-2-32 20 0 20 14 36 24 36 4 0 6-2 8-2s4 2 8 2c10 0 24-16 24-36 0-22-18-30-32-20z" fill="#fff"/><path d="M50 30c0-10 4-18 12-22" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/><ellipse cx="36" cy="48" rx="5" ry="9" transform="rotate(20 36 48)" fill="#000" opacity=".12"/>',
  book: '<path d="M50 28c-9-8-22-10-34-7v52c12-3 25-1 34 7 9-8 22-10 34-7V21c-12-3-25-1-34 7z" fill="#fff"/><path d="M50 28v52" stroke="#000" stroke-opacity=".18" stroke-width="3"/>',
  wing: '<path d="M50 52C40 36 22 30 8 34c10 4 16 12 18 22 6-6 14-8 24-4zM50 52c10-16 28-22 42-18-10 4-16 12-18 22-6-6-14-8-24-4z" fill="#fff"/><ellipse cx="50" cy="58" rx="7" ry="14" fill="#fff"/><path d="M46 44l4-16 4 16z" fill="#fff"/>',
  ball: '<circle cx="50" cy="50" r="34" fill="#fff"/><path d="M50 16v68M16 50h68M26 26l48 48M74 26L26 74" stroke="#000" stroke-opacity=".16" stroke-width="4" fill="none"/><circle cx="50" cy="50" r="7" fill="#000" opacity=".14"/>',
  pose: '<rect x="14" y="10" width="72" height="80" rx="10" fill="white" opacity=".35"/><circle cx="50" cy="26" r="9" fill="white"/><path d="M50 38v24M50 44L30 26M50 44l20-18M50 62l-14 20M50 62l14 20" stroke="white" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
  sprint: '<circle cx="58" cy="22" r="10" fill="white"/><path d="M52 36h14l6 18-10 6 8 22h-10l-8-18-8 12-10-6 14-22z" fill="white"/><path d="M18 40h16M12 54h20M20 68h14" stroke="white" stroke-width="5" stroke-linecap="round" opacity=".8"/>',
  tower: '<path d="M30 30h8v-8h8v8h8v-8h8v8h8v14H30z" fill="#fff"/><path d="M34 44h32v36H34z" fill="#fff"/><path d="M45 80V64a5 5 0 0 1 10 0v16z" fill="#000" opacity=".15"/>'
};
/* A game's icon: its own, or the one its Store entry gave it (a picture
   drawn in simple shapes - anything that could run code is turned away). */
const safeSvg = (svg) => typeof svg === 'string' && svg.length < 4000 && !/<\s*script|\bon\w+\s*=|javascript:|<\s*foreign|href/i.test(svg) ? svg : null;
export const iconOf = (g) => ICONS[g.id]
  || (g.store && g.store.icon && { cols: g.store.icon.cols.length === 2 ? g.store.icon.cols : [g.accent, g.accent], glyph: 'balloon', svg: safeSvg(g.store.icon.glyph) })
  || { cols: [g.accent, g.accent], glyph: 'balloon' };
export { GLYPHS };

/* A game's look - in the Store, and on Home: its icon, and its art - the icon's colours,
   big and soft, with its picture - for anywhere it isn't playing itself. */
export function looks(g){
  const ic = iconOf({ id: g.id, accent: (g.icon && g.icon.cols && g.icon.cols[0]) || '#6d5efc', store: { icon: g.icon || { cols: [] } } });
  const glyph = ic.svg || GLYPHS[ic.glyph] || GLYPHS.balloon;
  const icon = (cls = 'sicon') => {
    const d = h('div', cls, `<svg viewBox="0 0 100 100" aria-hidden="true">${glyph}</svg>`);
    d.style.setProperty('--c1', ic.cols[0]); d.style.setProperty('--c2', ic.cols[1] || ic.cols[0]);
    return d;
  };
  const art = (cls = 'sart') => {
    const d = h('div', cls, `<svg class="g" viewBox="0 0 100 100" aria-hidden="true">${glyph}</svg>`);
    d.style.setProperty('--c1', ic.cols[0]); d.style.setProperty('--c2', ic.cols[1] || ic.cols[0]);
    return d;
  };
  return { icon, art, accent: ic.cols[0] };
}

/* Games kept off the home screen for now (still there, just not shown). */
export const HIDDEN = new Set(['animal-gym']);   /* (Last Known Position came back on 2026-12-16 with every LABS game, the owner: "I want to show them all") */
/* (Sleepy Bear, Stack It High and Save the Harvest came back for the Spring playtest, the owner 2026-12-14: "Yes, put those three back please") */
/* Each game's theme: its own `theme`, else this list (games whose art picks its world itself). */
export const THEME_OF = { 'ptero-flight': 'outer', 'last-known-position': 'outer', 'lost-alien-ship': 'outer', 'tiny-dash': 'playroom', 'strike-a-pose': 'spring',   /* (Toy Works: Spring, the owner 2026-12-15) */
  'paint-plane': 'outer', 'tumble-town': 'candy', 'ninja-course': 'spring' };
export const themeOf = (g) => (g && (g.theme || THEME_OF[g.id])) || null;
/* (No theme focus: every game shows all year round, whatever the season, the owner 2026-12-16 (0177).) */
/* on Home and All games: not HIDDEN, and not hidden by a grown-up (Settings > Games, family-hidden.js) */
export const onShow = (g) => !HIDDEN.has(g.id) && !isFamilyHidden(g.id);
/* What's been played lately, newest first (Jump back in). */
const RECENT = 'orlis.recent';
export const recent = () => { try { const r = JSON.parse(localStorage.getItem(RECENT)); return Array.isArray(r) ? r : []; } catch { return []; } };
export function played(id){ try { localStorage.setItem(RECENT, JSON.stringify([id, ...recent().filter(x => x !== id)].slice(0, 8))); } catch {} }

/* What Create is, until it's here. */
export const CREATE_SOON = {
  name: 'Create', line: 'Make your own games',
  about: 'Build your own movement games, then play them by moving. Share the ones you like with the family in Discover.'
};

/* The trailer plays at TV shape, TW x TH, and the banner shows the part of
   it the trailer says (anchor: how far down the middle of the view sits). */
const TW = 1440, TH = 810;
let film = null;
export function cover(c, w, h, tr){
  if (!film){ film = document.createElement('canvas'); film.width = TW; film.height = TH; }
  const fc = film.getContext && film.getContext('2d'); if (!fc) return;
  fc.setTransform(1, 0, 0, 1, 0, 0);
  tr.draw(fc, TW, TH);
  const k = w / TW, sh = Math.min(TH, h / k), sy = Math.max(0, Math.min(TH - sh, TH * (tr.anchor ?? 0.5) - sh / 2));
  c.drawImage(film, 0, sy, TW, sh, 0, 0, w, h);
}

/* A picture on its own small canvas, sized to it as laid out. */
export function paint(pic, fn, t, sharp = 2){
  if (!pic.getContext || !pic.getBoundingClientRect) return false;
  const w0 = pic.offsetWidth || pic.getBoundingClientRect().width, h0 = pic.offsetHeight || pic.getBoundingClientRect().height;
  if (!w0) return false;
  const k = Math.min(sharp, devicePixelRatio || 1);
  const w = Math.round(w0 * k), hgt = Math.round(h0 * k);
  if (pic.width !== w || pic.height !== hgt){ pic.width = w; pic.height = hgt; }
  const c = pic.getContext('2d');
  c.setTransform(k, 0, 0, k, 0, 0);
  fn(c, w0, h0, t);
  return true;
}

/* The Windows app's own window, when the game is running inside it. */
export const appWindow = () => { const w = typeof window !== 'undefined' && window.__TAURI__ && window.__TAURI__.window; return w && w.getCurrentWindow ? w.getCurrentWindow() : null; };

/* The profile sheet, behind the profile face (top right of Home): who is playing and their family, then Profile ("Who's playing?",
   where a grown-up looks after the family), Settings and Sign out - in the same clean card as the rest. A click outside it closes it
   (or Escape). Returns the layer; onClosed() once it has closed. */
export function openProfileSheet({ onRecalibrate, onWho, onClosed, onChanged } = {}){
  const open = screen('dim hsheetwrap'); open.style.zIndex = 5;
  const card = h('div', 'hsheet');
  const who = account.current, family = account.state && account.state.household && account.state.household.name;
  const head = h('div', 'hshead'), face = h('span', 'hsface'), words = h('div', 'hswords');
  face.appendChild(faceOf(who || {}, 160));
  const nm = h('b'); nm.textContent = who ? who.name : 'Orlis Play'; words.appendChild(nm);
  if (family){ const f = h('span'); f.textContent = family; words.appendChild(f); }
  /* Cubo's face is the way to Customise Cubo (0106, 0107): the wardrobe, a picture and a tiny hat on it, no words; every child can open it (no grown-up gate) */
  if (who && account.signedIn){
    const wb = onPick(button('', 'hsface hsface-btn'), () => { sfx.select(); shut(); openWardrobe({ profile: who, onClosed: () => onClosed && onClosed() }); });
    wb.querySelector('.lbl').appendChild(faceOf(who, 160)); wb.setAttribute('aria-label', 'Customise Cubo');
    const hat = document.createElement('canvas'); hat.className = 'hsbadge'; hat.width = hat.height = 96; hat.setAttribute('aria-hidden', 'true');
    try { const hc = hat.getContext && hat.getContext('2d'); if (hc){ hc.fillStyle = color('shade.card'); hc.beginPath(); hc.arc(48, 48, 46, 0, 7); hc.fill(); hc.strokeStyle = color('shade.ink'); hc.lineWidth = 4; hc.stroke(); drawAccessoryIcon(hc, 'party-hat', 48, 50, 62); } } catch { /* (no badge) */ }
    wb.appendChild(hat);
    head.append(wb, words);
  } else head.append(face, words);
  card.appendChild(head);
  const esc = (e) => { if (e.key === 'Escape'){ e.preventDefault(); sfx.back(); shut(); } };
  /* closing: picking a row hands the screen to the next page, so the sheet just goes; Escape or a click outside fades it out as it faded in (a snap away read as a glitch, owner 2026-12-05).
     Home is told at once (its focus ring comes back under the fading veil) and the sheet's layer goes after the fade */
  let closing = false;
  const shut = () => {
    if (closing || !open.isConnected) return;
    closing = true; removeEventListener('keydown', esc, true);
    fadeOutLayer(open);              /* (every way out fades, 0.2 s: a row picked too, as the next screen fades in over it; the OS's reduced-motion setting keeps it, transition.js) */
    onClosed && onClosed();
  };
  addEventListener('keydown', esc, true);
  const item = (name, label, fn, cls = '') => card.appendChild(onPick(button(`${icon(name)}<span>${label}</span>`, 'sheetitem ' + cls), () => { sfx.select(); shut(); fn(); }));
  if (account.signedIn && onWho) item('person', 'Profile', () => onWho());
  item('gear', 'Settings', () => settings(onRecalibrate));
  /* (no "Games on this TV" and no Sign out here, owner 2026-12-05: Sign out lives in the profile sheet; mygames.js is kept, unreached) */
  /* in the Windows app, a way out */
  const app = appWindow();
  if (app) item('close', 'Exit', () => app.close());
  /* small print: the version, and who's signed in */
  const info = typeof window !== 'undefined' && window.orlisApp;
  const bits = [info ? `Orlis Play ${info.label ? info.label() : info.version}` : '', account.signedIn ? account.state.account.email : ''].filter(Boolean);
  if (bits.length){ const f = h('div', 'hsfoot'); f.textContent = bits.join(' · '); card.appendChild(f); }
  open.appendChild(card);
  open.addEventListener('pointerdown', (e) => { if (e.target === open){ sfx.back(); shut(); } });
  return open;
}

/* Settings > Games > Choose games: every game the family could see (on this PC or on the server; not the test games or the ones kept off Home for now), each with
   Shown and Hidden. Closing it with nothing changed brings Settings back; with a change, Settings closes too and Home comes back with the games as chosen. */
function openChooseGames({ under = null } = {}){
  const s = overlay(); s.classList.add('setscreen', 'setsheet');
  placeOver(s, under);
  let changed = false;
  const close = () => {
    sfx.back?.(); fadeOutLayer(s);
    if (!changed) return;
    if (under) fadeOutLayer(under);
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') window.dispatchEvent(new CustomEvent('orlishidden'));
  };
  const home = homeButton(close, 'Settings'); home.classList.add('close');
  s.appendChild(home);
  const card = h('div', 'setcard');
  const head = h('div', 'sethead'); head.append(orlisWord('Choose games', 'h2'));
  card.append(head, h('div', 'tunehelp', 'Hidden games stay on this PC and come back when shown. Report takes another family’s game off every TV until it is checked again.'));
  const seen = new Set(), list = [];
  for (const g of GAMES) if (!HIDDEN.has(g.id) && !seen.has(g.id)){ seen.add(g.id); list.push({ id: g.id, name: g.name }); }
  for (const e of (week.store && week.store.games) || []) if (e && e.id && e.version && !HIDDEN.has(e.id) && !seen.has(e.id)){ seen.add(e.id); list.push({ id: e.id, name: e.name || e.id }); }
  for (const e of (week.store && week.store.made) || []) list.push({ id: 'made:' + e.id, name: e.name, report: e.submission });
  list.sort((a, b) => String(a.name).localeCompare(String(b.name)));
  for (const g of list){
    const r = h('div', 'setrow'), c = h('div', 'setctl'), seg = h('div', 'seg');
    const OPTS = [[false, 'Shown'], [true, 'Hidden']];
    const mark = () => OPTS.forEach(([v], i) => seg.children[i].classList.toggle('chosen', isFamilyHidden(g.id) === v));
    for (const [v, label] of OPTS) seg.appendChild(onPick(button(label, 'setbtn hands'), () => { if (isFamilyHidden(g.id) === v) return; sfx.select?.(); setFamilyHidden(g.id, v); changed = true; mark(); }));
    mark();
    c.appendChild(seg);
    /* another family's game (0249): a report takes it off every TV until the owner has played it again. Asked twice, as Remove is */
    if (g.report){
      const rep = onPick(button('Report', 'setbtn danger'), async () => {
        sfx.select?.();
        if (!rep.classList.contains('sure')){ rep.classList.add('sure'); rep.querySelector('.lbl').textContent = 'Sure? Report'; return; }
        try { await account.call('POST', `/api/made/${encodeURIComponent(g.report)}/report`); await week.refresh({ force: true }); changed = true; r.remove(); toast('Thank you. It is off every TV until it has been checked again.'); }
        catch { toast('Couldn’t reach your Orlis server. Try again.', { bad: true }); }
      });
      c.appendChild(rep);
    }
    r.append(h('span', 'setname', g.name), c); card.appendChild(r);
  }
  s.append(card);
  return s;
}

function overlay(){
  const s = screen('dim');
  s.style.zIndex = 5;
  return s;
}


/* Settings from the Esc menu (the owner, 2026-12-16: "when I press esc, it should show home, settings and quit"): on Home and over a paused game. Returns its layer. */
export const openSettings = (onRecalibrate) => settings(onRecalibrate);
/* pages Settings > Testing opens that live in main.js (it owns the page changes): set there */
export const testingHooks = { placeTwo: null };

function settings(onRecalibrate){
  /* a full-screen sheet (TV size), the big Home button where the logo sits */
  const s = overlay(); s.classList.add('setscreen', 'setsheet');
  const card = h('div', 'setcard');
  const close = () => { sfx.back?.(); fadeOutLayer(s); };
  const home = homeButton(close); home.classList.add('close');          /* (the remote's Back presses it; the frosted "Home" pill of the new look) */
  s.appendChild(home);
  const head = h('div', 'sethead');
  head.append(orlisWord('Settings', 'h2'));
  card.appendChild(head);
  /* one setting a row: its name on the left, its control on the right */
  /* (the Creator app can't play: no volume to set) */
  const NOPLAY = appMode.creator() ? new Set(['Volume']) : new Set();
  const row = (name, ...ctl) => {
    if (NOPLAY.has(name)){ const none = h('div', 'setctl'); return none; }
    if (pending){ card.appendChild(h('div', 'setgroup', pending)); pending = null; }
    const r = h('div', 'setrow');
    const c = h('div', 'setctl'); c.append(...ctl);
    const nm = h('span', 'setname', name);
    if (hint){ nm.appendChild(h('span', 'sethint', hint)); hint = null; }        /* (one plain line under the name, set just before the row) */
    r.append(nm, c);
    /* (a choice of many - Home season's six - goes on its own line under the name, so it neither squeezes the name nor runs off the card: the overnight playtest, 2026-12-14) */
    if (ctl.some(x => x && x.classList && x.classList.contains('seg') && x.children.length > 4)) r.classList.add('wide');
    card.appendChild(r);
    return c;
  };
  const small = (label, fn, cls = '') => onPick(button(label, 'setbtn ' + cls), fn);
  /* a small heading over a few rows (not in the Creator app, where there's nothing to group yet) */
  let pending = null, hint = null;
  const group = (title) => { pending = title; };   /* (its heading comes with its first row: none for a group with nothing in it) */

  /* sound */
  const sl = document.createElement('input');
  sl.type = 'range'; sl.min = 0; sl.max = 1; sl.step = 0.05; sl.value = audio.volume; sl.className = 'setslider';
  /* what it is set to, in words beside it (for the remote, which moves it in steps: remote.js) */
  const val = h('span', 'setval');
  const shown = () => { val.textContent = audio.muted ? 'Off' : Math.round(audio.volume * 100) + '%'; };
  sl.addEventListener('input', () => { audio.setVolume(+sl.value); shown(); });
  sl.setAttribute('aria-label', 'Volume');
  /* the speaker beside the bar is the mute: crossed out when it's off */
  const SPEAKER = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4z"/>';
  const speakerIcon = (muted) => SPEAKER + (muted ? '<path d="M17 9l5 6M22 9l-5 6"/>' : '<path d="M16.5 9a4 4 0 0 1 0 6"/><path d="M19 6.5a8 8 0 0 1 0 11"/>') + '</svg>';
  const mute = small(speakerIcon(audio.muted), () => {
    const m = audio.toggleMute();
    mute.querySelector('.lbl').innerHTML = speakerIcon(m);
    mute.setAttribute('aria-label', m ? 'Unmute' : 'Mute'); sl.classList.toggle('off', m); shown();
  }, 'spk');
  mute.title = 'Mute'; mute.setAttribute('aria-label', audio.muted ? 'Unmute' : 'Mute'); sl.classList.toggle('off', audio.muted);
  group('Sound');
  shown();
  row('Volume', mute, sl, val);

  group('Screen');
  /* (no Display row: the Windows app is always full screen, the owner 2026-12-16) */
  /* (no Calmer motion row, the owner 2026-12-16: "Remove it, keep full motion" - ui/motion.js keeps the calm way, off for everyone) */
  /* Home on the season's land (0149, ui/home-season.js): the real season by default, one season held, or off (the highlighted game's art) */
  { const seg = h('div', 'seg');
    const mark = () => LOOKS.forEach(([v], i) => seg.children[i].classList.toggle('chosen', homeLook() === v));
    for (const [v, label] of LOOKS) seg.appendChild(small(label, () => { if (homeLook() === v) return; sfx.select?.(); setHomeLook(v); mark(); }, 'mode'));
    mark();
    hint = 'Home\'s background is the season\'s painted land. Off shows the highlighted game\'s art.';
    row('Home season', seg); }

  /* which games the children see (one list of games, 2026-12-14): a grown-up hides any game from Home and All games; not for a child, and not in the Creator app */
  if (!account.isKid && !appMode.creator()){
    group('Games');
    const n = familyHidden().size;
    hint = 'Hide games from Home and All games. Hidden games stay on this PC.';
    row('Choose games', small(n ? `${n} hidden` : 'All shown', () => { sfx.select?.(); openChooseGames({ under: s }); }, 'hands'));
  }

  /* Cubo's levels (0243): Create opens up as the family plays; a grown-up can open all of it at once */
  if (!account.isKid && !appMode.creator() && account.signedIn){
    const seg = h('div', 'seg');
    const mark = () => [false, true].forEach((v, i) => seg.children[i].classList.toggle('chosen', level.all === v));
    for (const [v, name] of [[false, 'As you play'], [true, 'All open']]) seg.appendChild(small(name, async () => {
      if (level.all === v) return;
      sfx.select?.();
      try { await level.setAll(v); mark(); } catch { toast('Couldn’t reach your Orlis server. Try again.', { bad: true }); }
    }, 'mode'));
    mark();
    hint = 'Playing opens more places, things and kinds of game in Create. Or open everything now.';
    row('Create', seg);
    /* a grown-up's yes to sharing (0249): every game the family makes then goes to Discover by itself, once it is checked */
    const share = h('div', 'seg'), shares = () => !!(account.state.household && account.state.household.shareGames);
    const markShare = () => [false, true].forEach((v, i) => share.children[i].classList.toggle('chosen', shares() === v));
    for (const [v, name] of [[false, 'Only us'], [true, 'Every family']]) share.appendChild(small(name, async () => {
      if (shares() === v) return;
      sfx.select?.();
      try { const r = await account.call('POST', '/api/sharing', { on: v }); account.set({ household: { ...account.state.household, shareGames: r.shareGames } }); markShare(); creations.refresh(); }
      catch { toast('Couldn’t reach your Orlis server. Try again.', { bad: true }); }
    }, 'mode'));
    markShare();
    hint = 'Orlis checks and plays each game before other families see it. Your names are never shown.';
    row('Who plays our games', share);
  }

  /* the app: its version and updates */
  group('App');
  /* a newer version (the Windows app): picked once it checks, picked again it installs and restarts on it */
  const appInfo = typeof window !== 'undefined' && window.orlisApp;
  if (appInfo){
    let next = null, busy = false;
    const up = small('Check for updates', async () => {
      if (busy) return;
      const say = (t) => { up.querySelector('.lbl').textContent = t; };
      busy = true; sfx.select();
      try {
        if (next){ say('Updating…'); await appInfo.installUpdate(); }
        else {
          say('Checking…');
          const r = await appInfo.checkUpdate();
          if (r.available){ next = r.version; say(`Update to ${appInfo.nameOf ? appInfo.nameOf(next) : next}`); }
          else say('Up to date');
        }
      } catch (e){ next = null; say('Couldn\'t check - try later'); }
      busy = false;
    });
    row('Updates', up, h('span', 'keyhint', `Orlis Play ${appInfo.label ? appInfo.label() : appInfo.version}`));
  }

  /* testing only: the whole Testing group is the owner's alone (owner, 2026-12-06); kids and other grown-ups see no Testing heading */
  if (account.isOwner){
  group('Testing');
  /* (no Trusted phones row, the owner 2026-12-16: phones are still remembered when they join - session/trust.js - and ui/trusted-phones.js keeps the list, unreached) */
  /* the mode, for testing (a build that was told its mode has no switch) */
  if (appMode.canSwitch()){
    const seg = h('div', 'seg');
    const modes = [['player', 'Family'], ['creator', 'Creator']];      /* (Family: the app that plays on the TV) */
    const mark = () => modes.forEach(([m], i) => seg.children[i].classList.toggle('chosen', appMode.get() === m));
    for (const [m, name] of modes){
      seg.appendChild(small(name, () => {
        if (appMode.get() === m) return;
        sfx.select(); appMode.set(m); fadeOutLayer(s);
      }, 'mode'));
    }
    mark();
    hint = 'Family plays games on the TV. Creator is for making them.';
    row('Mode', seg);
  }
  }

  /* how hands show on screen, for trying (H while playing does the same) */
  if (account.isOwner){
    const seg = h('div', 'seg');
    const mark = () => HANDS.forEach(([m], i) => seg.children[i].classList.toggle('chosen', handsMode() === m));
    for (const [m, name] of HANDS) seg.appendChild(small(name, () => { sfx.select?.(); setHandsMode(m); mark(); }, 'hands'));
    mark();
    hint = 'How each player\'s hands look in games (the H key does it too).';
    row('Hands on screen', seg);
    /* the test games (LABS: games not yet on Home) stay out of My library unless this is on */
    const tseg = h('div', 'seg'), TG = [[false, 'Hidden'], [true, 'Shown']];
    const tmark = () => TG.forEach(([v], i) => tseg.children[i].classList.toggle('chosen', testGamesOn() === v));
    for (const [v, name] of TG) tseg.appendChild(small(name, () => { if (testGamesOn() === v) return; sfx.select?.(); setTestGames(v); fadeOutLayer(s); }, 'hands'));
    tmark();
    hint = 'Adds the test games to Home and All games.';
    row('Test games', tseg);
    /* Short rounds: every round about 20 s, for a quick playtest of all the games (ui/testing.js); off unless turned on, kept on this PC */
    const rseg = h('div', 'seg'), SR = [[false, 'Off'], [true, 'On']];
    const rmark = () => SR.forEach(([v], i) => rseg.children[i].classList.toggle('chosen', shortRoundsOn() === v));
    for (const [v, name] of SR) rseg.appendChild(small(name, () => { if (shortRoundsOn() === v) return; sfx.select?.(); setShortRounds(v); rmark(); }, 'hands'));
    rmark();
    hint = `Every round lasts about ${SHORT_ROUND_SECS} seconds, for a quick playtest. Games with no clock end after ${SHORT_ROUND_SECS} seconds of play.`;
    row('Short rounds', rseg);
    /* Hands up to play (0285): off, whoever stands in view plays */
    const useg = h('div', 'seg'), HU = [[false, 'Off'], [true, 'On']];
    const umark = () => HU.forEach(([v], i) => useg.children[i].classList.toggle('chosen', handsUpOn() === v));
    for (const [v, name] of HU) useg.appendChild(small(name, () => { if (handsUpOn() === v) return; sfx.select?.(); setHandsUp(v); umark(); }, 'hands'));
    umark();
    hint = 'Players put a hand up on the loading screen to join a round. Off: whoever stands in view plays.';
    row('Hands up to play', useg);
    /* the guided first game of Create (0243), which a family sees once: have it again */
    hint = 'The next time you open Create, Cubo guides you as if it were your first game. It needs a free slot.';
    row('Guided first game', small('Show it again', () => { sfx.select?.(); creations.setFirst(true); toast('Open Create to see it'); }, 'hands'));
    /* the owner's sliders for how the hands and each game feel (tracking/tuning.js), and the speed check on this machine (ui/speedcheck.js) */
    hint = 'Sliders for the hands and each game. Copy my tuning sends your values to Claude by paste.';
    row('Tuning', small('Open', () => { sfx.select?.(); openTuning({ under: s }); }, 'hands'));
    hint = 'Plays each game for 20 seconds with test players and reports how smoothly it ran here.';
    row('Speed check', small('Start', () => { sfx.select?.(); openSpeedCheck({ under: s, reopen: () => settings(onRecalibrate) }); }, 'hands'));
    /* how the last round ran (it was a line on the results screen; the family's screen has no numbers on it now) */
    hint = lastRound.line ? `${lastRound.game ? lastRound.game + ': ' : ''}${lastRound.line}.` : 'Play a game and its smoothness shows here.';
    row('Last round', h('span', 'keyhint lastround', lastRound.fps ? `Ran at ${lastRound.fps} frames a second` : 'No round yet'));
    /* the camera's two trial features, and the small tracking readout (docs/tracking-trial.md): each off unless turned on, kept on this PC
       (no rows for Recognise players by clothes, Tell players apart better, Steadier hands, Calm hands and Brighten the screen in dark rooms: always on;
       nor for Camera placement tips and Lighting tips: always off - tracking/switches.js SETTLED, the owner 2026-12-16)
       (Two cameras is back, the owner 2026-12-17: "do all four of those building suggestions": a side camera found by the walk-around step, Place camera 2,
       the knocked-camera check. Still off unless turned on, owner only, until it has been playtested: docs/two-cameras.md) */
    for (const [key, name, tip] of [
      ['zoom', 'Look closer at small players', 'Takes a second look at children who are small or far away. Costs a little speed.'],
      ['bands', 'Track colored wristbands', 'A colored band on each wrist helps find your hands and tell players apart. The camera check asks you to raise your hands.'],
      ['hands', 'Exact hands', 'Finds the palm and whether a hand is open, closed or pointing, so the glow orb sits on the hand.'],
      ['camera', 'Sharper camera', 'Asks for 60 pictures a second and less blur in bright rooms (next game start).'],
      ['twocam', 'Two cameras', 'A second camera off to one side keeps players who hide behind each other. Place camera 2 shows where to put it. One camera keeps working if the second stops.'],
      ['record', 'Record tracking (points only)', 'Keeps body points (never the picture) of the last 10 minutes. Save recording writes a file.'],
      ['info', 'Show tracking details', 'A small box in the corner: size, zoom, clothes and shape match per player, holds.']
    ]){
      const seg = h('div', 'seg'), OO = [[false, 'Off'], [true, 'On']];
      const mark = () => OO.forEach(([v], i) => seg.children[i].classList.toggle('chosen', trackingSwitchOn(key) === v));
      for (const [v, label] of OO) seg.appendChild(small(label, () => { if (trackingSwitchOn(key) === v) return; sfx.select?.(); setTrackingSwitch(key, v); mark(); }, 'hands'));
      mark();
      hint = tip;
      const more = [];
      if (key === 'record'){
        /* the recording goes to a file (the browser's download: a Blob link; in the Windows app, the Downloads folder) */
        const save = small('Save recording', async () => {
          sfx.select?.();
          try { const r = await saveRecording(pose.recorder); toast(`Saved ${r.name} (${Math.round(r.bytes / 1024)} KB)`, { ms: 5000 }); }
          catch (e){ toast(e && e.message ? e.message : 'Could not save the recording.', { ms: 4000, bad: true }); }
        }, 'hands');
        more.push(save);
      }
      if (key === 'twocam'){
        /* where camera 2 goes (its own page, with the camera on), which camera is A (the game's) and which is B, the walk-around step, forgetting it (all kept on this PC) */
        more.push(small('Place camera 2', () => {
          sfx.select?.();
          if (!trackingSwitchOn('twocam')){ toast('Turn Two cameras on first.', { ms: 3000, bad: true }); return; }
          if (!testingHooks.placeTwo){ toast('Not available here.', { ms: 3000, bad: true }); return; }
          fadeOutLayer(s); testingHooks.placeTwo();
        }, 'hands'));
        more.push(small('Swap A and B', async () => {
          sfx.select?.();
          try { await pose.twoCamSwap(); toast('Swapped: camera A and camera B changed places.', { ms: 3000 }); }
          catch (e){ toast('Could not swap the cameras.', { ms: 3000, bad: true }); }
        }, 'hands'));
        more.push(small('Calibrate (20 s)', () => {
          sfx.select?.();
          if (!trackingSwitchOn('twocam')){ toast('Turn Two cameras on first.', { ms: 3000, bad: true }); return; }
          if (!pose.twoCamCalibrate()){ toast('The second camera is not ready. Open Place camera 2, or start a game, first.', { ms: 4000, bad: true }); return; }
          fadeOutLayer(s);
          toast('Stand in view of both cameras. Walk around and wave for 20 seconds.', { ms: 5000 });
        }, 'hands'));
        more.push(small('Reset calibration', () => { sfx.select?.(); pose.twoCamReset(); toast('Calibration forgotten. Place camera 2 and calibrate again.', { ms: 3500 }); }, 'hands'));
      }
      row(name, seg, ...more);
    }
  }

  s.appendChild(card);
  /* a click outside the card closes it */
  s.addEventListener('pointerdown', (e) => { if (e.target === s) close(); });
  return s;
}

export function toggleFullscreen(){
  /* the Windows app is always full screen (the owner, 2026-12-16): nothing to switch there; in a browser, its own full screen (F) */
  if (typeof window !== 'undefined' && window.orlisDisplay) return;
  if (document.fullscreenElement) document.exitFullscreen?.();
  else document.documentElement.requestFullscreen?.().catch(() => {});
}
