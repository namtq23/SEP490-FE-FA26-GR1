import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { today } from '@/lib/clock';
import { useUsers } from '@/features/admin/hooks/use-admin';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import type { BackendQuotationDetail } from '../services/quotation-detail.api';
import { toTierRows } from '../services/quotation-pax-tiers.adapter';
import { getQuotationSnapshot } from '../services/quotation-snapshot.api';
import type { TierRow } from '../utils/pax-tiers';
import type { ApiPrintContext } from '../utils/print-api';
import { snapshotTierRows } from '../utils/print-pax-tiers';
import { usePaxTierPricing, useQuotationPricing } from './use-quotation-pricing';

/** Người lập (tên in ở "Prepared by") + ngày hôm nay cho bản gửi khách của báo giá thật. */
export function useApiPrintContext(detail: BackendQuotationDetail): ApiPrintContext {
  const { user } = usePermissions();
  const users = useUsers().data;
  const state = useQuotationPricing(String(detail.id)).data?.singleSupplement;
  return useMemo(() => {
    const owner =
      Number(user?.id) === detail.createdBy
        ? user?.name
        : users?.data?.find((u) => Number(u.id) === detail.createdBy)?.name;
    return {
      ownerName: owner ?? 'BBK Travel',
      today: today(),
      singleSupplement: state?.effective,
      // E1-06: phụ thu theo từng phương án (khách sạn khác nhau) cho bản in nhiều phương án.
      singleSupplementByOption: state?.byOption?.length
        ? Object.fromEntries(state.byOption.map((o) => [o.code, o.auto]))
        : undefined,
    };
  }, [detail.createdBy, user, users, state]);
}

/** Hệ số FOC đoàn (vd 15 khách trả tiền + 1 FOC → 15) suy từ bảng bậc BE; mặc định 15. */
export function focPerPayingOf(rows: TierRow[] | undefined): number {
  const row = rows?.find((r) => r.foc > 0);
  return row ? Math.round(row.paying / row.foc) : 15;
}

/**
 * Bảng bậc khách của báo giá thật.
 * Bản đã gửi: đọc bảng đã chốt trong export_snapshot (UC-Q02) — không tính lại theo quy tắc hiện hành.
 * Bản nháp: tính theo quy tắc hiện hành.
 */
export function useApiTierRows(
  quotationId: string,
  detail: BackendQuotationDetail,
  enabled: boolean,
  sent: boolean,
) {
  const live = usePaxTierPricing(quotationId, enabled && !sent);
  const snapshot = useQuery({
    queryKey: ['quotation-snapshot', quotationId],
    queryFn: () => getQuotationSnapshot(quotationId),
    enabled: enabled && sent,
    staleTime: 30_000,
  });
  const rows = useMemo(() => {
    if (sent) return snapshot.data ? snapshotTierRows(snapshot.data.snapshot?.paxTierPrices, detail) : undefined;
    return live.data ? toTierRows(live.data, detail) : undefined;
  }, [sent, snapshot.data, live.data, detail]);
  return {
    rows,
    focPerPaying: focPerPayingOf(rows),
    isLoading: enabled && (sent ? snapshot.isLoading : live.isLoading),
    isError: sent ? snapshot.isError : live.isError,
  };
}
