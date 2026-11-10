export const pad = (n: number) => String(n).padStart(2, '0');

/** Dată locală → "YYYY-MM-DD" (fără conversie UTC). */
export function toISO(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function fromISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function nowHHMM(d = new Date()): string {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function toMin(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

/** Minute → "7h 45m" */
export function fmtDur(min: number, opts: { sign?: boolean } = {}): string {
  const neg = min < 0;
  const abs = Math.round(Math.abs(min));
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  const s = neg ? '−' : opts.sign && abs > 0 ? '+' : '';
  if (h === 0) return `${s}${m}m`;
  return `${s}${h}h${m ? ` ${pad(m)}m` : ''}`;
}

/** Minute → "07:45" (pentru afișaj tip ceas / export). */
export function fmtHHMM(min: number): string {
  const neg = min < 0;
  const abs = Math.round(Math.abs(min));
  return `${neg ? '-' : ''}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`;
}

export function daysInMonth(year: number, month: number): string[] {
  const n = new Date(year, month + 1, 0).getDate();
  return Array.from({ length: n }, (_, i) => toISO(new Date(year, month, i + 1)));
}

export const WEEKDAYS_SHORT = ['Dum', 'Lun', 'Mar', 'Mie', 'Joi', 'Vin', 'Sâm'];
export const WEEKDAYS = ['Duminică', 'Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă'];
export const MONTHS = [
  'Ianuarie', 'Februarie', 'Martie', 'Aprilie', 'Mai', 'Iunie',
  'Iulie', 'August', 'Septembrie', 'Octombrie', 'Noiembrie', 'Decembrie',
];

export const uid = () => Math.random().toString(36).slice(2, 10);
