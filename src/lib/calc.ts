import { holidayName } from './holidays';
import { fromISO, toISO, toMin } from './time';
import type { AppData, DayRecord, Session, Settings } from './types';

/**
 * Durata unui interval în minute. Dacă ieșirea e înaintea intrării (tură peste miezul nopții) se adaugă 24h.
 * Un interval deschis (end = null) se calculează până la `now`, doar dacă e ziua curentă sau ziua precedentă.
 */
export function sessionMinutes(s: Session, iso: string, now: Date): number {
  const start = toMin(s.start);
  let end: number;
  if (s.end) {
    end = toMin(s.end);
  } else {
    const today = toISO(now);
    const nowMin = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
    if (iso === today) end = nowMin;
    else if (iso < today) end = nowMin + 24 * 60 * daysBetween(iso, today);
    else return 0;
    return Math.max(0, end - start);
  }
  if (end < start) end += 24 * 60;
  return end - start;
}

function daysBetween(a: string, b: string): number {
  return Math.round((fromISO(b).getTime() - fromISO(a).getTime()) / 86_400_000);
}

export function workedMinutes(rec: DayRecord | undefined, iso: string, now: Date): number {
  if (!rec) return 0;
  return rec.sessions.reduce((sum, s) => sum + sessionMinutes(s, iso, now), 0);
}

/** Pauzele = golurile dintre intervale consecutive. */
export function breakMinutes(rec: DayRecord | undefined): number {
  if (!rec || rec.sessions.length < 2) return 0;
  const sorted = sortSessions(rec.sessions);
  let total = 0;
  for (let i = 1; i < sorted.length; i++) {
    const prevEnd = sorted[i - 1].end;
    if (!prevEnd) continue;
    total += Math.max(0, toMin(sorted[i].start) - toMin(prevEnd));
  }
  return total;
}

export function sortSessions(sessions: Session[]): Session[] {
  return [...sessions].sort((a, b) => toMin(a.start) - toMin(b.start));
}

export type DayKind = 'work' | 'weekend' | 'holiday' | 'co' | 'cm' | 'liber';

export type DayStats = {
  iso: string;
  kind: DayKind;
  holiday?: string;
  /** zi care intră în norma de lucru */
  isWorkday: boolean;
  worked: number;
  norm: number;
  overtime: number;
  /** minute lipsă față de normă (doar pentru zile trecute) */
  deficit: number;
  breaks: number;
  open: boolean;
};

export function dayStats(iso: string, data: AppData, now: Date): DayStats {
  const { settings } = data;
  const rec = data.days[iso];
  const dow = fromISO(iso).getDay();
  const holiday = holidayName(iso);
  const today = toISO(now);

  let kind: DayKind = 'work';
  if (rec?.type && rec.type !== 'work') kind = rec.type;
  else if (holiday && settings.countHolidays) kind = 'holiday';
  else if (!settings.workDays.includes(dow)) kind = 'weekend';

  const isWorkday = kind === 'work';
  const worked = workedMinutes(rec, iso, now);
  const norm = isWorkday ? settings.dailyHours * 60 : 0;
  const overtime = isWorkday ? Math.max(0, worked - norm) : worked;
  const deficit = isWorkday && iso < today ? Math.max(0, norm - worked) : 0;

  return {
    iso,
    kind,
    holiday,
    isWorkday,
    worked,
    norm,
    overtime,
    deficit,
    breaks: breakMinutes(rec),
    open: !!rec?.sessions.some((s) => !s.end),
  };
}

export type MonthStats = {
  worked: number;
  /** norma pe toată luna */
  normTotal: number;
  /** norma până azi inclusiv */
  normToDate: number;
  overtime: number;
  overtimeWeekday: number;
  overtimeOff: number;
  deficit: number;
  workdaysTotal: number;
  workdaysPresent: number;
  /** ore lucrate − normă până azi */
  balance: number;
};

export function monthStats(days: DayStats[], now: Date): MonthStats {
  const today = toISO(now);
  const s: MonthStats = {
    worked: 0, normTotal: 0, normToDate: 0, overtime: 0, overtimeWeekday: 0,
    overtimeOff: 0, deficit: 0, workdaysTotal: 0, workdaysPresent: 0, balance: 0,
  };
  let todayExtra = 0;
  for (const d of days) {
    s.worked += d.worked;
    s.normTotal += d.norm;
    if (d.iso < today) s.normToDate += d.norm;
    // ziua curentă e în desfășurare: intră în sold doar cu ce depășește norma
    if (d.iso === today) todayExtra = d.worked - d.overtime;
    s.overtime += d.overtime;
    if (d.isWorkday) s.overtimeWeekday += d.overtime;
    else s.overtimeOff += d.overtime;
    s.deficit += d.deficit;
    if (d.isWorkday) {
      s.workdaysTotal++;
      if (d.worked > 0) s.workdaysPresent++;
    }
  }
  s.balance = s.worked - todayExtra - s.normToDate;
  return s;
}

/**
 * Găsește intervalul deschis (pontaj activ), căutând în ultimele zile pontate până azi inclusiv.
 * Zilele din viitor (ex. concediu planificat) se exclud ÎNAINTE de a limita căutarea,
 * altfel ar ocupa toate locurile și pontajul de azi n-ar mai fi găsit.
 */
export function findOpenSession(data: AppData, now: Date): { iso: string; session: Session } | null {
  const today = toISO(now);
  const candidates = Object.keys(data.days)
    .filter((iso) => iso <= today)
    .sort()
    .reverse()
    .slice(0, 5);
  for (const iso of candidates) {
    const s = sortSessions(data.days[iso].sessions ?? []).find((x) => !x.end);
    if (s) return { iso, session: s };
  }
  return null;
}

export function isValidSettings(s: unknown): s is Settings {
  const x = s as Settings;
  return !!x && typeof x.dailyHours === 'number' && Array.isArray(x.workDays) && typeof x.countHolidays === 'boolean';
}
