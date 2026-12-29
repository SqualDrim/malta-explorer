import { httpsOnly, nights, num, place, UserError } from './query.js';

const TYPES = { hotel: 'Hôtel', 'vacation rental': 'Location de vacances' };

export function toHotel(x, q) {
  const n = nights(q.from, q.to);
  const page = `https://www.google.com/travel/search?${new URLSearchParams({ q: `${x.name} ${q.dest}`, hl: 'fr', curr: q.currency })}`;
  const amount = (o) => num(o?.total_rate?.extracted_lowest) || num(o?.rate_per_night?.extracted_lowest) * n;
  const info = (o) => (o.free_cancellation ? ['annulation gratuite'] : []);
  let offers = (x.prices ?? [])
    .map((p) => ({ seller: p.source || 'Google Hotels', via: 'Google Hotels', total: amount(p), url: httpsOnly(p.link) || page, info: info(p) }))
    .filter((o) => o.total);
  if (!offers.length && amount(x)) offers = [{ seller: 'Meilleur prix Google Hotels', via: 'Google Hotels', total: amount(x), url: page, info: info(x) }];
  const rating = num(x.overall_rating);
  return {
    source: 'Google Hotels',
    key: String(x.property_token || x.name),
    name: String(x.name ?? ''),
    stars: num(x.extracted_hotel_class),
    type: TYPES[x.type] ?? '',
    address: '',
    geo: place(x.gps_coordinates?.latitude, x.gps_coordinates?.longitude),
    amenities: (x.amenities ?? []).map(String),
    image: httpsOnly(x.images?.[0]?.thumbnail),
    rating: rating ? [Math.round(rating * 20) / 10, num(x.reviews)] : null,
    offers,
  };
}

export function toParams(q) {
  const p = {
    engine: 'google_hotels', q: `hôtels ${q.dest}`, check_in_date: q.from, check_out_date: q.to,
    adults: q.adults, currency: q.currency, gl: 'fr', hl: 'fr',
  };
  // Google compte les bébés de moins d'un an comme ayant un an.
  if (q.kids.length) Object.assign(p, { children: q.kids.length, children_ages: q.kids.map((k) => Math.max(1, k)).join(',') });
  const classes = q.stars.filter((s) => s >= 2);
  if (classes.length) p.hotel_class = classes.join(',');
  if (q.score) p.rating = q.score;
  if (q.min) p.min_price = q.min;
  if (q.max) p.max_price = q.max;
  if (q.cancel) p.free_cancellation = 'true';
  if (q.page) p.next_page_token = q.page;
  return p;
}

export async function searchGoogle(q, key) {
  const url = `https://serpapi.com/search.json?${new URLSearchParams({ ...toParams(q), api_key: key })}`;
  const r = await fetch(url, { signal: AbortSignal.timeout(45_000) });
  if (r.status === 401) throw new UserError('SerpApi refuse la clé du fichier .env.');
  if (r.status === 429) throw new UserError('Le quota SerpApi est atteint pour l’instant.');
  if (!r.ok) throw new Error(`SerpApi ${r.status}`);
  const data = await r.json();
  return { hotels: (data.properties ?? []).map((x) => toHotel(x, q)), next: data.serpapi_pagination?.next_page_token ?? '' };
}
