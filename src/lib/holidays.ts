import { toISO } from './time';

/** Paștele ortodox (algoritmul Meeus pentru calendarul iulian, convertit în gregorian; valid 1900–2099). */
function orthodoxEaster(year: number): Date {
  const a = year % 4;
  const b = year % 7;
  const c = year % 19;
  const d = (19 * c + 15) % 30;
  const e = (2 * a + 4 * b - d + 34) % 7;
  const month = Math.floor((d + e + 114) / 31); // 3 = martie, 4 = aprilie (iulian)
  const day = ((d + e + 114) % 31) + 1;
  return new Date(year, month - 1, day + 13);
}

function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

const cache = new Map<number, Map<string, string>>();

/** Sărbătorile legale din România pentru un an: dată ISO → nume. */
export function holidaysFor(year: number): Map<string, string> {
  const hit = cache.get(year);
  if (hit) return hit;

  const m = new Map<string, string>();
  const fixed: [number, number, string][] = [
    [1, 1, 'Anul Nou'],
    [1, 2, 'Anul Nou'],
    [1, 6, 'Boboteaza'],
    [1, 7, 'Sf. Ioan Botezătorul'],
    [1, 24, 'Unirea Principatelor'],
    [5, 1, 'Ziua Muncii'],
    [6, 1, 'Ziua Copilului'],
    [8, 15, 'Adormirea Maicii Domnului'],
    [11, 30, 'Sf. Andrei'],
    [12, 1, 'Ziua Națională'],
    [12, 25, 'Crăciunul'],
    [12, 26, 'Crăciunul'],
  ];
  for (const [mo, d, name] of fixed) m.set(toISO(new Date(year, mo - 1, d)), name);

  const easter = orthodoxEaster(year);
  m.set(toISO(addDays(easter, -2)), 'Vinerea Mare');
  m.set(toISO(easter), 'Paștele');
  m.set(toISO(addDays(easter, 1)), 'Paștele');
  m.set(toISO(addDays(easter, 49)), 'Rusaliile');
  m.set(toISO(addDays(easter, 50)), 'Rusaliile');

  cache.set(year, m);
  return m;
}

export function holidayName(iso: string): string | undefined {
  return holidaysFor(Number(iso.slice(0, 4))).get(iso);
}
