import { Link } from 'react-router';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import type { DeptQueueCount, HeadWork } from '../../services/dashboard.types';
import { CoverageBars } from '../charts/CoverageBars';
import { RevenueChart, RevenueTable } from '../charts/RevenueChart';
import { Panel, PanelLink } from './Panel';

function Legend({ floorPct }: { floorPct: number | null }) {
  return (
    <ul className="flex flex-wrap items-center gap-4 text-caption text-ink-2" aria-label="Chú giải">
      <li className="inline-flex items-center gap-1.5">
        <svg viewBox="0 0 10 10" className="size-2.5" aria-hidden="true">
          <rect width="10" height="10" rx="1" className="fill-chart-1" />
        </svg>
        Doanh thu
      </li>
      <li className="inline-flex items-center gap-1.5">
        <svg viewBox="0 0 16 6" className="h-1.5 w-4" aria-hidden="true">
          <line x1="0" x2="16" y1="3" y2="3" strokeWidth="2" className="stroke-chart-3" />
        </svg>
        Lãi gộp %
      </li>
      {floorPct !== null && (
        <li className="inline-flex items-center gap-1.5 text-gold-ink">
          <svg viewBox="0 0 16 2" className="h-0.5 w-4" aria-hidden="true">
            <line x1="0" x2="16" y1="1" y2="1" className="chart-target-line" />
          </svg>
          Sàn lãi gộp
        </li>
      )}
    </ul>
  );
}

/** Tổng quản: doanh thu & lãi gộp 6 tháng, có "Xem dạng bảng". */
export function RevenuePanel({ work }: { work: Pick<HeadWork, 'monthly' | 'marginFloorPct'> }) {
  const [asTable, setAsTable] = useState(false);
  const first = work.monthly[0]?.label;
  const last = work.monthly.at(-1)?.label;
  return (
    <Panel
      id="revenue-chart"
      title="Doanh thu & lãi gộp theo tháng"
      description={`${first} – ${last} · báo giá đã xác nhận (US$ / %)`}
      aside={<Legend floorPct={work.marginFloorPct} />}
    >
      {asTable ? (
        <RevenueTable points={work.monthly} />
      ) : (
        <RevenueChart points={work.monthly} floorPct={work.marginFloorPct} />
      )}
      <Button
        variant="link"
        size="sm"
        className="mt-2"
        onClick={() => setAsTable((v) => !v)}
        aria-pressed={asTable}
      >
        {asTable ? 'Xem dạng biểu đồ' : 'Xem dạng bảng'}
      </Button>
    </Panel>
  );
}

/** Độ phủ giá theo khu vực của một mùa (Nhân viên giá: bộ phận, mùa hiện tại; Tổng quản: mọi bộ phận, mùa kế). */
export function CoveragePanel({ work, compact }: { work: Pick<HeadWork, 'coverage'>; compact?: boolean }) {
  const cov = work.coverage;
  return (
    <Panel
      id="coverage"
      title={cov ? `Độ phủ giá ${compact ? '' : 'theo khu vực — '}${cov.seasonName}` : 'Độ phủ giá'}
      description={cov ? `${cov.scopeLabel} · NCC có bảng Đã duyệt / tổng NCC` : undefined}
    >
      {cov && cov.rows.length ? (
        <CoverageBars coverage={cov} compact={compact} />
      ) : (
        <p className="text-caption text-ink-3">Chưa có nhà cung cấp nào trong phạm vi này.</p>
      )}
    </Panel>
  );
}

/** Tổng quản: số bảng Chờ duyệt theo bộ phận → hàng đợi lọc sẵn. */
export function PendingByDeptPanel({ rows }: { rows: DeptQueueCount[] }) {
  return (
    <Panel
      id="pending-by-dept"
      title="Bảng giá chờ duyệt"
      aside={<span className="text-caption text-ink-3">mọi bộ phận</span>}
    >
      <ul className="flex flex-col divide-y divide-rule">
        {rows.map((r) => (
          <li key={r.department}>
            <Link
              to={r.link}
              className="flex items-center justify-between py-2.5 text-body text-ink hover:text-primary focus-visible:outline-2 focus-visible:outline-ring"
            >
              {r.label}
              <span className="min-w-6 rounded-sm bg-sheet-2 px-1.5 text-center font-mono text-mono text-ink-2">
                {r.count}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="pt-2">
        <PanelLink to="/approvals">Mở hàng đợi</PanelLink>
      </div>
    </Panel>
  );
}
