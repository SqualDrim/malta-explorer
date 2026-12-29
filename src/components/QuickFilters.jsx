import { passes } from '../lib/hotels.js';

export default function QuickFilters({ groups, hotels, chosen, onToggle, onClear }) {
  return (
    <div id="fast" role="group" aria-label="Filtres rapides">
      {groups.map((g) => {
        const pool = hotels.filter((h) => passes(h, groups, chosen, g.every ? '' : g.id));
        const options = g.options.map(([key, label, test]) => ({ key, label, count: pool.filter(test).length, on: chosen.includes(key) })).filter((o) => o.count || o.on);
        return options.length > 0 && (
          <div className="fg" key={g.id}><b>{g.label}</b>
            <div>{options.map((o) => (
              <button type="button" className="chip" key={o.key} aria-pressed={o.on} onClick={() => onToggle(o.key)}>{o.label} <small>{o.count}</small></button>
            ))}</div>
          </div>
        );
      })}
      {chosen.length > 0 && <button type="button" className="plain" id="clear" onClick={onClear}>Enlever les filtres rapides</button>}
    </div>
  );
}
