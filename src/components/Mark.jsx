import { CRITERIA } from '../lib/hotels.js';
import { one } from '../lib/format.js';

export default function Mark({ hotel }) {
  const { grades, mark } = hotel;
  const names = (test) => CRITERIA.filter(([k]) => grades[k] !== undefined && test(grades[k])).map((c) => c[1].toLowerCase()).join(', ');
  const good = names((v) => v >= 7);
  const bad = names((v) => v <= 3.5);
  return (
    <div className="mark"><b>{one(mark)}<small>/10</small></b>
      <div><strong>Note globale</strong>
        <ul>{CRITERIA.map(([k, label]) => (
          <li key={k}><span>{label}</span><i><u style={{ width: `${(grades[k] ?? 0) * 10}%` }} /></i><em>{grades[k] === undefined ? 'inconnu' : one(grades[k])}</em></li>
        ))}</ul>
        {(good || bad) && <p>{good && `Points forts : ${good}.`} {bad && `Points faibles : ${bad}.`}</p>}
      </div>
    </div>
  );
}
