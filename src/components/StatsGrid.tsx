import type { MonthStats } from '../lib/calc';
import { fmtDur } from '../lib/time';

export function StatsGrid({ s }: { s: MonthStats }) {
  const pct = s.normTotal ? Math.min(100, (s.worked / s.normTotal) * 100) : 0;
  return (
    <section className="stats">
      <div className="card stat">
        <span className="stat-label">Ore lucrate</span>
        <strong className="stat-value">{fmtDur(s.worked)}</strong>
        <div className="bar">
          <div className="bar-fill" style={{ width: `${pct}%` }} />
        </div>
        <span className="stat-sub">
          {Math.round(pct)}% din norma lunii ({fmtDur(s.normTotal)})
        </span>
      </div>

      <div className="card stat">
        <span className="stat-label">Normă lunară</span>
        <strong className="stat-value">{fmtDur(s.normTotal)}</strong>
        <span className="stat-sub">
          {s.workdaysTotal} zile lucrătoare · {s.workdaysPresent} cu prezență
        </span>
      </div>

      <div className="card stat stat-ot">
        <span className="stat-label">Ore suplimentare</span>
        <strong className="stat-value">{fmtDur(s.overtime)}</strong>
        <span className="stat-sub">
          {fmtDur(s.overtimeWeekday)} în zile lucrătoare · {fmtDur(s.overtimeOff)} weekend/sărbători
        </span>
      </div>

      <div className={`card stat ${s.balance >= 0 ? 'stat-pos' : 'stat-neg'}`}>
        <span className="stat-label">Sold ore</span>
        <strong className="stat-value">{fmtDur(s.balance, { sign: true })}</strong>
        <span className="stat-sub">
          lucrat − normă zile încheiate ({fmtDur(s.normToDate)}){s.deficit > 0 ? ` · ${fmtDur(s.deficit)} lipsă` : ''}
        </span>
      </div>
    </section>
  );
}
