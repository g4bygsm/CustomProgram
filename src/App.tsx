import { useEffect, useMemo, useRef, useState } from 'react';
import { DayEditor } from './components/DayEditor';
import { MonthTable } from './components/MonthTable';
import { PunchCard } from './components/PunchCard';
import { StatsGrid } from './components/StatsGrid';
import { dayStats, findOpenSession, monthStats, sortSessions } from './lib/calc';
import { download, parseData } from './lib/storage';
import { daysInMonth, fmtHHMM, fromISO, MONTHS, nowHHMM, toISO, uid, WEEKDAYS } from './lib/time';
import type { AppData, DayRecord, Settings } from './lib/types';

function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

type Props = {
  data: AppData;
  saveDay: (iso: string, rec: DayRecord) => void;
  saveSettings: (s: Settings) => void;
  replaceAll: (d: AppData) => Promise<void>;
  user?: { name: string; photo: string | null; email: string | null };
  onLogout?: () => void;
  banner?: string;
  migrate?: { count: number; run: () => Promise<void>; dismiss: () => void };
};

export default function App({ data, saveDay: persistDay, saveSettings, replaceAll, user, onLogout, banner, migrate }: Props) {
  const now = useNow();
  const [view, setView] = useState(() => ({ y: new Date().getFullYear(), m: new Date().getMonth() }));
  const [editing, setEditing] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const todayISO = toISO(now);
  const open = findOpenSession(data, now);
  const today = dayStats(todayISO, data, now);

  const monthDays = useMemo(() => daysInMonth(view.y, view.m), [view]);
  const stats = monthDays.map((iso) => dayStats(iso, data, now));
  const month = monthStats(stats, now);

  const punch = () => {
    const t = new Date();
    const hhmm = nowHHMM(t);
    const iso = toISO(t);
    const o = findOpenSession(data, t);
    if (o) {
      const rec = data.days[o.iso];
      // un interval de 0 minute (apăsare dublă accidentală) se elimină
      const zero = o.iso === iso && o.session.start === hhmm;
      // închide intervalul deschis; alte intervale rămase deschise în aceeași zi sunt dubluri
      // (pot exista doar ca urmare a unui bug vechi) și se elimină
      const others = rec.sessions.filter((s) => s.id !== o.session.id && s.end);
      persistDay(o.iso, {
        ...rec,
        sessions: zero ? others : [...others, { ...o.session, end: hhmm }],
      });
      setToast(zero ? 'Interval anulat' : `Depontat la ${hhmm}`);
    } else {
      const rec = data.days[iso] ?? { sessions: [] };
      persistDay(iso, { ...rec, sessions: [...rec.sessions, { id: uid(), start: hhmm, end: null }] });
      setToast(`Pontat la ${hhmm}`);
    }
    if (navigator.vibrate) navigator.vibrate(30);
  };

  const saveDay = (iso: string, rec: DayRecord) => {
    persistDay(iso, rec);
    setEditing(null);
    setToast('Zi salvată');
  };

  const setSettings = (patch: Partial<Settings>) => saveSettings({ ...data.settings, ...patch });

  const shiftMonth = (delta: number) =>
    setView(({ y, m }) => {
      const d = new Date(y, m + delta, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });

  const exportCSV = () => {
    const rows = [['Data', 'Ziua', 'Tip', 'Intervale', 'Lucrat', 'Normă', 'Suplimentare', 'Lipsă', 'Notă']];
    for (const s of stats) {
      const rec = data.days[s.iso];
      const ints = rec ? sortSessions(rec.sessions).map((x) => `${x.start}-${x.end ?? ''}`).join(' | ') : '';
      rows.push([
        s.iso,
        WEEKDAYS[fromISO(s.iso).getDay()],
        s.kind === 'holiday' ? `sărbătoare (${s.holiday})` : s.kind,
        ints,
        fmtHHMM(s.worked),
        fmtHHMM(s.norm),
        fmtHHMM(s.overtime),
        fmtHHMM(s.deficit),
        rec?.note ?? '',
      ]);
    }
    rows.push([]);
    rows.push(['TOTAL', '', '', '', fmtHHMM(month.worked), fmtHHMM(month.normTotal), fmtHHMM(month.overtime), fmtHHMM(month.deficit), '']);
    const csv = '﻿' + rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\r\n');
    download(`pontaj-${view.y}-${String(view.m + 1).padStart(2, '0')}.csv`, csv, 'text/csv;charset=utf-8');
  };

  const exportJSON = () => {
    download(`pontaj-backup-${todayISO}.json`, JSON.stringify(data, null, 2), 'application/json');
  };

  const importJSON = async (file: File) => {
    try {
      const parsed = parseData(JSON.parse(await file.text()));
      if (!parsed) throw new Error();
      if (!confirm('Înlocuiești toate datele actuale cu cele din backup?')) return;
      await replaceAll(parsed);
      setToast('Backup importat');
    } catch {
      setToast('Fișier invalid');
    }
  };

  const isCurrentMonth = view.y === now.getFullYear() && view.m === now.getMonth();

  return (
    <div className="app">
      <div className="bg-glow" aria-hidden />
      <header className="topbar">
        <div className="brand">
          <img className="logo" src="/icon-192.png" alt="" />
          <div>
            <h1>Pontaj</h1>
            <span>Evidența orelor de lucru</span>
          </div>
        </div>
        <div className="top-actions">
          <button className="btn ghost" onClick={exportCSV} title="Exportă luna în CSV (Excel)">
            ⇩ <span className="hide-sm">Export </span>CSV
          </button>
          <div className="settings-wrap">
            <button className="btn ghost settings-btn" onClick={() => setShowSettings((v) => !v)}>
              {user?.photo ? <img className="avatar-sm" src={user.photo} alt="" referrerPolicy="no-referrer" /> : '⚙'}
              <span className="hide-sm">Setări</span>
            </button>
            {showSettings && (
              <div className="popover card">
                {user && (
                  <>
                    <div className="account">
                      {user.photo ? (
                        <img src={user.photo} alt="" referrerPolicy="no-referrer" />
                      ) : (
                        <span className="avatar-fallback">{user.name[0]}</span>
                      )}
                      <div>
                        <strong>{user.name}</strong>
                        {user.email && <span>{user.email}</span>}
                      </div>
                      <button className="btn ghost sm" onClick={onLogout}>
                        Ieșire
                      </button>
                    </div>
                    <hr />
                  </>
                )}
                <label className="field">
                  <span>Normă zilnică (ore)</span>
                  <input
                    type="number"
                    min={1}
                    max={24}
                    step={0.5}
                    value={data.settings.dailyHours}
                    onChange={(e) =>
                      setSettings({ dailyHours: Math.max(1, Math.min(24, Number(e.target.value) || 8)) })
                    }
                  />
                </label>
                <div className="field">
                  <span>Zile lucrătoare</span>
                  <div className="dow-pick">
                    {[1, 2, 3, 4, 5, 6, 0].map((dow) => {
                      const on = data.settings.workDays.includes(dow);
                      return (
                        <button
                          key={dow}
                          className={on ? 'active' : ''}
                          onClick={() =>
                            setSettings({
                              workDays: on
                                ? data.settings.workDays.filter((x) => x !== dow)
                                : [...data.settings.workDays, dow],
                            })
                          }
                        >
                          {WEEKDAYS[dow].slice(0, 2)}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <label className="toggle">
                  <input
                    type="checkbox"
                    checked={data.settings.countHolidays}
                    onChange={(e) => setSettings({ countHolidays: e.target.checked })}
                  />
                  <span>Sărbătorile legale (RO) sunt zile libere</span>
                </label>
                <hr />
                <div className="pop-actions">
                  <button className="btn ghost sm" onClick={exportJSON}>
                    Backup JSON
                  </button>
                  <button className="btn ghost sm" onClick={() => fileRef.current?.click()}>
                    Importă backup
                  </button>
                  <button
                    className="btn ghost sm danger-text"
                    onClick={async () => {
                      if (!confirm('Ștergi TOATE pontajele? Acțiunea nu poate fi anulată.')) return;
                      await replaceAll({ ...data, days: {} });
                      setToast('Toate datele au fost șterse');
                    }}
                  >
                    Șterge tot
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="application/json"
                    hidden
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) importJSON(f);
                      e.target.value = '';
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <main>
        {banner && <div className="banner">{banner}</div>}
        {migrate && (
          <div className="banner banner-action">
            <span>
              Ai <strong>{migrate.count}</strong> zile pontate salvate doar în acest browser. Le urci în cont?
            </span>
            <div>
              <button className="btn ghost sm" onClick={migrate.dismiss}>
                Nu
              </button>
              <button
                className="btn primary sm"
                onClick={async () => {
                  await migrate.run();
                  setToast('Datele locale au fost urcate în cont');
                }}
              >
                Urcă-le
              </button>
            </div>
          </div>
        )}
        <PunchCard
          now={now}
          today={today}
          todayRec={data.days[todayISO]}
          open={open}
          dailyHours={data.settings.dailyHours}
          onPunch={punch}
        />

        <div className="month-nav">
          <button className="icon-btn" onClick={() => shiftMonth(-1)} aria-label="Luna anterioară">
            ‹
          </button>
          <h2>
            {MONTHS[view.m]} <span>{view.y}</span>
          </h2>
          <button className="icon-btn" onClick={() => shiftMonth(1)} aria-label="Luna următoare">
            ›
          </button>
          {!isCurrentMonth && (
            <button className="btn ghost sm" onClick={() => setView({ y: now.getFullYear(), m: now.getMonth() })}>
              Luna curentă
            </button>
          )}
          <span className="hint">Click pe o zi pentru a introduce sau corecta manual orele</span>
        </div>

        <StatsGrid s={month} />
        <MonthTable days={stats} data={data} now={now} onEdit={setEditing} />
      </main>

      {editing && (
        <DayEditor
          key={editing}
          iso={editing}
          rec={data.days[editing]}
          onSave={(rec) => saveDay(editing, rec)}
          onClose={() => setEditing(null)}
        />
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
