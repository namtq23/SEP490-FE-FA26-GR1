import { useEffect, useState, type Ref } from 'react';
import { Link } from 'react-router';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { usePartner, usePartners } from '../hooks/use-partners';
import type { Partner } from '../services/partners.types';
import s from './PartnerUi.module.css';

/** Reusable ID-based selector for quotation/group forms; duplicate names remain distinguishable. */
export function PartnerPicker({
  id,
  value,
  onChange,
  disabled,
  onBlur,
  invalid,
  selectRef,
}: {
  id: string;
  value?: number;
  onChange: (partner: Partner | null) => void;
  disabled?: boolean;
  onBlur?: () => void;
  invalid?: boolean;
  selectRef?: Ref<HTMLSelectElement>;
}) {
  const [search, setSearch] = useState(''),
    [debounced, setDebounced] = useState('');
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);
  const query = usePartners({ search: debounced, page: 1, pageSize: 30 });
  const selected = usePartner(value);
  const rows = [...(query.data?.data ?? [])];
  if (selected.data && !rows.some((p) => p.id === selected.data.id)) rows.unshift(selected.data);
  return (
    <div className={s.picker}>
      <Input
        aria-label="Tìm đối tác theo mã hoặc tên"
        placeholder="Tìm mã hoặc tên đại lý…"
        value={search}
        disabled={disabled}
        onChange={(e) => setSearch(e.target.value)}
      />
      <select
        ref={selectRef}
        id={id}
        value={value ?? ''}
        aria-invalid={invalid || undefined}
        disabled={disabled || query.isPending}
        onBlur={onBlur}
        onChange={(e) => onChange(rows.find((p) => p.id === Number(e.target.value)) ?? null)}
      >
        <option value="">{query.isPending ? 'Đang tải đối tác…' : 'Chọn đối tác đã có trong danh bạ'}</option>
        {rows.map((p) => (
          <option key={p.id} value={p.id}>
            {p.code} · {p.name}
            {p.country ? ` · ${p.country}` : ''}
          </option>
        ))}
      </select>
      {(query.error || selected.error) && (
        <div className={s.error} role="alert">
          {(query.error ?? selected.error)?.message}
          <Button
            size="sm"
            variant="link"
            onClick={() => {
              void query.refetch();
              if (value) void selected.refetch();
            }}
            type="button"
          >
            Thử lại
          </Button>
        </div>
      )}
      <p className={s.subtle}>
        {query.data && query.data.meta.total > 30 ? 'Nhập mã hoặc tên để tìm trong danh bạ. ' : ''}
        <Link to="/partners" target="_blank" rel="noreferrer">
          Mở danh bạ đối tác ↗
        </Link>
      </p>
    </div>
  );
}
