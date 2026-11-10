import type { User } from 'firebase/auth';
import { onAuthStateChanged } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { useCallback, useEffect, useState } from 'react';
import { auth, db } from './firebase';
import { DEFAULT_SETTINGS, type AppData, type DayRecord, type Settings } from './types';

/*
 * Structura în Firestore:
 *   users/{uid}                 → { settings }
 *   users/{uid}/days/{YYYY-MM-DD} → { sessions, type?, note? }
 * Regulile din firestore.rules permit fiecărui utilizator acces doar la propriile date.
 */

export function useAuthUser() {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(!auth);
  useEffect(() => {
    if (!auth) return;
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      setReady(true);
    });
  }, []);
  return { user, ready };
}

function clean(rec: DayRecord): DayRecord {
  const out: DayRecord = { sessions: rec.sessions.map((s) => ({ id: s.id, start: s.start, end: s.end ?? null })) };
  if (rec.type && rec.type !== 'work') out.type = rec.type;
  if (rec.note) out.note = rec.note;
  return out;
}

function isEmpty(rec: DayRecord) {
  return rec.sessions.length === 0 && (!rec.type || rec.type === 'work') && !rec.note;
}

export function useCloudData(uid: string) {
  const [data, setData] = useState<AppData>({ version: 1, days: {}, settings: { ...DEFAULT_SETTINGS } });
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!db) return;
    setLoaded(false);
    const userRef = doc(db, 'users', uid);
    const daysRef = collection(db, 'users', uid, 'days');
    let gotDays = false;
    let gotUser = false;
    const done = () => gotDays && gotUser && setLoaded(true);
    const onErr = (e: Error) => setError(e.message);

    const unsubUser = onSnapshot(
      userRef,
      (snap) => {
        const s = snap.data()?.settings as Partial<Settings> | undefined;
        setData((d) => ({ ...d, settings: { ...DEFAULT_SETTINGS, ...s } }));
        gotUser = true;
        done();
      },
      onErr,
    );
    const unsubDays = onSnapshot(
      daysRef,
      (snap) => {
        const days: Record<string, DayRecord> = {};
        snap.forEach((d) => {
          days[d.id] = d.data() as DayRecord;
        });
        setData((d) => ({ ...d, days }));
        gotDays = true;
        done();
      },
      onErr,
    );
    return () => {
      unsubUser();
      unsubDays();
    };
  }, [uid]);

  /** Salvează (sau șterge, dacă e goală) o zi. Actualizare optimistă; Firestore sincronizează în fundal. */
  const saveDay = useCallback(
    (iso: string, rec: DayRecord) => {
      if (!db) return;
      const ref = doc(db, 'users', uid, 'days', iso);
      setData((d) => {
        const days = { ...d.days };
        if (isEmpty(rec)) delete days[iso];
        else days[iso] = clean(rec);
        return { ...d, days };
      });
      const p = isEmpty(rec) ? deleteDoc(ref) : setDoc(ref, clean(rec));
      p.catch((e) => setError(e.message));
    },
    [uid],
  );

  const saveSettings = useCallback(
    (settings: Settings) => {
      if (!db) return;
      setData((d) => ({ ...d, settings }));
      setDoc(doc(db, 'users', uid), { settings }, { merge: true }).catch((e) => setError(e.message));
    },
    [uid],
  );

  /** Înlocuiește toate zilele (import backup / ștergere totală). */
  const replaceAll = useCallback(
    async (next: AppData) => {
      if (!db) return;
      const daysRef = collection(db, 'users', uid, 'days');
      const existing = await getDocs(daysRef);
      const ops: ((b: ReturnType<typeof writeBatch>) => void)[] = [];
      existing.forEach((d) => {
        if (!next.days[d.id]) ops.push((b) => b.delete(d.ref));
      });
      for (const [iso, rec] of Object.entries(next.days)) {
        if (!isEmpty(rec)) ops.push((b) => b.set(doc(daysRef, iso), clean(rec)));
      }
      ops.push((b) => b.set(doc(db!, 'users', uid), { settings: next.settings }, { merge: true }));
      // Firestore permite max. 500 operații pe batch
      for (let i = 0; i < ops.length; i += 450) {
        const b = writeBatch(db);
        ops.slice(i, i + 450).forEach((op) => op(b));
        await b.commit();
      }
    },
    [uid],
  );

  return { data, loaded, error, saveDay, saveSettings, replaceAll };
}
