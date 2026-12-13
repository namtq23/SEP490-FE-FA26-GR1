import { QuoteApprovalQueue } from '@/features/quotes/components/approval/QuoteApprovalQueue';
import { usePendingQuoteApprovals } from '@/features/quotes/hooks/use-quotation-approval';
import type { SalesHeadWork } from '../../services/dashboard.types';
import { AllClear } from '../../components/AllClear';
import { KpiRow } from '../../components/KpiRow';

/** Trưởng BP Thị trường: người duyệt báo giá của sale không được gửi thẳng (thay Tổng quản). */
export function SalesHeadWorkView({ work }: { work: SalesHeadWork }) {
  const approvals = usePendingQuoteApprovals();
  const nothingToDo = !approvals.isLoading && approvals.rows.length === 0;
  return (
    <>
      <KpiRow kpis={work.kpis} layout="bottom" />
      <div className="flex min-w-0 flex-col gap-section-gap">
        <QuoteApprovalQueue />
        {nothingToDo && <AllClear role="sales_head" description="Không có báo giá nào chờ bạn duyệt." />}
      </div>
    </>
  );
}
