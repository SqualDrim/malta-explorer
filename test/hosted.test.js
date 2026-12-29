import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApi } from '../server/api.js';

const start = async (env) => {
  const api = createApi(env, { hosted: true, sources: { trivago: async () => ({ hotels: [], full: false }) } });
  const s = http.createServer(api);
  await new Promise((r) => s.listen(0, r));
  const call = (path, body, cookie = '') => fetch(`http://localhost:${s.address().port}${path}`, body && { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify(body) });
  return { call, stop: () => s.close(), port: s.address().port };
};
const query = { from: '2027-02-12', to: '2027-02-15', latitude: 38, longitude: -9 };

test('sans mot de passe réglé, tout est fermé', async () => {
  const { call, stop } = await start({ SITE_PASSWORD: 'court' });
  assert.deepEqual(await (await call('/config')).json(), { locked: true, ready: false });
  assert.equal((await call('/login', { password: 'court' })).status, 400);
  assert.equal((await call('/trivago', query)).status, 401);
  assert.equal((await call('/place', { text: 'Rome' })).status, 401);
  stop();
});

test('le bon mot de passe ouvre, un faux jeton non', async () => {
  const { call, stop, port } = await start({ SITE_PASSWORD: 'un mot de passe long', SERPAPI_KEY: 'secret123' });
  assert.equal((await call('/login', { password: 'autre' })).status, 400);
  assert.equal((await call('/trivago', query, 'acces=9999999999999.abc')).status, 401);
  assert.equal((await call('/trivago', query, 'acces=')).status, 401);
  const r = await call('/login', { password: 'un mot de passe long' });
  const set = r.headers.get('set-cookie');
  assert.match(set, /HttpOnly; Secure; SameSite=Strict/);
  const cookie = set.split(';')[0];
  assert.equal((await call('/trivago', query, cookie)).status, 200);
  assert.equal((await call('/trivago', query, cookie.replace(/=\d/, '=9'))).status, 401);
  assert.equal((await call('/key', { key: 'a'.repeat(64) }, cookie)).status, 400);
  const text = await (await fetch(`http://localhost:${port}/config`, { headers: { cookie } })).text();
  assert.ok(!text.includes('secret123'));
  stop();
});
