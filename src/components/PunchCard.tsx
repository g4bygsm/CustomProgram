import { sortSessions, type DayStats } from '../lib/calc';
import { fmtDur, MONTHS, pad, toMin, WEEKDAYS } from '../lib/time';
import type { DayRecord, Session } from '../lib/types';

type Props = {
  now: Date;
  today: DayStats;
  todayRec: DayRecord | undefined;
  open: { iso: string; session: Session } | null;
  dailyHours: number;
  onPunch: () => void;
};

export function PunchCard({ now, today, todayRec, open, dailyHours, onPunch }: Props) {
  const sessions = todayRec?.sessions ?? [];
  const hasSessions = sessions.length > 0;
  const status = open ? 'in' : hasSessions ? 'break' : 'off';
  const statusLabel = { in: 'La lucru', break: 'Depontat · pauză', off: 'Nepontat azi' }[status];

  const norm = dailyHours * 60;
  const pct = Math.min(1, today.worked / norm);
  const remaining = Math.max(0, norm - today.worked);
  const R = 84;
  const C = 2 * Math.PI * R;

  // estimare ora de plecare: acum + rămas (doar când ești pontat)
  let leaveAt: string | null = null;
  if (open && remaining > 0 && today.isWorkday) {
    const t = new Date(now.getTime() + remaining * 60_000);
    leaveAt = `${pad(t.getHours())}:${pad(t.getMinutes())}`;
  }

  return (
    <section className="card punch">
      <div className="punch-left">
        <div className="punch-date">
          {WEEKDAYS[now.getDay()]}, {now.getDate()} {MONTHS[now.getMonth()]} {now.getFullYear()}
        </div>
        <div className="clock">
          {pad(now.getHours())}:{pad(now.getMinutes())}
          <span className="clock-sec">:{pad(now.getSeconds())}</span>
        </div>
        <div className={`status status-${status}`}>
          <span className="dot" />
          {statusLabel}
          {open && <span className="status-since">din {open.session.start}</span>}
        </div>

        <button className={`punch-btn ${open ? 'is-out' : 'is-in'}`} onClick={onPunch}>
          <span className="punch-btn-icon">{open ? '⏸' : '▶'}</span>
          <span>
            <strong>{open ? 'Depontează-mă' : hasSessions ? 'Repontează-mă' : 'Pontează-mă'}</strong>
            <small>{open ? 'Pauză sau final de program' : 'Începe un interval de lucru'}</small>
          </span>
        </button>

        <div className="punch-meta">
          <div>
            <span>Pauze azi</span>
            <strong>{fmtDur(today.breaks)}</strong>
          </div>
          <div>
            <span>{today.isWorkday ? 'Rămas din normă' : 'Zi liberă'}</span>
            <strong>{today.isWorkday ? fmtDur(remaining) : '—'}</strong>
          </div>
          <div>
            <span>Plecare estimată</span>
            <strong>{leaveAt ?? '—'}</strong>
          </div>
        </div>
      </div>

      <div className="punch-right">
        <div className="ring">
          <svg viewBox="0 0 200 200">
            <defs>
              <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="var(--accent)" />
                <stop offset="100%" stopColor="var(--accent-2)" />
              </linearGradient>
            </defs>
            <circle cx="100" cy="100" r={R} className="ring-track" />
            <circle
              cx="100"
              cy="100"
              r={R}
              className="ring-fill"
              strokeDasharray={C}
              strokeDashoffset={C * (1 - pct)}
              style={{ opacity: pct > 0.002 ? 1 : 0 }}
              transform="rotate(-90 100 100)"
            />
          </svg>
          <div className="ring-center">
            <div className="ring-value">{fmtDur(today.worked)}</div>
            <div className="ring-label">lucrat azi din {dailyHours}h</div>
            {today.overtime > 0 && <div className="ring-ot">+{fmtDur(today.overtime)} suplimentar</div>}
          </div>
        </div>
        <Timeline sessions={sessions} now={now} />
      </div>
    </section>
  );
}

function Timeline({ sessions, now }: { sessions: Session[]; now: Date }) {
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const sorted = sortSessions(sessions);
  const segs = sorted.map((s) => {
    const a = toMin(s.start);
    let b = s.end ? toMin(s.end) : nowMin;
    if (b < a) b = 24 * 60;
    return { a, b, open: !s.end, id: s.id };
  });
  const lo = Math.min(6 * 60, ...segs.map((s) => Math.floor(s.a / 60) * 60));
  const hi = Math.max(20 * 60, ...segs.map((s) => Math.ceil(s.b / 60) * 60));
  const span = hi - lo;
  const ticks: number[] = [];
  for (let t = lo; t <= hi; t += 120) ticks.push(t);

  return (
    <div className="timeline">
      <div className="timeline-track">
        {segs.map((s) => (
          <div
            key={s.id}
            className={`timeline-seg ${s.open ? 'open' : ''}`}
            style={{ left: `${((s.a - lo) / span) * 100}%`, width: `${Math.max(0.6, ((s.b - s.a) / span) * 100)}%` }}
          />
        ))}
        {nowMin >= lo && nowMin <= hi && (
          <div className="timeline-now" style={{ left: `${((nowMin - lo) / span) * 100}%` }} />
        )}
      </div>
      <div className="timeline-ticks">
        {ticks.map((t) => (
          <span key={t} style={{ left: `${((t - lo) / span) * 100}%` }}>
            {pad(Math.floor(t / 60) % 24)}
          </span>
        ))}
      </div>
    </div>
  );
}
