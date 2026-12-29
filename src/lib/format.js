const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const today = () => iso(new Date());
export function addDays(day, n) {
  const [y, m, d] = day.split('-').map(Number);
  return iso(new Date(y, m - 1, d + n));
}
export function nextFriday(inDays = 28) {
  const d = new Date();
  d.setDate(d.getDate() + inDays);
  d.setDate(d.getDate() + ((5 - d.getDay() + 7) % 7));
  return iso(d);
}
export const nights = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 864e5);
export const money = (v, currency) => v.toLocaleString('fr-FR', { style: 'currency', currency, maximumFractionDigits: 0 });
export const one = (v) => v.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const longDay = (day) => new Date(`${day}T12:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
export const distance = (km) => (km < 1 ? `${Math.max(50, Math.round(km * 20) * 50)} m` : `${km.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} km`);
export const plural = (n, one_, many) => `${n} ${n > 1 ? many : one_}`;
