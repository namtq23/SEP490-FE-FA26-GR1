import { useState } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { QuoteApprovalQueue } from '@/features/quotes/components/approval/QuoteApprovalQueue';
import { usePendingQuoteApprovals } from '@/features/quotes/hooks/use-quotation-approval';
import { BulkTransferDialog } from '@/features/partners/components/BulkTransferDialog';
import type { OwnerCandidate } from '@/features/partners/services/partners.types';
import type { SalesHeadWork } from '../../services/dashboard.types';
import { AllClear } from '../../components/AllClear';
import { KpiRow } from '../../components/KpiRow';
import { Panel, PanelLink } from '../../components/panels/Panel';

/**
 * Trưởng BP Thị trường (specs/truong-bp-sale §9): báo giá chờ duyệt, mã khách chưa phân công,
 * phân bổ mã khách theo sale và chuyển toàn bộ mã khách khi sale nghỉ việc.
 */
export function SalesHeadWorkView({ work }: { work: SalesHeadWork }) {
  const approvals = usePendingQuoteApprovals();
  const [transferFrom, setTransferFrom] = useState<OwnerCandidate | null>(null);
  const nothingToDo = !approvals.isLoading && approvals.rows.length === 0 && work.unassignedCount === 0;
  return (
    <>
      <KpiRow kpis={work.kpis} layout="bottom" />
      <div className="grid items-start gap-section-gap xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex min-w-0 flex-col gap-section-gap">
          <QuoteApprovalQueue />
          {work.unassignedCount > 0 && (
            <Panel
              id="sales-head-unassigned"
              title="Mã khách chưa phân công"
              description="Chưa sale nào lập được yêu cầu tour hay báo giá cho các mã này."
              aside={<PanelLink to="/partners?owner=unassigned">Phân công</PanelLink>}
            >
              <p className="text-body text-ink-2">
                <strong className="text-ink tabular-nums">{work.unassignedCount}</strong> mã khách đang chờ
                giao cho sale phụ trách.
              </p>
            </Panel>
          )}
          {nothingToDo && (
            <AllClear
              role="sales_head"
              description="Không có báo giá chờ duyệt hay mã khách chưa phân công."
            />
          )}
        </div>
        <Panel
          id="sales-head-load"
          title="Mã khách theo sale"
          description="Sale nghỉ việc: chuyển toàn bộ mã khách trước khi Quản trị ngưng tài khoản."
        >
          {work.sales.length === 0 ? (
            <p className="text-caption text-ink-3">Chưa có tài khoản Sale nào đang hoạt động.</p>
          ) : (
            <ul className="-mx-2 flex flex-col divide-y divide-rule">
              {work.sales.map((sale) => (
                <li key={sale.id} className="flex items-center gap-3 px-2 py-2.5">
                  <Link
                    to={`/partners?owner=${sale.id}`}
                    className="min-w-0 flex-1 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    <span className="block truncate text-body font-medium text-ink">{sale.fullName}</span>
                    <span className="block text-caption text-ink-3">
                      {sale.employeeCode} · <span className="tabular-nums">{sale.partnerCount}</span> mã khách
                    </span>
                  </Link>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={sale.partnerCount === 0 || work.sales.length < 2}
                    title={
                      sale.partnerCount === 0
                        ? 'Sale này không phụ trách mã khách nào'
                        : work.sales.length < 2
                          ? 'Cần ít nhất một sale khác để nhận'
                          : undefined
                    }
                    onClick={() => setTransferFrom(sale)}
                  >
                    Chuyển toàn bộ
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
      {transferFrom && <BulkTransferDialog from={transferFrom} close={() => setTransferFrom(null)} />}
    </>
  );
}
