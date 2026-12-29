import { score } from '../lib/hotels.js';

const W = 800, H = 250, L = 34, R = 14, T = 12, B = 30;

export default function Plot({ hotels, night, format, onOpen }) {
  const list = hotels.filter((h) => score(h) > 0);
  if (list.length < 2) return null;
  const prices = list.map(night).sort((a, b) => a - b);
  // Quelques prix extrêmes ne doivent pas écraser tous les autres points.
  const hi = Math.max(prices[Math.floor((prices.length - 1) * 0.95)] * 1.08, prices[0] + 1);
  const lo = prices[0] * 0.92;
  const floor = Math.min(9, Math.floor(Math.min(...list.map(score))));
  const x = (v) => L + ((Math.min(v, hi) - lo) / (hi - lo)) * (W - L - R);
  const y = (v) => T + ((10 - v) / (10 - floor)) * (H - T - B);
  return (
    <details className="gr"><summary>Graphique des prix et des avis</summary>
      <svg id="plot" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Prix par nuit et avis de chaque hôtel">
        {Array.from({ length: 11 - floor }, (_, i) => floor + i).map((v) => <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--line)" /><text x={L - 8} y={y(v) + 4} textAnchor="end">{v}</text></g>)}
        {[0, 1, 2, 3].map((i) => { const v = lo + ((hi - lo) * (i + 0.5)) / 4; return <text key={i} x={x(v)} y={H - 6} textAnchor="middle">{format(v)}</text>; })}
        {list.map((h) => <circle key={h.id} cx={x(night(h))} cy={y(score(h))} r="6" fill={h.offers.length > 1 ? 'var(--sun)' : 'var(--red)'} stroke="var(--bg)" onClick={() => onOpen(h.id)}><title>{`${h.name}, ${format(night(h))} la nuit`}</title></circle>)}
      </svg>
      <p className="cap">Prix par nuit en bas, avis à gauche. Touchez un point pour voir l'hôtel.<br /><span className="key" style={{ background: 'var(--sun)', marginLeft: 0 }} />plusieurs vendeurs<span className="key" style={{ background: 'var(--red)' }} />un seul vendeur</p>
    </details>
  );
}
