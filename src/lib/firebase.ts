import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  getAuth,
  GoogleAuthProvider,
  setPersistence,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore';

/**
 * Config-ul web Firebase NU este secret: e inclus în orice aplicație web Firebase și doar identifică proiectul.
 * Datele sunt protejate de login + regulile din firestore.rules.
 */
const config = {
  apiKey: 'AIzaSyCS9Jbnh2pWTGShGIO0Ud3POZ3eRXIFHoc',
  authDomain: 'customprogram-62f98.firebaseapp.com',
  projectId: 'customprogram-62f98',
  storageBucket: 'customprogram-62f98.firebasestorage.app',
  messagingSenderId: '202370452809',
  appId: '1:202370452809:web:8363f1ec79f23a7d735e98',
};

export const firebaseConfigured = Boolean(config.apiKey && config.projectId && config.appId);

const app = firebaseConfigured ? initializeApp(config) : null;

export const auth = app ? getAuth(app) : null;

/**
 * Firestore cu cache local persistent: poți să te pontezi și fără semnal,
 * iar modificările se sincronizează automat când revine conexiunea.
 */
export const db = app
  ? initializeFirestore(app, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
      ignoreUndefinedProperties: true,
    })
  : null;

const REMEMBER_KEY = 'pontaj.remember';

export function getRemember(): boolean {
  try {
    return localStorage.getItem(REMEMBER_KEY) !== '0';
  } catch {
    return true;
  }
}

export async function signInWithGoogle(remember: boolean) {
  if (!auth) throw new Error('Firebase nu este configurat');
  try {
    localStorage.setItem(REMEMBER_KEY, remember ? '1' : '0');
  } catch {
    /* ignorat */
  }
  // „Ține-mă minte” = sesiunea rămâne salvată și după ce închizi browserul.
  await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence);
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    await signInWithPopup(auth, provider);
  } catch (e) {
    const code = (e as { code?: string }).code;
    if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
      await signInWithRedirect(auth, provider);
      return;
    }
    throw e;
  }
}

export async function logout() {
  if (auth) await signOut(auth);
}
