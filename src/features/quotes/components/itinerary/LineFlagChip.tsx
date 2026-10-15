import { TriangleAlert } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import type { LineFlag, LineFlagCode } from '../../utils/pricing.types';

/** Nhãn gọn trên dòng (cột dịch vụ hẹp); nhãn đủ + chi tiết nằm trong tooltip và cảnh báo ở panel. */
const SHORT: Partial<Record<LineFlagCode, string>> = {
  expired_before_use: 'Hết hiệu lực',
  contract_expired: 'Hết hiệu lực',
  upcoming_after_use: 'Sắp áp dụng',
  segment_mismatch: 'Lệch phân khúc',
};

/** Cờ trên dòng lịch trình (line-flag gold-wash / line-flag-danger), nhãn đủ + chi tiết trong tooltip. */
export function LineFlagChip({ flag }: { flag: LineFlag }) {
  const short = SHORT[flag.code];
  const full = [short && flag.label, flag.detail].filter(Boolean).join(' — ');
  const chip = (
    <span className="line-flag max-w-full min-w-0" data-tone={flag.tone} tabIndex={full ? 0 : undefined}>
      <TriangleAlert aria-hidden className="size-3 shrink-0" strokeWidth={2} />
      <span className="truncate" aria-hidden={!!short}>
        {short ?? flag.label}
      </span>
      {short && <span className="sr-only">{flag.label}</span>}
      {flag.detail && <span className="sr-only">: {flag.detail}</span>}
    </span>
  );
  if (!full) return chip;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{chip}</TooltipTrigger>
      <TooltipContent>{full}</TooltipContent>
    </Tooltip>
  );
}
