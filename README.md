# Comparateur d'hôtels, version locale (React)

## Lancer

1. Installez [Node.js](https://nodejs.org) (version 22.12 ou plus récente) si besoin.
2. Dans le Terminal, placez-vous dans ce dossier, puis :

```
npm install
npm run dev
```

La page s'ouvre sur http://localhost:5173. `Ctrl + C` l'arrête. Les fois suivantes, `npm run dev` suffit.

## Activer Google Hotels

Dans la page, colonne « Critères », tout en bas : « Google Hotels : à activer ». Collez votre clé SerpApi et enregistrez.
Elle est écrite dans le fichier `.env` de ce dossier, sur cet ordinateur. Ne partagez pas ce fichier.

Une recherche utilise 3 unités du quota SerpApi. Pour changer ce nombre, ajoutez `GOOGLE_PAGES=1` (jusqu'à 10) dans `.env`.
La même recherche refaite dans les dix minutes ne consomme rien.

## D'où viennent les données

| Donnée | Source | Clé |
|---|---|---|
| Prix, avis, photos | Trivago, accès MCP public | non |
| Prix de Booking.com, Expedia, etc. | Google Hotels par SerpApi | oui |
| Position des lieux | Nominatim (OpenStreetMap) | non |
| Fond de carte | OpenStreetMap | non |

Prévu pour un usage personnel, sur votre ordinateur.

## Organisation

- `server/` : petit serveur local qui interroge les sites et garde la clé
- `src/lib/` : rapprochement des hôtels, catégories, note globale, recherche
- `src/components/` : la page React
- `test/` : `npm test`

## En ligne, en accès privé (Vercel)

Le dossier `api/` fait tourner le même serveur chez [Vercel](https://vercel.com), depuis un dépôt GitHub.
Deux réglages à ajouter dans « Environment Variables », avant le premier déploiement :

- `SITE_PASSWORD` : le mot de passe d'entrée, 12 caractères au moins. Sans lui, le site reste fermé.
- `SERPAPI_KEY` : votre clé SerpApi, pour Google Hotels.

Gardez l'accès privé : les conditions de Trivago ne permettent pas d'afficher ses prix sur un site public.
