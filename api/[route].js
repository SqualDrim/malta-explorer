import { createApi } from '../server/api.js';

// Même serveur que sur l'ordinateur, en fonction hébergée. La clé vient des réglages de l'hébergeur.
const api = createApi(process.env, { hosted: true });

export default function handler(req, res) {
  req.url = req.url.replace(/^\/api/, '');
  return api(req, res);
}
