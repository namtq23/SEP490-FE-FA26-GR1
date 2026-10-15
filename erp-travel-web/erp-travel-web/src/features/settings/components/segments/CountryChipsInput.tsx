import { X } from 'lucide-react';
import { useState, type KeyboardEvent } from 'react';
import { Input } from '@/components/ui/input';
import { COUNTRY_CODE_PATTERN, normalizeCountries } from '../../utils/segment-utils';

interface CountryChipsInputProps {
  id: string;
  value: string[];
  onChange: (codes: string[]) => void;
  onBlur?: () => void;
  invalid?: boolean;
  describedBy?: string;
}

/** Chip mã nước dạng chữ (ISO alpha-2, không cờ): gõ "TW" rồi Enter/dấu phẩy; Backspace xoá chip cuối. */
export function CountryChipsInput({
  id,
  value,
  onChange,
  onBlur,
  invalid,
  describedBy,
}: CountryChipsInputProps) {
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);

  const commit = () => {
    const codes = text
      .split(/[\s,;]+/)
      .map((c) => c.trim().toUpperCase())
      .filter(Boolean);
    if (!codes.length) return;
    const bad = codes.find((c) => !COUNTRY_CODE_PATTERN.test(c));
    if (bad) {
      setError(`"${bad}" không phải mã nước 2 chữ cái (vd TW, JP)`);
      return;
    }
    onChange(normalizeCountries([...value, ...codes]));
    setText('');
    setError(null);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      commit();
    } else if (e.key === 'Backspace' && !text && value.length) {
      onChange(value.slice(0, -1));
    }
  };

  return (
    <div className="grid gap-1.5">
      <div className="flex min-h-8 flex-wrap items-center gap-1.5 rounded-md border border-rule-strong bg-sheet px-2 py-1 focus-within:border-ring">
        {value.map((code) => (
          <span
            key={code}
            className="inline-flex items-center gap-1 rounded-sm bg-sheet-2 pl-1.5 font-mono text-mono text-ink-2"
          >
            {code}
            <button
              type="button"
              className="rounded-sm p-0.5 text-ink-3 hover:text-ink focus-visible:outline-2 focus-visible:outline-ring"
              onClick={() => onChange(value.filter((c) => c !== code))}
              aria-label={`Bỏ ${code}`}
            >
              <X aria-hidden className="size-3" />
            </button>
          </span>
        ))}
        <Input
          id={id}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
          onBlur={() => {
            commit();
            onBlur?.();
          }}
          placeholder={value.length ? '' : 'Gõ mã nước, vd TW rồi Enter'}
          aria-invalid={invalid || !!error}
          aria-describedby={describedBy}
          className="h-6 min-w-24 flex-1 border-0 px-1 font-mono uppercase shadow-none focus-visible:ring-0"
        />
      </div>
      {error && <p className="text-caption text-danger">{error}</p>}
    </div>
  );
}
