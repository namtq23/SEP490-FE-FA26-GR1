import { useRef } from 'react';
import { Link } from 'react-router';
import { SearchableSelect } from '@/components/common/SearchableSelect';
import { usePartner, usePartnerAccess } from '../hooks/use-partners';
import { partnersService } from '../services/partners.api';
import type { Partner } from '../services/partners.types';
import s from './PartnerUi.module.css';
import { partnerCountryName } from '../utils/partner-validation';

const label = (p: Partner) => `${p.code} · ${p.name}`;

/**
 * Chọn đối tác theo ID cho form báo giá / đoàn: một ô duy nhất, bấm vào gõ mã hoặc tên để tìm
 * trong danh bạ (lọc phía server). Tên trùng vẫn phân biệt được nhờ mã và quốc gia.
 */
export function PartnerPicker({
  id,
  value,
  onChange,
  disabled,
  invalid,
}: {
  id: string;
  value?: number;
  onChange: (partner: Partner | null) => void;
  disabled?: boolean;
  invalid?: boolean;
}) {
  const { user } = usePartnerAccess();
  const selected = usePartner(value);
  // Giữ đối tác đã tải để trả về đủ object khi chọn.
  const loaded = useRef(new Map<number, Partner>());

  return (
    <div className={s.picker}>
      <SearchableSelect
        id={id}
        value={value ? String(value) : null}
        onChange={(v) => onChange(v ? (loaded.current.get(Number(v)) ?? null) : null)}
        queryKey={['partners', user?.id, 'picker']}
        fetchOptions={async (search) => {
          const page = await partnersService.list({ search, page: 1, pageSize: 30 });
          return page.data.map((p) => {
            loaded.current.set(p.id, p);
            return { value: String(p.id), label: label(p), hint: partnerCountryName(p.country) ?? undefined };
          });
        }}
        selectedLabel={selected.data ? label(selected.data) : undefined}
        placeholder="Chọn đối tác trong danh bạ…"
        searchPlaceholder="Gõ mã hoặc tên đại lý…"
        emptyText="Không tìm thấy đối tác"
        disabled={disabled}
        aria-invalid={invalid || undefined}
      />
      <p className={s.subtle}>
        Chưa có trong danh bạ?{' '}
        <Link to="/partners" target="_blank" rel="noreferrer">
          Mở danh bạ đối tác ↗
        </Link>
      </p>
    </div>
  );
}
