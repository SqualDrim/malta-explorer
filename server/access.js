import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { UserError } from './query.js';

const COOKIE = 'acces';
const DAYS = 30;
const same = (a, b) => timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());

/** Accès par mot de passe pour la version en ligne. Sans mot de passe réglé, tout reste fermé. */
export function createAccess(password) {
  const ready = (password?.length ?? 0) >= 12;
  // Changer le mot de passe déconnecte tout le monde. L'heure de fin est signée avec le reste.
  const sign = (end) => createHmac('sha256', password).update(`acces:${end}`).digest('hex');
  return {
    ready,
    allows(req) {
      if (!ready) return false;
      const value = (req.headers.cookie ?? '').split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1) ?? '';
      const [end, mark = ''] = value.split('.');
      return Number(end) > Date.now() && same(mark, sign(end));
    },
    async open(given, res) {
      if (!ready) throw new UserError('Réglez d’abord SITE_PASSWORD chez l’hébergeur : 12 caractères au moins.');
      await new Promise((r) => setTimeout(r, 700)); // ralentit les essais en série
      if (!same(String(given ?? ''), password)) throw new UserError('Mot de passe incorrect.');
      const end = Date.now() + DAYS * 864e5;
      res.setHeader('Set-Cookie', `${COOKIE}=${end}.${sign(end)}; Path=/; Max-Age=${DAYS * 86400}; HttpOnly; Secure; SameSite=Strict`);
      return { ok: true };
    },
  };
}
