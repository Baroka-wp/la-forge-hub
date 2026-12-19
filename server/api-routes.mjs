/**
 * Routes HTTP /api/* partagées par :
 * - `server/dev.mjs` (Express + Vite middleware)
 * - `server/prod.mjs` (production)
 * - `vite.config.js` (plugin configureServer quand on lance `vite` seul)
 *
 * Le site se limite à la remise des attestations NOAI 2026 et à leur administration.
 */
import login from '../api/login.js';
import forgotPassword from '../api/forgot-password.js';
import resetPassword from '../api/reset-password.js';
import me from '../api/me.js';
import { lookupCertificates, getCertificateFile } from '../api/attestations.js';
import adminAttestationsImport from '../api/admin-attestations-import.js';
import attestationsSupport from '../api/attestations-support.js';
import adminAttestations from '../api/admin-attestations.js';

/** @param {import('express').Express} app */
export function registerApiRoutes(app) {
  /**
   * Avec Vite en middleware, req.url peut ne plus correspondre au chemin réel ;
   * sans cela, certaines routes ne matchent pas et la requête tombe sur le HTML du SPA.
   */
  app.use((req, res, next) => {
    const raw = req.originalUrl || req.url;
    if (typeof raw === 'string' && raw.startsWith('/api')) {
      req.url = raw.split('?')[0];
    }
    next();
  });

  /** Accès de l'administration. */
  app.post('/api/login', (req, res) => login(req, res));
  app.post('/api/forgot-password', (req, res) => forgotPassword(req, res));
  app.post('/api/reset-password', (req, res) => resetPassword(req, res));
  app.get('/api/me', (req, res) => me(req, res));

  /** Attestations NOAI / Bootcamp IOAI (page publique /attestations). */
  app.post('/api/attestations/lookup', (req, res) => lookupCertificates(req, res));
  app.get('/api/attestations/file', (req, res) => getCertificateFile(req, res));
  app.post('/api/attestations/support', (req, res) => attestationsSupport(req, res));
  app.post('/api/admin/attestations/import', (req, res) => adminAttestationsImport(req, res));
  app.get('/api/admin/attestations', (req, res) => adminAttestations(req, res));
}
