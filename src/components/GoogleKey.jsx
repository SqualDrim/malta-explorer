import { useState } from 'react';
import { post } from '../lib/search.js';

/** La clé est écrite dans le fichier .env de cet ordinateur ; la page ne peut pas la relire. */
export default function GoogleKey({ active, onSaved }) {
  const [key, setKey] = useState('');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  async function save(e) {
    e.preventDefault();
    setError('');
    try {
      await post('key', { key: key.trim() });
      setKey('');
      setSaved(true);
      onSaved();
    } catch (x) {
      setError(x.message);
    }
  }
  return (
    <details className="gr" id="gkey">
      <summary>Google Hotels : {active ? 'activé' : 'à activer'}</summary>
      <form onSubmit={save}>
        <label>Clé SerpApi<input type="password" value={key} onChange={(e) => setKey(e.target.value)} required autoComplete="off" /></label>
        <button className="plain">{active ? 'Remplacer la clé' : 'Enregistrer la clé'}</button>
      </form>
      {error && <p className="warn" role="alert">{error}</p>}
      {saved && <p className="cap" role="status">Clé enregistrée. Relancez votre recherche.</p>}
      <p className="cap">Elle reste sur cet ordinateur, dans le fichier .env. Une clé gratuite se crée sur <a href="https://serpapi.com" target="_blank" rel="noopener noreferrer">serpapi.com</a>.</p>
    </details>
  );
}
