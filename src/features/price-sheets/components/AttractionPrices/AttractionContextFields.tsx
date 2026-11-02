import { Input } from '@/components/ui/input';
import { formatDateRange } from '@/lib/format';
import type { ContractView } from '@/features/suppliers/services/supplier-view.types';
import type { Season } from '@/features/settings/services/catalog.types';
import {
  ANNUAL,
  NO_CONTRACT,
  LEGACY_PERIOD,
  type AttractionEntrySelection,
  type AttractionEntryPeriod,
} from '../../utils/attraction-entry-context';

export function AttractionContextFields(p: {
  selection: AttractionEntrySelection;
  onChange: (value: AttractionEntrySelection) => void;
  contracts: ContractView[];
  seasons: Season[];
  period: AttractionEntryPeriod | null;
  disabled?: boolean;
  allowSavedPeriod?: boolean;
}) {
  return (
    <div className="grid min-w-0 gap-3 sm:grid-cols-2">
      <label className="grid min-w-0 gap-1 text-table">
        Hợp đồng
        <select
          className="h-10 w-full min-w-0 rounded-md border border-rule bg-sheet px-3"
          aria-label="Hợp đồng cảnh điểm"
          value={p.selection.contractId}
          disabled={p.disabled}
          onChange={(e) => p.onChange({ ...p.selection, contractId: e.target.value })}
        >
          <option value={NO_CONTRACT}>Không có hợp đồng</option>
          {p.contracts.map((c) => (
            <option key={c.id} value={c.id} disabled={c.negotiating}>
              {c.code} · {formatDateRange(c.validFrom, c.validTo)}
              {c.negotiating ? ' · Đang đàm phán' : ''}
            </option>
          ))}
        </select>
      </label>
      <label className="grid min-w-0 gap-1 text-table">
        Mùa áp dụng
        <select
          className="h-10 w-full min-w-0 rounded-md border border-rule bg-sheet px-3"
          aria-label="Mùa áp dụng cảnh điểm"
          value={p.selection.seasonId}
          disabled={p.disabled}
          onChange={(e) => p.onChange({ ...p.selection, seasonId: e.target.value })}
        >
          <option value={ANNUAL}>Quanh năm</option>
          {p.allowSavedPeriod && <option value={LEGACY_PERIOD}>Hiệu lực đã lưu</option>}
          {p.seasons
            .filter((s) => !s.disabled || s.id === p.selection.seasonId)
            .map((s) => (
              <option key={s.id} value={s.id} disabled={s.disabled}>
                {s.name}
                {s.disabled ? ' · Đã ngừng sử dụng' : ''}
              </option>
            ))}
        </select>
      </label>
      {p.selection.seasonId === ANNUAL && (
        <label className="grid gap-1 text-table">
          Năm áp dụng
          <Input
            aria-label="Năm áp dụng"
            type="number"
            min="2000"
            max="2100"
            value={p.selection.year}
            disabled={p.disabled}
            onChange={(e) => p.onChange({ ...p.selection, year: e.target.value })}
          />
        </label>
      )}
      <div className="grid gap-1 text-table">
        <span>Hiệu lực mùa</span>
        <p className="flex min-h-10 items-center rounded-md border border-rule bg-sheet-2 px-3">
          {p.period ? formatDateRange(p.period.from, p.period.to) : 'Chưa chọn mùa hợp lệ'}
        </p>
      </div>
    </div>
  );
}
