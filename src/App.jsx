import { useEffect, useMemo, useRef, useState } from 'react';
import Login from './components/Login.jsx';
import SearchForm from './components/SearchForm.jsx';
import Criteria from './components/Criteria.jsx';
import GoogleKey from './components/GoogleKey.jsx';
import QuickFilters from './components/QuickFilters.jsx';
import MapView from './components/MapView.jsx';
import NearForm from './components/NearForm.jsx';
import Weights from './components/Weights.jsx';
import Plot from './components/Plot.jsx';
import Compare from './components/Compare.jsx';
import HotelCard from './components/HotelCard.jsx';
import { DEFAULT_WEIGHTS, gradeAll, kindOf, low, passes, priceSteps, quickFilters, SORTS, TABS } from './lib/hotels.js';
import { addDays, longDay, money, nextFriday, nights, plural, today } from './lib/format.js';
import { runSearch } from './lib/search.js';
import { useStored } from './lib/useStored.js';

const PAGE = 20;
const firstDay = nextFriday();
const EMPTY = { stars: [], score: 0, min: 0, max: 0, cancel: false, breakfast: false, amenities: [] };
const FORM = { dest: '', from: firstDay, to: addDays(firstDay, 2), adults: 2, rooms: 1, kids: [], currency: 'EUR', ...EMPTY };

export default function App() {
  const [form, setForm] = useStored('hotels-form', FORM);
  const [weights, setWeights] = useStored('hotels-weights', DEFAULT_WEIGHTS);
  const [config, setConfig] = useState({ google: false, googlePages: 3 });
  const [asked, setAsked] = useState(null);
  const [data, setData] = useState({ hotels: [], place: null, notes: [] });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('main');
  const [chosen, setChosen] = useState([]);
  const [near, setNear] = useState(null);
  const [name, setName] = useState('');
  const [sort, setSort] = useState('price');
  const [shown, setShown] = useState(PAGE);
  const [picked, setPicked] = useState([]);
  const [focus, setFocus] = useState(null);
  const run = useRef(null);

  useEffect(() => {
    loadConfig();
    // Des dates passées, gardées d'une visite précédente, sont remplacées.
    setForm((f) => (f.from < today() ? { ...f, from: FORM.from, to: FORM.to } : f));
    return () => run.current?.abort.abort();
  }, []);

  const loadConfig = () => fetch('/api/config').then((r) => r.json()).then(setConfig).catch(() => {});

  async function search(next = form) {
    run.current?.abort.abort();
    const abort = new AbortController();
    const mine = (run.current = { abort, job: null });
    const live = () => run.current === mine && !abort.signal.aborted;
    setForm(next);
    setAsked(next);
    setBusy(true);
    setError('');
    setData({ hotels: [], place: null, notes: [] });
    setTab('main');
    setChosen([]);
    setNear(null);
    setPicked([]);
    setFocus(null);
    setShown(PAGE);
    try {
      mine.job = await runSearch(next, config, (d) => live() && setData(d), abort.signal);
      if (live()) await mine.job.more();
    } catch (e) {
      if (live()) setError(e.message);
    }
    if (live()) setBusy(false);
  }

  async function searchMore() {
    const mine = run.current;
    setBusy(true);
    try {
      await mine.job.more();
    } catch (e) {
      if (run.current === mine) setError(e.message);
    }
    if (run.current === mine) setBusy(false);
  }

  const n = asked ? nights(asked.from, asked.to) : 1;
  const currency = asked?.currency ?? 'EUR';
  const night = (h) => low(h) / n;
  const format = (v) => money(v, currency);

  const graded = useMemo(
    () => gradeAll(data.hotels.map((h) => ({ ...h, kind: kindOf(h) })), data.place, weights),
    [data.hotels, data.place, weights],
  );
  const counts = useMemo(() => {
    const c = { main: 0, flat: 0, odd: 0 };
    for (const h of graded) c[h.kind]++;
    return c;
  }, [graded]);
  const inTab = useMemo(
    () => graded.filter((h) => h.kind === tab && h.name.toLowerCase().includes(name.trim().toLowerCase())),
    [graded, tab, name],
  );
  // Les tranches de prix restent fixes tant que l'une d'elles est cochée.
  const steps = useRef(null);
  if (!chosen.some((c) => /^p\d$/.test(c))) steps.current = priceSteps(graded.filter((h) => h.kind === tab).map(night));
  const groups = quickFilters({ steps: steps.current, night, format, near });
  const visible = inTab.filter((h) => passes(h, groups, chosen)).sort(SORTS[sort][1]);

  const change = (setter) => (v) => {
    setter(v);
    setShown(PAGE);
  };
  const toggle = change((key) => setChosen((c) => (c.includes(key) ? c.filter((x) => x !== key) : [...c, key])));
  const pick = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length < 4 ? [...p, id] : p));

  function showInList(id) {
    const i = visible.findIndex((h) => h.id === id);
    if (i < 0) return;
    if (i >= shown) setShown(i + 5);
    setFocus({ id });
    setTimeout(() => document.getElementById(`h-${id}`)?.scrollIntoView({ block: 'center' }), 50);
  }
  function showOnMap(id) {
    setFocus({ id, map: true });
    document.getElementById('map')?.scrollIntoView({ block: 'center' });
  }

  if (config.locked) return <Login ready={config.ready} onOpen={loadConfig} />;

  const info = TABS[tab];
  const total = graded.length;
  return (
    <>
      <header>
        <h1>Comparateur d'hôtels</h1>
        <p>Les prix de plusieurs vendeurs comparés en direct, hôtel par hôtel.</p>
        <SearchForm form={form} onChange={setForm} onSearch={() => search()} busy={busy} />
      </header>
      <main>
        <details open={window.innerWidth > 940} id="fd">
          <summary>Critères</summary>
          <Criteria form={form} onChange={setForm} onSearch={() => search()} onReset={() => setForm({ ...form, ...EMPTY })} ready={!!form.dest.trim()} />
          {config.canSetKey && <GoogleKey active={config.google} onSaved={() => setConfig((c) => ({ ...c, google: true }))} />}
        </details>
        <section aria-label="Résultats">
          {error && <p className="warn" role="alert">{error}</p>}
          {!asked && (
            <div className="empty">
              <h2>Où partez-vous ?</h2>
              <p>Indiquez une destination et vos dates, puis lancez la recherche.</p>
              <div className="acts">
                {['Paris', 'Rome', 'Lisbonne', 'Barcelone'].map((dest) => (
                  <button key={dest} type="button" className="plain" onClick={() => search({ ...form, dest })}>{dest}</button>
                ))}
              </div>
            </div>
          )}
          {data.notes.map((t) => <p className="warn" key={t}>{t}</p>)}
          {asked && data.place && (
            <>
              <section id="ia" aria-label="Carte">
                <h2>Où loger à {data.place.name}</h2>
                <p className="status">{data.place.full}</p>
                <MapView hotels={visible} center={data.place} near={near} focus={focus} night={night} format={format} onOpen={showInList} />
                <NearForm city={data.place.name} near={near} onNear={(p) => {
                  setNear(p);
                  setChosen((c) => (p ? [...new Set([...c, 'near'])] : c.filter((x) => x !== 'near')));
                }} />
              </section>
              {total > 0 && <QuickFilters groups={groups} hotels={inTab} chosen={chosen} onToggle={toggle} onClear={() => setChosen([])} />}
              <div id="kind" role="group" aria-label="Catégorie d'hébergement">
                {Object.entries(TABS).map(([k, t]) => (
                  <button key={k} type="button" className="chip" aria-pressed={k === tab} onClick={() => { setTab(k); setChosen(chosen.filter((c) => c === 'near')); setShown(PAGE); }}>
                    {t.label} ({counts[k]})
                  </button>
                ))}
                {info.note && <p className="cap">{info.note}</p>}
              </div>
              <div className="top">
                <h2 aria-live="polite">
                  {visible.length ? `${visible.length}${visible.length < counts[tab] ? ` sur ${counts[tab]}` : ''} ${counts[tab] > 1 ? info.many : info.one}` : busy ? 'Recherche en cours…' : info.none}
                </h2>
                <label>Nom de l'hôtel<input value={name} onChange={(e) => change(setName)(e.target.value)} autoComplete="off" /></label>
                <label>Trier par
                  <select value={sort} onChange={(e) => change(setSort)(e.target.value)}>
                    {Object.entries(SORTS).map(([k, [label]]) => <option key={k} value={k}>{label}</option>)}
                  </select>
                </label>
              </div>
              <p className="status">
                {longDay(asked.from)} au {longDay(asked.to)}, {plural(n, 'nuit', 'nuits')}. Prix de tout le séjour pour {plural(asked.adults, 'adulte', 'adultes')}
                {asked.kids.length > 0 && ` et ${plural(asked.kids.length, 'enfant', 'enfants')}`}, {plural(asked.rooms, 'chambre', 'chambres')}.
              </p>
              <Weights weights={weights} onChange={setWeights} />
              {(busy || run.current?.job?.canMore()) && (
                <div id="deep">
                  <span aria-live="polite">{busy ? `${plural(total, 'adresse trouvée', 'adresses trouvées')}, la recherche continue…` : `${total} adresses trouvées, et il peut en rester.`}</span>
                  {!busy && <button type="button" className="plain" onClick={searchMore}>Chercher encore plus d'hôtels</button>}
                </div>
              )}
              {visible.length > 1 && <Plot hotels={visible} night={night} format={format} onOpen={showInList} />}
              {picked.length > 0 && <Compare hotels={graded.filter((h) => picked.includes(h.id))} n={n} format={format} onRemove={pick} />}
              <ul id="list">
                {visible.slice(0, shown).map((h) => (
                  <HotelCard key={h.id} hotel={h} n={n} format={format} hit={focus?.id === h.id && !focus.map} picked={picked.includes(h.id)} full={picked.length >= 4} onPick={() => pick(h.id)} onMap={() => showOnMap(h.id)} />
                ))}
              </ul>
              {visible.length > shown && <button type="button" className="plain" onClick={() => setShown(shown + PAGE)}>Afficher plus d'hôtels</button>}
            </>
          )}
          {asked && !data.place && busy && <p className="status">Recherche de {asked.dest}…</p>}
        </section>
      </main>
      <footer>
        <p>Prix fournis par Trivago{config.google && ' et Google Hotels'}. Les chambres, les conditions et la taxe de séjour peuvent différer d'un vendeur à l'autre : vérifiez sur le site avant de réserver.</p>
        <p>Lieux : Nominatim. Carte : © les contributeurs d'OpenStreetMap.</p>
      </footer>
    </>
  );
}
