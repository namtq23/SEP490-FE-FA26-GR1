import { EmptyState } from '@/components/common/EmptyState';
import { MoneyText } from '@/components/common/MoneyText';
import { ChartCard, LegendItem } from '@/components/common/charts';
import { Button } from '@/components/ui/button';
import { formatPercent } from '@/lib/format';
import type { ReportDashboard } from '../../services/report.types';
import { CoverageHeatTable } from '../charts/CoverageHeatTable';
import { HorizontalBars } from '../charts/HorizontalBars';
import { MonthlyRevenueChart } from '../charts/MonthlyRevenueChart';
import { SegmentMarkupBars } from '../charts/SegmentMarkupBars';

/** Mục tiêu lãi gộp % của công ty (đường vàng nét đứt trên chuỗi lãi gộp %). */
export const MARGIN_TARGET_PCT = 15;

interface ReportChartsProps {
  data: ReportDashboard;
  segmentName: (id: string) => string;
  selectedMonth: string | null;
  onSelectMonth: (month: string) => void;
  onPrevPeriod: () => void;
}

/** Hai hàng khối: Doanh thu & lãi gộp · Tỷ lệ chốt · Độ phủ khu vực × mùa · Markup thực tế vs mục tiêu. */
export function ReportCharts({
  data,
  segmentName,
  selectedMonth,
  onSelectMonth,
  onPrevPeriod,
}: ReportChartsProps) {
  const hasRevenue = data.monthly.some((m) => m.revenueUsd > 0);
  const sent = data.closeBySegment.reduce((s, r) => s + r.sentCount, 0);
  const emptyChart = (title: string) => (
    <EmptyState
      title={title}
      action={
        <Button variant="outline" onClick={onPrevPeriod}>
          Xem kỳ trước
        </Button>
      }
    />
  );
  return (
    <>
      <div className="grid gap-4 xl:grid-cols-2">
        <ChartCard
          title="Doanh thu & lãi gộp theo tháng"
          summary={data.monthly
            .map(
              (m) =>
                `${m.label}: doanh thu ${Math.round(m.revenueUsd)} US$, lãi gộp ${formatPercent(m.marginPct)}`,
            )
            .join('; ')}
          legend={
            <>
              <LegendItem swatch="chart-1" label="Doanh thu" />
              <LegendItem swatch="chart-3" label="Lãi gộp" />
              <LegendItem swatch="chart-2" label="Lãi gộp %" />
              <LegendItem swatch="target" label={`Mục tiêu ${MARGIN_TARGET_PCT}%`} />
            </>
          }
          footnote={
            data.marginFloorPct !== null
              ? `Bấm cột để lọc bảng chi tiết theo tháng. Sàn lãi gộp đang áp: ${formatPercent(data.marginFloorPct, 0)}.`
              : 'Bấm cột để lọc bảng chi tiết theo tháng.'
          }
          table={
            <table className="data-table w-full border-collapse">
              <thead>
                <tr>
                  <th className="px-3 text-left">Tháng</th>
                  <th className="px-3 text-right">Doanh thu</th>
                  <th className="px-3 text-right">Lãi gộp</th>
                  <th className="px-3 text-right">Lãi gộp %</th>
                </tr>
              </thead>
              <tbody>
                {data.monthly.map((m) => (
                  <tr key={m.month}>
                    <td className="px-3">{m.label}</td>
                    <td className="px-3 text-right">
                      <MoneyText value={m.revenueUsd} currency="USD" />
                    </td>
                    <td className="px-3 text-right">
                      <MoneyText value={m.grossMarginUsd} currency="USD" />
                    </td>
                    <td className="num px-3 text-right">{formatPercent(m.marginPct)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          }
        >
          {hasRevenue ? (
            <MonthlyRevenueChart
              data={data.monthly}
              targetPct={MARGIN_TARGET_PCT}
              selectedMonth={selectedMonth ?? undefined}
              onSelectMonth={onSelectMonth}
            />
          ) : (
            emptyChart('Chưa có báo giá xác nhận trong các tháng này.')
          )}
        </ChartCard>
        <ChartCard
          title="Tỷ lệ chốt theo phân khúc"
          summary={data.closeBySegment
            .map((r) => `${segmentName(r.segmentId)}: ${formatPercent(r.closeRatePct, 0)}`)
            .join('; ')}
          footnote="Tỷ lệ = số báo giá đã xác nhận / số báo giá đã gửi đối tác trong kỳ."
        >
          {sent > 0 ? (
            <HorizontalBars
              items={data.closeBySegment.map((r) => ({
                key: r.segmentId,
                label: segmentName(r.segmentId),
                pct: r.closeRatePct,
                caption: `${r.confirmedCount}/${r.sentCount} báo giá`,
              }))}
            />
          ) : (
            emptyChart(`Chưa có báo giá nào gửi trong ${data.periodLabel.toLowerCase()}.`)
          )}
        </ChartCard>
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <ChartCard
          title="Độ phủ bảng giá — khu vực × mùa"
          summary="Phần trăm nhà cung cấp trong khu vực có bảng giá Đã duyệt cho mùa"
          footnote="Ô = % NCC đang hoạt động của khu vực có bảng giá Đã duyệt (hoặc Hết hiệu lực) cho mùa."
        >
          <CoverageHeatTable
            regions={data.coverage.regions}
            seasons={data.coverage.seasons}
            cells={data.coverage.cells}
            highlightSeasonId={data.coverageSeason?.id}
          />
        </ChartCard>
        <ChartCard
          title="Markup thực tế vs mục tiêu theo phân khúc"
          summary={data.markup
            .map(
              (m) =>
                `${segmentName(m.segmentId)}: ${m.actualPct === null ? 'chưa có số' : formatPercent(m.actualPct)}`,
            )
            .join('; ')}
          footnote="Thực tế = (doanh thu − giá vốn) / giá vốn của báo giá xác nhận trong kỳ."
        >
          {data.markup.some((m) => m.quotesCount > 0) ? (
            <SegmentMarkupBars
              rows={data.markup.map((m) => ({ key: m.segmentId, label: segmentName(m.segmentId), ...m }))}
            />
          ) : (
            emptyChart(`Chưa có báo giá xác nhận trong ${data.periodLabel.toLowerCase()}.`)
          )}
        </ChartCard>
      </div>
    </>
  );
}
