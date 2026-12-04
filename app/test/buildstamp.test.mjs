/* The small "dev" label at the bottom right of Home (and All games) is a build stamp: "dev" only where nothing stamped the build (the dev server), the build's date and commit in the Windows app's
   Beta, and nothing at all in a release (owner, 2026-12-04: confirmed it never shows in a release build). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

test('the build stamp: the Windows build always stamps it, a release hides it, "dev" is only the unstamped dev server', () => {
  const web = read('../client/build-web.mjs');
  assert.match(web, /define: \{ __BUILD__: JSON\.stringify\(stamp\) \}/, 'the Windows app\'s build defines the stamp (so it never reads "dev")');
  const tauri = read('../client/src-tauri/src/main.rs');
  assert.match(tauri, /const beta = \/beta\/i\.test\(document\.title \+ ' ' \+ \(window\.ORLIS_PRODUCT \|\| ''\)\);/, 'the app knows beta from its product name');
  for (const f of ['../src/ui/home.js', '../src/ui/all-games.js']){
    const src = read(f);
    assert.match(src, /const beta = typeof window === 'undefined' \|\| !window\.ORLIS_LABEL \|\| window\.ORLIS_LABEL\.beta;/, f + ': shown only with no app label (dev) or on the beta');
    assert.match(src, /if \(beta\) s\.appendChild\(h\('div', 'buildstamp', typeof __BUILD__ === 'string' \? __BUILD__ : 'dev'\)\);/, f + ': the stamp, "dev" only when unstamped');
  }
});
