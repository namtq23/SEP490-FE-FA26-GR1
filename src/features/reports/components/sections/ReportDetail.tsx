import { useMemo } from 'react';
import { DataTable } from '@/components/common/DataTable';
import { EmptyState } from '@/components/common/EmptyState';
import { MoneyText } from '@/components/common/MoneyText';
import { Button } from '@/components/ui/button';
import { formatPercent } from '@/lib/format';
import { inRange } from '../../utils/report-metrics';
import type { ReportDashboard, ReportMetric } from '../../services/report.types';
import { detailColumns, gapColumns } from './detail-columns';

const TITLES: Record<ReportMetric, string> = {
  quotes: 'Báo giá tạo trong kỳ',
  close_rate: 'Báo giá đã gửi trong kỳ',
  revenue: 'Báo giá xác nhận trong kỳ — doanh thu',
  margin: 'Báo giá xác nhận trong kỳ — lãi gộp',
  coverage: 'Nhà cung cấp chưa có bảng giá Đã duyệt',
};

interface ReportDetailProps {
  data: ReportDashboard;
  metric: ReportMetric;
  month: string | null;
  segmentName: (id: string) => string;
  userName: (id: string) => string;
  regionName: (id: string) => string;
  canOpenQuotes: boolean;
  /** Đang lọc từ thẻ KPI / cột tháng → hiện "Bỏ lọc chi tiết". */
  filtered: boolean;
  onClear: () => void;
}

/** Bảng chi tiết dưới biểu đồ, lọc theo thẻ KPI (chỉ số) hoặc cột tháng đã bấm. */
export function ReportDetail(p: ReportDetailProps) {
  const { data, metric, month } = p;
  const rows = useMemo(() => {
    if (month) {
      const from = `${month}-01`;
      const to = `${month}-31`;
      return data.quotes.filter((q) => q.status === 'confirmed' && inRange(q.confirmedAt, { from, to }));
    }
    const r = data.range;
    if (metric === 'quotes')
      return data.quotes.filter((q) => inRange(q.createdAt, r) && !q.code.includes('Bản sửa'));
    if (metric === 'close_rate') return data.quotes.filter((q) => inRange(q.sentAt, r));
    return data.quotes.filter((q) => q.status === 'confirmed' && inRange(q.confirmedAt, r));
  }, [data, metric, month]);
  const columns = useMemo(
    () => detailColumns({ ...p, metric: month ? 'revenue' : metric }),
    [metric, month, p],
  );
  const total = rows.reduce((s, q) => ({ rev: s.rev + q.revenueUsd, gm: s.gm + q.grossMarginUsd }), {
    rev: 0,
    gm: 0,
  });
  const title = month
    ? `Báo giá xác nhận trong tháng ${month.slice(5)}/${month.slice(0, 4)}`
    : TITLES[metric];

  return (
    <section id="chi-tiet" aria-label="Chi tiết" className="grid scroll-mt-20 gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-serif text-section text-ink">
          Chi tiết · {title}
          {metric === 'coverage' && data.coverageSeason && !month ? ` (${data.coverageSeason.name})` : ''}
        </h2>
        {p.filtered && (
          <Button variant="link" size="sm" onClick={p.onClear}>
            Bỏ lọc chi tiết
          </Button>
        )}
      </div>
      {metric === 'coverage' && !month ? (
        <DataTable
          columns={gapColumns(p.regionName)}
          data={data.coverageGaps}
          getRowId={(g) => g.supplierId}
          caption="Nhà cung cấp chưa có bảng giá Đã duyệt cho mùa"
          empty={<EmptyState title="Mọi nhà cung cấp đã có bảng giá Đã duyệt cho mùa này." />}
        />
      ) : (
        <>
          <DataTable
            columns={columns}
            data={rows}
            getRowId={(q) => q.id}
            caption={title}
            empty={<EmptyState title="Không có báo giá nào khớp chỉ số trong kỳ này." />}
          />
          {rows.length > 0 && (metric === 'revenue' || metric === 'margin' || month) && (
            <p className="flex flex-wrap justify-end gap-4 text-table text-ink-2">
              <span>
                Tổng doanh thu{' '}
                <MoneyText value={total.rev} currency="USD" className="font-semibold text-ink" />
              </span>
              <span>
                Lãi gộp <MoneyText value={total.gm} currency="USD" className="font-semibold text-ink" /> (
                {formatPercent(total.rev ? (total.gm / total.rev) * 100 : 0)})
              </span>
            </p>
          )}
        </>
      )}
    </section>
  );
}
