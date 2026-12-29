import { CRITERIA } from '../lib/hotels.js';

export default function Weights({ weights, onChange }) {
  return (
    <details className="gr">
      <summary>Régler la note globale et voir son calcul</summary>
      <p className="cap">Elle va de 0 à 10 et compare chaque adresse aux hôtels de votre recherche, donc elle peut bouger quand d'autres arrivent. <b>Avis</b> : moyenne des sites, plus sûre avec beaucoup d'avis. <b>Prix</b> : 10 pour le moins cher. <b>Emplacement</b> : distance au centre. <b>Équipements</b> : étoiles, piscine, spa, parking, etc. Une information inconnue compte pour 5.</p>
      <div className="wts">
        {CRITERIA.map(([k, label]) => (
          <label key={k}>{label}
            <select value={weights[k]} onChange={(e) => onChange({ ...weights, [k]: +e.target.value })}>
              <option value={0}>Ne compte pas</option><option value={0.5}>Compte peu</option><option value={1}>Normal</option><option value={2}>Compte beaucoup</option>
            </select>
          </label>
        ))}
      </div>
    </details>
  );
}
