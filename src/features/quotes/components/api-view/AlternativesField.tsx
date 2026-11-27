import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { addDays } from '@/lib/dates';
import { formatNumber } from '@/lib/format';
import type { ServiceType } from '@/types/common';
import type { BackendQuotationDetail } from '../../services/quotation-detail.api';
import { quotationRepositoryPrices } from '../../services/quotation-rates.api';
import { suggestAlternatives } from './alternative-suggestions';

const TYPES: Record<string, ServiceType> = {
  ACCOMMODATION: 'hotel',
  TRANSPORT: 'vehicle',
  DINING: 'restaurant',
  ATTRACTION: 'attraction',
};
const MAX = 5;

/**
 * #175 — "Lựa chọn tương đương" của một dòng: in "X hoặc Y hoặc tương đương" trên bản gửi khách, giá vẫn theo
 * dòng chính. Gợi ý từ Kho giá đúng khu vực của ngày, ngày dùng, phân khúc; khách sạn cùng hạng sao. Gõ tay được
 * cho dịch vụ chưa có trong Kho giá.
 */
export function AlternativesField({
  detail,
  dayNumber,
  category,
  supplierId,
  cost,
  value,
  onChange,
}: {
  detail: BackendQuotationDetail;
  dayNumber: number;
  category: string;
  supplierId?: number | null;
  /** Giá vốn gốc/đv của dòng chính (tiền báo giá). */
  cost: number;
  value: string[];
  onChange: (next: string[]) => void;
}) {
  const [text, setText] = useState('');
  const type = TYPES[category];
  const area = detail.itinerary?.find((d) => d.dayNumber === dayNumber)?.administrativeAreaId ?? undefined;
  const useDate = addDays(detail.startDate, Math.max(0, dayNumber - 1));
  const rates = useQuery({
    queryKey: ['quote-alternatives', type, useDate, area, detail.marketSegmentId],
    queryFn: () =>
      quotationRepositoryPrices({
        useDate,
        onlyValid: true,
        serviceType: type,
        segmentId: String(detail.marketSegmentId),
        administrativeAreaId: area ? String(area) : undefined,
      }),
    enabled: !!type,
    staleTime: 60_000,
  });
  const suggestions = type
    ? suggestAlternatives(
        rates.data ?? [],
        { supplierId: supplierId ? String(supplierId) : null, serviceType: type, cost },
        detail,
        value,
      ).slice(0, 6)
    : [];
  const full = value.length >= MAX;
  const add = (name: string) => {
    const clean = name.trim();
    if (!clean || full || value.some((v) => v.toLowerCase() === clean.toLowerCase())) return;
    onChange([...value, clean]);
  };
  const money = (v: number) => `${formatNumber(Math.abs(v), 2)} ${detail.currencyCode}`;

  return (
    <div className="col-span-full flex flex-col gap-2">
      <p className="text-caption text-ink-3">
        Bản gửi khách in “{['Dòng chính', ...value].join(' hoặc ')} hoặc tương đương”. Giá vẫn tính theo dòng
        chính — chọn lựa chọn cùng hạng, giá không cao hơn để không lỗ khi phải đổi.
      </p>
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Lựa chọn tương đương đã thêm">
          {value.map((v) => (
            <li
              key={v}
              className="inline-flex h-7 items-center gap-1 rounded-sm border border-rule bg-sheet-2 pr-0.5 pl-2 text-table"
            >
              {v}
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label={`Bỏ ${v}`}
                onClick={() => onChange(value.filter((x) => x !== v))}
              >
                <X aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
      )}
      {type && (
        <div className="flex flex-col gap-1">
          <span className="text-caption font-semibold text-ink-2">
            Gợi ý cùng khu vực{type === 'hotel' ? ', cùng hạng sao' : ''} từ Kho giá
          </span>
          {rates.isLoading ? (
            <span className="text-caption text-ink-3">Đang tìm…</span>
          ) : suggestions.length === 0 ? (
            <span className="text-caption text-ink-3">
              Không có lựa chọn phù hợp trong Kho giá cho khu vực và ngày này.
            </span>
          ) : (
            <ul className="flex flex-col divide-y divide-rule rounded-sm border border-rule">
              {suggestions.map((s) => (
                <li key={s.supplierId} className="flex items-center gap-3 px-2 py-1.5 text-table">
                  <span className="min-w-0 flex-1 truncate">{s.name}</span>
                  <span
                    className={
                      s.delta > 0 ? 'text-caption font-semibold text-danger' : 'text-caption text-ink-3'
                    }
                  >
                    {s.delta > 0
                      ? `Đắt hơn ${money(s.delta)}/đv`
                      : s.delta < 0
                        ? `Rẻ hơn ${money(s.delta)}/đv`
                        : 'Cùng giá'}
                    {!s.near && ' · chênh > 10%'}
                  </span>
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    disabled={full}
                    onClick={() => add(s.name)}
                  >
                    <Plus aria-hidden /> Thêm
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <div className="flex gap-2">
        <input
          value={text}
          maxLength={200}
          disabled={full}
          placeholder={full ? `Tối đa ${MAX} lựa chọn` : 'Hoặc gõ tên (dịch vụ chưa có trong Kho giá)'}
          aria-label="Tên lựa chọn tương đương"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add(text);
              setText('');
            }
          }}
          className="min-w-0 flex-1"
        />
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={full || !text.trim()}
          onClick={() => {
            add(text);
            setText('');
          }}
        >
          Thêm
        </Button>
      </div>
    </div>
  );
}
