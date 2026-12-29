import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as trivago from '../server/trivago.js';
import * as google from '../server/google.js';
import { checkQuery } from '../server/query.js';
import { saveKey } from '../server/key.js';
import { addHotels, DEFAULT_WEIGHTS, gradeAll, kindOf, low, sameHotel } from '../src/lib/hotels.js';
import { priceBands } from '../src/lib/search.js';

const q = checkQuery({ dest: 'Lisbonne', latitude: 38.71, longitude: -9.14, from: '2027-02-12', to: '2027-02-15', adults: 2, kids: [0, 7], stars: [4], max: 200 });

test('prix écrits en toutes lettres', () => {
  assert.equal(trivago.cash('1\u202f073€'), 1073);
  assert.equal(trivago.cash('146€'), 146);
  assert.equal(trivago.cash('1 073,50 €'), 1073.5);
  assert.equal(trivago.cash('$1,073'), 1073);
  assert.equal(trivago.cash(''), 0);
});

test('un hôtel Trivago garde toutes ses offres', () => {
  const h = trivago.toHotel({ accommodation_id: '1', accommodation_name: 'Eurostars', hotel_rating: 4, review_rating: '9.4', review_count: '2,736', latitude: 38.7, longitude: -9.1, main_image: 'http://x/a.jpg', deals: [
    { advertiser: 'Eurostars', price_per_stay: '444€', currency: 'EUR', deal_url: 'javascript:alert(1)', price_attributes: [{ id: 'nonRefundable' }] },
    { advertiser: 'Agoda', price_per_stay: '439€', currency: 'EUR', deal_url: 'https://www.trivago.fr/x', price_attributes: [{ id: 'freeCancellation' }] },
  ] }, q);
  assert.equal(h.offers.length, 2);
  assert.deepEqual(h.rating, [9.4, 2736]);
  assert.equal(h.offers[0].url, '');
  assert.equal(h.image, '');
  assert.equal(trivago.toHotel({ deals: [{ price_per_stay: '444€', price_attributes: [] }] }, { ...q, cancel: true }).offers.length, 0);
});

test('paramètres envoyés', () => {
  assert.equal(trivago.toArgs(q).children_ages, '0-7');
  assert.deepEqual(trivago.toArgs(q).hotel_rating, { '4star': true });
  assert.equal(google.toParams(q).children_ages, '1,7');
  assert.equal(google.toParams(q).max_price, 200);
  assert.throws(() => checkQuery({ from: '2027-02-15', to: '2027-02-12' }));
});

test('un hôtel Google : prix du séjour et avis sur 10', () => {
  const h = google.toHotel({ name: 'X', type: 'hotel', overall_rating: 4.5, reviews: 10, extracted_hotel_class: 4, prices: [{ source: 'Booking.com', rate_per_night: { extracted_lowest: 100 } }, { source: 'Expedia', total_rate: { extracted_lowest: 290 } }] }, q);
  assert.deepEqual(h.offers.map((o) => o.total), [300, 290]);
  assert.equal(h.rating[0], 9);
  assert.equal(google.toHotel({ name: 'Y', rate_per_night: { extracted_lowest: 50 } }, q).offers[0].total, 150);
});

const hotel = (source, key, name, total, more = {}) => ({ source, key, name, stars: 4, type: '', address: '', geo: { latitude: 38.71, longitude: -9.14 }, amenities: [], image: '', rating: [8, 100], offers: [{ seller: 'Agoda', via: source, total, url: '', info: [] }], ...more });

test('même hôtel sur deux sites : une ligne, le vendeur le moins cher', () => {
  let l = addHotels([], [hotel('Trivago', '1', 'Hotel Mundial', 300)], 'Lisbonne');
  l = addHotels(l, [hotel('Trivago', '1', 'Hotel Mundial', 300), hotel('Google Hotels', 'a', 'Mundial', 280), hotel('Google Hotels', 'b', 'Avenida Palace', 500)], 'Lisbonne');
  assert.equal(l.length, 2);
  assert.equal(low(l[0]), 280);
  assert.equal(l[0].offers.length, 1);
  assert.equal(Object.keys(l[0].ratings).length, 2);
  assert.equal(sameHotel(hotel('a', '1', 'ホテル東京', 1), hotel('b', '2', '東横イン', 1), 'Tokyo'), false);
});

test('catégories', () => {
  const k = (name, type = '') => kindOf({ name, type });
  assert.equal(k('Ibis Paris'), 'main');
  assert.equal(k('Citadines Les Halles', 'Hôtel'), 'flat');
  assert.equal(k('Alfama Apartments'), 'flat');
  assert.equal(k('Capsule Inn'), 'odd');
  assert.equal(kindOf({ name: 'Vue imprenable', type: '', stars: 0, offers: [{ seller: 'Airbnb' }] }), 'flat');
  assert.equal(k('Belle vue', 'Location de vacances'), 'odd');
});

test('note entre 0 et 10, poids nuls acceptés', () => {
  const l = [100, 200, 300].map((p, i) => ({ ...addHotels([], [hotel('Trivago', String(i), 'H' + i, p)], '')[0], kind: 'main' }));
  const g = gradeAll(l, { latitude: 38.71, longitude: -9.14 }, DEFAULT_WEIGHTS);
  assert.ok(g[0].mark > g[1].mark && g[1].mark > g[2].mark);
  assert.ok(g.every((h) => h.mark >= 0 && h.mark <= 10));
  assert.equal(gradeAll(l, null, { avis: 0, prix: 0, lieu: 0, infra: 0 })[0].mark > 0, true);
});

test('les tranches de prix couvrent tout et finissent', () => {
  const all = Array.from({ length: 400 }, (_, i) => 40 + i * 0.7);
  const bands = priceBands({ min: 0, max: 0 }, all.slice(0, 25));
  const seen = new Set();
  let calls = 0;
  while (bands.left() && calls < 500) {
    calls++;
    const b = bands.take();
    const hit = all.filter((p) => p >= b[0] && (!b[1] || p <= b[1])).slice(0, 25);
    hit.forEach((p) => seen.add(p));
    if (hit.length >= 20) bands.split(b, hit);
  }
  assert.equal(seen.size, 400);
  assert.ok(calls < 100, String(calls));
});

test('la clé est écrite sans perdre le reste du fichier', async () => {
  const file = join(await mkdtemp(join(tmpdir(), 'cle-')), '.env');
  await writeFile(file, 'GOOGLE_PAGES=2\nSERPAPI_KEY=\n');
  await saveKey('a'.repeat(64), file);
  assert.equal(await readFile(file, 'utf8'), `GOOGLE_PAGES=2\nSERPAPI_KEY=${'a'.repeat(64)}\n`);
  await assert.rejects(saveKey('x\nY=1', file));
});
