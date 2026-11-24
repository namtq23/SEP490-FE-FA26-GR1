import type { ReactNode } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { FeedbackScoreGroup } from '../../services/feedback-report.types';

/** Dưới mức giữa thang 1–5 thì tô đỏ để Tổng quản thấy ngay chỗ kém. */
const LOW_SCORE = 3;

export function Score({ value, max = 5 }: { value: number | null; max?: number }) {
  if (value === null) return <span className="text-ink-3">—</span>;
  return (
    <span className={cn('tabular-nums', max === 5 && value < LOW_SCORE && 'font-semibold text-danger')}>
      {formatNumber(value, 2)}
    </span>
  );
}

export interface ScoreRow {
  key: string | number;
  label: ReactNode;
  sub?: ReactNode;
  /** Số tour trong nhóm; không truyền thì ẩn cột. */
  quotations?: number;
  group: FeedbackScoreGroup;
}

/** UC-D08: bảng điểm TB theo tiêu chí cho một cách gom (đối tác / tour / tháng). */
export function FeedbackScoreTable({
  firstColumn,
  rows,
  criteria,
}: {
  firstColumn: string;
  rows: ScoreRow[];
  criteria: { code: string; name: string }[];
}) {
  const showTours = rows.some((r) => r.quotations !== undefined);
  return (
    <div className="overflow-x-auto rounded-md border border-rule">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{firstColumn}</TableHead>
            {showTours && <TableHead className="text-right">Tour</TableHead>}
            <TableHead className="text-right">Phản hồi</TableHead>
            <TableHead className="text-right">Điểm chung</TableHead>
            {criteria.map((c) => (
              <TableHead key={c.code} className="text-right">
                {c.name}
              </TableHead>
            ))}
            <TableHead className="text-right">Giới thiệu</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.key}>
              <TableCell>
                {r.label}
                {r.sub && <span className="block text-caption text-ink-3">{r.sub}</span>}
              </TableCell>
              {showTours && <TableCell className="text-right tabular-nums">{r.quotations ?? '—'}</TableCell>}
              <TableCell className="text-right tabular-nums">{r.group.responses}</TableCell>
              <TableCell className="text-right">
                <Score value={r.group.overall} />
              </TableCell>
              {criteria.map((c) => (
                <TableCell key={c.code} className="text-right">
                  <Score value={r.group.averages[c.code] ?? null} />
                </TableCell>
              ))}
              <TableCell className="text-right">
                <Score value={r.group.averageRecommend} max={10} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
