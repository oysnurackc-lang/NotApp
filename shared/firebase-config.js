import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js';
import { getAuth, OAuthProvider } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js';

export const firebaseConfig = {
  apiKey: 'AIzaSyAYMc97i6MOMekgY5jfX41Ab6AoVfHoGPo',
  authDomain: 'notapp-edf85.firebaseapp.com',
  projectId: 'notapp-edf85',
  storageBucket: 'notapp-edf85.firebasestorage.app',
  messagingSenderId: '557583241243',
  appId: '1:557583241243:web:449c22d8e9efa5ae39a8be'
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

export function createOutlookProvider() {
  const provider = new OAuthProvider('microsoft.com');
  provider.setCustomParameters({
    prompt: 'select_account'
  });
  return provider;
}