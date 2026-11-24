import { usePermissions } from '@/features/auth/hooks/use-permissions';
import {
  useMyApprovalUpdates,
  usePendingApprovalQuotations,
} from '@/features/quotes/hooks/use-quotation-approval';
import { USE_MOCK } from '@/lib/config';
import { useLanguage } from '@/lib/i18n';
import { canApproveQuotation } from '@/lib/permissions';
import { CountPill } from './CountPill';

/**
 * Số trên mục menu "Báo giá" (duyệt báo giá tùy chọn):
 * người duyệt → báo giá đang chờ mình duyệt; Sale → bản nháp của mình đã được duyệt hoặc bị trả về.
 */
export function QuoteApprovalCount({ collapsed }: { collapsed: boolean }) {
  const { user, codes, can } = usePermissions();
  const { t } = useLanguage();
  const approver = !USE_MOCK && canApproveQuotation(user, codes);
  const seller = !USE_MOCK && !approver && can('quotes.edit');
  const queue = usePendingApprovalQuotations(approver);
  const mine = useMyApprovalUpdates(seller);
  if (approver) {
    const n = (queue.data ?? []).filter((q) => String(q.createdBy) !== String(user?.id)).length;
    return <CountPill n={n} label={t.nav.quotesToApprove(n)} collapsed={collapsed} />;
  }
  const n = mine.data?.length ?? 0;
  return <CountPill n={n} label={t.nav.quotesToAct(n)} collapsed={collapsed} />;
}
