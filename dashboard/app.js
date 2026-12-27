import { onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js';
import { doc, getDoc } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js';
import { auth, db } from '../shared/firebase-config.js';

const themeToggle = document.getElementById('themeToggle');
const cursorGlow = document.getElementById('cursorGlow');
const btnSignOut = document.getElementById('btnSignOut');

const userChip = document.getElementById('userChip');
const chipInitials = document.getElementById('chipInitials');
const chipName = document.getElementById('chipName');
const chipSub = document.getElementById('chipSub');

const wipLead = document.getElementById('wipLead');
const profileSummary = document.getElementById('profileSummary');
const summaryEmail = document.getElementById('summaryEmail');
const summarySection = document.getElementById('summarySection');
const summaryFactory = document.getElementById('summaryFactory');
const statusBox = document.getElementById('statusBox');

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

function getInitials(name) {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NA';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

btnSignOut.addEventListener('click', async () => {
  await signOut(auth);
  window.location.href = '../login/index.html';
});

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = '../login/index.html';
    return;
  }

  try {
    const profileSnap = await getDoc(doc(db, 'users', user.uid, 'profile', 'data'));
    const profile = profileSnap.exists() ? profileSnap.data() : null;

    const fullName = profile?.fullName || user.displayName || 'Usuario';
    const section = profile?.section || 'Sin sección';
    const factory = profile?.factory || 'Sin fábrica';

    chipInitials.textContent = getInitials(fullName);
    chipName.textContent = fullName;
    chipSub.textContent = `${factory} · ${section}`;
    userChip.hidden = false;

    summaryEmail.textContent = profile?.email || user.email || '—';
    summarySection.textContent = section;
    summaryFactory.textContent = factory;
    profileSummary.hidden = false;

    wipLead.textContent = `Hola, ${fullName}. Tu sesión está activa y lista para cuando construyamos la agenda, las notas y las prioridades.`;
    statusBox.textContent = 'Sesión vinculada con Firestore (users/' + user.uid + '/profile/data).';
    statusBox.classList.add('success');
  } catch {
    statusBox.textContent = 'Sesión iniciada, pero no se pudo leer el perfil en Firestore.';
  }
});