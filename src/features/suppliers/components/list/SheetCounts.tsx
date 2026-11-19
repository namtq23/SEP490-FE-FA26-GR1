import { statusMeta, type StatusVariant } from '@/components/common/StatusBadge';
import type { PriceSheetStatus } from '@/features/price-sheets/services/price-sheet.types';

/** Màu chữ theo biến thể của bảng ánh xạ trạng thái (không chọn màu tay). */
const VARIANT_TEXT: Record<StatusVariant, string> = {
  neutral: 'text-ink-2',
  gold: 'text-gold-ink',
  violet: 'text-violet-ink',
  success: 'text-success',
  danger: 'text-danger',
  muted: 'text-ink-3',
  info: 'text-primary-ink',
};

const ORDER: PriceSheetStatus[] = ['returned', 'pending', 'draft', 'approved', 'expired'];

/** Cột "Bảng giá" của danh sách NCC: "1 Bị trả về · 1 Đã duyệt". */
export function SheetCounts({ counts }: { counts: Partial<Record<PriceSheetStatus, number>> }) {
  const parts = ORDER.filter((s) => counts[s]);
  if (!parts.length) return <span className="text-ink-3">—</span>;
  return (
    <span className="inline-flex flex-wrap gap-x-1.5">
      {parts.map((s, i) => {
        const meta = statusMeta('priceSheet', s);
        return (
          <span key={s} className={VARIANT_TEXT[meta.variant]}>
            {counts[s]} {meta.label}
            {i < parts.length - 1 && <span className="text-ink-3"> ·</span>}
          </span>
        );
      })}
    </span>
  );
}
