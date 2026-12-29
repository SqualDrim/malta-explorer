import { useState } from 'react';
import { post } from '../lib/search.js';

export default function NearForm({ city, near, onNear }) {
  const [text, setText] = useState('');
  const [radius, setRadius] = useState(1);
  const [msg, setMsg] = useState('');
  async function find(e) {
    e.preventDefault();
    setMsg('Recherche du lieu…');
    try {
      const p = await post('place', { text: `${text.trim()}, ${city}` });
      onNear({ ...p, radius });
      setMsg('');
    } catch (x) {
      setMsg(x.message);
    }
  }
  return (
    <>
      <form id="wForm" onSubmit={find}>
        <label>Près d'un lieu ou d'un quartier<input required minLength={2} value={text} onChange={(e) => setText(e.target.value)} placeholder="Gare, musée, quartier, rue" autoComplete="off" /></label>
        <label className="rad">Distance
          <select value={radius} onChange={(e) => { const r = +e.target.value; setRadius(r); if (near) onNear({ ...near, radius: r }); }}>
            <option value={0.5}>500 m</option><option value={1}>1 km</option><option value={2}>2 km</option>
          </select>
        </label>
        <button className="plain">Filtrer autour</button>
        {near && <button type="button" className="plain" onClick={() => onNear(null)}>Enlever {near.name}</button>}
      </form>
      <p className="cap" aria-live="polite">{msg || (near && near.full)}</p>
    </>
  );
}
