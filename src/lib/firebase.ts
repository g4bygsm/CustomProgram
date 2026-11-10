import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  setPersistence,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore';

const FIREBASE_AUTH_DOMAIN = 'customprogram-62f98.firebaseapp.com';

/**
 * Safari (și alte browsere cu protecție anti-tracking) blochează stocarea „third-party”,
 * așa că login-ul trebuie să ruleze pe ACELAȘI domeniu cu aplicația. Pe Vercel, /__/auth/* e
 * redirecționat (proxy) către Firebase din vercel.json. Pe localhost folosim domeniul Firebase direct.
 */
function authDomain(): string {
  if (typeof window === 'undefined') return FIREBASE_AUTH_DOMAIN;
  const host = window.location.host;
  const local = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host);
  return local ? FIREBASE_AUTH_DOMAIN : host;
}

/**
 * Config-ul web Firebase NU este secret: e inclus în orice aplicație web Firebase și doar identifică proiectul.
 * Datele sunt protejate de login + regulile din firestore.rules.
 */
const config = {
  apiKey: 'AIzaSyCS9Jbnh2pWTGShGIO0Ud3POZ3eRXIFHoc',
  authDomain: authDomain(),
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
  // Pe iPhone/iPad și când aplicația e instalată pe ecranul principal, popup-urile sunt nesigure → redirect.
  if (preferRedirect()) {
    await signInWithRedirect(auth, provider);
    return;
  }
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

function preferRedirect(): boolean {
  const ua = navigator.userAgent;
  const iOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone =
    window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
  return iOS || standalone;
}

/** După revenirea din redirect: returnează codul erorii, dacă login-ul a eșuat. */
export async function redirectError(): Promise<string | null> {
  if (!auth) return null;
  try {
    await getRedirectResult(auth);
    return null;
  } catch (e) {
    return (e as { code?: string }).code ?? 'unknown';
  }
}

export async function logout() {
  if (auth) await signOut(auth);
}
