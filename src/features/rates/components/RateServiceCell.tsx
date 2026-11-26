import { TriangleAlert } from 'lucide-react';
import type { RateEntry } from '../services/rate.types';
import { validityFlag } from '../utils/rate-compare';
import type { RateColumnContext } from './rate-columns';

/** Ô dịch vụ: tên + (phân khúc khi chưa lọc) + cờ "Chưa áp dụng vào 12/12" / "Hết hiệu lực trước…". */
export function RateServiceCell({ entry, ctx }: { entry: RateEntry; ctx: RateColumnContext }) {
  const flag = validityFlag(entry, ctx.useDate);
  return (
    <span className="flex min-w-40 flex-col py-0.5">
      <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-0.5">
        {entry.serviceName}
        {flag && (
          <span className="line-flag">
            <TriangleAlert aria-hidden className="size-3" />
            {flag}
          </span>
        )}
      </span>
      {/* Giá áp mọi phân khúc: không ghi "Mọi phân khúc"; chỉ ghi khi giá riêng một phân khúc. */}
      {ctx.showSegment && entry.segmentId !== 'all' && (
        <span className="text-caption text-ink-3">{ctx.segmentName(entry.segmentId)}</span>
      )}
    </span>
  );
}
