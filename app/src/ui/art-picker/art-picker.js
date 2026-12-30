/* (The server's asset review page, /assets, has every slot's versions too, with "see it in a game", feedback and picks kept for Claude: the
   owner's place to choose. This picker stays for trying a pick live on this screen.)
   The Art picker (?artpick; 2026-12-10, the owner: "can we make it easy to 'swap' out art for each asset?"). One row per art slot
   (toolbox/art-slots.js): today's code art, then every version of the picture. Clicking a version makes the games on THIS screen draw it
   (localStorage 'orlis.artpick'); "Copy for Claude" copies the picks as lines, which is how a pick becomes the slot's file for everyone.
   The switch at the top turns the AI art on or off on this screen (the same as ?art=ai). The page sits over the app; Close goes back. */
import { SLOTS, FILES, chosen, setPick } from '../../toolbox/art-slots.js';
import { color, alpha } from '../../games/assets/palette.js';

const CSS = () => `
#artpick{text-align:left;position:fixed;inset:0;z-index:9999;overflow:auto;background:${color('shade.paper')};color:${color('shade.ink')};font:500 16px/1.4 system-ui,sans-serif;padding:20px 24px 60px}
#artpick h1{font-size:26px;margin:0 0 4px}#artpick p{margin:0 0 14px;max-width:760px}
#artpick .bar{display:flex;gap:10px;flex-wrap:wrap;margin:0 0 18px;position:sticky;top:-20px;background:${color('shade.paper')};padding:10px 0;z-index:1}
#artpick button{font:600 15px system-ui,sans-serif;border:0;border-radius:12px;padding:10px 14px;cursor:pointer;min-height:44px;background:${color('shade.line')};color:${color('shade.ink')}}
#artpick button.on{background:${color('fav.green')};color:${color('shade.card')}}
#artpick .slot{background:${color('shade.card')};border-radius:16px;padding:12px 14px;margin:0 0 12px;box-shadow:0 2px 8px ${alpha('shade.shadow', 0.08)}}
#artpick .slot h2{font-size:17px;margin:0 0 8px}
#artpick .row{display:flex;gap:10px;flex-wrap:wrap;justify-content:flex-start;margin:0}
#artpick .tile{width:150px;height:150px;border-radius:12px;border:3px solid transparent;background:${color('sky.low')};display:grid;place-items:center;cursor:pointer;position:relative;padding:6px;box-sizing:border-box}
#artpick .tile img{max-width:100%;max-height:118px;object-fit:contain}
#artpick .tile span{position:absolute;left:6px;bottom:4px;font-size:12px;font-weight:700;color:${color('shade.soft')}}
#artpick .tile.code{background:${color('shade.line')};font-weight:700;text-align:center;font-size:14px}
#artpick .tile.sel{border-color:${color('fav.green')};box-shadow:0 0 0 3px ${alpha('fav.green', 0.25)}}
`;

const label = (name) => (name.includes('~') ? 'try ' + name.split('~')[1] : 'in use');

export function openArtPicker(){
  if (document.getElementById('artpick')) return;
  const st = document.createElement('style'); st.textContent = CSS(); document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'artpick'; document.body.appendChild(el);
  const aiNow = () => { try { return localStorage.getItem('orlis.art') !== 'code'; } catch { return true; } };
  const render = () => {
    const slots = Object.keys(SLOTS);
    el.innerHTML = `<h1>Art picker</h1>
      <p>Every picture the games can use, one row per piece. Click a version to use it in the games on this screen. "Today's code art" keeps the drawn version.
      When you're happy, press Copy for Claude and paste the list in the thread, and Claude makes your picks the real files for everyone.
      The same picks, side by side in a game and with room for feedback, are on the server's asset review page: <b>/assets</b> on the Orlis server, signed in as the owner.</p>
      <div class="bar"><button id="ap-ai" class="${aiNow() ? 'on' : ''}">AI art on this screen: ${aiNow() ? 'on' : 'off'}</button>
      <button id="ap-copy">Copy for Claude</button><button id="ap-close">Close</button></div>
      ${slots.map(slot => `<div class="slot"><h2>${slot}</h2><div class="row">
        <div class="tile code ${chosen(slot) ? '' : 'sel'}" data-slot="${slot}" data-name="code">Today's<br>code art</div>
        ${SLOTS[slot].map(n => `<div class="tile ${chosen(slot) === n ? 'sel' : ''}" data-slot="${slot}" data-name="${n}"><img src="${FILES[n]}" alt="${n}"><span>${label(n)}</span></div>`).join('')}
      </div></div>`).join('')}`;
    el.querySelectorAll('.tile').forEach(t => t.addEventListener('click', () => { setPick(t.dataset.slot, t.dataset.name); render(); }));
    el.querySelector('#ap-ai').addEventListener('click', () => {
      const on = !aiNow();
      try { localStorage.setItem('orlis.art', on ? 'ai' : 'code'); } catch {}
      window.__setArt?.(on ? 'ai' : 'code'); render();
    });
    el.querySelector('#ap-copy').addEventListener('click', async (e) => {
      const lines = Object.keys(SLOTS).map(s => `${s}: ${chosen(s) === null ? "today's code art" : label(chosen(s)) === 'in use' ? 'keep' : chosen(s)}`).join('\n');
      const text = 'Art picks\n' + lines;
      try { await navigator.clipboard.writeText(text); e.target.textContent = 'Copied'; }
      catch { const ta = document.createElement('textarea'); ta.value = text; ta.rows = 8; ta.style.cssText = 'width:100%;max-width:520px;display:block;margin:0 0 12px'; el.querySelector('.bar').after(ta); ta.select(); }
    });
    el.querySelector('#ap-close').addEventListener('click', () => {
      const u = new URL(location.href); u.searchParams.delete('artpick'); location.href = u.toString();
    });
  };
  render();
}
