/* The Create tab (decisions 0057, 0060): kids and grown-ups alike make games here (no AI, no waiting), with their bodies and Cubo as the guide.
   One page, two views:

     the start  Cubo waves you in ("Touch and hold Cubo to start") over the family's three slots (ui/create-home.js)
     the steps  Cubo's Create: the game already playing, the cards that change it, its name (ui/cubo-create.js; the steps are create/cubo-flow.js)

   The last step saves the game into a slot (create/creations.js: the family's server, with a copy kept on this TV) and plays it full screen like
   any game. After its results: Play again, Change it (Cubo's Create again, with that game playing, saving back into the same slot) and Home.
   Create Pro (grown-up creators, Claude Code) is another page (ui/create.js), hidden behind a flag (flags.js, 0099): this is the one way to make a game.
   Children make games too, unless a grown-up has switched "Can make games" off for them (account.canMake).

   createMakePage({ nav, onPlay(game), onWho, onRecalibrate, edit: the id of a game to change }) -> the page's scene. */
import { button, onPick } from '../toolbox/cursor.js';
import { screen, h, clearUI } from '../toolbox/page.js';
import { sfx } from '../audio/sound.js';
import { account } from './account.js';
import { topBar } from './tabs.js';
import { icon, homeButton } from '../toolbox/brand.js';
import { toast } from '../toolbox/toast.js';
import { faceOf } from '../toolbox/faces.js';
import { openProfileSheet } from './menu.js';
import { launch } from './loading/launch.js';
import { appMode } from './mode.js';
import { tabsFor } from './home-model.js';
import { PAPER } from '../toolbox/brand.js';
import { remote } from '../toolbox/remote.js';
import { createHome } from './create-home.js';
import { cuboCreate, BACK_KEYS } from './cubo-create.js';
import { framingCheck } from './framing-check.js';
import { frameOf } from './framing.js';
import { pose } from '../tracking/pose.js';
import { creations } from '../create/creations.js';
import { level } from './family-level.js';
import { madeGame } from '../create/made-game.js';
import { assets } from '../games/assets/index.js';
import { OVERLAY_MS as FADE_MS } from '../toolbox/transition.js';

/* a saved game, played now: the standard way in (0117: the Orlis backdrop fades in), then the shell takes it like any game */
export function playMade(c, onPlay){
  const g = madeGame(c);
  try { launch.begin({ g }); } catch {}
  onPlay(g);
}

export function createMakePage({ nav = {}, onPlay = () => {}, onWho, onRecalibrate, edit = null } = {}){
  clearUI();
  const s = screen('tvhome createpage cmake');
  const stage = h('div', 'cstage');
  s.appendChild(stage);
  const bar = topBar('create', nav, { tabs: tabsFor({ waiting: account.waiting, creatorApp: appMode.creator(), modeTabs: appMode.tabs() }) });
  stage.appendChild(bar.el);
  const scene = {
    tick(dt){
      if (check){ check.tick(dt); return; }
      bar.tick(dt);
      if (home) home.tick(dt);
      if (studio) studio.tick(dt);
    },
    draw(c, W, H){
      if (check && check.draw){ check.draw(c, W, H); return; }
      c.fillStyle = PAPER; c.fillRect(0, 0, W, H);
      if (studio) studio.draw(c, W, H);      /* (it draws nothing on the start screen, but holds the world a moment while the landing fades in) */
    },
    leave(){ end(); removeEventListener('keydown', keys, true); }
  };

  /* waiting to be let in: Create opens then */
  if (account.waiting){
    const c = h('section', 'cnotice');
    c.append(h('div', 'cnico', icon('clock')), h('h1', '', 'Pending approval'), h('p', '', 'The owner has been told. As soon as they say yes, Create and Discover open up here by themselves.'), h('p', '', 'Meanwhile, the starter games are on Home.'));
    stage.appendChild(c);
    return scene;
  }

  /* a child whose grown-up has switched "Can make games" off: nothing to make here (nothing in the app leads here for them, 0099) */
  if (!account.canMake){
    const c = h('section', 'cnotice');
    c.append(h('div', 'cnico', icon('pencil')), h('h1', '', 'Making games is off'), h('p', '', 'Ask a grown-up to switch on “Can make games” for you.'));
    stage.appendChild(c);
    return scene;
  }

  /* the profile face, top right: Profile, Settings, Sign out (as on Home) */
  const me = button('', 'hme');
  me.querySelector('.lbl').replaceWith(h('span', 'hface'));
  me.querySelector('.hface').appendChild(faceOf(account.current || {}, 160, { tile: false, bare: true }));
  me.setAttribute('aria-label', account.current ? `${account.current.name}: profile, settings` : 'Menu');
  let sheet = null;
  onPick(me, () => { if (sheet) return; sfx.select(); sheet = openProfileSheet({ onRecalibrate, onWho, onChanged: () => {}, onClosed: () => { sheet = null; } }); });
  const sys = h('div', 'csys'); sys.appendChild(me);
  stage.appendChild(sys);

  /* the landing (0102): a dark screen with the kit's meadow, softly dimmed, behind; a small Home pill (no tabs, no logo) */
  s.classList.add('cland');
  const bg = h('div', 'cbg'), scrim = h('div', 'cscrim');
  try {
    const cv = document.createElement('canvas'); cv.width = 1280; cv.height = 720;
    const cx = cv.getContext && cv.getContext('2d');
    if (cx){ assets.scene(cx, 1280, 720, 'meadow', { t: 1.2, p: 0.35 }); bg.style.backgroundImage = `url(${cv.toDataURL('image/jpeg', 0.85)})`; }
  } catch { /* (the picture behind is only a picture: the dark screen stays) */ }
  s.append(bg, scrim);      /* (behind the stage by their z-index) */
  const pill = homeButton(() => nav.home && nav.home());
  stage.appendChild(pill);
  const body = h('div', 'cview');
  stage.appendChild(body);
  let home = null, studio = null, gone = false, check = null, fadeT = 0;
  const say = (text, bad = false) => toast(text, { bad });

  function end(){ gone = true; clearTimeout(fadeT); if (check){ try { check.leave && check.leave(); } catch {} check = null; } if (studio){ studio.dispose(); studio = null; } if (home) home.closePop(); }
  function showHome({ quiet = false } = {}){
    if (studio){ studio.dispose(); studio = null; }
    body.innerHTML = '';
    home = createHome({
      items: creations.items, say,
      onMake: () => begin(),
      onPlay: (c) => playMade(c, onPlay),
      onChange: (c) => showSteps(c),
      onRemove: async (c) => { await creations.remove(c.id); home.update(creations.items); if (studio) studio.setFull(creations.full); say(`${c.name} is removed`); }
    });
    body.appendChild(home);
    bar.el.classList.remove('hide'); sys.classList.remove('hide');
    /* Cubo's Create waits on the start screen for a hand held on Cubo (or OK on the remote) */
    startSteps(null, { quiet });
    markBanner();
  }
  /* the remote starts on the banner ("Make a game"), never on the tab bar's Create tab (which the page marks as its default): OK begins Cubo's Create */
  function markBanner(){ const hero = home && home.querySelector('.chero'); if (hero && hero.isConnected) remote.mark(hero); }
  /* the steps: on the start screen the flow waits; once it leaves Start the home is hidden and Cubo's Create has the whole screen */
  function startSteps(creation, { quiet = false } = {}){
    if (studio){ studio.dispose(); studio = null; }
    studio = cuboCreate({
      creation, full: creations.full, first: creations.first, opens: level.open, say,
      onPlay: (saved) => { if (!gone) playMade(saved, onPlay); },
      onExit: () => { if (creation || !home) showHome(); else studio.event({ t: 'back' }); },
      onFull: () => { if (home) home.nope(); },      /* (the landing says it once; Cubo says it aloud) */
      onStart: () => begin(),
      onStep: (step) => {
        const start = step === 'start', land = [pill, bg, scrim, bar.el, sys, home].filter(Boolean);
        clearTimeout(fadeT);
        if (start){
          /* back to the landing: it fades in over the world (0113: 0.2 s, never a cut) */
          land.forEach((el) => { const was = el.classList.contains('hide'); el.classList.remove('hide', 'fading'); if (was) el.classList.add('fadein'); });
          fadeT = setTimeout(() => land.forEach((el) => el.classList.remove('fadein')), FADE_MS + 30);
          markBanner();
        } else if (land.some((el) => !el.classList.contains('hide'))){
          /* into the steps: the landing fades out over the world, then is taken away */
          land.forEach((el) => { el.classList.remove('fadein'); if (!el.classList.contains('hide')) el.classList.add('fading'); });
          fadeT = setTimeout(() => land.forEach((el) => { el.classList.remove('fading'); el.classList.add('hide'); }), FADE_MS);
        }
      }
    });
    if (home) studio.useHome(home);
    stage.appendChild(studio);
    studio.start({ quiet });
  }
  /* "Make a game" (the banner, or OK): Cubo's Create goes on from Start. The camera check comes first if the player is not framed. */
  function begin(){
    if (!studio || studio.step !== 'start' || gone || (home && home.open)) return;       /* (not behind a game's Play / Change / Remove card) */
    const p = pose.players[0], lm = p && p.present && p.lm && !pose.mouse.active ? p.lm : null;
    if (lm && !frameOf(lm).ok && !check){
      check = framingCheck({ onDone: () => { if (check){ try { check.leave && check.leave(); } catch {} check = null; } if (studio) studio.event({ t: 'ok', force: true }); }, players: 1 });
      return;
    }
    studio.event({ t: 'ok', force: true });
  }
  function showSteps(creation){
    if (home) home.closePop();
    if (home) home.classList.add('hide');
    startSteps(creation);
  }

  /* Back (the remote's, Escape, Backspace): a step back in the studio, then the home page */
  function keys(e){
    if (!BACK_KEYS.includes(e.key) || !s.isConnected || sheet || document.querySelector('.dim:not(.lost)')) return;
    e.preventDefault && e.preventDefault(); e.stopImmediatePropagation && e.stopImmediatePropagation();
    document.body.classList.add('remote'); sfx.back?.();
    if (check){ try { check.leave && check.leave(); } catch {} check = null; }        /* (Back out of the camera check: the start screen again) */
    else if (studio && studio.step === 'play') return;                              /* (saving: nothing to go back to) */
    else if (studio && studio.step !== 'start') studio.event({ t: 'back' });
    else if (nav.home) nav.home();
  }
  addEventListener('keydown', keys, true);

  const was = creations.items;
  showHome({ quiet: !!edit });
  /* the family's games as the server has them now (shown again if they changed - not while building) */
  creations.refresh().then((changed) => { if (changed && !gone && home && (!studio || studio.step === 'start')){ home.update(creations.items); if (studio) studio.setFull(creations.full); } }, () => {});
  /* "Change it" from the scores: the studio, on that game */
  /* a new grown-up who picked "Make a game" on joining: straight into it */
  const first = !edit && account.state && account.state.firstGame === 'make';
  if (first){ account.set({ firstGame: false }); if (!creations.full) begin(); }
  if (edit){ const c = creations.byId(edit) || was.find(x => x.id === edit); if (c) showSteps(c); }
  return scene;
}
