import { signInWithPopup } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js';
import { doc, getDoc, serverTimestamp, setDoc } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js';
import { auth, createOutlookProvider, db } from '../shared/firebase-config.js';

const themeToggle = document.getElementById('themeToggle');
const cursorGlow = document.getElementById('cursorGlow');
const authLayout = document.getElementById('authLayout');

const btnOutlookRegister = document.getElementById('btnOutlookRegister');
const verifyStatusBox = document.getElementById('verifyStatusBox');

const btnBackToVerify = document.getElementById('btnBackToVerify');
const verifiedEmailText = document.getElementById('verifiedEmailText');
const profileForm = document.getElementById('profileForm');
const fullNameInput = document.getElementById('fullName');
const btnSaveProfile = document.getElementById('btnSaveProfile');
const profileStatusBox = document.getElementById('profileStatusBox');

const cardInitials = document.getElementById('cardInitials');
const cardName = document.getElementById('cardName');
const cardEmail = document.getElementById('cardEmail');
const cardSection = document.getElementById('cardSection');
const cardFactory = document.getElementById('cardFactory');

let authenticatedUser = null;

function setBoxStatus(box, message, variant = 'info') {
  box.hidden = false;
  box.textContent = message;
  box.className = `status-box ${variant}`;
}

function clearBoxStatus(box) {
  box.hidden = true;
  box.textContent = '';
  box.className = 'status-box';
}

function setPhase(phase) {
  authLayout.setAttribute('data-phase', phase);
  if (phase === 'verify') {
    clearBoxStatus(profileStatusBox);
  } else {
    clearBoxStatus(verifyStatusBox);
  }
}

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
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NA';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getSelectedRadioValue(name) {
  const checked = profileForm.querySelector(`input[name="${name}"]:checked`);
  return checked ? checked.value : '';
}

function setSelectedRadioValue(name, value) {
  const input = profileForm.querySelector(`input[name="${name}"][value="${value}"]`);
  if (input) input.checked = true;
}

function syncLiveCard() {
  const rawName = fullNameInput.value.trim();
  const section = getSelectedRadioValue('section');
  const factory = getSelectedRadioValue('factory');

  cardInitials.textContent = getInitials(rawName || authenticatedUser?.displayName || 'NA');
  cardName.textContent = rawName || 'Tu nombre y apellidos';
  cardEmail.textContent = authenticatedUser?.email || 'correo@outlook.com';

  cardSection.textContent = section || 'Sin seleccionar';
  cardSection.classList.toggle('placeholder', !section);

  cardFactory.textContent = factory || 'Sin seleccionar';
  cardFactory.classList.toggle('placeholder', !factory);
}

fullNameInput.addEventListener('input', syncLiveCard);
profileForm.addEventListener('change', syncLiveCard);

btnBackToVerify.addEventListener('click', () => {
  setPhase('verify');
});

function mapAuthError(code) {
  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Cerraste la ventana de Outlook antes de completar la verificación.';
    case 'auth/popup-blocked':
      return 'El navegador bloqueó la ventana emergente. Permite popups para NotApp e inténtalo de nuevo.';
    case 'auth/account-exists-with-different-credential':
      return 'Ese correo ya está registrado con otro método de acceso.';
    case 'auth/unauthorized-domain':
      return 'Este dominio aún no está autorizado en Firebase Authentication.';
    default:
      return 'No se pudo verificar el correo con Outlook. Revisa la configuración de Microsoft en Firebase.';
  }
}

btnOutlookRegister.addEventListener('click', async () => {
  btnOutlookRegister.disabled = true;
  setBoxStatus(verifyStatusBox, 'Verificando correo con Outlook...', 'info');

  try {
    const provider = createOutlookProvider();
    const credential = await signInWithPopup(auth, provider);
    const user = credential.user;

    if (!user.email) {
      throw new Error('MISSING_EMAIL');
    }

    authenticatedUser = user;

    const userDocRef = doc(db, 'users', user.uid);
    const existingUserDoc = await getDoc(userDocRef);

    await setDoc(
      userDocRef,
      {
        uid: user.uid,
        email: user.email,
        provider: 'microsoft.com',
        updatedAt: serverTimestamp(),
        ...(existingUserDoc.exists() ? {} : { createdAt: serverTimestamp() })
      },
      { merge: true }
    );

    const profileDocRef = doc(db, 'users', user.uid, 'profile', 'data');
    const existingProfileSnap = await getDoc(profileDocRef);

    if (existingProfileSnap.exists()) {
      const data = existingProfileSnap.data();
      fullNameInput.value = data.fullName || user.displayName || '';
      if (data.section) setSelectedRadioValue('section', data.section);
      if (data.factory) setSelectedRadioValue('factory', data.factory);
    } else if (user.displayName) {
      fullNameInput.value = user.displayName;
    }

    verifiedEmailText.textContent = user.email;
    syncLiveCard();
    setPhase('profile');
  } catch (error) {
    const message =
      error?.message === 'MISSING_EMAIL'
        ? 'Tu cuenta de Microsoft no devolvió un correo electrónico válido.'
        : mapAuthError(error?.code);
    setBoxStatus(verifyStatusBox, message, 'error');
  } finally {
    btnOutlookRegister.disabled = false;
  }
});

profileForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  if (!authenticatedUser) {
    setBoxStatus(profileStatusBox, 'Primero debes verificar tu correo de Outlook.', 'error');
    setPhase('verify');
    return;
  }

  const fullName = fullNameInput.value.trim();
  const section = getSelectedRadioValue('section');
  const factory = getSelectedRadioValue('factory');

  if (!fullName || !section || !factory) {
    setBoxStatus(profileStatusBox, 'Completa nombre y apellidos, sección y fábrica antes de registrar.', 'error');
    return;
  }

  btnSaveProfile.disabled = true;
  setBoxStatus(profileStatusBox, 'Guardando tu perfil en Firebase...', 'info');

  try {
    const profileDocRef = doc(db, 'users', authenticatedUser.uid, 'profile', 'data');
    const existingProfileSnap = await getDoc(profileDocRef);

    await setDoc(
      profileDocRef,
      {
        uid: authenticatedUser.uid,
        email: authenticatedUser.email,
        fullName,
        section,
        factory,
        theme: window.NotAppTheme.get(),
        updatedAt: serverTimestamp(),
        ...(existingProfileSnap.exists() ? {} : { createdAt: serverTimestamp() })
      },
      { merge: true }
    );

    setBoxStatus(
      profileStatusBox,
      `Perfil guardado en users/${authenticatedUser.uid}/profile/data. Próximamente irás a la pantalla principal.`,
      'success'
    );
  } catch {
    setBoxStatus(profileStatusBox, 'No se pudo guardar el perfil en Firestore. Revisa las reglas de seguridad.', 'error');
  } finally {
    btnSaveProfile.disabled = false;
  }
});