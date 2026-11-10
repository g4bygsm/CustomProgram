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
 * Curăță valorile lipite greșit în panoul Vercel / .env:
 * spații, ghilimele, virgulă finală sau forma `apiKey: "..."` copiată direct din firebaseConfig.
 */
function env(v: string | undefined): string | undefined {
  if (!v) return undefined;
  let s = v.trim().replace(/,$/, '').trim();
  s = s.replace(/^[A-Za-z]+\s*:\s*/, ''); // "apiKey: ..."
  s = s.replace(/^["'`]+|["'`]+$/g, '').trim();
  return s || undefined;
}

const config = {
  apiKey: env(import.meta.env.VITE_FIREBASE_API_KEY),
  authDomain: env(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN),
  projectId: env(import.meta.env.VITE_FIREBASE_PROJECT_ID),
  storageBucket: env(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET),
  messagingSenderId: env(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID),
  appId: env(import.meta.env.VITE_FIREBASE_APP_ID),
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
