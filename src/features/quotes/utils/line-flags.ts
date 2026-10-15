import { formatDate } from '@/lib/format';
import type { Id, ISODate } from '@/types/common';
import type { QuotationItem } from '../services/quotation.types';
import type { ItemCalc, LineFlag } from './pricing.types';

/**
 * Cờ trên dòng lịch trình (line-flag): hết hiệu lực trước ngày dùng / HĐ hết hạn,
 * sắp áp dụng sau ngày dùng, nguồn rủi ro (ước tính, đang hỏi NCC), bán < vốn, lệch phân khúc.
 */
export function lineFlags(
  item: QuotationItem,
  calc: Pick<ItemCalc, 'quotedUnitUsd' | 'adjustedCostUnitUsd' | 'useDate'>,
  quoteSegmentId: Id,
  lastUseDate: ISODate,
): LineFlag[] {
  const flags: LineFlag[] = [];
  const s = item.snapshot;

  if (item.source === 'estimate') flags.push({ code: 'estimate', label: 'Ước tính', tone: 'warning' });
  if (item.source === 'pending_supplier')
    flags.push({ code: 'pending_supplier', label: 'Đang hỏi NCC', tone: 'warning' });

  if (item.source === 'repository') {
    const contractExpired = !!s.contractValidTo && s.contractValidTo < lastUseDate;
    const rateExpired = !!s.validTo && s.validTo < lastUseDate;
    if (contractExpired || rateExpired) {
      const detail = contractExpired
        ? `HĐ ${s.contractCode ?? ''} hết hạn ${formatDate(s.contractValidTo)}, ngày dùng ${formatDate(lastUseDate)}`
        : `Giá hiệu lực đến ${formatDate(s.validTo)}, ngày dùng ${formatDate(lastUseDate)}`;
      flags.push({
        code: contractExpired ? 'contract_expired' : 'expired_before_use',
        label: 'Hết hiệu lực trước ngày dùng',
        tone: 'warning',
        detail: detail.replace('HĐ  ', 'HĐ '),
      });
    }
    if (s.validFrom && s.validFrom > calc.useDate) {
      flags.push({
        code: 'upcoming_after_use',
        label: 'Sắp áp dụng sau ngày dùng',
        tone: 'warning',
        detail: `Giá áp dụng từ ${formatDate(s.validFrom)}, ngày dùng ${formatDate(calc.useDate)}`,
      });
    }
    if (s.segmentId && s.segmentId !== quoteSegmentId) {
      flags.push({ code: 'segment_mismatch', label: 'Không khớp phân khúc', tone: 'warning' });
    }
  }

  if (calc.quotedUnitUsd < calc.adjustedCostUnitUsd) {
    flags.push({ code: 'sell_below_cost', label: 'Bán < vốn', tone: 'danger' });
  }
  return flags;
}
