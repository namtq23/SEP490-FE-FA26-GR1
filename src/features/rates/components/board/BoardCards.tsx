import { Plus, X } from 'lucide-react';
import { MoneyText } from '@/components/common/MoneyText';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { formatDateRange, formatNumber } from '@/lib/format';
import { SERVICE_TYPE_LABELS, SERVICE_UNIT_LABELS } from '@/lib/labels';
import type { Id } from '@/types/common';
import { formatFocPolicy } from '@/features/quotes/utils/foc';
import type { BoardColumn, CompareItem } from '../../utils/compare-board';
import { approxOther } from '../../utils/rate-compare';

interface BoardCardsProps {
  columns: BoardColumn[];
  exchangeRate: number;
  segmentName: string;
  onRemove: (serviceItemId: Id) => void;
  onPeek: (item: CompareItem) => void;
  onAdd?: (item: CompareItem) => void;
}

/** Khác loại dịch vụ: không so theo dòng — mỗi mục một thẻ cạnh nhau. */
export function BoardCards({ columns, exchangeRate, segmentName, onRemove, onPeek, onAdd }: BoardCardsProps) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fit,minmax(13rem,1fr))] gap-3">
      {columns.map(({ item, entry, starTierName, surveyScore, regionName }) => {
        const other = entry ? approxOther(entry.net, entry.currency, exchangeRate) : null;
        const foc = formatFocPolicy(entry?.focPolicy, item.serviceType);
        return (
          <li
            key={item.serviceItemId}
            className="flex flex-col gap-2 rounded-xl border border-rule bg-sheet p-3 shadow-card"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-label text-ink-3">{SERVICE_TYPE_LABELS[item.serviceType]}</span>
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label={`Bỏ ${item.supplierName} · ${item.serviceName} khỏi so sánh`}
                onClick={() => onRemove(item.serviceItemId)}
              >
                <X />
              </Button>
            </div>
            <button
              type="button"
              onClick={() => onPeek(item)}
              className="text-left text-body font-semibold text-ink hover:text-primary-ink hover:underline"
            >
              {item.supplierName}
            </button>
            <span className="-mt-1.5 text-caption text-ink-3">{item.serviceName}</span>
            <div className="flex flex-col border-t border-rule pt-2">
              <span className="text-caption text-ink-3">
                NET · {segmentName}
                {SERVICE_UNIT_LABELS[item.serviceType]}
              </span>
              {entry ? (
                <>
                  <MoneyText
                    value={entry.net}
                    currency={entry.currency}
                    className="text-section font-semibold text-ink"
                  />
                  {other && (
                    <MoneyText
                      value={other.value}
                      currency={other.currency}
                      className="text-caption text-ink-3"
                    />
                  )}
                </>
              ) : (
                <span className="text-ink-3">Chưa có giá phân khúc này</span>
              )}
            </div>
            {entry && (
              <StatusBadge
                entity="rate"
                status={entry.validity}
                suffix={formatDateRange(entry.validFrom, entry.validTo)}
                className="self-start"
              />
            )}
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-caption">
              {[
                ['Khu vực', regionName],
                ['Hạng', starTierName],
                ['Khảo sát', surveyScore != null ? `${formatNumber(surveyScore, 2)}/5` : undefined],
                ['FOC', foc || undefined],
              ]
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k} className="contents">
                    <dt className="text-ink-3">{k}</dt>
                    <dd className="text-ink-2">{v}</dd>
                  </div>
                ))}
            </dl>
            {onAdd && (
              <Button variant="outline" size="sm" className="mt-auto self-start" onClick={() => onAdd(item)}>
                <Plus aria-hidden />
                Thêm vào báo giá…
              </Button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
