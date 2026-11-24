import { Lock } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { Link } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { PageHeader } from '@/components/common/PageHeader';
import { statusMeta } from '@/components/common/StatusBadge/status-map';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { today } from '@/lib/clock';
import { DEPARTMENT_LABELS, DEPARTMENT_SERVICE_TYPES } from '@/lib/labels';
import { downloadBlob } from '@/lib/xlsx/download';
import { useUsers } from '@/features/admin/hooks/use-admin';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import type { QuotationStatus } from '@/features/quotes/services/quotation.types';
import { useRegions, useSegments } from '@/features/settings/hooks/use-catalog';
import { ReportCharts } from '../components/sections/ReportCharts';
import { ReportDetail } from '../components/sections/ReportDetail';
import { ReportKpis } from '../components/sections/ReportKpis';
import { ReportToolbar } from '../components/sections/ReportToolbar';
import { useReportParams } from '../hooks/use-report-params';
import { useReportDashboard } from '../hooks/use-reports';
import type { ReportFilter } from '../services/report.types';
import { buildReportCsv } from '../utils/report-csv';
import { nextAnchor, previousAnchor } from '../utils/report-metrics';

/** S23 — Báo cáo: KPI theo kỳ, biểu đồ SVG nội tuyến, độ phủ, markup; Quản lý bị khoá theo bộ phận; xuất CSV. */
export function ReportsPage() {
  const { can, user } = usePermissions();
  const params = useReportParams();
  // Báo cáo mức R = theo bộ phận (Quản lý); tài khoản chưa gắn bộ phận → phạm vi trống.
  const scoped = !can('reports.view_all');
  const dept = scoped ? (user?.department ?? null) : null;
  const filter = useMemo<ReportFilter>(
    () => ({
      period: params.period,
      anchorDate: params.anchor,
      serviceTypes: scoped ? (dept ? DEPARTMENT_SERVICE_TYPES[dept] : []) : undefined,
    }),
    [params.period, params.anchor, scoped, dept],
  );
  const report = useReportDashboard(filter);
  const segments = useSegments();
  const regions = useRegions();
  const users = useUsers();
  const segmentName = (id: string) => segments.data?.find((s) => s.id === id)?.name ?? id;
  const regionName = (id: string) => regions.data?.find((r) => r.id === id)?.name ?? id;
  const userName = (id: string) => users.data?.data?.find((u) => u.id === id)?.name ?? '';
  const deptLabel = dept ? DEPARTMENT_LABELS[dept] : 'chưa gắn bộ phận';
  const scopeLabel = scoped ? `Bộ phận ${deptLabel}` : 'Toàn công ty';
  const data = report.data;

  useEffect(() => {
    if (data && (params.metric || params.month) && window.location.hash === '#chi-tiet') {
      document.getElementById('chi-tiet')?.scrollIntoView({ block: 'start' });
    }
  }, [data, params.metric, params.month]);

  const exportCsv = () => {
    if (!data) return;
    const csv = buildReportCsv(data, scopeLabel, {
      segment: segmentName,
      user: userName,
      status: (s) => statusMeta('quotation', s as QuotationStatus).label,
    });
    downloadBlob(
      new Blob([csv], { type: 'text/csv;charset=utf-8' }),
      `bao-cao-${params.period}-${data.range.from}.csv`,
    );
  };

  return (
    <div className="flex flex-col gap-section-gap">
      <PageHeader
        title="Báo cáo"
        description={`${data?.periodLabel ?? ''} · ${scopeLabel} · số liệu từ tổng chốt của báo giá đã gửi/xác nhận`}
        actions={
          <>
            <Button variant="outline" asChild>
              <Link to="/reports/feedback">Feedback</Link>
            </Button>
            <ReportToolbar
              period={params.period}
              periodLabel={data?.periodLabel ?? '…'}
              onPeriod={(period) => params.update({ period, month: null })}
              onPrev={() =>
                params.update({ anchor: previousAnchor(params.period, params.anchor), month: null })
              }
              onNext={() => params.update({ anchor: nextAnchor(params.period, params.anchor), month: null })}
              canNext={nextAnchor(params.period, params.anchor) <= today()}
              onExport={exportCsv}
              exportDisabled={!data}
            />
          </>
        }
      >
        {scoped && (
          <Badge variant="neutral" className="gap-1 self-start">
            <Lock aria-hidden /> Bộ phận: {deptLabel}
          </Badge>
        )}
      </PageHeader>
      {report.error ? (
        <Banner
          variant="danger"
          title="Chưa tính được báo cáo"
          detail={report.error.message}
          action={
            <Button variant="outline" size="sm" onClick={() => void report.refetch()}>
              Thử lại
            </Button>
          }
        />
      ) : !data ? (
        <div className="grid gap-4" aria-busy="true" aria-label="Đang tính báo cáo">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-32" />
            ))}
          </div>
          <div className="grid gap-4 xl:grid-cols-2">
            <Skeleton className="h-80" />
            <Skeleton className="h-80" />
          </div>
        </div>
      ) : (
        <>
          <ReportKpis data={data} params={params} />
          <ReportCharts
            data={data}
            segmentName={segmentName}
            selectedMonth={params.month}
            onSelectMonth={(month) =>
              params.update({
                month: params.month === month ? null : month,
                metric: params.metric ?? 'revenue',
              })
            }
            onPrevPeriod={() =>
              params.update({ anchor: previousAnchor(params.period, params.anchor), month: null })
            }
          />
          <ReportDetail
            data={data}
            metric={params.metric ?? 'revenue'}
            month={params.month}
            segmentName={segmentName}
            userName={userName}
            regionName={regionName}
            canOpenQuotes={can('quotes.view')}
            filtered={!!params.metric || !!params.month}
            onClear={() => params.update({ metric: null, month: null })}
          />
        </>
      )}
    </div>
  );
}
