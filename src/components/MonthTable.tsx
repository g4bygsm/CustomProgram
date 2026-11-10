import { sortSessions, type DayStats } from '../lib/calc';
import { fmtDur, fromISO, toISO, WEEKDAYS_SHORT } from '../lib/time';
import type { AppData } from '../lib/types';

type Props = {
  days: DayStats[];
  data: AppData;
  now: Date;
  onEdit: (iso: string) => void;
};

const KIND_LABEL: Record<string, string> = {
  weekend: 'Weekend',
  holiday: 'Sărbătoare',
  co: 'Concediu',
  cm: 'Medical',
  liber: 'Liber',
};

export function MonthTable({ days, data, now, onEdit }: Props) {
  const today = toISO(now);
  return (
    <section className="card table-card">
      <div className="table-head">
        <span>Ziua</span>
        <span>Intervale</span>
        <span className="num">Lucrat</span>
        <span className="num">Suplim.</span>
        <span />
      </div>
      <div className="rows">
        {days.map((d) => {
          const date = fromISO(d.iso);
          const rec = data.days[d.iso];
          const sessions = rec ? sortSessions(rec.sessions) : [];
          const future = d.iso > today;
          return (
            <button
              key={d.iso}
              className={[
                'row',
                `kind-${d.kind}`,
                d.iso === today ? 'is-today' : '',
                future ? 'is-future' : '',
                d.deficit > 0 ? 'is-short' : '',
              ].join(' ')}
              onClick={() => onEdit(d.iso)}
            >
              <span className="row-day">
                <span className="row-num">{date.getDate()}</span>
                <span className="row-dow">{WEEKDAYS_SHORT[date.getDay()]}</span>
              </span>

              <span className="row-sessions">
                {d.kind !== 'work' && (
                  <span className={`tag tag-${d.kind}`} title={d.holiday}>
                    {d.kind === 'holiday' ? d.holiday : KIND_LABEL[d.kind]}
                  </span>
                )}
                {sessions.map((s) => (
                  <span key={s.id} className={`chip ${s.end ? '' : 'chip-open'}`}>
                    {s.start} – {s.end ?? 'acum'}
                  </span>
                ))}
                {sessions.length === 0 && d.kind === 'work' && !future && (
                  <span className="muted">{d.iso === today ? 'încă nepontat' : 'fără pontaj'}</span>
                )}
                {rec?.note && <span className="note" title={rec.note}>✎ {rec.note}</span>}
              </span>

              <span className="num row-worked">
                {d.worked > 0 ? fmtDur(d.worked) : '—'}
                {d.deficit > 0 && <small className="short">−{fmtDur(d.deficit)}</small>}
              </span>
              <span className={`num ${d.overtime > 0 ? 'ot' : 'muted'}`}>
                {d.overtime > 0 ? `+${fmtDur(d.overtime)}` : '—'}
              </span>
              <span className="row-edit" aria-hidden>
                ✎
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
