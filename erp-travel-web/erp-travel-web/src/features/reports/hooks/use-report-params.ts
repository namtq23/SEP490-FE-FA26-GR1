import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { today } from '@/lib/clock';
import type { ReportMetric, ReportPeriod } from '../services/report.types';

const PERIODS: ReportPeriod[] = ['month', 'quarter', 'year'];
const METRICS: ReportMetric[] = ['quotes', 'close_rate', 'revenue', 'margin', 'coverage'];

export interface ReportParams {
  period: ReportPeriod;
  anchor: string;
  metric: ReportMetric | null;
  /** yyyy-MM — bấm cột tháng trên biểu đồ. */
  month: string | null;
}

/** Kỳ, chỉ số và tháng đang lọc của trang Báo cáo — ghi lên URL (thẻ KPI dẫn tới đây lọc sẵn). */
export function useReportParams() {
  const [params, setParams] = useSearchParams();
  const value = useMemo<ReportParams>(() => {
    const period = params.get('period') as ReportPeriod | null;
    const metric = params.get('metric') as ReportMetric | null;
    const anchor = params.get('anchor');
    return {
      period: period && PERIODS.includes(period) ? period : 'month',
      anchor: anchor && /^\d{4}-\d{2}-\d{2}$/.test(anchor) ? anchor : today(),
      metric: metric && METRICS.includes(metric) ? metric : null,
      month: params.get('month'),
    };
  }, [params]);

  const update = useCallback(
    (patch: Partial<Record<keyof ReportParams, string | null>>) =>
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
          return next;
        },
        { replace: true },
      ),
    [setParams],
  );
  return { ...value, update };
}

/** Liên kết thẻ KPI → Báo cáo lọc sẵn chỉ số + kỳ. */
export function reportLink(p: Pick<ReportParams, 'period' | 'anchor'>, metric: ReportMetric): string {
  return `/reports?period=${p.period}&anchor=${p.anchor}&metric=${metric}#chi-tiet`;
}
