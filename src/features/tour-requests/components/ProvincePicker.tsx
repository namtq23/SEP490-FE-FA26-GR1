import { useId, useState, type KeyboardEvent } from 'react';
import { X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import {
  exactProvince,
  provinceInputError,
  rankProvinces,
  type ProvinceOption,
} from '../utils/province-search';
import s from './TourRequestUi.module.css';

/**
 * Ô chọn nhiều tỉnh/thành: gõ để lọc (bỏ dấu, khớp đầu tên xếp trước), ↑/↓ chọn, Enter thêm, Esc đóng,
 * Backspace ở ô trống bỏ tỉnh cuối. Chữ gõ dở không khớp danh mục hoặc trùng tỉnh đã chọn thì báo ngay dưới ô.
 */
export function ProvincePicker({
  options,
  value,
  onChange,
  nameOf,
  loading,
}: {
  options: readonly ProvinceOption[];
  value: number[];
  onChange: (ids: number[]) => void;
  nameOf: (id: number) => string;
  loading?: boolean;
}) {
  const listId = useId();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [touched, setTouched] = useState(false);
  const available = options.filter((o) => !value.includes(o.id));
  const chosen = options.filter((o) => value.includes(o.id));
  const matches = rankProvinces(available, query);
  const error = touched ? provinceInputError(query, available, chosen) : undefined;
  const shown = open && !loading && matches.length > 0;

  function add(option: ProvinceOption) {
    onChange([...value, option.id]);
    setQuery('');
    setActive(0);
    setTouched(false);
  }
  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setOpen(true);
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setActive((i) => (matches.length ? (i + step + matches.length) % matches.length : 0));
    } else if (e.key === 'Enter') {
      // Không để Enter gửi cả form yêu cầu khi đang chọn tỉnh.
      e.preventDefault();
      const pick = exactProvince(available, query) ?? (shown ? matches[active] : undefined);
      if (pick) add(pick);
      else setTouched(true);
    } else if (e.key === 'Escape' && open) {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
    } else if (e.key === 'Backspace' && !query && value.length) {
      onChange(value.slice(0, -1));
    }
  }

  return (
    <div className={s.picker}>
      <div className={s.chips}>
        {value.map((id) => (
          <span key={id} className={s.chip}>
            {nameOf(id)}
            <button
              type="button"
              aria-label={`Bỏ ${nameOf(id)}`}
              onClick={() => onChange(value.filter((x) => x !== id))}
            >
              <X aria-hidden size={14} />
            </button>
          </span>
        ))}
      </div>
      <Input
        role="combobox"
        aria-label="Thêm tỉnh/thành"
        aria-expanded={shown}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={shown ? `${listId}-${matches[active]?.id}` : undefined}
        aria-invalid={!!error || undefined}
        autoComplete="off"
        disabled={loading}
        placeholder={loading ? 'Đang tải danh mục…' : 'Gõ tên tỉnh/thành, vd “da nang”, “quang ninh”…'}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
          setTouched(false);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          setOpen(false);
          const pick = exactProvince(available, query);
          if (pick) add(pick);
          else setTouched(true);
        }}
        onKeyDown={onKeyDown}
      />
      {shown && (
        <ul id={listId} role="listbox" aria-label="Tỉnh/thành phù hợp" className={s.options}>
          {matches.map((o, i) => (
            <li
              key={o.id}
              id={`${listId}-${o.id}`}
              role="option"
              aria-selected={i === active}
              className={s.option}
              // mousedown thay vì click để chọn trước khi ô nhập mất focus.
              onMouseDown={(e) => {
                e.preventDefault();
                add(o);
              }}
              onMouseEnter={() => setActive(i)}
            >
              {o.name}
            </li>
          ))}
        </ul>
      )}
      {error && (
        <span role="alert" className={s.error}>
          {error}
        </span>
      )}
    </div>
  );
}
