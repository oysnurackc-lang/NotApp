import { signInWithPopup } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js';
import { doc, getDoc, serverTimestamp, setDoc } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js';
import { auth, createOutlookProvider, db } from '../shared/firebase-config.js';

const themeToggle = document.getElementById('themeToggle');
const cursorGlow = document.getElementById('cursorGlow');
const btnOutlookLogin = document.getElementById('btnOutlookLogin');
const statusBox = document.getElementById('statusBox');

function setStatus(message, variant = 'info') {
  statusBox.hidden = false;
  statusBox.textContent = message;
  statusBox.className = `status-box ${variant}`;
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

function mapAuthError(code) {
  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Cerraste la ventana de Outlook antes de iniciar sesión.';
    case 'auth/popup-blocked':
      return 'El navegador bloqueó la ventana emergente. Permite popups para NotApp e inténtalo de nuevo.';
    case 'auth/unauthorized-domain':
      return 'Este dominio aún no está autorizado en Firebase Authentication.';
    default:
      return 'No se pudo iniciar sesión con Outlook. Revisa la configuración de Microsoft en Firebase.';
  }
}

btnOutlookLogin.addEventListener('click', async () => {
  btnOutlookLogin.disabled = true;
  setStatus('Conectando con Outlook...', 'info');

  try {
    const provider = createOutlookProvider();
    const credential = await signInWithPopup(auth, provider);
    const user = credential.user;

    if (!user.email) {
      throw new Error('MISSING_EMAIL');
    }

    const userDocRef = doc(db, 'users', user.uid);
    const existingUserDoc = await getDoc(userDocRef);

    await setDoc(
      userDocRef,
      {
        uid: user.uid,
        email: user.email,
        provider: 'microsoft.com',
        lastLoginAt: serverTimestamp(),
        ...(existingUserDoc.exists() ? {} : { createdAt: serverTimestamp() })
      },
      { merge: true }
    );

    const profileDocRef = doc(db, 'users', user.uid, 'profile', 'data');
    const profileSnap = await getDoc(profileDocRef);

    if (profileSnap.exists()) {
      setStatus(`Sesión iniciada como ${user.email}. Redirigiendo...`, 'success');
      window.location.href = '../dashboard/index.html';
    } else {
      setStatus(
        `Sesión iniciada con ${user.email}, pero no se encontró un perfil completo. Usa "Registrarse" abajo para crearlo.`,
        'info'
      );
    }
  } catch (error) {
    const message =
      error?.message === 'MISSING_EMAIL'
        ? 'Tu cuenta de Microsoft no devolvió un correo electrónico válido.'
        : mapAuthError(error?.code);
    setStatus(message, 'error');
  } finally {
    btnOutlookLogin.disabled = false;
  }
});