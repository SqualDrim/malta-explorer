import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { httpsOnly, num, place } from './query.js';

// Accès ouvert par Trivago aux programmes compatibles MCP, sans clé : https://mcp.trivago.com/docs
const URL_MCP = new URL('https://mcp.trivago.com/mcp');
const INFO = {
  freeCancellation: 'annulation gratuite',
  nonRefundable: 'non remboursable',
  breakfastIncluded: 'petit-déjeuner inclus',
  halfBoard: 'demi-pension',
  fullBoard: 'pension complète',
  allInclusive: 'tout compris',
  trivagoMemberExclusive: 'tarif membre',
};

let session = null;
function connect() {
  session ??= (async () => {
    const client = new Client({ name: 'comparateur-hotels-local', version: '1.0.0' });
    client.onclose = () => (session = null);
    await client.connect(new StreamableHTTPClientTransport(URL_MCP));
    return client;
  })();
  session.catch(() => (session = null));
  return session;
}

async function call(args) {
  for (let attempt = 0; ; attempt++) {
    try {
      const client = await connect();
      const result = await client.callTool({ name: 'trivago-accommodation-radius-search', arguments: args }, undefined, { timeout: 45_000 });
      if (result.isError) throw new Error(result.content?.[0]?.text?.slice(0, 300) || 'erreur Trivago');
      return result;
    } catch (e) {
      if (attempt) throw e;
      session = null;
      await new Promise((r) => setTimeout(r, 1200));
    }
  }
}

/** « 1 073€ » → 1073 (l'espace peut être insécable) ; « 1 073,50 € » → 1073.5 */
export function cash(text) {
  let s = String(text ?? '').replace(/[^\d.,]/g, '');
  const cents = s.match(/[.,](\d{1,2})$/);
  s = s.slice(0, cents ? -cents[0].length : undefined).replace(/[.,]/g, '');
  return s ? Number(s + (cents ? '.' + cents[1] : '')) : 0;
}

export function toHotel(x, q) {
  const offers = [];
  for (const d of x.deals ?? []) {
    const ids = (d.price_attributes ?? []).map((a) => a.id);
    const total = cash(d.price_per_stay);
    if (!total || (d.currency && d.currency !== q.currency)) continue;
    if ((q.cancel && !ids.includes('freeCancellation')) || (q.breakfast && !ids.includes('breakfastIncluded'))) continue;
    offers.push({ seller: d.advertiser || 'Trivago', via: 'Trivago', total, url: httpsOnly(d.deal_url), info: ids.map((i) => INFO[i]).filter(Boolean) });
  }
  const rating = num(x.review_rating);
  return {
    source: 'Trivago',
    key: String(x.accommodation_id),
    name: String(x.accommodation_name ?? ''),
    stars: num(x.hotel_rating),
    type: '',
    address: x.distance || '',
    geo: place(x.latitude, x.longitude),
    amenities: String(x.top_amenities ?? '').split(',').map((s) => s.trim()).filter(Boolean),
    image: httpsOnly(x.main_image),
    rating: rating ? [rating, num(String(x.review_count ?? '').replace(/\D/g, ''))] : null,
    offers,
  };
}

export function readList(result) {
  if (Array.isArray(result.structuredContent?.accommodations)) return result.structuredContent.accommodations;
  for (const c of result.content ?? []) {
    if (c.type !== 'text') continue;
    try {
      const data = JSON.parse(c.text);
      if (Array.isArray(data.accommodations)) return data.accommodations;
    } catch {
      // légende de photo, pas du JSON
    }
  }
  return [];
}

export function toArgs(q) {
  const args = {
    latitude: q.latitude, longitude: q.longitude, arrival: q.from, departure: q.to,
    adults: q.adults, rooms: q.rooms, currency: q.currency, country: 'FR', language: 'FR_FR',
  };
  if (q.kids.length) Object.assign(args, { children: q.kids.length, children_ages: q.kids.join('-') });
  const filters = Object.fromEntries(q.amenities.map((a) => [a, true]));
  if (q.cancel) filters.freeCancellation = true;
  if (q.breakfast) filters.breakfastIncluded = true;
  if (Object.keys(filters).length) args.filters = filters;
  if (q.stars.length) args.hotel_rating = Object.fromEntries(q.stars.map((n) => [`${n}star`, true]));
  if (q.score) args.review_rating = { [{ 7: 'rating70', 8: 'rating80', 9: 'rating85' }[q.score]]: true };
  if (q.min || q.max) args.price_range = { minPrice: q.min || null, maxPrice: q.max || null, budgetType: 'PRICE_PER_NIGHT' };
  return args;
}

export async function searchTrivago(q) {
  const list = readList(await call(toArgs(q)));
  return { hotels: list.map((x) => toHotel(x, q)), full: list.length >= 20 };
}
