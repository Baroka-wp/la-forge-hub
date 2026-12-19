# La Forge Hub

Site de remise des attestations des Olympiades Nationales d’Intelligence Artificielle (NOAI) 2026 et du bootcamp de préparation IOAI : https://laforge-hub.com

| Adresse | Rôle |
|---|---|
| `/` | Présentation des NOAI 2026, bouton vers les attestations |
| `/attestations` | Retrait d’une attestation avec le numéro de table et le nom (lien direct envoyé aux participants, ne pas changer) |
| `/login` | Connexion de l’administration |
| `/admin/attestations` | Suivi des retraits, import des attestations, export CSV |

Toute autre adresse renvoie vers l’accueil.

Les anciennes parties du site (parcours Python, webinaires, CRM, EMONOS, enquête /opportunite) ont été retirées le 19 décembre 2026. Leur code reste dans l’historique Git, et leurs tables restent dans la base : le schéma Prisma n’a pas changé.

## Lancer en local

```bash
npm ci
VITE_USE_NEON_API=true npm run build
DATABASE_URL=… JWT_SECRET=… npm start   # http://localhost:3000
```

`VITE_USE_NEON_API=true` est nécessaire au build pour que le site parle à l’API (sinon la connexion de l’administration échoue).

## Attestations

- Liste officielle : `data/participants-noai-2026.js`, chargée par `npm run db:seed:attestations`.
- PDF : `npm run db:import:attestations` ou le script `scripts/upload-attestations.mjs` (jeton `ATTESTATIONS_IMPORT_TOKEN`).
- Un compte devient administrateur avec `npm run admin:promote -- adresse@exemple.com`.

## Déploiement

Coolify (application « la-forge-hub »), à chaque push sur `main`, ou `npm run deploy:coolify`.
