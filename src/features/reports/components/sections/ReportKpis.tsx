import { KpiCard } from '@/components/common/KpiCard';
import { formatPercent } from '@/lib/format';
import { reportLink, type ReportParams } from '../../hooks/use-report-params';
import type { ReportDashboard } from '../../services/report.types';

/**
 * Hàng 5 thẻ KPI; bấm thẻ → bảng chi tiết bên dưới lọc sẵn đúng chỉ số + kỳ (qua URL).
 * Kỳ trống: thẻ hiện 0 + "Chưa có báo giá nào trong …", không so kỳ trước (EXPERIENCE › Báo cáo: kỳ trống).
 */
export function ReportKpis({
  data,
  params,
}: {
  data: ReportDashboard;
  params: Pick<ReportParams, 'period' | 'anchor'>;
}) {
  const { current: c, previous: p } = data;
  const empty = c.quotesCount === 0 && c.confirmedCount === 0 && c.closeRatePct === 0;
  const note = empty ? `Chưa có báo giá nào trong ${data.periodLabel.toLowerCase()}` : undefined;
  const prev = (value: number) => (empty ? undefined : value);
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
      <KpiCard
        label="Báo giá trong kỳ"
        value={c.quotesCount}
        unit="count"
        previous={prev(p.quotesCount)}
        note={note}
        to={reportLink(params, 'quotes')}
      />
      <KpiCard
        label="Tỷ lệ chốt"
        value={c.closeRatePct}
        unit="percent"
        fractionDigits={1}
        previous={prev(p.closeRatePct)}
        note={note}
        to={reportLink(params, 'close_rate')}
      />
      <KpiCard
        label="Doanh thu"
        value={c.revenueUsd}
        unit="usd"
        fractionDigits={2}
        previous={prev(p.revenueUsd)}
        note={note}
        to={reportLink(params, 'revenue')}
      />
      <KpiCard
        label={`Lãi gộp · ${formatPercent(c.marginPct)}`}
        value={c.grossMarginUsd}
        unit="usd"
        fractionDigits={2}
        previous={prev(p.grossMarginUsd)}
        note={note}
        to={reportLink(params, 'margin')}
      />
      <KpiCard
        label={`Độ phủ bảng giá${data.coverageSeason ? ` ${data.coverageSeason.name}` : ''}`}
        value={c.coveragePct}
        unit="percent"
        fractionDigits={1}
        previous={data.coverageSeason ? p.coveragePct : undefined}
        note={data.coverageSeason ? undefined : 'Ngày này không thuộc mùa nào'}
        to={reportLink(params, 'coverage')}
      />
    </div>
  );
}
