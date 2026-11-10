import { isValidSettings } from './calc';
import { DEFAULT_SETTINGS, type AppData } from './types';

const KEY = 'pontaj.data.v1';

export function emptyData(): AppData {
  return { version: 1, days: {}, settings: { ...DEFAULT_SETTINGS } };
}

export function parseData(raw: unknown): AppData | null {
  const d = raw as AppData;
  if (!d || typeof d !== 'object' || typeof d.days !== 'object') return null;
  return {
    version: 1,
    days: d.days,
    settings: isValidSettings(d.settings) ? d.settings : { ...DEFAULT_SETTINGS },
  };
}

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyData();
    return parseData(JSON.parse(raw)) ?? emptyData();
  } catch {
    return emptyData();
  }
}

export function saveData(data: AppData) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* stocare indisponibilă – datele rămân doar în memorie */
  }
}

export function download(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
