import { useEffect, useState } from 'react';
import { holidayName } from '../lib/holidays';
import { fmtDur, fromISO, MONTHS, toMin, uid, WEEKDAYS } from '../lib/time';
import type { DayRecord, DayType, Session } from '../lib/types';
import { TimeInput } from './TimeInput';

type Props = {
  iso: string;
  rec: DayRecord | undefined;
  onSave: (rec: DayRecord) => void;
  onClose: () => void;
};

const TYPES: { value: DayType; label: string }[] = [
  { value: 'work', label: 'Zi normală' },
  { value: 'co', label: 'Concediu odihnă' },
  { value: 'cm', label: 'Concediu medical' },
  { value: 'liber', label: 'Zi liberă' },
];

function dur(s: Session): number | null {
  if (!s.start || !s.end) return null;
  let d = toMin(s.end) - toMin(s.start);
  if (d < 0) d += 24 * 60;
  return d;
}

export function DayEditor({ iso, rec, onSave, onClose }: Props) {
  const [sessions, setSessions] = useState<Session[]>(() =>
    rec?.sessions.length ? rec.sessions.map((s) => ({ ...s })) : [],
  );
  const [type, setType] = useState<DayType>(rec?.type ?? 'work');
  const [note, setNote] = useState(rec?.note ?? '');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const date = fromISO(iso);
  const holiday = holidayName(iso);

  const update = (id: string, patch: Partial<Session>) =>
    setSessions((xs) => xs.map((s) => (s.id === id ? { ...s, ...patch } : s)));

  const addSession = () => {
    const last = sessions[sessions.length - 1];
    if (!last) {
      setSessions([{ id: uid(), start: '09:00', end: '13:00' }]);
    } else {
      const start = last.end ?? '13:30';
      const end = `${String(Math.min(23, Number(start.slice(0, 2)) + 4)).padStart(2, '0')}${start.slice(2)}`;
      setSessions([...sessions, { id: uid(), start, end }]);
    }
  };

  const preset = () =>
    setSessions([
      { id: uid(), start: '09:00', end: '13:00' },
      { id: uid(), start: '13:30', end: '17:30' },
    ]);

  const total = sessions.reduce((sum, s) => sum + (dur(s) ?? 0), 0);
  const invalid = sessions.some((s) => !s.start);

  const save = () => {
    const clean = sessions.filter((s) => s.start).map((s) => ({ ...s, end: s.end || null }));
    onSave({ sessions: clean, type, note: note.trim() || undefined });
  };

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal card" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-modal>
        <header className="modal-head">
          <div>
            <h2>
              {WEEKDAYS[date.getDay()]}, {date.getDate()} {MONTHS[date.getMonth()]}
            </h2>
            {holiday && <span className="tag tag-holiday">{holiday}</span>}
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Închide">
            ✕
          </button>
        </header>

        <div className="seg">
          {TYPES.map((t) => (
            <button key={t.value} className={type === t.value ? 'active' : ''} onClick={() => setType(t.value)}>
              {t.label}
            </button>
          ))}
        </div>

        <div className="sessions-edit">
          {sessions.length === 0 && (
            <div className="empty">
              Niciun interval pentru ziua asta.
              <button className="link" onClick={preset}>
                Completează 09:00–13:00 + 13:30–17:30
              </button>
            </div>
          )}
          {sessions.map((s, i) => {
            const d = dur(s);
            return (
              <div className="sess-row" key={s.id}>
                <span className="sess-idx">{i + 1}</span>
                <label>
                  <span>Intrare</span>
                  <TimeInput value={s.start} onChange={(v) => update(s.id, { start: v })} />
                </label>
                <span className="arrow">→</span>
                <label>
                  <span>Ieșire</span>
                  <TimeInput
                    value={s.end ?? ''}
                    placeholder="în curs"
                    onChange={(v) => update(s.id, { end: v || null })}
                  />
                </label>
                <span className="sess-dur">{d === null ? 'în curs' : fmtDur(d)}</span>
                <button
                  className="icon-btn danger"
                  onClick={() => setSessions((xs) => xs.filter((x) => x.id !== s.id))}
                  aria-label="Șterge intervalul"
                >
                  🗑
                </button>
              </div>
            );
          })}
          <button className="btn ghost add" onClick={addSession}>
            + Adaugă interval
          </button>
        </div>

        <label className="note-field">
          <span>Notiță</span>
          <input
            type="text"
            placeholder="ex: deplasare, ședință, recuperare…"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>

        <footer className="modal-foot">
          <span className="total">
            Total: <strong>{fmtDur(total)}</strong>
          </span>
          <div className="foot-actions">
            <button className="btn ghost" onClick={onClose}>
              Anulează
            </button>
            <button className="btn primary" onClick={save} disabled={invalid}>
              Salvează
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
