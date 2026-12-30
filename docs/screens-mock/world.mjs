/* The shared world for render.mjs: vite, a temp Orlis Server with a family and Store games, a fake-signed-in Chromium page of the REAL app. Capture only. */
import { spawn } from 'node:child_process';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';

const here = dirname(fileURLToPath(import.meta.url)), repo = resolve(here, '../..'), app = resolve(repo, 'app');
const imp = (p) => import(pathToFileURL(join(repo, p)).href);
export const VW = 1920, VH = 1080;
const VPORT = Number(process.env.MOCK_VITE || 6411), SPORT = Number(process.env.MOCK_SERVER || 47911);
export const BASE = `http://127.0.0.1:${VPORT}/`, SERVER = `http://127.0.0.1:${SPORT}`;
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
export { sleep, app, repo };

const SHAPES = {
  star: '<path d="M50 12l11 24 26 3-19 18 5 26-23-13-23 13 5-26-19-18 26-3z" fill="#fff"/>',
  cloud: '<path d="M30 68a16 16 0 0 1-2-32 22 22 0 0 1 42 4 14 14 0 0 1 0 28z" fill="#fff"/>',
  bubble: '<circle cx="50" cy="50" r="30" fill="none" stroke="#fff" stroke-width="9"/><circle cx="40" cy="40" r="7" fill="#fff"/>',
  bolt: '<path d="M56 10L28 54h20l-6 36 30-46H52z" fill="#fff"/>',
  note: '<path d="M38 20v46a12 12 0 1 1-8-11V30l36-8v34a12 12 0 1 1-8-11V28z" fill="#fff"/>',
  heart: '<path d="M50 84C20 62 14 44 24 32c8-9 20-6 26 4 6-10 18-13 26-4 10 12 4 30-26 52z" fill="#fff"/>'
};
/* [id, name, blurb, about, colours, glyph, tags, moods, example] */
export const STORE = [
  ['balloon-bash', 'Balloon Bash', 'Whack the balloons as they bounce', 'Balloons bounce around the screen.', ['#ff7eb3', '#ffa25a'], 'bubble', ['Party', 'Together'], ['move', 'team'], 'pop'],
  ['star-hop', 'Star Hop', 'Jump to catch the falling stars', 'Stars fall from the sky.', ['#6366f1', '#c084fc'], 'star', ['High energy'], ['move', 'versus'], 'catch'],
  ['cloud-nap', 'Cloud Nap', 'A slow, sleepy game of floating clouds', 'Float the little clouds across the sky.', ['#38bdf8', '#a5f3fc'], 'cloud', ['Calm'], ['calm'], 'keepUp'],
  ['beat-bounce', 'Beat Bounce', 'Move to the beat', 'Hit the glowing pads on the beat.', ['#f472b6', '#818cf8'], 'note', ['Music', 'Dance'], ['move'], 'pop'],
  ['bolt-dash', 'Bolt Dash', 'Zap the bolts', 'A fast game of zapping bolts.', ['#f59e0b', '#fde047'], 'bolt', ['High energy'], ['move'], 'catch'],
  ['heart-hop', 'Heart Hop', 'Spread the love', 'Catch the hearts together.', ['#fb7185', '#fda4af'], 'heart', ['Together', 'Calm'], ['team', 'calm'], 'keepUp']
];
const QUEUE = [
  ['bolt-bounce', 'Bolt Bounce', 'Zap the bolts before they bounce away', 'A fast game.', ['#f59e0b', '#fde047'], 'bolt', ['Fast'], ['move'], 'catch'],
  ['bubble-pals', 'Bubble Pals', 'Pop bubbles with a friend', 'Two players pop bubbles.', ['#14b8a6', '#5eead4'], 'bubble', ['Together'], ['team', 'calm'], 'pop']
];

export async function startWorld(){
  const dataDir = mkdtempSync(join(tmpdir(), 'orlis-mock-server-'));
  const vite = spawn('npx', ['vite', '--port', String(VPORT), '--strictPort', '--host', '127.0.0.1'], { cwd: app, stdio: 'ignore', detached: true });
  const { writeOrlis } = await imp('server/src/orlis-file.js');
  const { stamped } = await imp('server/test/helpers/stamp.mjs');
  const CK = await imp('app/src/toolbox/creator-kit.js'), EX = await imp('app/src/games/play/examples.js');
  const variant = (id, name, blurb, about, cols, glyph, tags, moods, example = 'pop') => {
    const manifest = { id, name, version: '1.0', blurb, about, players: [1, 4], uses: 'hands', ages: 4, tags, moods, by: 'Orlis Play', howto: [{ move: 'reach', title: 'Reach', line: blurb }], icon: { cols, glyph: SHAPES[glyph] } };
    const { code, manifest: full } = CK.build({ game: 'Orlis.play(' + JSON.stringify(EX.EXAMPLES[example]) + ');', manifest });
    return writeOrlis({ 'manifest.json': JSON.stringify(full), 'game.js': code });
  };
  const server = await (await imp('server/src/app.js')).start({ dataDir, port: SPORT, discoveryPort: false, host: '127.0.0.1', name: 'Orlis', internetPort: false, starters: STORE.map(g => ({ name: g[0] + '.orlis', data: variant(...g) })) });
  const api = async (method, path, body, token) => {
    const r = await fetch(SERVER + path, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined });
    const t = await r.text(); if (!r.ok) throw new Error(`${method} ${path} ${r.status} ${t.slice(0, 200)}`); try { return JSON.parse(t); } catch (e) { return t; }
  };
  const call = async (method, path, body, token) => { const file = Buffer.isBuffer(body); const r = await fetch(SERVER + path, { method, headers: { 'Content-Type': file ? 'application/octet-stream' : 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: file ? body : body ? JSON.stringify(body) : undefined }); const type = r.headers.get('content-type') || ''; return type.includes('json') ? { status: r.status, ...(await r.json()) } : { status: r.status }; };
  for (let i = 0; ; i++){ try { if ((await fetch(BASE)).ok && (await fetch(SERVER + '/api/hello')).ok) break; } catch (e) { /* not up */ } if (i > 120) throw new Error('vite or the server did not start'); await sleep(500); }
  const signup = await api('POST', '/api/signup', { adult: true, email: 'mum@example.com', password: 'correct-horse-9', name: 'Mum', family: 'The Patels' });
  const TOKEN = signup.token;
  for (const n of ['Cubo', 'Mia']) await api('POST', '/api/profiles', { name: n, avatar: 'cube' }, TOKEN);
  const inv = await api('POST', '/api/invites', { household: 'new', role: 'creator' }, TOKEN);
  const max = await api('POST', '/api/signup', { adult: true, email: 'max@example.com', password: 'correct-horse-9', name: 'Max', family: 'The Chens', invite: inv.code });
  for (const g of QUEUE) await call('POST', '/api/submissions', await stamped(call, max.token, variant(...g)), max.token);
  const me = await api('GET', '/api/me', null, TOKEN);
  const hello = await api('GET', '/api/hello');
  const fam = (current) => ({ server: { url: SERVER, id: hello.id, name: hello.name }, token: TOKEN, account: me.account, household: me.household, profiles: me.profiles, current });
  const profile = (name) => me.profiles.find(p => p.name === name);
  const R = await imp('app/src/create/recipe.js');
  const makeGame = async (name, thing, where, maker = 'Mia') => { const picks = R.clean({ things: [{ id: thing, job: 'collect' }], where, speed: 4, many: 3, name }); return api('POST', '/api/creations', { name: picks.name, picks, desc: R.build(picks), makerId: profile(maker).id }, TOKEN); };
  return { api, fam, profile, hello, TOKEN, makeGame,
    stop: async () => { try { await server.close(); } catch (e) {} try { process.kill(-vite.pid); } catch (e) {} try { rmSync(dataDir, { recursive: true, force: true }); } catch (e) {} } };
}

const TAURI = () => { window.__TAURI__ = { core: { invoke: async (c) => { if (c === 'find_servers') return window.__servers || []; throw new Error('no ' + c); } } }; };
/* a page of the real app, signed in as one of the family (an owner: Mum; a kid: Mia) */
export async function appPage(b, w, { current = 'Mia', played = null, query = '?debug', route = null } = {}){
  const ctx = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1 });
  await ctx.addInitScript(({ fam, played, servers }) => { try { localStorage.setItem('orlis.account', JSON.stringify(fam)); localStorage.setItem('orlis.beta', '1'); localStorage.setItem('orlis.lastGame', 'pop-party'); if (played) localStorage.setItem('orlis.played', JSON.stringify(played)); } catch (e) {} window.__servers = servers; },
    { fam: w.fam(w.profile(current).id), played, servers: [{ url: SERVER, name: w.hello.name, id: w.hello.id }] });
  await ctx.addInitScript(TAURI);
  if (route) await route(ctx);                    /* (a caller may bend an answer of the server before the page asks, ctx.route) */
  const p = await ctx.newPage(); p.on('pageerror', e => console.log('pageerror', String(e).slice(0, 200)));
  await p.goto(BASE + query);
  await p.waitForFunction(() => window.__mode && ['who', 'menu'].includes(window.__mode()), null, { timeout: 60000 });
  if (await p.evaluate(() => window.__mode()) === 'who'){ await p.waitForTimeout(1500); await p.evaluate(() => window.__go.toMenu()); }
  await p.waitForFunction(() => document.querySelector('.screen.home .htile'), null, { timeout: 90000 });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(1500);
  return { ctx, p };
}
