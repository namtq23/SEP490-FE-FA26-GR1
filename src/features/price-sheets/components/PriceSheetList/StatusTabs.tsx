import { clsx } from 'clsx';
import { STATUS_MAP } from '@/components/common/StatusBadge/status-map';
import type { PriceSheetStatus } from '../../services/price-sheet.types';

const ORDER: PriceSheetStatus[] = ['draft', 'pending', 'returned', 'approved', 'expired'];

const COUNT_TONE: Record<PriceSheetStatus | 'all', string> = {
  all: 'bg-primary-wash text-primary-ink',
  draft: 'bg-sheet-2 text-ink-2',
  pending: 'bg-gold-wash text-gold-ink',
  returned: 'bg-danger-wash text-danger',
  approved: 'bg-success-wash text-success',
  expired: 'bg-sheet-2 text-ink-3',
};

interface StatusTabsProps {
  value: PriceSheetStatus | '';
  counts: Record<PriceSheetStatus | 'all', number>;
  onChange: (value: PriceSheetStatus | '') => void;
}

/** Tab trạng thái có đếm (S10): Tất cả · Nháp · Chờ duyệt · Bị trả về · Đã duyệt · Hết hiệu lực. */
export function StatusTabs({ value, counts, onChange }: StatusTabsProps) {
  const tabs: { key: PriceSheetStatus | ''; label: string; tone: string; count: number }[] = [
    { key: '', label: 'Tất cả', tone: COUNT_TONE.all, count: counts.all },
    ...ORDER.map((s) => ({
      key: s,
      label: STATUS_MAP.priceSheet[s].label,
      tone: COUNT_TONE[s],
      count: counts[s],
    })),
  ];
  return (
    <div
      role="tablist"
      aria-label="Lọc theo trạng thái"
      className="flex flex-wrap gap-1 border-b border-rule-strong"
    >
      {tabs.map((t) => {
        const active = t.key === value;
        return (
          <button
            key={t.key || 'all'}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(t.key)}
            className={clsx(
              '-mb-px inline-flex items-center gap-2 border-b-2 px-3 py-2 text-table transition-colors',
              'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
              active
                ? 'border-primary font-semibold text-ink'
                : 'border-transparent text-ink-3 hover:text-ink',
            )}
          >
            {t.label}
            <span className={clsx('rounded-sm px-1.5 text-caption tabular-nums', t.tone)}>{t.count}</span>
          </button>
        );
      })}
    </div>
  );
}
