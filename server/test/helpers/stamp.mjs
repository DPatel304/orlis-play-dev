/* A game file as Create sends it: with the stamp this server gives the family for that game (POST /api/making/start; decision 0090).
   The tests' own `call`s use it so a test's game goes up the way a real one does; a test of the refusal sends the bytes as they are
   (header x-test-unstamped). */
import { readOrlis, writeOrlis } from '../../src/orlis-file.js';

export async function stamped(call, token, bytes, extra = {}){
  let parts, m;
  try { parts = readOrlis(bytes); m = JSON.parse(parts['manifest.json'].toString('utf8')); } catch { return bytes; }       /* (not a game: the server says so) */
  const r = await call('POST', '/api/making/start', { gameId: m.id, name: m.name }, token, extra);
  if (r.status !== 201) return bytes;                 /* (not allowed to make: the real answer comes from the upload) */
  return writeOrlis({ ...parts, 'manifest.json': JSON.stringify({ ...m, made: { id: r.id, stamp: r.stamp } }) });
}
export const UPLOAD = /^\/api\/(drafts|submissions)$/;
/* wrap a test's own call(method, path, body, token, extra) so uploads are stamped */
export function stampingCall(call){
  return async (method, path, body, token, extra = {}) => {
    const { 'x-test-unstamped': off, ...headers } = extra;
    if (method === 'POST' && UPLOAD.test(path) && Buffer.isBuffer(body) && !off) body = await stamped(call, token, body, headers);
    return call(method, path, body, token, headers);
  };
}
