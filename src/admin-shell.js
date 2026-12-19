/**
 * Gabarit de l'administration : une seule rubrique, les attestations.
 */
import { PLATFORM_BRAND } from './seed-data.js';

function esc(s) {
  if (!s) return '';
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Initiale affichée dans l’avatar (premier caractère du nom ou de l’e-mail). */
function userInitialLetter(u) {
  if (!u) return '?';
  const s = String(u.displayName || u.email || '?').trim();
  const ch = s.codePointAt(0);
  if (ch === undefined) return '?';
  return String.fromCodePoint(ch).toUpperCase();
}

function userFullName(u) {
  if (!u) return '';
  return String(u.displayName || u.email || '').trim();
}

const ATTESTATIONS_ICON = '<circle cx="12" cy="8" r="5"/><path d="M8.5 12.5 7 21l5-2.5 5 2.5-1.5-8.5"/>';

function adminNav(active, user) {
  const userBlock = user
    ? `<div class="admin-sidebar-user">
      <div class="admin-user-avatar" aria-hidden="true">${esc(userInitialLetter(user))}</div>
      <p class="admin-user-name">${esc(userFullName(user))}</p>
    </div>`
    : '';
  return `
  <aside class="admin-sidebar surface-container-low">
    <div class="admin-sidebar-main">
      <div class="admin-sidebar-head">
        <span class="admin-sidebar-kicker">${esc(PLATFORM_BRAND)}</span>
        <p class="admin-sidebar-title">Administration</p>
      </div>
      <nav class="admin-nav" aria-label="Navigation administration">
        <a data-router href="/admin/attestations" class="admin-nav-link ${active === 'attestations' ? 'is-active' : ''}">
          <svg class="admin-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ATTESTATIONS_ICON}</svg>
          <span>Attestations</span>
        </a>
      </nav>
      <a data-router href="/" class="admin-back-link">← Retour au site</a>
      <button type="button" class="admin-back-link" id="btnLogout">Déconnexion</button>
    </div>
    ${userBlock}
  </aside>`;
}

export function wrapAdminPage(active, innerHtml, user) {
  return `
  <div class="admin-dashboard">
    ${adminNav(active, user)}
    <div class="admin-content">
      ${innerHtml}
      <footer class="admin-footer">
        <span>${esc(PLATFORM_BRAND)} — Administration</span>
        <a data-router href="/">Retour au site</a>
      </footer>
    </div>
  </div>`;
}
