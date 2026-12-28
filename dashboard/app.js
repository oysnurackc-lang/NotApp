import { onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js';
import { doc, getDoc } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js';
import { auth, db } from '../shared/firebase-config.js';

const GRID_CAPACITY = 8; // Tablero 4 x 2

const APPS = [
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
    icon: `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M4 20V14M10 20V9M16 20V12M22 20V5"></path>
      </svg>
    `
  }
];

const themeToggle = document.getElementById('themeToggle');
const cursorGlow = document.getElementById('cursorGlow');
const btnSignOut = document.getElementById('btnSignOut');
const userInitials = document.getElementById('userInitials');
const userName = document.getElementById('userName');

const boardsViewport = document.getElementById('boardsViewport');
const boardMeta = document.getElementById('boardMeta');
const boardPagination = document.getElementById('boardPagination');
const btnPrevPage = document.getElementById('btnPrevPage');
const btnNextPage = document.getElementById('btnNextPage');
const pageDots = document.getElementById('pageDots');
const toast = document.getElementById('toast');

let currentPage = 0;
let totalPages = 1;
let toastTimer = null;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
  }, 2400);
}

function getInitials(name) {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NA';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function renderBoards() {
  totalPages = Math.max(1, Math.ceil(APPS.length / GRID_CAPACITY));
  if (currentPage >= totalPages) currentPage = totalPages - 1;

  const track = document.createElement('div');
  track.className = 'boards-track';
  track.style.transform = `translateX(-${currentPage * 100}%)`;

  for (let pageIndex = 0; pageIndex < totalPages; pageIndex++) {
    const pageEl = document.createElement('div');
    pageEl.className = 'board-page';

    const slice = APPS.slice(pageIndex * GRID_CAPACITY, (pageIndex + 1) * GRID_CAPACITY);

    slice.forEach((app, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'app-tile';
      btn.style.setProperty('--i', idx);
      btn.innerHTML = `
        <span class="app-icon-wrap" aria-hidden="true">${app.icon}</span>
        <span class="app-label">${app.name}</span>
      `;
      btn.addEventListener('click', () => {
        if (app.href) {
          window.location.href = app.href;
          return;
        }
        showToast(`${app.name} — aplicación en desarrollo`);
      });
      pageEl.appendChild(btn);
    });

    const remaining = GRID_CAPACITY - slice.length;
    for (let i = 0; i < remaining; i++) {
      const emptySlot = document.createElement('div');
      emptySlot.className = 'app-slot-empty';
      emptySlot.setAttribute('aria-hidden', 'true');
      pageEl.appendChild(emptySlot);
    }

    track.appendChild(pageEl);
  }

  boardsViewport.replaceChildren(track);
  boardMeta.textContent = `Tablero ${currentPage + 1}/${totalPages} · ${APPS.length}/${GRID_CAPACITY}`;

  boardPagination.hidden = totalPages <= 1;
  btnPrevPage.disabled = currentPage === 0;
  btnNextPage.disabled = currentPage >= totalPages - 1;

  pageDots.replaceChildren();
  for (let i = 0; i < totalPages; i++) {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = `page-dot ${i === currentPage ? 'active' : ''}`;
    dot.setAttribute('aria-label', `Ir al tablero ${i + 1}`);
    dot.addEventListener('click', () => {
      currentPage = i;
      renderBoards();
    });
    pageDots.appendChild(dot);
  }
}

btnPrevPage.addEventListener('click', () => {
  if (currentPage > 0) {
    currentPage -= 1;
    renderBoards();
  }
});

btnNextPage.addEventListener('click', () => {
  if (currentPage < totalPages - 1) {
    currentPage += 1;
    renderBoards();
  }
});

themeToggle.addEventListener('click', () => {
  window.NotAppTheme.toggle();
});

window.addEventListener('pointermove', (e) => {
  cursorGlow.style.opacity = '1';
  cursorGlow.style.left = `${e.clientX}px`;
  cursorGlow.style.top = `${e.clientY}px`;
});

document.addEventListener('mouseleave', () => {
  cursorGlow.style.opacity = '0';
});

btnSignOut.addEventListener('click', async () => {
  await signOut(auth);
  window.location.href = '../welcome/index.html';
});

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = '../welcome/index.html';
    return;
  }

  try {
    const profileSnap = await getDoc(doc(db, 'users', user.uid, 'profile', 'data'));
    const displayName =
      (profileSnap.exists() && profileSnap.data()?.fullName) ||
      user.displayName ||
      user.email ||
      'Usuario';

    userName.textContent = displayName;
    userInitials.textContent = getInitials(displayName);
  } catch {
    const fallback = user.displayName || user.email || 'Usuario';
    userName.textContent = fallback;
    userInitials.textContent = getInitials(fallback);
  }
});

renderBoards();