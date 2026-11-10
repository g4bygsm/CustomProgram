/** Un interval de lucru: intrare → ieșire (ora locală "HH:MM"). end = null cât timp ești pontat. */
export type Session = {
  id: string;
  start: string;
  end: string | null;
};

/** work = zi normală; co = concediu odihnă; cm = concediu medical; liber = zi liberă (nu intră în normă). */
export type DayType = 'work' | 'co' | 'cm' | 'liber';

export type DayRecord = {
  sessions: Session[];
  type?: DayType;
  note?: string;
};

export type Settings = {
  /** Ore de lucru pe zi (normă). */
  dailyHours: number;
  /** Zilele lucrătoare ale săptămânii (0 = duminică … 6 = sâmbătă). */
  workDays: number[];
  /** Sărbătorile legale din România sunt zile libere (orele lucrate atunci = suplimentare). */
  countHolidays: boolean;
};

export type AppData = {
  version: 1;
  days: Record<string, DayRecord>;
  settings: Settings;
};

export const DEFAULT_SETTINGS: Settings = {
  dailyHours: 8,
  workDays: [1, 2, 3, 4, 5],
  countHolidays: true,
};
