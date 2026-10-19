import { formatDate } from '@/lib/format';
import type { ReportDashboard } from '../services/report.types';
import { inRange } from './report-metrics';

/** Ô CSV: bọc nháy khi có dấu phẩy/nháy/xuống dòng (RFC 4180). */
const cell = (v: string | number | null | undefined): string => {
  if (v === null || v === undefined) return '';
  const s = typeof v === 'number' ? (Number.isInteger(v) ? String(v) : v.toFixed(2)) : v;
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
/** BOM UTF-8 để Excel nhận đúng tiếng Việt. */
const BOM = String.fromCharCode(0xfeff);
const line = (...cells: (string | number | null | undefined)[]) => cells.map(cell).join(',');

export interface CsvNames {
  segment: (id: string) => string;
  user: (id: string) => string;
  status: (status: string) => string;
}

/** Xuất toàn bộ báo cáo của kỳ ra CSV (UTF-8 có BOM để Excel đọc đúng tiếng Việt). */
export function buildReportCsv(d: ReportDashboard, scopeLabel: string, names: CsvNames): string {
  const rows: string[] = [
    line('Báo cáo', d.periodLabel),
    line('Phạm vi', scopeLabel),
    line('Từ', formatDate(d.range.from), 'Đến', formatDate(d.range.to)),
    '',
    line('Chỉ số', 'Kỳ này', 'Kỳ trước'),
    line('Số báo giá tạo mới', d.current.quotesCount, d.previous.quotesCount),
    line('Số báo giá xác nhận', d.current.confirmedCount, d.previous.confirmedCount),
    line('Tỷ lệ chốt (%)', d.current.closeRatePct, d.previous.closeRatePct),
    line('Doanh thu (US$)', d.current.revenueUsd, d.previous.revenueUsd),
    line('Lãi gộp (US$)', d.current.grossMarginUsd, d.previous.grossMarginUsd),
    line('Lãi gộp (%)', d.current.marginPct, d.previous.marginPct),
    line(
      `Độ phủ bảng giá${d.coverageSeason ? ` ${d.coverageSeason.name}` : ''} (%)`,
      d.current.coveragePct,
      d.previous.coveragePct,
    ),
    '',
    line('Tháng', 'Doanh thu (US$)', 'Lãi gộp (US$)', 'Lãi gộp (%)', 'Báo giá xác nhận'),
    ...d.monthly.map((m) => line(m.month, m.revenueUsd, m.grossMarginUsd, m.marginPct, m.confirmedCount)),
    '',
    line('Phân khúc', 'Đã gửi', 'Đã xác nhận', 'Tỷ lệ chốt (%)'),
    ...d.closeBySegment.map((s) =>
      line(names.segment(s.segmentId), s.sentCount, s.confirmedCount, s.closeRatePct),
    ),
    '',
    line('Độ phủ (%)', ...d.coverage.seasons.map((s) => s.name)),
    ...d.coverage.regions.map((r) =>
      line(
        r.name,
        ...d.coverage.seasons.map(
          (s) => d.coverage.cells.find((c) => c.regionId === r.id && c.seasonId === s.id)?.pct ?? null,
        ),
      ),
    ),
    '',
    line(
      'Phân khúc',
      'Markup mục tiêu tối thiểu (%)',
      'Markup mục tiêu tối đa (%)',
      'Markup thực tế (%)',
      'Số báo giá',
    ),
    ...d.markup.map((m) =>
      line(names.segment(m.segmentId), m.targetMinPct, m.targetMaxPct, m.actualPct, m.quotesCount),
    ),
    '',
    line(
      'Mã báo giá',
      'Đối tác',
      'Phân khúc',
      'Sale',
      'Trạng thái',
      'Ngày tạo',
      'Ngày gửi',
      'Ngày xác nhận',
      'Doanh thu (US$)',
      'Lãi gộp (US$)',
      'Lãi gộp (%)',
    ),
    ...d.quotes
      .filter((q) => [q.createdAt, q.sentAt, q.confirmedAt].some((t) => inRange(t, d.range)))
      .map((q) =>
        line(
          q.code,
          q.partnerName,
          names.segment(q.segmentId),
          names.user(q.ownerId),
          names.status(q.status),
          formatDate(q.createdAt),
          formatDate(q.sentAt),
          formatDate(q.confirmedAt),
          q.revenueUsd,
          q.grossMarginUsd,
          q.marginPct,
        ),
      ),
  ];
  return `${BOM}${rows.join('\r\n')}\r\n`;
}
