import { useMemo } from 'react';
import { today } from '@/lib/clock';
import { useUsers } from '@/features/admin/hooks/use-admin';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import type { BackendQuotationDetail } from '../services/quotation-detail.api';
import { toTierRows } from '../services/quotation-pax-tiers.adapter';
import type { TierRow } from '../utils/pax-tiers';
import type { ApiPrintContext } from '../utils/print-api';
import { usePaxTierPricing, useQuotationPricing } from './use-quotation-pricing';

/** Người lập (tên in ở "Prepared by") + ngày hôm nay cho bản gửi khách của báo giá thật. */
export function useApiPrintContext(detail: BackendQuotationDetail): ApiPrintContext {
  const { user } = usePermissions();
  const users = useUsers().data;
  const supplement = useQuotationPricing(String(detail.id)).data?.singleSupplement.effective;
  return useMemo(() => {
    const owner =
      Number(user?.id) === detail.createdBy
        ? user?.name
        : users?.data?.find((u) => Number(u.id) === detail.createdBy)?.name;
    return { ownerName: owner ?? 'BBK Travel', today: today(), singleSupplement: supplement };
  }, [detail.createdBy, user, users, supplement]);
}

/** Báo giá đã gửi: bảng bậc tính lại theo quy tắc hiện hành nên chưa được in cho tới khi bậc được chốt cùng bản gửi. */
export const SENT_TIERS_REASON = 'Báo giá đã gửi: bảng giá theo bậc chưa được chốt lúc gửi nên chưa in được.';

/** Hệ số FOC đoàn (vd 15 khách trả tiền + 1 FOC → 15) suy từ bảng bậc BE; mặc định 15. */
export function focPerPayingOf(rows: TierRow[] | undefined): number {
  const row = rows?.find((r) => r.foc > 0);
  return row ? Math.round(row.paying / row.foc) : 15;
}

/** Bảng bậc khách của báo giá thật; chỉ tải khi cần (bật "kèm bảng bậc" và báo giá chưa gửi). */
export function useApiTierRows(quotationId: string, detail: BackendQuotationDetail, enabled: boolean) {
  const query = usePaxTierPricing(quotationId, enabled);
  const rows = useMemo(() => (query.data ? toTierRows(query.data, detail) : undefined), [query.data, detail]);
  return {
    rows,
    focPerPaying: focPerPayingOf(rows),
    isLoading: enabled && query.isLoading,
    isError: query.isError,
  };
}
