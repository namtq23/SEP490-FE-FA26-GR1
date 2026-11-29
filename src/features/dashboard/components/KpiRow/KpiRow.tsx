import { KpiCard } from '@/components/common/KpiCard';
import { cn } from '@/lib/utils';
import type { WorkKpi } from '../../services/dashboard.types';

/** Hàng thẻ KPI của Việc của tôi (khuôn Dashboard: 4 cột; Tổng quản 5 cột). */
export function KpiRow({ kpis, layout }: { kpis: WorkKpi[]; layout?: 'stack' | 'bottom' }) {
  return (
    <div
      className={cn(
        'grid gap-3 sm:grid-cols-2',
        kpis.length > 4
          ? 'xl:grid-cols-5'
          : kpis.length === 4
            ? 'xl:grid-cols-4'
            : kpis.length === 3
              ? 'xl:grid-cols-3'
              : '',
      )}
    >
      {kpis.map((k) => (
        <KpiCard
          key={k.key}
          label={k.label}
          value={k.value}
          unit={k.format}
          suffix={k.suffix}
          previous={k.previous}
          better={k.better}
          note={k.note}
          to={k.link}
          layout={layout}
        />
      ))}
    </div>
  );
}
