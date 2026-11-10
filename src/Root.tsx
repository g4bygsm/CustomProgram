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

  if (!loaded) return <Splash />;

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

function Splash() {
  return (
    <div className="splash">
      <img className="logo logo-lg pulse" src="/icon-192.png" alt="" />
    </div>
  );
}
