import { searchTrivago } from './trivago.js';
import { searchGoogle } from './google.js';
import { saveKey } from './key.js';
import { findPlace } from './places.js';
import { createAccess } from './access.js';
import { checkQuery, UserError } from './query.js';

const MAX_BODY = 20_000;
const CACHE_MS = 10 * 60_000;

async function readJson(req) {
  // Certains hébergeurs lisent le corps de la demande avant nous.
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (body.length > MAX_BODY) throw new UserError('Demande trop longue.');
  }
  try {
    return JSON.parse(body || '{}');
  } catch {
    throw new UserError('Demande illisible.');
  }
}

/** Même demande dans les dix minutes : même réponse, sans rappeler le site. */
function cached(fn) {
  const store = new Map();
  return (input) => {
    const key = JSON.stringify(input);
    const hit = store.get(key);
    if (hit && Date.now() - hit.at < CACHE_MS) return hit.value;
    const value = fn(input);
    if (store.size > 300) store.delete(store.keys().next().value);
    store.set(key, { at: Date.now(), value });
    value.catch(() => store.delete(key));
    return value;
  };
}

export function createApi(env, { sources = {}, envFile = '.env', hosted = false } = {}) {
  let key = env.SERPAPI_KEY?.trim();
  const access = hosted ? createAccess(env.SITE_PASSWORD) : null;
  const trivago = cached(sources.trivago ?? searchTrivago);
  const google = cached(sources.google ?? ((q) => searchGoogle(q, key)));
  const place = cached(sources.place ?? findPlace);

  const routes = {
    'GET /config': async () => ({ google: !!key, canSetKey: !hosted, googlePages: Math.min(10, Math.max(1, Number(env.GOOGLE_PAGES) || 3)) }),
    // La clé peut être écrite depuis la page, mais jamais relue.
    'POST /key': async (b) => {
      if (hosted) throw new UserError('La clé se règle chez l’hébergeur.');
      const value = String(b.key ?? '').trim();
      await saveKey(value, envFile);
      key = value;
      return { google: true };
    },
    ...(access && { 'POST /login': async (b, res) => access.open(b.password, res) }),
    'POST /place': async (b) => place({ text: String(b.text ?? '').trim().slice(0, 200) }),
    'POST /trivago': async (b) => trivago(checkQuery(b)),
    'POST /google': async (b) => {
      if (!key) throw new UserError('Aucune clé SerpApi dans le fichier .env.');
      return google({ ...checkQuery(b), page: typeof b.page === 'string' ? b.page : '' });
    },
  };

  return async function api(req, res) {
    const send = (status, data) => {
      res.statusCode = status;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify(data));
    };
    const route = routes[`${req.method} ${req.url.split('?')[0]}`];
    if (!route) return send(404, { error: 'Adresse inconnue.' });
    // Un autre site ouvert dans le navigateur ne doit pas pouvoir utiliser ce serveur.
    if (req.method === 'POST' && !req.headers['content-type']?.startsWith('application/json')) {
      return send(415, { error: 'JSON attendu.' });
    }
    const path = req.url.split('?')[0];
    if (access && !access.allows(req) && path !== '/login') {
      return path === '/config' ? send(200, { locked: true, ready: access.ready }) : send(401, { error: 'Accès réservé : rechargez la page et entrez le mot de passe.' });
    }
    try {
      send(200, await route(req.method === 'POST' ? await readJson(req) : {}, res));
    } catch (e) {
      if (!(e instanceof UserError)) console.error(`[api] ${req.url}`, e?.message ?? e);
      send(e instanceof UserError ? 400 : 502, { error: e instanceof UserError ? e.message : 'Le site n’a pas répondu correctement.' });
    }
  };
}
