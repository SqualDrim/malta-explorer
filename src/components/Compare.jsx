import { low, score } from '../lib/hotels.js';
import { distance, one } from '../lib/format.js';

export default function Compare({ hotels, n, format, onRemove }) {
  const rows = [
    ['Note globale', (h) => `${one(h.mark)}/10`],
    ['Séjour', (h) => `${format(low(h))}, ${h.offers[0].seller}`],
    ['Par nuit', (h) => format(low(h) / n)],
    ['Étoiles', (h) => (h.stars ? '★'.repeat(h.stars) : 'Inconnu')],
    ['Avis', (h) => (score(h) ? one(score(h)) : 'Inconnu')],
    ['Du centre', (h) => (h.away !== null ? distance(h.away) : 'Inconnu')],
    ['Conditions', (h) => h.offers[0].info.join(', ') || 'Non précisées'],
    ['Équipements', (h) => h.amenities.slice(0, 8).join(', ') || 'Inconnus'],
  ];
  return (
    <div id="cmp"><h2>Côte à côte</h2>
      <div className="scroll"><table>
        <thead><tr><th scope="col"><span className="sr">Critère</span></th>{hotels.map((h) => <th scope="col" key={h.id}>{h.name}<br /><button type="button" className="link" onClick={() => onRemove(h.id)}>Retirer</button></th>)}</tr></thead>
        <tbody>{rows.map(([label, get]) => <tr key={label}><th scope="row">{label}</th>{hotels.map((h) => <td key={h.id}>{get(h)}</td>)}</tr>)}</tbody>
      </table></div>
    </div>
  );
}
