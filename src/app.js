/**
 * La Forge Hub, version réduite : la remise des attestations NOAI 2026.
 *
 * Pages :
 *  - /                 présentation des NOAI 2026 et accès aux attestations
 *  - /attestations     retrait des attestations (lien direct, inchangé)
 *  - /login, /forgot-password, /reset-password   accès de l'administration
 *  - /admin/attestations   suivi et import des attestations
 * Toute autre adresse renvoie vers l'accueil.
 */
import { getSession, signIn, signOut, requestPasswordReset, resetPassword, onAuthChange } from './api.js';
import { PLATFORM_BRAND } from './seed-data.js';
import { renderAdminAttestationsHtml, bindAdminAttestationsPage } from './admin-attestations.js';
import { pushLoading, popLoading, withLoading } from './loader.js';
import { renderAttestationsPageHtml, bindAttestationsPage } from './attestations.js';
import { applySeoMeta } from './seo.js';

/** Titre de l'onglet et balises de partage. */
function setMeta(meta) {
  document.title = meta.title;
  applySeoMeta(meta);
}

const HOME_TITLE = 'La Forge Hub — Olympiades Nationales d’Intelligence Artificielle 2026';
const HOME_DESCRIPTION =
  'Retrait des attestations de participation aux Olympiades Nationales d’Intelligence Artificielle 2026 et au bootcamp de préparation IOAI.';

let currentUser = null;

export function navigate(path) {
  const base = path.startsWith('/') ? path : `/${path}`;
  window.history.pushState({}, '', base);
  render();
}

function redirect(path) {
  window.history.replaceState({}, '', path);
  render();
}

function matchRoute() {
  const path = window.location.pathname.replace(/\/$/, '') || '/';
  const parts = path.split('/').filter(Boolean);
  if (parts.length === 0) return { name: 'home' };
  if (parts[0] === 'attestations' && parts.length === 1) return { name: 'attestations' };
  if (parts[0] === 'login') return { name: 'login' };
  if (parts[0] === 'forgot-password') return { name: 'forgot-password' };
  if (parts[0] === 'reset-password') return { name: 'reset-password' };
  if (parts[0] === 'admin') return { name: 'admin-attestations', canonical: parts[1] === 'attestations' && parts.length === 2 };
  return { name: 'gone' };
}

function bindRouter() {
  document.body.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-router]');
    if (!a) return;
    const href = a.getAttribute('href');
    if (!href || href.startsWith('http') || href.startsWith('mailto:')) return;
    e.preventDefault();
    navigate(href);
  });
  document.body.addEventListener('click', async (e) => {
    if (!e.target.closest('#btnLogout')) return;
    e.preventDefault();
    await signOut();
    currentUser = null;
    navigate('/');
  });
  window.addEventListener('popstate', () => render());
}

function escapeHtml(s) {
  if (!s) return '';
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Page sobre aux couleurs de la page des attestations. */
function noaiFrame(inner) {
  return `
    <div class="noai-page">
      <div class="noai-sheet">
        <div class="noai-banner">
          <img src="/noai-banner.png" alt="Olympiades Nationales d'Intelligence Artificielle" />
        </div>
        ${inner}
      </div>
    </div>`;
}

function renderHome() {
  return noaiFrame(`
    <div class="noai-body">
      <h1 class="noai-title">Olympiades Nationales d’Intelligence Artificielle 2026</h1>
      <div class="noai-rule" aria-hidden="true"></div>
      <p class="noai-lead">
        La Forge Hub a accompagné les Olympiades Nationales d’Intelligence Artificielle 2026
        et le bootcamp de préparation aux Olympiades Internationales (IOAI).
      </p>
      <p class="noai-note">
        Les participants peuvent récupérer ici leur attestation officielle avec leur numéro
        de table et leur nom.
      </p>
      <div class="noai-actions">
        <a data-router href="/attestations" class="noai-btn noai-btn-primary">Retirer mon attestation</a>
      </div>
    </div>`);
}

function authFrame(inner) {
  return `<main id="main-content" class="site-main">${inner}</main>`;
}

function renderLogin() {
  const passwordReset = new URLSearchParams(window.location.search).get('password-reset') === 'success';
  return authFrame(`
    <section class="auth-panel">
      <h1 class="h1">Administration</h1>
      <p class="muted">Espace réservé à la gestion des attestations.</p>
      ${passwordReset ? '<p class="auth-success" role="status">Votre mot de passe a été modifié. Vous pouvez maintenant vous connecter.</p>' : ''}
      <form id="authForm" class="form-stack">
        <label>E-mail<input type="email" name="email" autocomplete="email" required /></label>
        <label>Mot de passe<input type="password" name="password" autocomplete="current-password" required minlength="6" /></label>
        <p class="auth-help"><a data-router href="/forgot-password">Mot de passe oublié ?</a></p>
        <p id="authError" class="form-error" role="alert"></p>
        <button type="submit" class="btn btn-primary btn-block">Se connecter</button>
      </form>
      <p class="text-center muted"><a data-router href="/">Retour à l’accueil</a></p>
    </section>`);
}

function bindLoginForm() {
  const form = document.getElementById('authForm');
  const err = document.getElementById('authError');
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    err.textContent = '';
    const fd = new FormData(form);
    const res = await signIn(String(fd.get('email') || '').trim(), String(fd.get('password') || ''));
    if (!res.ok) {
      err.textContent = res.error || 'Erreur';
      return;
    }
    await refreshUser();
    navigate('/admin/attestations');
  });
}

function renderForgotPassword() {
  return authFrame(`
    <section class="auth-panel">
      <h1 class="h1">Mot de passe oublié</h1>
      <p class="muted">Indiquez l’adresse e-mail de votre compte. Nous vous enverrons un lien valable 30 minutes.</p>
      <form id="forgotPasswordForm" class="form-stack">
        <label>E-mail<input type="email" name="email" autocomplete="email" required /></label>
        <p id="authError" class="form-error" role="alert"></p>
        <button type="submit" class="btn btn-primary btn-block">Envoyer le lien</button>
      </form>
      <p class="text-center muted"><a data-router href="/login">Retour à la connexion</a></p>
    </section>`);
}

function bindForgotPasswordForm() {
  const form = document.getElementById('forgotPasswordForm');
  const message = document.getElementById('authError');
  if (!form) return;
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    message.textContent = '';
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    const email = String(new FormData(form).get('email') || '').trim();
    try {
      const result = await requestPasswordReset(email);
      message.textContent = result.ok ? result.message : result.error;
      message.classList.toggle('is-success', result.ok);
    } catch {
      message.textContent = 'Connexion impossible. Réessayez.';
      message.classList.remove('is-success');
    } finally {
      button.disabled = false;
    }
  });
}

function renderResetPassword() {
  const token = new URLSearchParams(window.location.search).get('token') || '';
  if (!/^[a-f0-9]{64}$/i.test(token)) {
    return authFrame(`<section class="auth-panel"><h1 class="h1">Lien invalide</h1><p class="muted">Ce lien de réinitialisation est incomplet ou invalide.</p><a data-router class="btn btn-primary btn-block" href="/forgot-password">Demander un nouveau lien</a></section>`);
  }
  return authFrame(`
    <section class="auth-panel">
      <h1 class="h1">Nouveau mot de passe</h1>
      <p class="muted">Choisissez un mot de passe d’au moins 8 caractères.</p>
      <form id="resetPasswordForm" class="form-stack">
        <label>Nouveau mot de passe<input type="password" name="password" autocomplete="new-password" required minlength="8" /></label>
        <label>Confirmer le mot de passe<input type="password" name="confirmation" autocomplete="new-password" required minlength="8" /></label>
        <p id="authError" class="form-error" role="alert"></p>
        <button type="submit" class="btn btn-primary btn-block">Changer le mot de passe</button>
      </form>
    </section>`);
}

function bindResetPasswordForm() {
  const form = document.getElementById('resetPasswordForm');
  const message = document.getElementById('authError');
  if (!form) return;
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    message.textContent = '';
    const data = new FormData(form);
    const password = String(data.get('password') || '');
    if (password !== String(data.get('confirmation') || '')) {
      message.textContent = 'Les deux mots de passe ne correspondent pas.';
      return;
    }
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      const token = new URLSearchParams(window.location.search).get('token') || '';
      const result = await resetPassword(token, password);
      if (!result.ok) {
        message.textContent = result.error;
        return;
      }
      navigate('/login?password-reset=success');
    } catch {
      message.textContent = 'Connexion impossible. Réessayez.';
    } finally {
      button.disabled = false;
    }
  });
}

function renderAccessDenied() {
  const email = currentUser?.email ? escapeHtml(currentUser.email) : '';
  return authFrame(`
    <section class="auth-panel">
      <h1 class="h1">Accès refusé</h1>
      <p class="muted">Le compte <strong>${email}</strong> n’est pas administrateur.</p>
      <button type="button" class="btn btn-secondary btn-block" id="btnLogout">Changer de compte</button>
    </section>`);
}

async function refreshUser() {
  const { user } = await getSession();
  currentUser = user;
}

export async function initApp() {
  onAuthChange((u) => {
    currentUser = u;
    render();
  });
  bindRouter();
  await withLoading(async () => {
    await refreshUser();
    await render({ skipUserRefresh: true });
  });
}

async function render({ skipUserRefresh = false } = {}) {
  pushLoading();
  try {
    const route = matchRoute();
    const app = document.getElementById('app');
    if (!app) return;

    if (route.name === 'gone') {
      redirect('/');
      return;
    }

    if (route.name === 'attestations') {
      setMeta({
        title: 'Attestation de participation NOAI 2026',
        description:
          'Espace de retrait des attestations de participation aux Olympiades Nationales d’Intelligence Artificielle 2026.',
        noIndex: true,
      });
      app.innerHTML = renderAttestationsPageHtml();
      bindAttestationsPage();
      return;
    }

    if (route.name === 'home') {
      setMeta({ title: HOME_TITLE, description: HOME_DESCRIPTION, image: '/noai-banner.png' });
      app.innerHTML = renderHome();
      return;
    }

    if (!skipUserRefresh) await refreshUser();

    if (route.name === 'login') {
      if (currentUser?.isAdmin) {
        redirect('/admin/attestations');
        return;
      }
      setMeta({ title: `Connexion — ${PLATFORM_BRAND}`, noIndex: true });
      app.innerHTML = renderLogin();
      bindLoginForm();
    } else if (route.name === 'forgot-password') {
      setMeta({ title: `Mot de passe oublié — ${PLATFORM_BRAND}`, noIndex: true });
      app.innerHTML = renderForgotPassword();
      bindForgotPasswordForm();
    } else if (route.name === 'reset-password') {
      setMeta({ title: `Nouveau mot de passe — ${PLATFORM_BRAND}`, noIndex: true });
      app.innerHTML = renderResetPassword();
      bindResetPasswordForm();
    } else if (route.name === 'admin-attestations') {
      if (!route.canonical) {
        redirect('/admin/attestations');
        return;
      }
      if (!currentUser) {
        redirect('/login');
        return;
      }
      if (!currentUser.isAdmin) {
        setMeta({ title: `Accès refusé — ${PLATFORM_BRAND}`, noIndex: true });
        app.innerHTML = renderAccessDenied();
        return;
      }
      setMeta({ title: `Admin — Attestations — ${PLATFORM_BRAND}`, noIndex: true });
      app.innerHTML = `<main id="main-content" class="site-main site-main--admin">${await renderAdminAttestationsHtml(currentUser)}</main>`;
      bindAdminAttestationsPage();
    }
  } finally {
    popLoading();
  }
}
