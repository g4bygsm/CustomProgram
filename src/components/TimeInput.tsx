import { useEffect, useState } from 'react';

type Props = {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  'aria-label'?: string;
};

/** Normalizează "8", "830", "8:3", "08.30" → "08:30". Returnează null dacă nu e o oră validă. */
export function normalizeTime(raw: string): string | null {
  const s = raw.trim().replace(/[.,h ]/g, ':');
  if (!s) return null;
  let h: number, m: number;
  if (s.includes(':')) {
    const [a, b = '0'] = s.split(':');
    h = Number(a);
    m = Number(b.padEnd(2, '0').slice(0, 2));
  } else if (s.length <= 2) {
    h = Number(s);
    m = 0;
  } else {
    h = Number(s.slice(0, s.length - 2));
    m = Number(s.slice(-2));
  }
  if (!Number.isInteger(h) || !Number.isInteger(m) || h < 0 || h > 23 || m < 0 || m > 59) return null;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Câmp de oră 24h (independent de limba browserului). Acceptă și scriere rapidă: "830" → 08:30. */
export function TimeInput({ value, onChange, placeholder = '--:--', ...rest }: Props) {
  const [text, setText] = useState(value);
  const [bad, setBad] = useState(false);

  useEffect(() => setText(value), [value]);

  const commit = () => {
    if (!text.trim()) {
      setBad(false);
      onChange('');
      return;
    }
    const n = normalizeTime(text);
    if (n) {
      setBad(false);
      setText(n);
      onChange(n);
    } else {
      setBad(true);
    }
  };

  return (
    <input
      type="text"
      inputMode="numeric"
      maxLength={5}
      className={bad ? 'invalid' : ''}
      placeholder={placeholder}
      value={text}
      onChange={(e) => {
        setText(e.target.value);
        const n = e.target.value.length === 5 ? normalizeTime(e.target.value) : null;
        if (n) {
          setBad(false);
          onChange(n);
        }
      }}
      onBlur={commit}
      onKeyDown={(e) => e.key === 'Enter' && commit()}
      {...rest}
    />
  );
}
