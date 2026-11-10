import { useEffect, useState } from 'react';
import { getRemember, redirectError, signInWithGoogle } from '../lib/firebase';

const ERRORS: Record<string, string> = {
  'auth/popup-closed-by-user': 'Ai închis fereastra de autentificare.',
  'auth/cancelled-popup-request': 'Autentificarea a fost anulată.',
  'auth/unauthorized-domain': 'Domeniul ăsta nu e autorizat în Firebase (Authentication → Settings → Authorized domains).',
  'auth/network-request-failed': 'Nu există conexiune la internet.',
};

export function Login() {
  const [remember, setRemember] = useState(getRemember);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // dacă login-ul s-a făcut prin redirect și a eșuat, arătăm motivul
  useEffect(() => {
    redirectError().then((code) => code && setError(ERRORS[code] ?? `Nu am putut face autentificarea (${code}).`));
  }, []);

  const go = async () => {
    setBusy(true);
    setError(null);
    try {
      await signInWithGoogle(remember);
    } catch (e) {
      const code = (e as { code?: string }).code ?? '';
      setError(ERRORS[code] ?? `Nu am putut face autentificarea (${code || 'eroare necunoscută'}).`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login-page">
      <div className="bg-glow" aria-hidden />
      <div className="login card">
        <img className="logo logo-lg" src="/icon-192.png" alt="" />
        <h1>Pontaj</h1>
        <p>Te pontezi de pe telefon, vezi orele și suplimentarele de oriunde.</p>

        <button className="google-btn" onClick={go} disabled={busy}>
          <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden>
            <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
            <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
            <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
            <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
          </svg>
          {busy ? 'Se conectează…' : 'Continuă cu Google'}
        </button>

        <label className="toggle remember">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
          <span>Ține-mă minte pe acest dispozitiv</span>
        </label>

        {error && <div className="login-error">{error}</div>}
      </div>
    </div>
  );
}
