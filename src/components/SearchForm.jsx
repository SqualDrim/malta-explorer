import { useState } from 'react';
import { addDays, today } from '../lib/format.js';

const numbers = (n) => Array.from({ length: n }, (_, i) => <option key={i}>{i + 1}</option>);
const parseAges = (text) => (text.match(/\d+/g) ?? []).map(Number).filter((a) => a <= 17).slice(0, 8);

export default function SearchForm({ form, onChange, onSearch, busy }) {
  const [ages, setAges] = useState(form.kids.join(', '));
  const set = (patch) => onChange({ ...form, ...patch });
  return (
    <form className="form" onSubmit={(e) => { e.preventDefault(); onSearch(); }}>
      <label className="c4">Destination
        <input required minLength={2} value={form.dest} onChange={(e) => set({ dest: e.target.value })} placeholder="Ville, quartier, monument, aéroport" autoComplete="off" />
      </label>
      <label className="c2">Arrivée
        <input type="date" required min={today()} value={form.from} onChange={(e) => {
          const from = e.target.value;
          set({ from, to: from && form.to <= from ? addDays(from, 1) : form.to });
        }} />
      </label>
      <label className="c2">Départ
        <input type="date" required min={form.from ? addDays(form.from, 1) : today()} value={form.to} onChange={(e) => set({ to: e.target.value })} />
      </label>
      <label className="c2">Adultes
        <select value={form.adults} onChange={(e) => set({ adults: +e.target.value, rooms: Math.min(form.rooms, +e.target.value) })}>{numbers(10)}</select>
      </label>
      <label className="c2">Chambres
        <select value={form.rooms} onChange={(e) => set({ rooms: +e.target.value })}>{numbers(Math.min(6, form.adults))}</select>
      </label>
      <label className="c4 k">Âges des enfants
        <input inputMode="numeric" placeholder="Aucun, ou par exemple 4, 9" value={ages} onChange={(e) => { setAges(e.target.value); set({ kids: parseAges(e.target.value) }); }} />
      </label>
      <label className="c2">Devise
        <select value={form.currency} onChange={(e) => set({ currency: e.target.value })}>
          {['EUR', 'CHF', 'GBP', 'USD', 'CAD'].map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>
      <button className="go c4 g">{busy ? 'Relancer la recherche' : 'Rechercher'}</button>
    </form>
  );
}
