import { useState } from 'react';
import { post } from '../lib/search.js';

export default function Login({ ready, onOpen }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  async function submit(e) {
    e.preventDefault();
    setError('');
    try {
      await post('login', { password });
      onOpen();
    } catch (x) {
      setError(x.message);
    }
  }
  return (
    <header className="login">
      <h1>Comparateur d'hôtels</h1>
      {ready ? (
        <form onSubmit={submit}>
          <label>Mot de passe<input type="password" required autoFocus autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
          <button className="go">Entrer</button>
        </form>
      ) : <p>Le mot de passe du site n'est pas encore réglé. Ajoutez SITE_PASSWORD, 12 caractères au moins, chez l'hébergeur, puis relancez le déploiement.</p>}
      {error && <p role="alert">{error}</p>}
    </header>
  );
}
