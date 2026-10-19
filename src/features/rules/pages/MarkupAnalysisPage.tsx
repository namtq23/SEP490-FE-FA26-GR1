import { useMemo, useState } from 'react';
import { Banner } from '@/components/common/Banner';
import { DataTable } from '@/components/common/DataTable';
import { EmptyState } from '@/components/common/EmptyState';
import { useUrlFilters } from '@/components/common/FilterBar/use-url-filters';
import { ChartCard, LegendItem, SegmentMarkupChart } from '@/components/common/charts';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { markupColumns } from '../components/markup/markup-columns';
import { MarkupQuoteList } from '../components/markup/MarkupQuoteList';
import { RulesHeader } from '../components/RulesHeader';
import { useRuleLookup } from '../hooks/use-rule-lookup';
import { useMarkupAnalysis } from '../hooks/use-rules';
import type { MarkupSource } from '../utils/markup-analysis';

const ON = 'data-[state=on]:bg-primary data-[state=on]:text-on-primary';

/** S21 — Phân tích markup: mục tiêu (khoảng của phân khúc) vs thực tế theo phân khúc × hạng sao × mùa. */
export function MarkupAnalysisPage() {
  const { can } = usePermissions();
  const { values, setFilter } = useUrlFilters({ source: 'confirmed' });
  const source = values.source === 'sent' ? 'sent' : 'confirmed';
  const analysis = useMarkupAnalysis(source as MarkupSource);
  const lookup = useRuleLookup();
  const [selected, setSelected] = useState<string | null>(null);

  const columns = useMemo(() => markupColumns(lookup.name), [lookup.name]);
  const chartRows = useMemo(
    () =>
      (analysis.data?.bySegment ?? []).map((g) => ({
        key: g.segmentId,
        label: lookup.name('segment', g.segmentId),
        targetMinPct: g.targetMinPct,
        targetMaxPct: g.targetMaxPct,
        actualPct: g.actualPct,
        quotesCount: g.quotesCount,
      })),
    [analysis.data, lookup],
  );
  const group =
    analysis.data?.cells.find((c) => c.key === selected) ??
    analysis.data?.bySegment.find((c) => c.key === selected && c.quotesCount > 0);
  const totalQuotes = analysis.data?.bySegment.reduce((s, g) => s + g.quotesCount, 0) ?? 0;

  return (
    <div className="flex flex-col gap-section-gap">
      <RulesHeader description="Markup thực tế = (doanh thu − giá vốn) / giá vốn theo tổng chốt của báo giá; mục tiêu = khoảng gợi ý của phân khúc" />
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-table text-ink-3">Nguồn số liệu</span>
        <ToggleGroup
          type="single"
          variant="outline"
          value={source}
          onValueChange={(v) => v && (setFilter('source', v), setSelected(null))}
          aria-label="Nguồn số liệu"
        >
          <ToggleGroupItem value="confirmed" className={`h-8 text-table ${ON}`}>
            Đã xác nhận
          </ToggleGroupItem>
          <ToggleGroupItem value="sent" className={`h-8 text-table ${ON}`}>
            Đã gửi + Đã xác nhận
          </ToggleGroupItem>
        </ToggleGroup>
      </div>
      {analysis.error ? (
        <Banner
          variant="danger"
          title="Chưa tính được phân tích markup"
          detail={analysis.error.message}
          action={
            <Button variant="outline" size="sm" onClick={() => void analysis.refetch()}>
              Thử lại
            </Button>
          }
        />
      ) : analysis.isLoading || lookup.isLoading ? (
        <Skeleton className="h-72 w-full" aria-label="Đang tính phân tích markup" />
      ) : totalQuotes === 0 ? (
        <EmptyState
          title="Chưa có báo giá nào để phân tích."
          description="Báo giá Đã xác nhận (hoặc Đã gửi) có tổng chốt mới được tính markup thực tế."
          action={
            source === 'confirmed' ? (
              <Button variant="outline" onClick={() => setFilter('source', 'sent')}>
                Tính cả báo giá Đã gửi
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <ChartCard
            title="Markup thực tế vs mục tiêu theo phân khúc"
            summary={chartRows
              .map(
                (r) =>
                  `${r.label}: ${r.actualPct === null ? 'chưa có số' : `${r.actualPct.toFixed(1)}%`} (mục tiêu ${r.targetMinPct}–${r.targetMaxPct}%)`,
              )
              .join('; ')}
            legend={
              <>
                <LegendItem swatch="chart-4" label="Thực tế đạt mục tiêu" />
                <LegendItem swatch="chart-5" label="Thực tế dưới mục tiêu" />
                <LegendItem swatch="target" label="Khoảng mục tiêu (tối thiểu – tối đa)" />
              </>
            }
            footnote="Bấm cột hoặc dòng trong bảng để xem các báo giá đóng góp."
          >
            <SegmentMarkupChart rows={chartRows} onSelect={(key) => setSelected(key)} width={1100} />
          </ChartCard>
          {group && (
            <MarkupQuoteList
              group={group}
              name={lookup.name}
              canOpenQuotes={can('quotes.view')}
              onClose={() => setSelected(null)}
            />
          )}
          <DataTable
            columns={columns}
            data={analysis.data?.cells}
            getRowId={(g) => g.key}
            onRowClick={(g) => setSelected(g.key)}
            caption="Markup theo phân khúc, hạng sao và mùa"
          />
        </>
      )}
    </div>
  );
}
