export class UserError extends Error {}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const CURRENCIES = ['EUR', 'CHF', 'GBP', 'USD', 'CAD'];
export const AMENITIES = ['airConditioning', 'freeWiFi', 'gym', 'kitchen', 'parking', 'petFriendly', 'pool', 'spa'];

const int = (v, min, max, fallback) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= min && n <= max ? n : fallback;
};

/** Ne garde que les champs connus, avec des valeurs sûres. */
export function checkQuery(b) {
  if (!DAY.test(b.from) || !DAY.test(b.to) || b.from >= b.to) throw new UserError('Dates invalides.');
  const latitude = Number(b.latitude);
  const longitude = Number(b.longitude);
  if (!(Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180)) throw new UserError('Lieu invalide.');
  const adults = int(b.adults, 1, 20, 2);
  return {
    dest: String(b.dest ?? '').trim().slice(0, 200),
    latitude,
    longitude,
    from: b.from,
    to: b.to,
    adults,
    rooms: Math.min(int(b.rooms, 1, 6, 1), adults),
    kids: (Array.isArray(b.kids) ? b.kids : []).map((k) => int(k, 0, 17, null)).filter((k) => k !== null).slice(0, 8),
    currency: CURRENCIES.includes(b.currency) ? b.currency : 'EUR',
    stars: (Array.isArray(b.stars) ? b.stars : []).filter((s) => [1, 2, 3, 4, 5].includes(s)),
    score: [7, 8, 9].includes(b.score) ? b.score : 0,
    min: int(b.min, 1, 100_000, 0),
    max: int(b.max, 1, 100_000, 0),
    cancel: b.cancel === true,
    breakfast: b.breakfast === true,
    amenities: (Array.isArray(b.amenities) ? b.amenities : []).filter((a) => AMENITIES.includes(a)),
  };
}

export const nights = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 864e5);
export const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
export const httpsOnly = (u) => (/^https:\/\//.test(u || '') ? u : '');
export function place(lat, lon) {
  const latitude = Number(lat);
  const longitude = Number(lon);
  return lat != null && lon != null && Number.isFinite(latitude) && Number.isFinite(longitude) && (latitude || longitude)
    ? { latitude, longitude }
    : null;
}
