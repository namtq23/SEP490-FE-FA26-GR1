import { SERVICE_TYPE_LABELS } from '@/lib/labels';
import { QUOTE_SERVICE_TYPES } from '@/features/tours/services/tours.types';
import { cn } from '@/lib/utils';
import type { ServiceType } from '@/types/common';
import type { RateEntry } from '@/features/rates/services/rate.types';

interface TypeChipsProps {
  entries: Pick<RateEntry, 'serviceType'>[];
  value: ServiceType | 'all';
  onChange: (value: ServiceType | 'all') => void;
}

/** Chip loại dịch vụ kèm số lượng: "Tất cả · 7", "Khách sạn · 4"… */
export function TypeChips({ entries, value, onChange }: TypeChipsProps) {
  const options: { value: ServiceType | 'all'; label: string; count: number }[] = [
    { value: 'all', label: 'Tất cả', count: entries.length },
    ...QUOTE_SERVICE_TYPES.map((t) => ({
      value: t,
      label: SERVICE_TYPE_LABELS[t],
      count: entries.filter((e) => e.serviceType === t).length,
    })),
  ];
  return (
    <div role="group" aria-label="Lọc theo loại dịch vụ" className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            className={cn(
              'h-7 rounded-sm border px-2.5 text-table focus-visible:outline-2 focus-visible:outline-ring',
              active
                ? 'border-primary bg-primary-wash font-semibold text-primary-ink'
                : 'border-rule-strong bg-sheet text-ink-2 hover:bg-sheet-2',
            )}
          >
            {o.label} · <span className="num">{o.count}</span>
          </button>
        );
      })}
    </div>
  );
}
