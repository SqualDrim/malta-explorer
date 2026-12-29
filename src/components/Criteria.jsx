const AMENITIES = [['pool', 'Piscine'], ['spa', 'Spa'], ['parking', 'Parking'], ['gym', 'Salle de sport'], ['airConditioning', 'Climatisation'], ['freeWiFi', 'Wi-Fi gratuit'], ['petFriendly', 'Animaux admis'], ['kitchen', 'Cuisine']];
const flip = (list, v) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

export default function Criteria({ form, onChange, onSearch, onReset, ready }) {
  const set = (patch) => onChange({ ...form, ...patch });
  const amount = (key, label) => (
    <label>{label}<input type="number" min="0" inputMode="numeric" value={form[key] || ''} onChange={(e) => set({ [key]: Math.max(0, Math.round(+e.target.value) || 0) })} /></label>
  );
  return (
    <div id="filters">
      <fieldset><legend>Étoiles</legend>
        <div className="pills">
          {[1, 2, 3, 4, 5].map((s) => (
            <label key={s}><input type="checkbox" aria-label={`${s} étoiles`} checked={form.stars.includes(s)} onChange={() => set({ stars: flip(form.stars, s) })} /><span>{s} ★</span></label>
          ))}
        </div>
      </fieldset>
      <fieldset><legend>Avis minimum</legend>
        <div className="pills">
          {[[0, 'Tous'], [7, '7+'], [8, '8+'], [9, '9+']].map(([v, t]) => (
            <label key={v}><input type="radio" name="score" checked={form.score === v} onChange={() => set({ score: v })} /><span>{t}</span></label>
          ))}
        </div>
      </fieldset>
      <fieldset><legend>Budget par nuit</legend><div className="two">{amount('min', 'Min')}{amount('max', 'Max')}</div></fieldset>
      <fieldset><legend>Réservation</legend>
        <label className="chk"><input type="checkbox" checked={form.cancel} onChange={() => set({ cancel: !form.cancel })} />Annulation gratuite</label>
        <label className="chk"><input type="checkbox" checked={form.breakfast} onChange={() => set({ breakfast: !form.breakfast })} />Petit-déjeuner inclus</label>
      </fieldset>
      <fieldset><legend>Équipements</legend>
        {AMENITIES.map(([v, t]) => (
          <label className="chk" key={v}><input type="checkbox" checked={form.amenities.includes(v)} onChange={() => set({ amenities: flip(form.amenities, v) })} />{t}</label>
        ))}
      </fieldset>
      <div className="acts crit">
        <button type="button" className="plain" disabled={!ready} onClick={onSearch}>Appliquer</button>
        <button type="button" className="plain" onClick={onReset}>Effacer</button>
      </div>
    </div>
  );
}
