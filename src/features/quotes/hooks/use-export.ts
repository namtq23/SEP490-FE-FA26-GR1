import { useCallback, useMemo, useState } from 'react';
import { today } from '@/lib/clock';
import { useUsers } from '@/features/admin/hooks/use-admin';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { useRegions, useStarTiers } from '@/features/settings/hooks/use-catalog';
import { useSuppliers } from '@/features/suppliers/hooks/use-suppliers';
import type { OptionCode, Quotation } from '../services/quotation.types';
import {
  loadExportOptions,
  normalizeExportOptions,
  saveExportOptions,
  type ExportOptions,
} from '../utils/export-options';
import type { PrintLookups } from '../utils/print-content';
import type { QuotationCalculation } from '../utils/pricing.types';

/** Tra cứu cho bản gửi khách: tên NCC EN/中文, số sao, khu vực, người lập. */
export function usePrintLookups(quote: Quotation | undefined): PrintLookups | undefined {
  const { user, can } = usePermissions();
  const suppliers = useSuppliers().data;
  const tiers = useStarTiers().data;
  const regions = useRegions().data;
  const users = useUsers(undefined, can('admin.view') && !!quote && quote.ownerId !== user?.id).data;
  return useMemo(() => {
    if (!quote) return undefined;
    const owner = quote.ownerId === user?.id ? user?.name : users?.data?.find((u) => u.id === quote.ownerId)?.name;
    return {
      suppliers: new Map((suppliers ?? []).map((s) => [s.supplier.id, s.supplier])),
      stars: new Map((tiers ?? []).map((t) => [t.id, t.stars])),
      regions: new Map((regions ?? []).map((r) => [r.id, r.name])),
      ownerName: owner ?? 'BBK Travel',
      today: today(),
    };
  }, [quote, suppliers, tiers, regions, users, user]);
}

/** Phương án đưa được vào bản gửi khách: đủ KS mọi đêm. */
export function exportableCodes(calc: QuotationCalculation | undefined): OptionCode[] {
  return (calc?.options ?? []).filter((o) => o.complete).map((o) => o.code);
}

/** Tuỳ chọn xuất nhớ theo báo giá (trình duyệt này); dùng chung cho Trình xuất và "Sao chép". */
export function useExportOptions(quoteId: string, available: OptionCode[]) {
  const key = available.join('');
  const [stored, setStored] = useState(() => loadExportOptions(quoteId));
  const value = useMemo(() => normalizeExportOptions(stored, key.split('') as OptionCode[]), [stored, key]);
  const update = useCallback(
    (patch: Partial<ExportOptions>) => {
      const next = { ...value, ...patch };
      saveExportOptions(quoteId, next);
      setStored(next);
    },
    [quoteId, value],
  );
  return [value, update] as const;
}
