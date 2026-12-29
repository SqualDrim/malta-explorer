/* Rapprochement, catégories et note des hôtels. Aucune dépendance à React. */

export function km(a, b) {
  const rad = Math.PI / 180;
  const x = (b.longitude - a.longitude) * rad * Math.cos(((a.latitude + b.latitude) / 2) * rad);
  const y = (b.latitude - a.latitude) * rad;
  return Math.hypot(x, y) * 6371;
}

/* ---- Rapprochement du même hôtel venu de deux sites, par nom et position ---- */

const STOP = new Set('hotel hotels the by and et de du la le les a an of in spa'.split(' '));
const plain = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);

function tokens(name, city) {
  const skip = new Set(plain(city));
  const all = plain(name);
  const kept = all.filter((w) => !STOP.has(w) && !skip.has(w));
  return new Set(kept.length ? kept : all);
}

export function sameHotel(x, y, city) {
  const d = x.geo && y.geo ? km(x.geo, y.geo) : null;
  if (d > 1.5) return false;
  const a = tokens(x.name, city);
  const b = tokens(y.name, city);
  const shared = [...a].filter((w) => b.has(w)).length;
  if (!shared) return false;
  const ratio = shared / Math.max(a.size, b.size);
  const included = shared === Math.min(a.size, b.size);
  const stars = !x.stars || !y.stars || Math.abs(x.stars - y.stars) <= 1;
  return ratio === 1 || (stars && shared >= 2 && (ratio >= 0.75 || (d !== null && d < 0.2 && included)));
}

/** Une offre par vendeur, la moins chère, puis tri par prix. */
function mergeOffers(a, b) {
  const best = new Map();
  for (const o of [...a, ...b]) {
    const id = o.seller.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
    if (!best.has(id) || o.total < best.get(id).total) best.set(id, o);
  }
  return [...best.values()].sort((x, y) => x.total - y.total);
}

/** Ajoute des résultats à la liste et renvoie une nouvelle liste. */
export function addHotels(hotels, found, city) {
  const list = [...hotels];
  for (const x of found) {
    if (!x.offers.length || !x.name) continue;
    let i = list.findIndex((h) => h.keys[x.source] === x.key);
    if (i < 0) i = list.findIndex((h) => !h.keys[x.source] && sameHotel(h, x, city));
    if (i < 0) {
      const { source, key, rating, ...rest } = x;
      list.push({ ...rest, id: `${source}:${key}`, keys: { [source]: key }, ratings: rating ? { [source]: rating } : {}, offers: mergeOffers(x.offers, []) });
      continue;
    }
    const h = list[i];
    list[i] = {
      ...h,
      stars: h.stars || x.stars,
      type: h.type || x.type,
      address: h.address || x.address,
      geo: h.geo || x.geo,
      image: h.image || x.image,
      amenities: [...new Set([...h.amenities, ...x.amenities])],
      keys: { ...h.keys, [x.source]: x.key },
      ratings: x.rating ? { ...h.ratings, [x.source]: x.rating } : h.ratings,
      offers: mergeOffers(h.offers, x.offers),
    };
  }
  return list;
}

/* ---- Trois catégories ---- */

const ODD_TYPE = /capsule|^auberge|camping|tente|yourte|bateau|péniche|dortoir|cabane|insolite/i;
const ODD_NAME = /capsule|\bhostels?\b|\bostello\b|\balbergue\b|jugendherberge|auberges? de jeunesse|youth|backpack|dortoir|\bdorms?\b|\bpods?\b|sleep ?box|nine ?hours|\bcamping\b|campsite|glamping|houseboat|péniche|love hotel|\byurts?\b|\bigloo|カプセル|ホステル/i;
const FLAT_NAME = /\bapartments?\b|\bappartements?\b|\bapartamentos?\b|\bappartament[io]\b|\bflats?\b|\bstudios?\b|\blofts?\b/i;
const APART = /\bapp?art[ .'’-]?h[ôo]tels?\b|\bcitadines\b|\badagio\b|\bappart.?city\b|\bstaycity\b|\bresidence inn\b|\bstaybridge\b/i;
const HOME_NAME = /guest ?house|\bhomestay\b|\bb ?& ?b\b|bed (and|&) breakfast|chambres? d.h[ôo]tes?|maison d.h[ôo]tes?|\bg[îi]tes?\b|holiday home|vacation (home|rental)|casa vacanze/i;

export function kindOf(h) {
  if (ODD_TYPE.test(h.type) || ODD_NAME.test(h.name)) return 'odd';
  if (APART.test(h.name)) return 'flat';
  // Trivago mêle des logements Airbnb aux hôtels, sans étoiles ni type.
  if (!h.stars && h.offers?.length && h.offers.every((o) => /airbnb/i.test(o.seller))) return 'flat';
  if (/h[ôo]tel|resort/i.test(h.name) || /h[ôo]tel/i.test(h.type)) return 'main';
  if (HOME_NAME.test(h.name)) return 'odd';
  if (FLAT_NAME.test(h.name)) return 'flat';
  return /location/i.test(h.type) ? 'odd' : 'main';
}

export const TABS = {
  main: { label: 'Hôtels', one: 'hôtel', many: 'hôtels', none: 'Aucun hôtel trouvé', note: '' },
  flat: { label: 'Appartements', one: 'appartement ou appart’hôtel', many: 'appartements et appart’hôtels', none: 'Aucun appartement trouvé', note: 'Appartements, studios et appart’hôtels.' },
  odd: { label: 'Spéciaux', one: 'hébergement spécial', many: 'hébergements spéciaux', none: 'Aucun hébergement spécial trouvé', note: 'Maisons d’hôtes, B&B, villas, auberges, capsules, campings et autres lieux atypiques.' },
};

/* ---- Valeurs tirées d'un hôtel ---- */

export const low = (h) => h.offers[0].total;
export const spread = (h) => (h.offers.length < 2 ? -1 : h.offers.at(-1).total - low(h));
export const reviews = (h) => Object.values(h.ratings).reduce((a, r) => a + r[1], 0);
export function score(h) {
  const l = Object.values(h.ratings);
  if (!l.length) return 0;
  const n = l.reduce((a, r) => a + Math.max(1, r[1]), 0);
  return l.reduce((a, r) => a + r[0] * Math.max(1, r[1]), 0) / n;
}
const value = (h) => (score(h) ? (score(h) - 5) / Math.sqrt(low(h)) : -1);

export const SORTS = {
  mark: ['Meilleure note globale', (a, b) => b.mark - a.mark || low(a) - low(b)],
  price: ['Prix croissant', (a, b) => low(a) - low(b)],
  value: ['Rapport note et prix', (a, b) => value(b) - value(a)],
  score: ['Meilleurs avis', (a, b) => score(b) - score(a) || low(a) - low(b)],
  gap: ['Plus grand écart de prix', (a, b) => spread(b) - spread(a)],
  stars: ['Étoiles', (a, b) => b.stars - a.stars || low(a) - low(b)],
  desc: ['Prix décroissant', (a, b) => low(b) - low(a)],
};

/* ---- Note globale sur 10 ----
   Avis, prix, emplacement et équipements, comparés aux autres hôtels de la recherche.
   Une donnée inconnue compte pour 5, ni bonus ni malus. */

export const CRITERIA = [
  ['avis', 'Avis', 3],
  ['prix', 'Prix', 2.5],
  ['lieu', 'Emplacement', 2.5],
  ['infra', 'Équipements', 2],
];
export const DEFAULT_WEIGHTS = { avis: 1, prix: 1, lieu: 1, infra: 1 };
const COMFORT = [[/piscine/, 2], [/spa\b|bien-être/, 1.5], [/parking|stationnement/, 1], [/fitness|salle de sport|remise en forme/, 1.5], [/restaurant/, 1], [/climatis/, 1], [/jardin|terrasse/, 1], [/\bbar\b/, 0.5], [/wi-?fi/, 0.5]];
const ten = (v) => Math.max(0, Math.min(10, v));
const cheaper = (prices, p) => (prices.length < 2 ? 5 : (10 * prices.filter((x) => x > p).length) / (prices.length - 1));

export function gradeAll(hotels, center, weights) {
  const main = hotels.filter((h) => h.kind === 'main');
  const ref = main.length > 1 ? main : hotels;
  const prices = ref.map(low);
  const byStar = {};
  for (const h of ref) (byStar[h.stars] ??= []).push(low(h));
  const away = (h) => (h.geo && center ? km(h.geo, center) : null);
  const ds = hotels.map(away).filter((d) => d !== null).sort((a, b) => a - b);
  const reach = Math.max(2, Math.min(12, (ds[ds.length >> 1] || 2) * 1.5));
  let w = CRITERIA.map(([k, , n]) => n * weights[k]);
  if (!w.some(Boolean)) w = CRITERIA.map((c) => c[2]);
  const sum = w.reduce((a, b) => a + b, 0);

  return hotels.map((h) => {
    const g = {};
    const n = reviews(h);
    // Peu d'avis : la moyenne est ramenée vers 7,5 ; puis 6 vaut 0 et 9,5 vaut 10.
    if (n) g.avis = ten(((score(h) * n + 7.5 * 50) / (n + 50) - 6) / 0.35);
    const mates = byStar[h.stars];
    const all = cheaper(prices, low(h));
    g.prix = ten(h.stars && mates?.length > 5 ? (all + cheaper(mates, low(h))) / 2 : all);
    const d = away(h);
    if (d !== null) g.lieu = ten(10 * Math.exp(-d / reach));
    const text = h.amenities.join('|').toLowerCase();
    const comfort = text ? ten(COMFORT.reduce((a, [re, v]) => a + (re.test(text) ? v : 0), 0) * 1.1) : null;
    const stars = h.stars ? h.stars * 2 : null;
    if (comfort !== null || stars !== null) g.infra = ((comfort ?? 5) + (stars ?? 5)) / 2;
    const mark = Math.round((CRITERIA.reduce((a, [k], i) => a + w[i] * (g[k] ?? 5), 0) / sum) * 10) / 10;
    return { ...h, away: d, grades: g, mark };
  });
}

/* ---- Filtres rapides : au choix dans un groupe, cumulés entre groupes ---- */

const nice = (v) => {
  const step = v >= 200 ? 50 : v >= 60 ? 10 : 5;
  return Math.round(v / step) * step;
};
export function priceSteps(nightly) {
  const p = [...nightly].sort((a, b) => a - b);
  const at = (f) => nice(p[Math.floor(p.length * f)] || 0);
  const c = [at(0.25), at(0.5), at(0.75)];
  return c[0] && c[0] < c[1] && c[1] < c[2] ? c : null;
}

export function quickFilters({ steps, night, format, near }) {
  const has = (h, info) => h.offers.some((o) => o.info.includes(info));
  const groups = [
    { id: 'place', label: 'Emplacement', options: [
      ['c1', 'À moins de 1 km du centre', (h) => h.away !== null && h.away <= 1],
      ['c3', 'À moins de 3 km du centre', (h) => h.away !== null && h.away <= 3],
      ...(near ? [['near', `Près de ${near.name}`, (h) => !!h.geo && km(h.geo, near) <= near.radius]] : []),
    ] },
  ];
  if (steps) {
    const [a, b, c] = steps;
    groups.push({ id: 'price', label: 'Prix par nuit', options: [
      ['p0', `Moins de ${format(a)}`, (h) => night(h) < a],
      ['p1', `${format(a)} à ${format(b)}`, (h) => night(h) >= a && night(h) < b],
      ['p2', `${format(b)} à ${format(c)}`, (h) => night(h) >= b && night(h) < c],
      ['p3', `${format(c)} et plus`, (h) => night(h) >= c],
    ] });
  }
  groups.push(
    { id: 'stars', label: 'Étoiles', options: [2, 3, 4, 5].map((n) => [`s${n}`, `${n} étoiles`, (h) => h.stars === n]) },
    { id: 'mark', label: 'Note globale', options: [6, 7, 8].map((n) => [`g${n}`, `${n} et plus`, (h) => h.mark >= n]) },
    { id: 'score', label: 'Avis voyageurs', options: [8, 9].map((n) => [`n${n}`, `${n} et plus`, (h) => score(h) >= n]) },
    { id: 'plus', label: 'Avantages', every: true, options: [
      ['many', 'Plusieurs vendeurs', (h) => h.offers.length > 1],
      ['free', 'Annulation gratuite', (h) => has(h, 'annulation gratuite')],
      ['bf', 'Petit-déjeuner inclus', (h) => has(h, 'petit-déjeuner inclus')],
    ] },
  );
  return groups;
}

export function passes(h, groups, chosen, skip) {
  return groups.every(({ id, every, options }) => {
    if (id === skip) return true;
    const on = options.filter(([key]) => chosen.includes(key));
    if (!on.length) return true;
    return every ? on.every((o) => o[2](h)) : on.some((o) => o[2](h));
  });
}
