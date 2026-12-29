import { UserError } from './query.js';

// Nominatim (OpenStreetMap) : gratuit et sans clé, une demande par seconde au plus.
let queue = Promise.resolve();
const spaced = (fn) => {
  const run = queue.then(fn);
  queue = run.catch(() => {}).then(() => new Promise((r) => setTimeout(r, 1100)));
  return run;
};

export async function findPlace({ text }) {
  if (text.length < 2) throw new UserError('Indiquez un lieu.');
  const url = `https://nominatim.openstreetmap.org/search?${new URLSearchParams({ q: text, format: 'jsonv2', limit: '1', 'accept-language': 'fr' })}`;
  const ask = () => spaced(async () => {
    const r = await fetch(url, { headers: { 'User-Agent': 'comparateur-hotels-local/1.0' }, signal: AbortSignal.timeout(15_000) });
    if (!r.ok) throw new Error(`Nominatim ${r.status}`);
    return r.json();
  });
  // Le service refuse parfois une demande isolée : un second essai suffit en général.
  const list = await ask().catch(ask).catch((e) => {
    console.error('[lieux]', e.message);
    throw new UserError('La recherche de lieux ne répond pas pour l’instant. Réessayez dans un instant.');
  });
  const x = list[0];
  if (!x) throw new UserError(`Lieu introuvable : ${text}.`);
  return { name: x.name || text, full: x.display_name, latitude: Number(x.lat), longitude: Number(x.lon) };
}
