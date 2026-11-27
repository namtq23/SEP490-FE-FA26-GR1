import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDateTime, formatNumber } from '@/lib/format';
import type { FeedbackQuestion, FeedbackSummary } from '../../services/quotation-feedback.api';

const avg = (v: number | null | undefined) => (v === null || v === undefined ? '—' : formatNumber(v, 2));
const SOURCE_LABEL = { WEB_FORM: 'Form BBK', GOOGLE_FORM: 'Google Form', WENJUANXING: '问卷星' } as const;

/** UC-D06: điểm trung bình theo tiêu chí (D04) và danh sách phản hồi đã nhập. */
export function FeedbackSummaryView({
  summary,
  questions,
}: {
  summary: FeedbackSummary;
  questions: FeedbackQuestion[];
}) {
  // Cột theo `averages` của BE (tiêu chí đang bật + tiêu chí đã tắt mà tour này có điểm); nhãn lấy từ bộ câu
  // hỏi hiện tại, tiêu chí đã tắt thì hiện mã.
  const labelOf = new Map(questions.filter((q) => q.kind === 'rating').map((q) => [q.code, q.label]));
  const criteria = Object.keys(summary.averages).map((code) => ({
    code,
    label: labelOf.get(code) ?? { vi: `${code} (đã tắt)`, en: code, zh: code },
  }));
  return (
    <div className="flex flex-col gap-4">
      <dl className="grid grid-cols-2 gap-3 rounded-md border border-rule bg-sheet p-4 sm:grid-cols-5">
        <div className="flex flex-col gap-0.5">
          <dt className="font-sans text-label tracking-[0.06em] text-ink-3">SỐ PHẢN HỒI</dt>
          <dd className="text-body text-ink tabular-nums">{summary.count}</dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="font-sans text-label tracking-[0.06em] text-ink-3">GIỚI THIỆU (0–10)</dt>
          <dd className="text-body text-ink tabular-nums">{avg(summary.averageRecommend)}</dd>
        </div>
        {criteria.map((c) => (
          <div key={c.code} className="flex flex-col gap-0.5">
            <dt className="font-sans text-label tracking-[0.06em] text-ink-3">{c.label.vi.toUpperCase()}</dt>
            <dd className="text-body text-ink tabular-nums">{avg(summary.averages[c.code])} / 5</dd>
          </div>
        ))}
      </dl>

      <div className="overflow-x-auto rounded-md border border-rule">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Khách</TableHead>
              <TableHead>Điểm</TableHead>
              <TableHead className="w-20 text-right">0–10</TableHead>
              <TableHead>Nhận xét</TableHead>
              <TableHead className="w-36">Nguồn</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {summary.responses.map((r) => (
              <TableRow key={r.id}>
                <TableCell>
                  {r.respondentName ?? 'Ẩn danh'}
                  {r.nationality && <span className="block text-caption text-ink-3">{r.nationality}</span>}
                  {r.contactConsent && (
                    <span className="block text-caption text-success">Đồng ý liên hệ</span>
                  )}
                </TableCell>
                <TableCell className="min-w-64 text-caption whitespace-normal tabular-nums">
                  {criteria
                    .filter((c) => r.ratings[c.code] !== undefined)
                    .map((c) => `${c.label.vi} ${r.ratings[c.code]}`)
                    .join(' · ') || '—'}
                </TableCell>
                <TableCell className="text-right tabular-nums">{r.recommendScore ?? '—'}</TableCell>
                <TableCell className="max-w-md min-w-56 text-caption whitespace-normal">
                  {r.bestComment && <span className="block">+ {r.bestComment}</span>}
                  {r.improveComment && <span className="block text-ink-2">− {r.improveComment}</span>}
                  {!r.bestComment && !r.improveComment && '—'}
                </TableCell>
                <TableCell className="text-caption text-ink-3">
                  {SOURCE_LABEL[r.source]}
                  <span className="block">{r.submittedAtText ?? formatDateTime(r.importedAt)}</span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
