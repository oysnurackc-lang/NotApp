import { signOut } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js';
import { auth } from './firebase-config.js';

export const NOTAPP_APPS = [
  {
    id: 'notes',
    name: 'Notas',
    href: '../notes/index.html',
    icon: `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"></path>
        <path d="M14 3v6h6"></path>
        <path d="M8 13h8M8 17h5"></path>
      </svg>
    `
  },
  {
    id: 'eisenhower',
    name: 'Matriz de Eisenhower',
    href: '../eisenhower/index.html',
    icon: `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="3"></rect>
        <path d="M12 3v18M3 12h18"></path>
        <circle cx="7.5" cy="7.5" r="1.2"></circle>
      </svg>
    `
  },
  {
    id: 'completed',
    name: 'Tareas realizadas',
    href: '../completed/index.html',
    icon: `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <rect x="3" y="4" width="18" height="16" rx="3"></rect>
        <path d="M8 12l2.5 2.5L16 9"></path>
      </svg>
    `
  },
  {
    id: 'calendar',
    name: 'Calendario',
    href: '../calendar/index.html',
    icon: `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <rect x="3" y="4" width="18" height="18" rx="3"></rect>
        <path d="M16 2v4M8 2v4M3 10h18"></path>
        <path d="M8 14h2M14 14h2M8 18h2"></path>
      </svg>
    `
  },
  {
    id: 'stats',
    name: 'Estadísticas',
    href: '../stats/index.html',
    icon: `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M4 20V14M10 20V9M16 20V12M22 20V5"></path>
      </svg>
    `
  }
];

/**
 * Monta la columna lateral de iconos en cualquier aplicación interna de NotApp.
 * @param {string} activeAppId - id de la app actual ('notes', 'eisenhower', etc.)
 * @param {HTMLElement} [container] - elemento <aside> donde renderizar la rail
 */
export function mountAppShell(activeAppId, container = document.getElementById('appRail')) {
  if (!container) return;

  container.className = 'app-rail';
  container.setAttribute('aria-label', 'Navegación entre aplicaciones');

  const appsLinks = NOTAPP_APPS.map((app) => {
    const isActive = app.id === activeAppId;
    return `
      <a
        href="${app.href}"
        class="rail-item ${isActive ? 'active' : ''}"
        data-tooltip="${app.name}"
        aria-label="${app.name}"
        ${isActive ? 'aria-current="page"' : ''}
      >
        ${app.icon}
      </a>
    `;
  }).join('');

  container.innerHTML = `
    <div class="rail-group">
      <a href="../dashboard/index.html" class="rail-item rail-brand" data-tooltip="Inicio (Dashboard)" aria-label="Volver al dashboard">
        <svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
          <rect x="4" y="4" width="20" height="20" rx="5"></rect>
          <path d="M9 18V10l10 8V10"></path>
        </svg>
      </a>
      <div class="rail-divider" aria-hidden="true"></div>
      ${appsLinks}
    </div>

    <div class="rail-group">
      <button type="button" class="rail-item rail-theme" id="railThemeToggle" data-tooltip="Cambiar tema" aria-label="Cambiar tema claro u oscuro">
        <svg class="icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="4"></circle>
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"></path>
        </svg>
        <svg class="icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
        </svg>
      </button>

      <button type="button" class="rail-item" id="railSignOut" data-tooltip="Cerrar sesión" aria-label="Cerrar sesión">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
          <path d="M16 17l5-5-5-5"></path>
          <path d="M21 12H9"></path>
        </svg>
      </button>
    </div>
  `;

  container.querySelector('#railThemeToggle')?.addEventListener('click', () => {
    window.NotAppTheme.toggle();
  });

  container.querySelector('#railSignOut')?.addEventListener('click', async () => {
    await signOut(auth);
    window.location.href = '../welcome/index.html';
  });
}