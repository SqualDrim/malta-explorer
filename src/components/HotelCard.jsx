import Mark from './Mark.jsx';
import { reviews, score, spread } from '../lib/hotels.js';
import { distance, one } from '../lib/format.js';

export default function HotelCard({ hotel: h, n, format, hit, picked, full, onPick, onMap }) {
  const top = h.offers.at(-1).total;
  const meta = [h.stars > 0 && '★'.repeat(h.stars), h.type].filter(Boolean).join(' · ');
  return (
    <li className={hit ? 'h hit' : 'h'} id={`h-${h.id}`}>
      <div className="who">
        {h.image && <img className="pic" src={h.image} alt={`Photo de ${h.name}`} loading="lazy" referrerPolicy="no-referrer" onError={(e) => { e.currentTarget.hidden = true; }} />}
        <div>
          <h3>{h.name}</h3>
          {meta && <p className="meta">{meta}</p>}
          <p className="meta">{h.away !== null ? `${distance(h.away)} du centre` : h.address}</p>
          {score(h) > 0 && <p className="meta"><span className="note">{one(score(h))}</span>{reviews(h).toLocaleString('fr-FR')} avis, {Object.keys(h.ratings).join(' et ')}</p>}
          {h.amenities.length > 0 && <p className="meta">{h.amenities.slice(0, 6).join(', ')}</p>}
          <Mark hotel={h} />
          <div className="acts">
            <button type="button" className="plain" aria-pressed={picked} disabled={full && !picked} onClick={onPick}>Comparer</button>
            {h.geo && <button type="button" className="plain" onClick={onMap}>Voir sur la carte</button>}
          </div>
        </div>
      </div>
      <div>
        {h.offers.map((o, i) => {
          const Tag = o.url ? 'a' : 'div';
          const best = i === 0 && h.offers.length > 1 && o.total < h.offers[1].total;
          return (
            <Tag key={o.seller} className={best ? 'offer best' : 'offer'} {...(o.url && { href: o.url, target: '_blank', rel: 'noopener noreferrer' })}>
              <b>{format(o.total)}</b><span><u>{o.seller}</u></span><i style={{ width: `${Math.max(6, (o.total / top) * 100)}%` }} />
              <small style={{ gridColumn: '1/-1' }}>{[`${format(o.total / n)} par nuit`, ...o.info, `via ${o.via}`].join(', ')}</small>
            </Tag>
          );
        })}
        {spread(h) >= 1 && <p className="gap">{h.offers[0].seller} : {format(spread(h))} de moins que {h.offers.at(-1).seller}</p>}
      </div>
    </li>
  );
}
