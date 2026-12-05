/* The screen tour: stills of every screen of the REAL app, as a family sees it, into ../docs/tour/ (numbered JPEGs at 1920x1080, quality 80), an INDEX.md and contact sheets.
   Capture only: it changes no app code.
     node tools/screen-tour.mjs [--only shell,games,results,server] [--dpr 2] [--out dir] [--finalize]   (--dpr 1.25 / 1.5 / 2 is the Windows scaling; use TOUR_RAW and --out to keep it apart from the 1x tour)
   What it drives:
     - the real Orlis Server (../server) started in a temp data folder, with a family made through its API: Mum (the owner, a grown-up), Cubo and Mia (kids);
     - the real app (vite, port 6399) with a stub window.__TAURI__ so the Windows app's account screens exist (sign-in, "Who's playing?"), the fake camera flags, and the scripted bodies of
       tools/playtest standing in for the children (the avatars copy them; the pictures are the game's own, never a camera's);
     - sections: shell (boot, sign-in, Home, All games, profile, Settings, Discover, Create, launch), games (each live game in play, on the page's hand-moved clock),
       results (the results stage), misc (pause, still-there, errors, join card), server (the management page).
   Stills are first written to a work folder (TOUR_RAW, default <tmp>/orlis-tour-raw) under a sort key (for example 0210-home-play-first) with a line in manifest.json;
   --finalize renumbers them 01.. in key order into ../docs/tour/, makes the contact sheets and writes INDEX.md from the manifest and tools/screen-tour-notes.json. */
import { spawn, execFileSync } from 'node:child_process';
import { dirname, resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { fileURLToPath } from 'node:url';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, existsSync, readdirSync, copyFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { launch } from './draw-common.mjs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..'), repo = resolve(app, '..');
const RAW = process.env.TOUR_RAW || join(tmpdir(), 'orlis-tour-raw');
const argv = process.argv.slice(2);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const OUT = resolve(opt('out', resolve(repo, 'docs/tour'))), DPR = +opt('dpr', 1);   /* --dpr 1.25|1.5|2: the pixel ratio of the page (Windows TVs and laptops use 125-200 %) */
const ONLY = (opt('only', 'shell,games,results,misc,server')).split(',');
const VW = 1920, VH = 1080, VPORT = Number(process.env.TOUR_VITE || 6399), SPORT = Number(process.env.TOUR_SERVER || 47871);
const BASE = `http://127.0.0.1:${VPORT}/`, SERVER = `http://127.0.0.1:${SPORT}`;
mkdirSync(RAW, { recursive: true });
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const MAN = join(RAW, 'manifest.json');
const manifest = existsSync(MAN) ? JSON.parse(readFileSync(MAN, 'utf8')) : {};
const saveMan = () => writeFileSync(MAN, JSON.stringify(manifest, null, 1));
const keep = (key, title, desc) => { try { Object.assign(manifest, JSON.parse(readFileSync(MAN, 'utf8'))); } catch (e) { /* none yet */ } manifest[key] = { title, desc }; saveMan(); console.log('still', key, title); };
const rawPath = (key) => join(RAW, key + '.jpg');

/* ------------------------------------------------------------------ finalize ------------------------------------------------------------------ */
function finalize(){
  const keys = Object.keys(manifest).filter(k => existsSync(rawPath(k))).sort();
  mkdirSync(OUT, { recursive: true });
  for (const f of readdirSync(OUT)) if (/^\d\d-.*\.jpg$/.test(f) || /^sheet-\d+\.jpg$/.test(f)) rmSync(join(OUT, f));
  const nn = (i) => String(i + 1).padStart(String(keys.length).length, '0');
  const numOf = {}, rows = [];
  keys.forEach((k, i) => { numOf[k] = nn(i); const name = `${nn(i)}-${manifest[k].title}.jpg`; copyFileSync(rawPath(k), join(OUT, name)); rows.push({ k, name, n: nn(i), desc: manifest[k].desc }); });
  /* contact sheets: 3x3, the still's number printed on each (ffmpeg tile + drawtext, or a plain tile when drawtext is missing) */
  const per = 36, cols = 6, TW = 320, TH = 180; let sheets = 0;
  for (let s = 0; s * per < rows.length; s++){
    const part = rows.slice(s * per, s * per + per);
    const inputs = [], filt = [];
    part.forEach((r, i) => { inputs.push('-i', join(OUT, r.name)); filt.push(`[${i}:v]scale=${TW}:${TH},drawbox=x=0:y=0:w=44:h=24:color=black@0.75:t=fill,drawtext=text='${r.n}':x=5:y=1:fontsize=20:fontcolor=white[v${i}]`); });
    for (let i = part.length; i < per; i++){ inputs.push('-f', 'lavfi', '-i', `color=c=0x202020:s=${TW}x${TH}:d=1`); filt.push(`[${i}:v]null[v${i}]`); }
    const chain = filt.join(';') + ';' + Array.from({ length: per }, (_, i) => `[v${i}]`).join('') + `xstack=inputs=${per}:layout=${Array.from({ length: per }, (_, i) => (i % cols) * TW + '_' + Math.floor(i / cols) * TH).join('|')}[o]`;
    try {
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', chain, '-map', '[o]', '-frames:v', '1', '-q:v', '4', join(OUT, `sheet-${s + 1}.jpg`)]);
      sheets++;
    } catch (e){ console.log('sheet failed', s + 1, String(e.message).slice(0, 300)); }
  }
  /* INDEX.md */
  const notes = JSON.parse(readFileSync(join(here, 'screen-tour-notes.json'), 'utf8'));
  const sub = (t) => t.replace(/\{([0-9a-z-]+)\}/g, (m, k) => { const full = keys.find(x => x === k || x.startsWith(k + '-')); return full ? '#' + numOf[full] : m; });
  const lines = ['# Orlis screen tour', '', `The real app at 1920x1080, as a family sees it, captured ${notes.date} by \`app/tools/screen-tour.mjs\` (capture only: nothing was changed).`,
    `${rows.length} stills in ${sheets} contact sheets (\`sheet-1.jpg\` and on, 3x3, the still's number printed on each).`, '',
    '**How it was made.** The real Orlis Server in a temp folder with a family made through its API (Mum the owner, Cubo and Mia, kids); the real app on vite with a stub for the Windows shell (so sign-in and "Who\'s playing?" exist), Chromium with the fake camera flags, and the scripted bodies of `tools/playtest` as the children (the avatars copy them; the pictures are the game\'s own, never a camera\'s). Live rounds run on a hand-moved clock, so the frame rate in them means nothing.', '', '## The stills', ''];
  let group = '';
  for (const r of rows){ const g = notes.groups.find(g => r.k >= g.from && r.k < g.to); const t = g ? g.title : ''; if (t !== group){ group = t; lines.push('', `### ${t}`, ''); } lines.push(`- **${r.n}** \`${r.name}\` - ${sub(r.desc)}`); }
  lines.push('', '## Not reached', '');
  for (const n of notes.notReached) lines.push(`- ${sub(n)}`);
  lines.push('', '## Noticed', '', 'Not fixed: listed for review (the number is the still).', '');
  for (const n of notes.noticed) lines.push(`- ${sub(n)}`);
  writeFileSync(join(OUT, 'INDEX.md'), lines.join('\n') + '\n');
  console.log('finalized', rows.length, 'stills,', sheets, 'sheets');
}
if (argv.includes('--finalize')){ finalize(); process.exit(0); }

/* ------------------------------------------------------------------ the world: server, vite, family ------------------------------------------------------------------ */
const dataDir = mkdtempSync(join(tmpdir(), 'orlis-tour-server-'));
const vite = spawn('npx', ['vite', '--port', String(VPORT), '--strictPort', '--host', '127.0.0.1'], { cwd: app, stdio: 'ignore', detached: true });
let server = null;
const stopAll = () => { try { process.kill(-vite.pid); } catch (e) { /* gone */ } };
process.on('exit', stopAll);
const api = async (method, path, body, token, headers = {}) => {
  const r = await fetch(SERVER + path, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch (e) { /* text */ }
  if (!r.ok) throw new Error(`${method} ${path} ${r.status} ${t.slice(0, 200)}`);
  return j;
};
/* like the server's own tests' `call`: { status, ...json }; a Buffer body is a game file (stamped as Create stamps it) */
const call = async (method, path, body, token, extra = {}) => {
  const file = Buffer.isBuffer(body);
  const r = await fetch(SERVER + path, { method, headers: { 'Content-Type': file ? 'application/octet-stream' : 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...extra }, body: file ? body : body ? JSON.stringify(body) : undefined });
  const type = r.headers.get('content-type') || '';
  return type.includes('json') ? { status: r.status, ...(await r.json()) } : { status: r.status, bytes: Buffer.from(await r.arrayBuffer()) };
};

/* stand-in Store games: the packaged Pop Party's sandbox bundle under other names and colours (the real Store holds the owner's approved games; this temp server has none),
   three already in the Store and two waiting in the owner's queue (from a second family) */
const { readOrlis, writeOrlis } = await import(pathToFileURL(join(repo, 'server/src/orlis-file.js')).href);
const { stamped } = await import(pathToFileURL(join(repo, 'server/test/helpers/stamp.mjs')).href);
const CK = await import(pathToFileURL(join(app, 'src/ui/creator-kit.js')).href), EX = await import(pathToFileURL(join(app, 'src/games/play/examples.js')).href);
const SHAPES = {
  star: '<path d="M50 12l11 24 26 3-19 18 5 26-23-13-23 13 5-26-19-18 26-3z" fill="#fff"/>',
  cloud: '<path d="M30 68a16 16 0 0 1-2-32 22 22 0 0 1 42 4 14 14 0 0 1 0 28z" fill="#fff"/>',
  bubble: '<circle cx="50" cy="50" r="30" fill="none" stroke="#fff" stroke-width="9"/><circle cx="40" cy="40" r="7" fill="#fff"/>',
  bolt: '<path d="M56 10L28 54h20l-6 36 30-46H52z" fill="#fff"/>'
};
const variant = (id, name, blurb, about, cols, glyph, tags, moods, example = 'pop', version = '1.0') => {
  const manifest = { id, name, version, blurb, about, players: [1, 4], uses: 'hands', ages: 4, tags, moods, by: 'Orlis Play', howto: [{ move: 'reach', title: 'Reach', line: blurb }], icon: { cols, glyph: SHAPES[glyph] } };
  const { code, manifest: full } = CK.build({ game: 'Orlis.play(' + JSON.stringify(EX.EXAMPLES[example]) + ');', manifest });
  return writeOrlis({ 'manifest.json': JSON.stringify(full), 'game.js': code });
};
const STORE_GAMES = [
  ['balloon-bash', 'Balloon Bash', 'Whack the balloons as they bounce', 'Balloons bounce around the screen. Whack them with both hands before they pop on their own.', ['#ff7eb3', '#ffa25a'], 'bubble', ['Party', 'Together'], ['move', 'team'], 'pop'],
  ['star-hop', 'Star Hop', 'Jump to catch the falling stars', 'Stars fall from the sky. Jump up and grab as many as you can.', ['#6366f1', '#c084fc'], 'star', ['Jumping'], ['move', 'versus'], 'catch'],
  ['cloud-nap', 'Cloud Nap', 'A slow, sleepy game of floating clouds', 'Float the little clouds across the sky with slow arms. A calm one for the end of the day.', ['#38bdf8', '#a5f3fc'], 'cloud', ['Calm'], ['calm'], 'keepUp']
];
const QUEUE_GAMES = [
  ['bolt-bounce', 'Bolt Bounce', 'Zap the bolts before they bounce away', 'A fast game of zapping bouncing bolts.', ['#f59e0b', '#fde047'], 'bolt', ['Fast'], ['move'], 'catch'],
  ['bubble-pals', 'Bubble Pals', 'Pop bubbles with a friend', 'Two players pop bubbles together.', ['#14b8a6', '#5eead4'], 'bubble', ['Together'], ['team', 'calm'], 'pop']
];
server = await (await import(pathToFileURL(join(repo, 'server/src/app.js')).href)).start({ dataDir, port: SPORT, discoveryPort: false, host: '127.0.0.1', name: 'Orlis', internetPort: false,
  starters: STORE_GAMES.map(g => ({ name: g[0] + '.orlis', data: variant(...g) })) });
const stopServer = async () => { try { await server.close(); } catch (e) { /* closed */ } };
process.on('exit', () => { try { rmSync(dataDir, { recursive: true, force: true }); } catch (e) { /* busy */ } });
for (let i = 0; ; i++){ try { if ((await fetch(BASE)).ok && (await fetch(SERVER + '/api/hello')).ok) break; } catch (e) { /* not up */ } if (i > 120) throw new Error('vite or the server did not start'); await sleep(500); }
const signup = await api('POST', '/api/signup', { adult: true, email: 'mum@example.com', password: 'correct-horse-9', name: 'Mum', family: 'The Patels' });
const TOKEN = signup.token;
for (const n of ['Cubo', 'Mia']) await api('POST', '/api/profiles', { name: n, avatar: 'cube' }, TOKEN);
/* a second family, whose two games wait in the owner's queue */
const inv = await api('POST', '/api/invites', { household: 'new', role: 'creator' }, TOKEN);
const max = await api('POST', '/api/signup', { adult: true, email: 'max@example.com', password: 'correct-horse-9', name: 'Max', family: 'The Chens', invite: inv.code });
for (const g of QUEUE_GAMES){
  const bytes = await stamped(call, max.token, variant(...g));
  const r = await call('POST', '/api/submissions', bytes, max.token);
  if (r.status !== 201) console.log('queue game failed', g[0], r.status, r.message);
}
const me = await api('GET', '/api/me', null, TOKEN);
const hello = await api('GET', '/api/hello');
const fam = (current) => ({ server: { url: SERVER, id: hello.id, name: hello.name }, token: TOKEN, account: me.account, household: me.household, profiles: me.profiles, current });
const profile = (name) => me.profiles.find(p => p.name === name);
console.log('family', me.profiles.map(p => p.name + (p.canMake === false ? '(no make)' : '')).join(', '), '| store', (await api('GET', '/api/store', null, TOKEN)).games.map(g => g.id).join(','));

const b = await launch();
const errs = [];
const TAURI = () => { window.__TAURI__ = { core: { invoke: async (c) => { if (c === 'find_servers') return window.__servers || []; throw new Error('no ' + c); } } }; };

/* a page of the real app in the Windows shell's clothes. opts: current (profile name signed in as, or null for "Who's playing?"), signedIn, played (id -> time), gate (hold the boot signature) */
async function shellPage({ current = null, signedIn = true, played = null, gate = null, extra = null, fresh = false } = {}){
  const ctx = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: DPR });
  await ctx.addInitScript(({ fam, signedIn, played, gate, servers }) => {
    try {
      if (signedIn) localStorage.setItem('orlis.account', JSON.stringify(fam));
      localStorage.setItem('orlis.beta', '1'); localStorage.setItem('orlis.lastGame', 'pop-party');
      if (played) localStorage.setItem('orlis.played', JSON.stringify(played));
    } catch (e) { /* no storage */ }
    window.__servers = servers;
    if (gate != null) globalThis.__sigGate = gate;
  }, { fam: fam(current ? profile(current).id : null), signedIn, played, gate, servers: [{ url: SERVER, name: hello.name, id: hello.id }] });
  await ctx.addInitScript(TAURI);
  if (extra) await ctx.addInitScript(extra);
  const p = await ctx.newPage();
  p.on('pageerror', e => { errs.push(String(e)); console.log('pageerror', String(e).slice(0, 300)); });
  return { ctx, p };
}
const PLAYED = { 'pop-party': 1000, 'rocket-race': 900, 'keep-it-up': 800, 'leaf-pile': 700, 'sky-painter': 600, 'ptero-flight': 500 };
const shotTo = async (p, key, title, desc, clip) => { await p.screenshot({ path: rawPath(key), type: 'jpeg', quality: 80, ...(clip ? { clip } : {}) }); keep(key, title, desc); };
const mode = (p) => p.evaluate(() => window.__mode && window.__mode());
const homeReady = async (p) => { await p.waitForFunction(() => document.querySelector('.screen.home .htile'), null, { timeout: 90000 }); await p.evaluate(() => document.fonts.ready);
  await p.waitForFunction(() => [...document.querySelectorAll('.screen.home .htile.game')].slice(0, 6).every(t => t.classList.contains('covered')), null, { timeout: 90000 }).catch(() => {}); await p.waitForTimeout(1500); };
const focus = async (p, row, col, wait = 1400) => {
  for (let i = 0; i < 4; i++){          /* (a Home that is being made again, or a busy machine: wait for the scene that has focusAt) */
    if (await p.evaluate(([r, c]) => { const s = window.__scene && window.__scene(); if (!s || !s.focusAt) return false; s.focusAt({ row: r, col: c }, { remote: true }); return true; }, [row, col])) break;
    await p.waitForTimeout(1500);
  }
  await p.waitForTimeout(wait); };
const rowsOf = (p) => p.evaluate(() => window.__scene().rows.map(r => ({ title: r.title, items: r.items.map(i => i.g ? i.g.id : i.kind) })));


/* The measuring check (owner, 2026-12-04): a lit first tile's pop-out never covers its row's small title. For every live game, put it first in every titled row it is in (a game played last leads the
   mood rows it belongs to), light that first tile and measure, in the real page, the title's box against every piece of the pop-out (each piece's canvas box, a margin of 2 px). Any overlap fails the tour. */
const POPPERS = ['pop-party', 'rocket-race', 'keep-it-up', 'leaf-pile', 'sky-painter', 'ptero-flight'];
async function titlesClear(p){
  const bad = []; let n = 0;
  const was = await p.evaluate(() => [localStorage.getItem('orlis.played'), localStorage.getItem('orlis.lastGame')]);
  for (const id of POPPERS){
    await p.evaluate((id) => { const m = JSON.parse(localStorage.getItem('orlis.played') || '{}'); m[id] = Date.now() + 1e7; localStorage.setItem('orlis.played', JSON.stringify(m)); localStorage.setItem('orlis.lastGame', id); window.__home(); }, id);
    await homeReady(p);
    const rows = await rowsOf(p);
    for (let k = 0; k < rows.length; k++){
      if (rows[k].title === 'Play' || rows[k].items[0] !== id) continue;
      await focus(p, k, 0, 1100);
      const r = await p.evaluate((k) => {
        const lab = [...document.querySelectorAll('.screen.home .hsec')][k].querySelector('.hlab'), t = lab.getBoundingClientRect(), hits = [];
        for (const pc of document.querySelectorAll('.screen.home .htile.on .popl .pp')){
          const b = pc.getBoundingClientRect();
          if (b.width && b.left < t.right + 2 && b.right > t.left - 2 && b.top < t.bottom + 2 && b.bottom > t.top - 2) hits.push([Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)]);
        }
        return { title: lab.textContent, box: [Math.round(t.left), Math.round(t.top), Math.round(t.right), Math.round(t.bottom)], pieces: document.querySelectorAll('.screen.home .htile.on .popl .pp').length, hits };
      }, k);
      n++;
      if (r.hits.length || !r.pieces) bad.push(`${id} first in "${r.title}": title ${r.box}, ${r.pieces} pieces, overlapping ${JSON.stringify(r.hits)}`);
      else console.log('title clear:', id, 'in', r.title, 'at', r.box.join(','));
    }
  }
  await p.evaluate(([pl, last]) => { if (pl != null) localStorage.setItem('orlis.played', pl); if (last != null) localStorage.setItem('orlis.lastGame', last); }, was);
  console.log('titles clear check:', n, 'cases');
  if (!n) throw new Error('titles clear check: no case was measured');
  if (bad.length) throw new Error('a pop-out covers a row title:\n' + bad.join('\n'));
}

/* a signed-in page, at Home, as one of the family */
/* (the weekly challenges are gone, 0106: a Space on Home now STARTS the lit game, so it is pressed only if a challenges screen is really up) */
const dismissWeek = async (p) => { if (await p.evaluate(() => !!document.querySelector('.chscreen, .chpill'))) await p.keyboard.press('Space'); };
async function atHome(current, opts = {}){
  const { query = '?debug', ...rest } = opts;
  const { ctx, p } = await shellPage({ current, played: PLAYED, ...rest });
  await p.goto(BASE + query);
  await p.waitForFunction(() => window.__mode && ['who', 'menu'].includes(window.__mode()), null, { timeout: 60000 });
  if (await mode(p) === 'who'){ await p.waitForTimeout(1500); await p.evaluate(() => window.__go.toMenu()); }
  await homeReady(p);
  return { ctx, p };
}
const studio = (p, fn, arg) => p.evaluate(([fn, arg]) => { const el = [...document.querySelectorAll('.cstage > *')].find(e => typeof e.event === 'function'); return (new Function('el', 'arg', fn))(el, arg); }, [fn, arg]);

const want = (n) => !process.env.TOUR_STEP || process.env.TOUR_STEP.split(',').includes(n);
const scrollSet = (p, frac) => p.evaluate((frac) => { const els = [...document.querySelectorAll('.setcard, .setscreen')]; for (const e of els){ if (e.scrollHeight > e.clientHeight + 4){ e.scrollTop = (e.scrollHeight - e.clientHeight) * frac; return [e.className, e.scrollHeight, e.clientHeight]; } } return null; }, frac);
const tasks = { shell: null, games: null, results: null, misc: null, server: null };
/* ================================================================== SHELL ================================================================== */
/* a made game in the family (when the Create step did not just make one) */
const ensureMade = async () => { if ((await api('GET', '/api/creations', null, TOKEN)).creations.length) return; const R = await import('../src/create/recipe.js'); const picks = R.clean({ things: [{ id: 'apple', job: 'collect' }], where: 'beach', speed: 4, many: 3, name: 'The Great Zany Apple Bonanza' }); await api('POST', '/api/creations', { name: picks.name, picks, desc: R.build(picks), makerId: profile('Mia').id }, TOKEN).catch((e) => console.log('seed failed', e.message)); };
tasks.shell = async () => {
  if (!want('create')) await ensureMade();
  /* ---- 1. power-on signature, sign-in, Who's playing, the hand-over ---- */
  if (want('boot')) { const { ctx, p } = await shellPage({ current: null, gate: -0.75 });
    await p.goto(BASE + '?debug');
    const sig = () => window.__scene && window.__scene() && window.__scene().sig;
    const hold = async (T) => { await p.evaluate((T) => { globalThis.__sigGate = T; }, T);
      await p.waitForFunction(([T, get]) => { const s = (new Function('return ' + get))()(); return s && s.T >= T - 0.001; }, [T, String(sig)], { timeout: 60000, polling: 100 }); await p.waitForTimeout(250); };
    await hold(-0.75); await shotTo(p, '0101-signature-hops', 'power-on-hops', 'Power-on signature, mid-hops: the two cubes hopping in on the paper ground.');
    await hold(0.1); await shotTo(p, '0102-signature-landed', 'power-on-landed', 'Power-on signature, the instant the cubes land (the strike, ring and sparks).');
    await hold(1.0); await shotTo(p, '0103-signature-logo', 'power-on-logo', 'Power-on signature settled: the logo and "Orlis Play" lettering.');
    await p.evaluate(() => { delete globalThis.__sigGate; });
    await p.waitForFunction(() => window.__mode && window.__mode() === 'who', null, { timeout: 30000 });
    await p.evaluate(() => { for (const e of document.querySelectorAll('.launchveil, .lscene')) for (const a of e.getAnimations()) { a.pause(); a.currentTime = 330; } });
    await p.waitForTimeout(300); await shotTo(p, '0104-signature-handover', 'signature-handover-to-whos-playing', 'The signature fading away as "Who\'s playing?" arrives under it (the cube stays, gliding to the corner).');
    await p.evaluate(() => { for (const e of document.querySelectorAll('.launchveil, .lscene')) for (const a of e.getAnimations()) a.finish(); });
    await p.waitForTimeout(2500); await shotTo(p, '0106-whos-playing', 'whos-playing', 'Who\'s playing? - the family\'s name, Mum (a grown-up), Cubo and Mia (kids), and Add. Sign out below.');
    await ctx.close(); }
  /* ---- sign-in (a device that has never signed in) ---- */
  if (want('signin')) { const { ctx, p } = await shellPage({ signedIn: false });
    await p.goto(BASE + '?debug');
    await p.waitForFunction(() => document.querySelector('.acctform'), null, { timeout: 40000 }); await p.waitForTimeout(1800);
    await shotTo(p, '0105-sign-in-email', 'sign-in-email', 'Sign in to the family\'s server (found on the Wi-Fi by itself): the email box. First thing on a PC that has never signed in.');
    /* an email with no account yet: the join form */
    await p.fill('.acctform input', 'newbie@example.com'); await p.click('.acctform button.go'); await p.waitForTimeout(2000);
    await shotTo(p, '0105b-sign-in-join', 'sign-in-new-account', 'The same box with an email that has no account: the join form (a grown-up\'s account, 18+, invite or ask to join).');
    await ctx.close(); }
  if (want('signin2')) { const { ctx, p } = await shellPage({ signedIn: false });
    await p.goto(BASE + '?debug');
    await p.waitForFunction(() => document.querySelector('.acctform'), null, { timeout: 40000 }); await p.waitForTimeout(1200);
    await p.fill('.acctform input', 'mum@example.com'); await p.click('.acctform button.go'); await p.waitForTimeout(1800);
    await shotTo(p, '0105a-sign-in-password', 'sign-in-password', 'Sign in, step two: the password (with the eye to see it) for a known email.');
    await p.fill('.acctform input[type=password]', 'correct-horse-9'); await p.click('.acctform button.go');
    await p.waitForFunction(() => document.querySelector('.whoscreen, .acctcard.whoscreen'), null, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(1500);
    console.log('after sign-in mode', await mode(p));
    await ctx.close(); }

  /* ---- 6. Create (the picture maker), as a child: each step, the game made, then Made by us ---- */
  if (want('create')) { const { ctx, p } = await atHome('Mia');
    await p.evaluate(() => window.__go.toCreate()); await p.waitForTimeout(3500);
    await shotTo(p, '0601-create-start', 'create-start', 'Create, as a child (Mia): Cubo waves you in ("Raise both arms to start") over the family\'s three empty slots.');
    const step = () => studio(p, 'return el.step');
    const ev = async (e, wait = 2200) => { await studio(p, 'el.event(arg)', e); await p.waitForTimeout(wait); };
    await ev({ t: 'ok', force: true }, 3000);
    await shotTo(p, '0602-create-where', 'create-where', 'Create step 1, Where: the carousel of worlds, Cubo guiding ("Where shall we play?").');
    await ev({ t: 'world', ix: 2 }, 1500);
    await shotTo(p, '0603-create-where-2', 'create-where-another-world', 'Create, Where, a different world slid in.');
    await ev({ t: 'arms' }, 3000);
    await shotTo(p, '0604-create-game', 'create-game-kind', 'Create step 2, the game: four kinds (Collect, Dodge, Keep up, Stack).');
    await ev({ t: 'job', id: 'collect' }, 3000);
    await shotTo(p, '0605-create-what', 'create-what-groups', 'Create step 3, What: the picture groups to collect.');
    await ev({ t: 'group', id: 'food' }, 2000);
    await shotTo(p, '0606-create-what-parade', 'create-what-parade', 'Create, What, a group opened: the parade of things to hold a hand on.');
    await ev({ t: 'grab', id: 'apple', explicit: true }, 1800);
    await shotTo(p, '0607-create-what-tray', 'create-what-picked', 'Create, What, a thing picked into the tray.');
    await ev({ t: 'arms' }, 3000);
    console.log('step after what', await step());
    await shotTo(p, '0608-create-rules-speed', 'create-rules-speed', 'Create step 4, Rules: how fast? (raise your hand; the meter).');
    await ev({ t: 'meter', i: 4 }, 1200);
    await ev({ t: 'set' }, 2500);
    await shotTo(p, '0609-create-rules-many', 'create-rules-many', 'Create, Rules: how many?');
    await ev({ t: 'arms' }, 3000);
    await shotTo(p, '0610-create-name', 'create-name', 'Create step 5, Name: the goofy-name wheel (jump to spin, arms up to keep).');
    await ev({ t: 'spin', by: 1 }, 1500);
    await shotTo(p, '0611-create-name-spun', 'create-name-spun', 'Create, Name, the wheel turned to another name.');
    await ev({ t: 'arms' }, 1200);
    await shotTo(p, '0612-create-saving', 'create-saved-playing', 'Create step 6: kept ("Here we go!") - the game is saved into a slot and starts like any game.');
    console.log('mode after keep', await mode(p));
    await p.waitForTimeout(6000);
    await shotTo(p, '0613-create-how-to-play', 'create-made-game-how-to-play', 'The game just made starts like any game: Cubo\'s How to play (the cover softened behind, the child small along the bottom).');
    console.log('mode', await mode(p));
    await p.waitForFunction(() => { const r = window.__round && window.__round(); return r && r.t >= 7; }, null, { timeout: 60000, polling: 200 });
    await shotTo(p, '0614-create-made-playing', 'create-made-game-playing', 'The made game in play (a child on the camera\'s mouse stand-in): HUD with clock and the one child\'s pill.');
    await p.evaluate(() => window.__finish());
    await p.waitForFunction(() => window.__mode() === 'results', null, { timeout: 60000 });
    await p.waitForFunction(() => { const s = window.__scene(); return s && s.run && s.run.times && s.run.t >= s.run.times.buttonsDone + 0.3; }, null, { timeout: 60000, polling: 200 });
    await shotTo(p, '0615-create-made-results', 'create-made-game-results', 'The made game\'s results stage (a child alone: "Great job!") with the buttons - a made game also offers Change it.');
    await ctx.close(); }
  /* ---- 1b/2. the hand-over from Who's playing to Home, then Home with each row focused ---- */
  if (want('home')) { const { ctx, p } = await shellPage({ current: null, played: PLAYED });
    await p.goto(BASE + '?debug');
    await p.waitForFunction(() => window.__mode && window.__mode() === 'who', null, { timeout: 60000 });
    await p.waitForSelector('button.who:not(.add)', { timeout: 20000 }); await p.waitForTimeout(2500);
    await p.click('button.who >> text=Mia');
    await p.waitForTimeout(250); await shotTo(p, '0107-handover-to-home', 'handover-to-home', 'Picking Mia on "Who\'s playing?": a quarter of a second later, Home arriving (the weekly challenges are gone, 0106).');
    await p.waitForTimeout(800);
    await homeReady(p);
    /* (the family's made games come from the server a moment after Home is up, and Home is made again) */
    await p.waitForTimeout(2500);
    const shownFirst = await p.evaluate(() => { const r = window.__scene().rows.find(x => x.title === 'Made by us'); return !!(r && r.items[0] && r.items[0].g); });
    console.log('made game on Home at first arrival:', shownFirst);
    if (!shownFirst){ await p.evaluate(() => window.__home()); await homeReady(p); }
    console.log('rows', JSON.stringify(await rowsOf(p)));
    if (process.env.TOUR_DEBUG) console.log('DEBUG', JSON.stringify(await p.evaluate(async () => { const { creations } = await import('/src/create/creations.js'); const r = await creations.call('GET', '/api/creations'); return { r: JSON.stringify(r).slice(0, 300), items: creations.items.length, sid: JSON.parse(localStorage.getItem('orlis.account')).server.id }; })));
    await shotTo(p, '0201-home-rest', 'home-settled', 'Home, settled (as Mia, a child): the focused game\'s painted art fills the screen, the small name and players icon top left, Cubo\'s face top right.');
    await focus(p, 0, 0); await shotTo(p, '0202-home-play-first', 'home-play-first-tile', 'Home, Play row, the first tile lit (Pop Party): ring, the title lettering in the art, a pop-out stepping out over the tile.');
    await focus(p, 0, 3); await shotTo(p, '0203-home-play-middle', 'home-play-middle-tile', 'Home, Play row, a middle tile lit (Leaf Pile) with its pop-out.');
    await focus(p, 0, 6); await shotTo(p, '0204-home-all-games-tile', 'home-all-games-tile', 'Home, the All games tile (end of the Play row) focused.');
    await focus(p, 1, 0); await shotTo(p, '0205-home-new-for-you', 'home-new-for-you', 'Home, "New for you" row focused (a game not played first, then Discover).');
    await focus(p, 1, 2); await shotTo(p, '0206-home-new-discover', 'home-new-for-you-discover', 'Home, "New for you", the Discover tile focused.');
    const NAMES = ['get-moving', 'play-as-a-team', 'head-to-head', 'wind-down'];
    for (let i = 0; i < 4; i++){ await focus(p, 2 + i, 0); await shotTo(p, `0${207 + i}-home-${NAMES[i]}`, `home-mood-${NAMES[i]}`, `Home, the "${['Get moving', 'Play as a team', 'Head to head', 'Wind down'][i]}" mood row focused.`); }
    await focus(p, 6, 0); await shotTo(p, '0211-home-made-by-us-game', 'home-made-by-us-game', 'Home, "Made by us": the game Mia just made, lit.');
    await focus(p, 6, 1); await shotTo(p, '0212-home-made-by-us-slot', 'home-made-by-us-open-slot', 'Home, "Made by us": an open "Make a game" slot lit.');
    await titlesClear(p);
    await ctx.close(); }
  /* ---- 4. Profile sheet, Settings (top, bottom), Games on this TV, the kid editor with "Can make games", the weekly challenges ---- */
  const APPSTUB = () => {
    /* the Windows shell's own handles, stood in for (so the rows that exist only in the real Windows app show): the update row and the display switch */
    window.orlisApp = { version: '0.9.4', label: () => '0.9.4 (beta)', nameOf: (v) => v, checkUpdate: async () => ({ available: false }), installUpdate: async () => {} };
    window.orlisDisplay = { mode: 'bigpicture', set: async (m) => { window.orlisDisplay.mode = m; } };
  };
  if (want('settings')) { const { ctx, p } = await atHome('Mum', { extra: APPSTUB });
    await p.waitForTimeout(500);
    await p.click('.screen.home .hme'); await p.waitForTimeout(900);
    await shotTo(p, '0401-profile-sheet', 'profile-sheet-grown-up', 'Cubo\'s face on Home opened: the profile sheet for a grown-up (Mum, the owner): Profile, Settings, Games on this TV, Sign out, Exit, the version and email in small print.');
    await p.click('.sheetitem >> text=Settings'); await p.waitForTimeout(1200);
    await shotTo(p, '0402-settings-top', 'settings-top', 'Settings (owner), top: Sound, Screen (Display, Calmer motion) and App.');
    console.log('settings scroll', await scrollSet(p, 0.5)); await p.waitForTimeout(500);
    await shotTo(p, '0403-settings-middle', 'settings-middle', 'Settings (owner), scrolled to the middle.');
    await scrollSet(p, 1); await p.waitForTimeout(500);
    await shotTo(p, '0404-settings-bottom', 'settings-bottom', 'Settings (owner), bottom: Phones, Testing rows (owner only).');
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    await p.evaluate(() => { const b = document.querySelector('.setscreen .close'); if (b) b.click(); }); await p.waitForTimeout(600);
    await p.click('.screen.home .hme'); await p.waitForTimeout(600);
    const gt = await p.$('.sheetitem >> text=Games on this TV');
    if (gt){ await gt.click(); await p.waitForTimeout(1200); await shotTo(p, '0405-games-on-this-tv', 'games-on-this-tv', 'Games on this TV (a grown-up\'s list of downloaded games, with Remove).'); }
    await ctx.close(); }
  if (want('settings')) { const { ctx, p } = await atHome('Mia', { extra: APPSTUB });
    await p.click('.screen.home .hme'); await p.waitForTimeout(900);
    await shotTo(p, '0406-profile-sheet-kid', 'profile-sheet-child', 'The profile sheet for a child (Mia): the same card without the grown-up\'s items.');
    await p.click('.sheetitem >> text=Settings'); await p.waitForTimeout(1200);
    await shotTo(p, '0407-settings-kid', 'settings-child-top', 'Settings as a child: the top.');
    await scrollSet(p, 1); await p.waitForTimeout(500);
    await shotTo(p, '0407b-settings-kid-bottom', 'settings-child-bottom', 'Settings as a child: the bottom.');
    await ctx.close(); }
  if (want('settings')) { const { ctx, p } = await shellPage({ current: null, extra: APPSTUB });
    await p.goto(BASE + '?debug');
    await p.waitForFunction(() => window.__mode && window.__mode() === 'who', null, { timeout: 60000 }); await p.waitForTimeout(2500);
    await p.click('button.whoedit[aria-label="Change Mia"]'); await p.waitForTimeout(2200);
    await shotTo(p, '0408-kid-editor', 'kid-profile-editor', 'A grown-up changing a child\'s profile (Mia) from "Who\'s playing?": name, Change avatar, "Can make games" On/Off, Save and Remove.');
    await p.click('.canmake button >> text=Off'); await p.waitForTimeout(600);
    await shotTo(p, '0409-kid-editor-off', 'kid-profile-editor-make-off', 'The same editor with "Can make games" switched Off (not saved).');
    await p.keyboard.press('Escape'); await p.waitForTimeout(700);
    await p.click('button.whoedit[aria-label="Change Mum"]'); await p.waitForTimeout(1200);
    await shotTo(p, '0410-grown-up-editor', 'grown-up-profile-editor', 'The grown-up\'s own profile editor (no "Can make games": a grown-up always can).');
    await p.keyboard.press('Escape'); await p.waitForTimeout(700);
    await p.click('button.who.add'); await p.waitForTimeout(1500);
    await shotTo(p, '0411-add-profile', 'add-profile', 'Add a profile: the new child\'s name and avatar maker.');
    await ctx.close(); }
  /* the weekly challenges: the pill and its screen */
  if (want('challenges') && process.env.TOUR_STEP) {   /* (the weekly challenges are gone, 0106: only when asked for by name) */ const { ctx, p } = await atHome('Mia');
    await p.waitForTimeout(3000); await dismissWeek(p); await p.waitForTimeout(2500);
    await shotTo(p, '0412-challenge-pill', 'challenges-pill-on-home', 'Home\'s top right: the challenge pill ("0 of 3 this week") beside Cubo\'s face.', { x: 1400, y: 0, width: 520, height: 140 });
    await p.click('.chpill'); await p.waitForTimeout(3800);
    await shotTo(p, '0413-challenges-screen', 'challenges-screen', 'The pill opened: "This week\'s challenges" (three games-played cards, the week\'s days, "Press any key to close").');
    await ctx.close(); }
  /* ---- 3. All games ---- */
  if (want('all')) { const { ctx, p } = await atHome('Mia');
    await p.waitForTimeout(3000); await dismissWeek(p); await p.waitForTimeout(1500);
    await p.evaluate(() => window.__go.toAll()); await p.waitForTimeout(3500);
    await shotTo(p, '0301-all-games-top', 'all-games-top', 'All games, top: the mood buttons across the top (Get moving, Play as a team, ...), the first section of square tiles, Back and Cubo\'s face.');
    const secs = await p.evaluate(() => [...document.querySelectorAll('.agsec h2')].map(h => h.textContent));
    console.log('all-games sections', JSON.stringify(secs));
    const focusSec = async (sec, idx = 0, wait = 1600) => { await p.evaluate(([s, i]) => window.__scene().focusAt({ sec: s, idx: i }, { remote: true }), [sec, idx]); await p.waitForTimeout(wait); };
    await focusSec(1, 0); await shotTo(p, '0302-all-games-second', 'all-games-scrolled-1', 'All games, scrolled to the second mood section (a tile lit, the caption at the bottom naming it).');
    await focusSec(secs.length - 2, 0, 2000); await shotTo(p, '0303-all-games-scrolled', 'all-games-scrolled-2', 'All games, scrolled further down.');
    await focusSec(secs.length - 1, 0, 2000); await shotTo(p, '0304-all-games-made-by-us', 'all-games-made-by-us', 'All games, the "Made by us" section at the bottom (the family\'s made games).');
    await ctx.close(); }

  /* ---- 5. Discover / Store: top, a game page, the Get flow ---- */
  if (want('discover')) { const { ctx, p } = await atHome('Mia');
    await p.waitForTimeout(3000); await dismissWeek(p); await p.waitForTimeout(1500);
    await p.evaluate(() => window.__go.toStore()); await p.waitForTimeout(4000);
    const drows = await rowsOf(p); console.log('discover rows', JSON.stringify(drows));
    const GR = Math.max(0, drows.findIndex(r => r.title !== 'Waiting for your OK'));      /* (a child has no Waiting for your OK row, 0105: the first row is games to get) */
    await shotTo(p, '0501-discover-top', 'discover-top', 'Discover (the app store) in Home\'s look: the first row of games not on this PC yet.');
    await focus(p, GR, 0, 1800); await shotTo(p, '0502-discover-game-focused', 'discover-store-game-focused', 'Discover, a Store game focused (Balloon Bash): its Get badge and name.');
    await p.evaluate((r) => { const s = window.__scene(); const it = s.items.find(x => x.row === r && x.col === 0); it.el.dispatchEvent(new CustomEvent('pick')); }, GR);
    await p.waitForTimeout(120); await shotTo(p, '0503-discover-get-zoom', 'discover-get-tile-zoom', 'The Get flow: a Store game\'s tile picked (Balloon Bash) - it downloads to this PC and the tile zooms to fill the screen.');
    await p.waitForTimeout(900); await shotTo(p, '0504-discover-get-cover', 'discover-get-cover', 'Get, the download done: the new game\'s cover (its own title lettering) fills the screen and the game starts, like any game.');
    await p.waitForTimeout(1800); await shotTo(p, '0505-discover-get-how-to-play', 'discover-get-how-to-play', 'Get, then the first round: Cubo\'s How to play for the newly downloaded game.');
    await ctx.close(); }
  /* ---- 7. Launch: the tile zoom, the cover, softening, How to play, Ready, Set, GO! (the real page, in real time; three scripted people in view) ---- */
  const launchPage = async (id = 'pop-party') => {
    const { ctx, p } = await atHome('Mia');
    await p.waitForTimeout(2500); await dismissWeek(p); await p.waitForTimeout(1500);
    await p.evaluate(async () => {
      window.__ptm = await import('/tools/playtest/page.mjs'); window.__ptm.bodies({ lineup: '3m', seed: 1 });
      setInterval(() => window.__ptm.live(1 / 30), 33);
      window.__launchMod = await import('/src/ui/launch.js');
    });
    const col = await p.evaluate((id) => window.__scene().rows[0].items.findIndex(i => i.g && i.g.id === id), id);
    await p.evaluate((c) => window.__scene().focusAt({ row: 0, col: c }), col); await p.waitForTimeout(1400);
    return { ctx, p, col };
  };
  const pickTile = (p, col) => p.evaluate((c) => window.__scene().items[c].el.dispatchEvent(new CustomEvent('pick')), col);
  const startState = (p) => p.evaluate(() => { const s = window.__start && window.__start(); return { mode: window.__mode(), zoom: document.querySelectorAll('.zoomveil:not(.back)').length, held: !!document.querySelector('.zc-pic.hold'),
    start: s ? { t: s.t, went: s.went, go: s.times.go, ready: s.times.ready, set: s.times.set, cover: !!s.cover, how: s.how } : null, clock: window.__round && window.__round() ? window.__round().t : null }; });
  const until = async (p, ok, label, ms = 40000) => { const t0 = Date.now(); for (;;){ const s = await startState(p); if (ok(s)) return s; if (Date.now() - t0 > ms) throw new Error('never: ' + label + ' ' + JSON.stringify(s)); await sleep(30); } };
  if (want('launch')) {
    { const { ctx, p, col } = await launchPage();
      await pickTile(p, col); await sleep(40);
      await p.evaluate(async () => { const { launch } = await import('/src/ui/launch.js'); launch.seek(-0.5); });
      await sleep(200); await shotTo(p, '0701-launch-zoom', 'launch-tile-zoom-midway', 'Launch: picking Pop Party\'s tile - the tile zooming toward the full screen, a third of the way (Home receding under a veil).');
      await ctx.close(); }
    { const { ctx, p, col } = await launchPage();
      await pickTile(p, col);
      await until(p, (x) => x.held, 'the cover has landed'); await sleep(700);
      await shotTo(p, '0702-launch-cover', 'launch-full-screen-cover', 'Launch: the full-screen cover (the game\'s art and its own title) - the loading screen until the camera is ready.');
      await until(p, (x) => x.start && x.start.cover && x.start.t >= 0.34, 'softening');
      await shotTo(p, '0703-launch-cover-softening', 'launch-cover-softening', 'Launch: the cover softening into How to play.');
      await until(p, (x) => x.start && x.start.t >= 3.3, 'How to play');
      await shotTo(p, '0704-launch-how-to-play', 'launch-how-to-play', 'How to play (Cubo): Cubo large in the middle doing the first move, the children small along the bottom copying.');
      const s0 = await startState(p);
      await until(p, (x) => x.start && x.start.t >= x.start.ready + 0.25, 'Ready');
      await shotTo(p, '0705-launch-ready', 'ready', 'Ready... (the world blurred behind, the words stamped in).');
      await until(p, (x) => x.start && x.start.t >= x.start.set + 0.25, 'Set');
      await shotTo(p, '0706-launch-set', 'set', 'Set...');
      await until(p, (x) => x.start && x.start.t >= x.start.go + 0.22, 'GO');
      await shotTo(p, '0707-launch-go', 'go', 'GO! - the clock and the song start now.');
      await until(p, (x) => x.clock != null && x.clock >= 4, 'play');
      await shotTo(p, '0708-launch-first-seconds', 'first-seconds-of-play', 'The first seconds of Pop Party: HUD (corner faces, clock top right), balloons rising.');
      await ctx.close(); }
  }
};
/* ================================================================== RIG: a round of one game on the page's hand-moved clock ================================================================== */
const VIRTUAL = () => {
  let now = 1000, id = 1; const timers = new Map(); let rafs = [];
  let a = 1; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  performance.now = () => now; Date.now = () => 1.7e12 + now;
  window.setTimeout = (fn, ms = 0, ...r) => { const i = id++; timers.set(i, { fn, at: now + Math.max(0, +ms || 0), r, every: 0 }); return i; };
  window.setInterval = (fn, ms = 0, ...r) => { const i = id++; timers.set(i, { fn, at: now + Math.max(1, +ms || 0), r, every: Math.max(1, +ms || 0) }); return i; };
  window.clearTimeout = window.clearInterval = (i) => { timers.delete(i); };
  window.requestAnimationFrame = (cb) => { const i = id++; rafs.push([i, cb]); return i; };
  window.cancelAnimationFrame = (i) => { rafs = rafs.filter(r => r[0] !== i); };
  window.__pump = (frames = 1) => {
    for (let f = 0; f < frames; f++){
      now += 1000 / 60;
      for (;;){ let best = null, bi = 0; for (const [i, t] of timers) if (t.at <= now && (!best || t.at < best.at || (t.at === best.at && i < bi))){ best = t; bi = i; } if (!best) break; if (best.every) best.at += best.every; else timers.delete(bi); try { best.fn(...best.r); } catch (e) { console.error(e); } }
      const run = rafs; rafs = []; for (const [, cb] of run){ try { cb(now); } catch (e) { console.error(e); } }
    }
  };
};
/* one game, from a fresh page (no account: the games do not need one), to the moment its round has been made. what(rig) takes the pictures. */
async function round({ id, lineup, seed = 1, what }){
  const p = await b.newPage({ viewport: { width: VW, height: VH }, deviceScaleFactor: DPR });
  p.on('pageerror', e => { errs.push(String(e)); console.log('pageerror', e.message.slice(0, 300)); });
  await p.addInitScript(`(${VIRTUAL})()`);
  await p.goto(BASE + `?game=${id}&splash=0`);
  const pump = (n) => p.evaluate((n) => window.__pump(n), n);
  for (let i = 0; i < 600 && !(await p.evaluate(() => !!(window.__pose && window.__go))); i++){ await pump(5); await p.waitForTimeout(20); }
  for (let i = 0; i < 400 && !(await p.evaluate(() => window.__mode && ['play', 'starting', 'lineup'].includes(window.__mode()))); i++){ await pump(5); await p.waitForTimeout(10); }
  await p.evaluate(() => window.__go.toMenu()); await pump(30);          /* (the address started this game once: back to Home, so the rig's own start is the only one) */
  await p.evaluate(async () => { window.__ptm = await import('/tools/playtest/page.mjs'); });
  const started = p.evaluate(({ seed, lineup, id }) => window.__ptm.start({ lineup, seed, id }), { seed, lineup, id });
  for (let i = 0; i < 4000; i++){ await pump(2); await p.waitForTimeout(2); if (await Promise.race([started.then(() => true), new Promise(r => setTimeout(() => r(false), 0))])) break; }
  await started;
  const rig = {
    p, pump,
    secs: await p.evaluate(() => window.__game().secs),
    start: () => p.evaluate(() => { const s = window.__start && window.__start(); return s ? { t: s.t, went: s.went, how: s.how, own: s.own, go: s.times.go, ready: s.times.ready } : null; }),
    clock: () => p.evaluate(() => window.__round().t),
    mode: () => p.evaluate(() => window.__mode()),
    stageT: () => p.evaluate(() => { const s = window.__scene && window.__scene(); return s && s.run ? s.run.t : null; }),
    stageTimes: () => p.evaluate(() => window.__scene().run.times),
    tick: async () => { await p.evaluate(() => { const s = window.__start && window.__start(); if ((!s || !s.went) && window.__mode() !== 'results') window.__ptm.live(1 / 30); if (window.__mode() === 'results') window.__ptm.live(1 / 30); }); await pump(2); },
    toGo: async () => { for (let g = 0; g < 4000; g++){ const s = await rig.start(); if (!s || s.went) return; await rig.tick(); } },
    toStage: async (t) => { for (let g = 0; g < 2000; g++){ const s = await rig.stageT(); if (s != null && s >= t) return; await rig.tick(); } },
    toResults: async () => { for (let g = 0; g < 6000 && (await rig.mode()) !== 'results'; g++) await pump(2); },
    shot: (key, title, desc) => shotTo(p, key, title, desc)
  };
  try { await what(rig); } finally { await p.close(); }
}

/* ================================================================== GAMES: each live game in play ================================================================== */
const LIVE = [
  ['pop-party', '08', 'Pop Party', 'Pop Party'],
  ['rocket-race', '09', 'Rocket Race', 'Rocket Race'],
  ['leaf-pile', '10', 'Leaf Pile', 'Leaf Pile'],
  ['sky-painter', '11', 'Sky Painter', 'Sky Painter'],
  ['keep-it-up', '12', 'Keep It Up', 'Keep It Up'],
  ['ptero-flight', '13', 'Pterry Flight', 'Pterry Flight']
];
tasks.games = async () => {
  const only = process.env.TOUR_GAMES ? process.env.TOUR_GAMES.split(',') : null;
  for (const [id, nn, label] of LIVE){
    if (only && !only.includes(id)) continue;
    await round({ id, lineup: '3m', what: async (r) => {
      const secs = r.secs; console.log('game', id, 'secs', secs);
      let n = 1; const key = (what) => `${nn}${String(n++).padStart(2, '0')}-${id}-${what}`;
      await r.toGo();
      const seen = new Set(); let hud = false, pop = false, ten = false, moments = 0;
      for (let g = 0; g < 20000; g++){
        const t = await r.clock();
        if (t >= secs - 0.01) break;
        if (!hud && t >= secs * 0.35){ hud = true; await r.shot(key('mid-hud'), `${id}-mid-round-hud`, `${label}, mid-round with three players: HUD (corner faces, the clock in its sun ring, the game's own count where it has one).`); }
        const m = await r.p.evaluate(() => { const g = window.__round(); try { const h = g.hud(); return h && h.moment && h.moment.text ? h.moment.text : null; } catch (e) { return null; } });
        if (m && !seen.has(m) && moments < 2 && t < secs - 12){ seen.add(m); moments++; await r.pump(30); await r.shot(key('big-moment'), `${id}-big-moment`, `${label}, a big moment stamped in the Finished!/GO! lettering ("${m}"), upper middle.`); }
        if (!pop && t >= 8){
          const got = await r.p.evaluate(() => { const g = window.__round(); return !!(g.j && g.j.pops && g.j.pops.some(p => p.age > 0.1 && p.age < 0.3)); });
          if (got){ pop = true; await r.shot(key('score-pop'), `${id}-score-pop-up`, `${label}, a score pop-up (the points gained as one number, in the player's colour) rising from the action.`); }
        }
        if (!ten && t >= secs - 4){ ten = true; await r.shot(key('last-ten-seconds'), `${id}-last-ten-seconds`, `${label}, the last ten seconds: the clock grown, red, popping each second.`); }
        await r.pump(6);
      }
      if (!pop){
        console.log('no natural pop-up in', id);
      }
      /* Finished! and its hold */
      for (let g = 0; g < 4000; g++){ const t = await r.clock(); if (t >= secs + 1.2 || (await r.mode()) === 'results') break; await r.pump(2); }
      await r.shot(key('finished'), `${id}-finished`, `${label}: "Finished!" stamped over the game as the clock reaches 0 (the screen holds 2.5 s).`);
    } });
  }
};

/* ================================================================== RESULTS ================================================================== */
tasks.results = async () => {
  const stage = async (r, tag, label) => { /* from the end of the round to the reveal, each state of the stage */
    await r.toResults();
    const tm = await r.stageTimes();
    const marks = [[0.5, 'blur-rise', 'blur and rise: the live game blurs behind, a stand rises for each child with their avatar copying them'],
      [tm.countStart + 1.6, 'counting', 'the numbers counting up as the stands grow'], [tm.countStart + 3.0, 'two-left', 'the count nearly done: the lowest stands have stopped, two still going'],
      [tm.reveal + 1.9, 'winner', 'the reveal: spotlight, crown and the ending words, confetti'], [tm.buttonsDone + 0.2, 'buttons', 'the buttons (Play again, Home) come in about a second after the reveal']];
    const end = tm.buttonsDone + 0.5; let n = 0;
    for (let g = 0; g < 4000; g++){
      const s = await r.stageT(); if (s == null || s >= end) break;
      if (marks.length && s >= marks[0][0]){ const [, k, d] = marks.shift(); n++; await r.shot(`14${tag}${n}-${k}`, `results-${tag}-${k}`, `Results stage, ${label}: ${d}.`); }
      await r.tick();
    }
  };
  /* three players, Pop Party (a winner) */
  await round({ id: 'pop-party', lineup: '3m', what: async (r) => { await r.toGo(); await r.pump(60 * (r.secs - 1.5)); await stage(r, 'a', 'three players (Pop Party)'); } });
  /* a tie: the same round, the tally forced to equal numbers */
  await round({ id: 'pop-party', lineup: '3m', what: async (r) => {
    await r.toGo(); await r.pump(60 * (r.secs - 3));
    await r.p.evaluate(() => { const g = window.__round(), t = g.tally.bind(g); g.tally = () => t().map(x => ({ ...x, value: 12 })); g.winner = () => null; });
    await stage(r, 'b', 'a tie (Pop Party, the tally forced to equal numbers)'); } });
  /* a team game: Sky Painter */
  await round({ id: 'sky-painter', lineup: '3m', what: async (r) => { await r.toGo(); await r.pump(60 * (r.secs - 1.5)); await stage(r, 'c', 'a team game (Sky Painter: one shared stand)'); } });
  /* one child alone */
  await round({ id: 'pop-party', lineup: '1c', what: async (r) => { await r.toGo(); await r.pump(60 * (r.secs - 1.5)); await stage(r, 'd', 'a child alone (Pop Party)'); } });
};

/* ================================================================== MISC: pause, errors, framing, join card ================================================================== */
tasks.misc = async () => {
  /* the pause card (the remote's Back in play), and a face greyed out (someone out of view) */
  if (want('pause')) await round({ id: 'pop-party', lineup: '3m', what: async (r) => {
    await r.toGo(); await r.pump(60 * 25);
    await r.p.evaluate(() => { const q = window.__pose.players[1]; Object.defineProperty(q, 'present', { get: () => false, set(){} }); });
    await r.pump(40);
    await r.shot('1501-pause-before', 'play-one-child-out-of-view', 'Pop Party mid-round with one child out of the camera\'s view: their face goes grey in the corner pill and the round plays on (0083).');
    await r.p.keyboard.press('Escape'); await r.pump(30);
    const open = await r.p.evaluate(() => !!document.querySelector('.pausecard, .pause, [class*=pause]'));
    console.log('pause card up after Escape:', open);
    await r.p.evaluate(() => window.__go.openPause()); await r.pump(40);
    await r.shot('1502-pause-card', 'pause-card', 'The pause card (the remote\'s Back, or both wrists held above the head): on the left, Carry on / Home, the round\'s clock behind it.');
  } });
  /* a red error pop-up (the toast), over Home; and a wrong password */
  if (want('errors')) { const { ctx, p } = await atHome('Mia');
    await p.waitForTimeout(3000); await dismissWeek(p); await p.waitForTimeout(1500);
    await p.evaluate(async () => { const { toast } = await import('/src/ui/toast.js'); toast('Slots are full. Remove a game to make room.', { bad: true }); });
    await p.waitForTimeout(700); await shotTo(p, '1503-error-toast', 'error-pop-up-red', 'A red error pop-up (the toast with bad: true, here with the "slots full" words) over Home.');
    await ctx.close(); }
  if (want('errors')) { const { ctx, p } = await shellPage({ signedIn: false });
    await p.goto(BASE + '?debug');
    await p.waitForFunction(() => document.querySelector('.acctform'), null, { timeout: 40000 }); await p.waitForTimeout(1200);
    await p.fill('.acctform input', 'mum@example.com'); await p.click('.acctform button.go'); await p.waitForTimeout(1800);
    await p.fill('.acctform input[type=password]', 'not-the-password'); await p.click('.acctform button.go'); await p.waitForTimeout(1500);
    await shotTo(p, '1504-error-wrong-password', 'error-wrong-password', 'A real error: a wrong password on sign-in (the red line under the card).');
    await ctx.close(); }
  /* the update row in Settings, after "Check for updates" finds one */
  if (want('errors')) { const { ctx, p } = await atHome('Mum', { extra: () => {
      window.orlisApp = { version: '0.9.4', label: () => '0.9.4 (beta)', nameOf: (v) => v, checkUpdate: async () => ({ available: true, version: '0.9.5' }), installUpdate: async () => {} };
      window.orlisDisplay = { mode: 'bigpicture', set: async () => {} }; } });
    await p.waitForTimeout(3000); await dismissWeek(p); await p.waitForTimeout(1500);
    await p.click('.screen.home .hme'); await p.waitForTimeout(700); await p.click('.sheetitem >> text=Settings'); await p.waitForTimeout(1000);
    await p.click('.setbtn >> text=Check for updates'); await p.waitForTimeout(1500);
    await shotTo(p, '1505-settings-update-found', 'settings-update-available', 'Settings, App row, after "Check for updates" found a newer version (stand-in for the Windows updater: the button now reads "Update to 0.9.5").');
    await ctx.close(); }
  /* the framing check (off by default: ?framing=1) */
  if (want('framing')) { const { ctx, p } = await atHome('Mia', { query: '?framing=1' });
    await p.waitForTimeout(3000); await dismissWeek(p); await p.waitForTimeout(1500);
    await p.evaluate(() => { const s = window.__scene(); s.items[0].el.dispatchEvent(new CustomEvent('pick')); });
    for (const [k, w] of [['1506', 6000], ['1507', 5000]]){ await p.waitForTimeout(w); console.log('framing probe mode', await mode(p)); await shotTo(p, `${k}-framing-${k}`, `line-up-or-framing-${k}`, `After picking a game with the camera check switched on (?framing=1): what shows (mode ${await mode(p)}).`); }
    await ctx.close(); }
  /* a phone game's join card (Peekaboo Garden is hidden from Home; reached with ?hidden=1) */
  if (want('join')) { const { ctx, p } = await atHome('Mia', { query: '?debug&hidden=1&padhub=47880:tour&padhost=192.168.1.20' });   /* the Windows app gets its pad hub from Tauri (window.__ORLIS_PAD_HUB__); the browser tour has none, so say where it is or the card has no address to draw as a QR */
    await p.waitForTimeout(3000); await dismissWeek(p); await p.waitForTimeout(1500);
    const names = await p.evaluate(() => window.__scene().items.map((i, ix) => [ix, i.item && i.item.g ? i.item.g.id : (i.item && i.item.kind)]));
    console.log('hidden items', JSON.stringify(names).slice(0, 400));
    const ix = names.find(n => /peekaboo/.test(n[1]));
    if (ix){ await p.evaluate((i) => window.__scene().items[i].el.dispatchEvent(new CustomEvent('pick')), ix[0]);
      for (const w of [5000, 5000]){ await p.waitForTimeout(w); console.log('join probe mode', await mode(p)); }
      await shotTo(p, '1508-join-card', 'phones-join-card', `Peekaboo Garden (hidden game, reached with ?hidden=1): what shows when a phone game is picked (mode ${await mode(p)}).`); }
    await ctx.close(); }
};

/* ================================================================== SERVER: the management page ================================================================== */
tasks.server = async () => {
  const key = readFileSync(join(dataDir, 'manage.key'), 'utf8').trim();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: opt('dpr') ? DPR : 1.5 });
  const p = await ctx.newPage(); p.on('pageerror', e => { errs.push(String(e)); console.log('pageerror', String(e).slice(0, 200)); });
  await p.goto(SERVER + '/manage'); await p.waitForTimeout(1500);
  await shotTo(p, '1601-manage-no-key', 'manage-page-without-the-key', 'The management page opened without the owner key (an address with no ?k=): what a visitor sees.');
  await p.goto(SERVER + '/manage?k=' + key); await p.waitForTimeout(2500);
  await shotTo(p, '1602-manage-overview', 'manage-overview', 'The management page (owner key): Overview - stats, the queue, the Orlis set.');
  const tab = async (t, wait = 1800) => { await p.click(`a[data-t=${t}]`); await p.waitForTimeout(wait); };
  await tab('queue'); await shotTo(p, '1603-manage-queue', 'manage-queue', 'Queue: joins and games waiting for the owner (two games from the Chens, with Try it).');
  await tab('fams'); await shotTo(p, '1605-manage-families', 'manage-families', 'Families.');
  await tab('games'); await shotTo(p, '1606-manage-games', 'manage-games', 'Games in the Store.');
  await tab('assets', 2500); await shotTo(p, '1607-manage-assets', 'manage-assets', 'Assets: the Orlis set library, with category and state chips.');
  await tab('log'); await shotTo(p, '1608-manage-activity', 'manage-activity', 'Activity (the history).');
  await tab('sets'); await shotTo(p, '1609-manage-settings', 'manage-settings', 'Settings.');
  await ctx.close();
};

/*SECTIONS*/
for (const s of ONLY) if (tasks[s]) { console.log('=== section', s); try { await tasks[s](); } catch (e) { console.log('SECTION FAILED', s, e && e.stack || e); } }
await b.close();
await stopServer();
console.log('page errors:', errs.length); for (const e of [...new Set(errs)].slice(0, 20)) console.log('  ', e.slice(0, 200));
stopAll();
process.exit(0);
