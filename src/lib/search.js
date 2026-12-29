import { addHotels, low } from './hotels.js';
import { nights } from './format.js';

export async function post(path, body, signal) {
  let r;
  try {
    r = await fetch(`/api/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new Error('Le serveur local ne répond plus. Relancez « npm run dev ».');
  }
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || 'Erreur inconnue.');
  return data;
}

/** Trivago rend une vingtaine d'hôtels par demande, sans pages : on découpe donc par tranches de prix,
    coupées en deux tant qu'elles reviennent pleines. */
export function priceBands(query, prices) {
  const s = [...prices].sort((a, b) => a - b);
  const cuts = [...new Set([1, 2, 3, 4, 5].map((i) => Math.round(s[Math.floor((s.length * i) / 6)])))].filter((x) => x > query.min && (!query.max || x < query.max));
  const edges = [query.min, ...cuts, query.max];
  const todo = edges.slice(1).map((hi, i) => [edges[i], hi]);
  return {
    left: () => todo.length,
    take: () => todo.shift(),
    back: (band) => todo.unshift(band),
    split([lo, hi], found) {
      const p = found.filter(Number.isFinite).sort((a, b) => a - b);
      if (!p.length || (hi && hi - lo <= 1)) return;
      let mid = Math.round(p[p.length >> 1]);
      if (mid <= lo || (hi && mid >= hi)) mid = hi ? Math.round((lo + hi) / 2) : lo * 2;
      mid = Math.max(mid, lo + 1);
      todo.push([lo, mid], [mid, hi]);
    },
  };
}

const QUOTA = 12; // demandes Trivago par vague, deux à la fois

/** Lance une recherche. `emit` reçoit l'état à chaque étape ; renvoie de quoi la prolonger. */
export async function runSearch(form, config, emit, signal) {
  const place = await post('place', { text: form.dest }, signal);
  const query = { ...form, latitude: place.latitude, longitude: place.longitude };
  const n = nights(form.from, form.to);
  const notes = [];
  let hotels = [];
  let bands = null;
  const add = (found) => {
    hotels = addHotels(hotels, found, form.dest);
    if (!signal.aborted) emit({ hotels, place, notes: [...notes] });
  };
  const failed = (site) => (e) => {
    if (e.name === 'AbortError') throw e;
    notes.push(`${site} : ${e.message}`);
    add([]);
  };
  emit({ hotels, place, notes });

  const google = async () => {
    const pages = config.googlePages;
    let page = '';
    for (let i = 0; i < pages; i++) {
      const r = await post('google', { ...query, page }, signal);
      add(r.hotels);
      page = r.next;
      if (!page) break;
    }
  };
  const trivago = async () => {
    const r = await post('trivago', query, signal);
    add(r.hotels);
    if (r.full) bands = priceBands(query, r.hotels.filter((h) => h.offers.length).map((h) => low({ offers: [...h.offers].sort((a, b) => a.total - b.total) }) / n));
  };

  const jobs = [trivago().catch(failed('Trivago'))];
  if (config.google) {
    if (form.rooms > 1) notes.push('Google Hotels ne cherche que pour une chambre : il n’est pas interrogé ici.');
    else if (form.breakfast || form.amenities.length || (form.stars.length && form.stars.every((s) => s < 2))) notes.push('Google Hotels ne confirme pas les équipements ni le petit-déjeuner demandés : il n’est pas interrogé ici.');
    else jobs.push(google().catch(failed('Google Hotels')));
  }
  await Promise.all(jobs);

  const more = async () => {
    if (!bands) return;
    let left = QUOTA;
    const worker = async () => {
      while (left > 0 && bands.left() && !signal.aborted) {
        left--;
        const band = bands.take();
        try {
          const r = await post('trivago', { ...query, min: band[0], max: band[1] }, signal);
          if (r.full) bands.split(band, r.hotels.flatMap((h) => (h.offers.length ? [Math.min(...h.offers.map((o) => o.total)) / n] : [])));
          add(r.hotels);
        } catch (e) {
          bands.back(band);
          left = 0;
          failed('Trivago')(e);
        }
      }
    };
    await Promise.all([worker(), worker()]);
  };
  return { more, canMore: () => !!bands?.left() };
}
