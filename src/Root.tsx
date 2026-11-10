import type { User } from 'firebase/auth';
import { useCallback, useEffect, useState } from 'react';
import App from './App';
import { Login } from './components/Login';
import { useAuthUser, useCloudData } from './lib/cloud';
import { firebaseConfigured, logout } from './lib/firebase';
import { loadData, saveData } from './lib/storage';
import type { AppData, DayRecord, Settings } from './lib/types';

export default function Root() {
  if (!firebaseConfigured) return <LocalMode />;
  return <CloudMode />;
}

/** Fără Firebase configurat: datele rămân doar în browser (util pentru dezvoltare locală). */
function LocalMode() {
  const [data, setData] = useState<AppData>(loadData);
  useEffect(() => saveData(data), [data]);
  useEffect(() => {
    const onStorage = () => setData(loadData());
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const saveDay = useCallback((iso: string, rec: DayRecord) => {
    setData((d) => {
      const days = { ...d.days };
      const empty = rec.sessions.length === 0 && (!rec.type || rec.type === 'work') && !rec.note;
      if (empty) delete days[iso];
      else days[iso] = rec;
      return { ...d, days };
    });
  }, []);
  const saveSettings = useCallback((settings: Settings) => setData((d) => ({ ...d, settings })), []);
  const replaceAll = useCallback(async (next: AppData) => setData(next), []);

  return (
    <App
      data={data}
      saveDay={saveDay}
      saveSettings={saveSettings}
      replaceAll={replaceAll}
      banner="Mod local: Firebase nu e configurat, datele sunt salvate doar în acest browser."
    />
  );
}

function CloudMode() {
  const { user, ready } = useAuthUser();
  if (!ready) return <Splash />;
  if (!user) return <Login />;
  return <CloudApp key={user.uid} user={user} />;
}

function CloudApp({ user }: { user: User }) {
  const { data, loaded, error, saveDay, saveSettings, replaceAll } = useCloudData(user.uid);
  const [local] = useState(loadData);
  const [migrateDismissed, setMigrateDismissed] = useState(false);
  const localCount = Object.keys(local.days).length;
  const showMigrate = loaded && !migrateDismissed && localCount > 0 && Object.keys(data.days).length === 0;

  if (!loaded && error) return <AccountError user={user} error={error} />;
  if (!loaded) return <Splash user={user} />;

  return (
    <App
      data={data}
      saveDay={saveDay}
      saveSettings={saveSettings}
      replaceAll={replaceAll}
      user={{ name: user.displayName ?? user.email ?? 'Cont', photo: user.photoURL, email: user.email }}
      onLogout={logout}
      banner={error ? `Eroare de sincronizare: ${error}` : undefined}
      migrate={
        showMigrate
          ? {
              count: localCount,
              run: async () => {
                await replaceAll({ ...local, settings: data.settings });
                setMigrateDismissed(true);
              },
              dismiss: () => setMigrateDismissed(true),
            }
          : undefined
      }
    />
  );
}

/** Ecran de încărcare. Dacă durează prea mult, oferă ieșirea din cont (să nu rămâi blocat). */
function Splash({ user }: { user?: User }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!user) return;
    const t = setTimeout(() => setSlow(true), 8000);
    return () => clearTimeout(t);
  }, [user]);
  return (
    <div className="splash">
      <div className="splash-inner">
        <img className="logo logo-lg pulse" src="/icon-192.png" alt="" />
        {slow && user && (
          <>
            <p className="muted">Se încarcă greu… conectat ca {user.email}</p>
            <button className="btn ghost sm" onClick={logout}>
              Ieși din cont
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function AccountError({ user, error }: { user: User; error: string }) {
  const denied = /permission|insufficient|denied/i.test(error);
  return (
    <div className="login-page">
      <div className="bg-glow" aria-hidden />
      <div className="login card">
        <img className="logo logo-lg" src="/icon-192.png" alt="" />
        <h1>Acces refuzat</h1>
        <div className="account account-box">
          {user.photoURL ? (
            <img src={user.photoURL} alt="" referrerPolicy="no-referrer" />
          ) : (
            <span className="avatar-fallback">{(user.displayName ?? user.email ?? '?')[0]}</span>
          )}
          <div>
            <strong>{user.displayName ?? 'Cont Google'}</strong>
            <span>{user.email}</span>
          </div>
        </div>
        <p>
          {denied
            ? 'Baza de date a refuzat accesul pentru acest cont. Verifică regulile Firestore sau conectează-te cu alt cont.'
            : 'Nu am putut încărca datele.'}
        </p>
        <button className="google-btn" onClick={logout}>
          Ieși și alege alt cont
        </button>
        <div className="login-error">{error}</div>
      </div>
    </div>
  );
}
