import { intersectRange } from '@/lib/dates';
import type { Id, ServiceType } from '@/types/common';
import type { Season } from '@/features/settings/services/catalog.types';
import { pickable } from '@/features/settings/utils/pickable';
import type { ContractView, SupplierSummary } from '@/features/suppliers/services/supplier-view.types';
import type { PriceSheet } from '../services/price-sheet.types';

/**
 * Bước 1–3 của "Tạo bảng giá" (EXPERIENCE › SheetProgress, bảng mới):
 * NCC chỉ gồm loại người dùng được sửa · HĐ Hết hạn vô hiệu · mùa đã có bảng → "Mở bảng đã có".
 */

export function wizardSuppliers(
  suppliers: SupplierSummary[],
  editableTypes: ServiceType[] | null,
): SupplierSummary[] {
  return suppliers
    .filter((s) => s.supplier.status === 'active')
    .filter((s) => editableTypes === null || editableTypes.includes(s.supplier.type))
    .sort((a, b) => a.supplier.name.localeCompare(b.supplier.name, 'vi'));
}

export interface ContractOption {
  contract: ContractView;
  disabled: boolean;
  /** Ghi chú cạnh HĐ, vd "chỉ lưu nháp". */
  hint?: string;
}

const CONTRACT_ORDER: Record<ContractView['status'], number> = {
  active: 0,
  expiring: 1,
  negotiating: 2,
  expired: 3,
};

export function wizardContracts(contracts: ContractView[]): ContractOption[] {
  return [...contracts]
    .sort(
      (a, b) => CONTRACT_ORDER[a.status] - CONTRACT_ORDER[b.status] || b.validFrom.localeCompare(a.validFrom),
    )
    .map((contract) => ({
      contract,
      disabled: contract.status === 'expired',
      hint:
        contract.status === 'negotiating'
          ? 'chỉ lưu nháp'
          : contract.status === 'expired'
            ? 'đã hết hạn'
            : undefined,
    }));
}

export interface SeasonOption {
  season: Season;
  /** Đã có bảng (khác Hết hiệu lực) cho HĐ × mùa này → mở bảng đã có. */
  existingSheetId?: Id;
  disabled: boolean;
  reason?: string;
}

export function wizardSeasons(
  seasons: Season[],
  contract: Pick<ContractView, 'id' | 'validFrom' | 'validTo'>,
  sheets: Pick<PriceSheet, 'id' | 'contractId' | 'seasonId' | 'status'>[],
): SeasonOption[] {
  // Mùa Đã tắt không còn trong bộ chọn (Cấu hình › Tắt mùa).
  return pickable(seasons)
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
    .map((season) => {
      const existing = sheets.find(
        (s) => s.contractId === contract.id && s.seasonId === season.id && s.status !== 'expired',
      );
      const overlaps = !!intersectRange(
        contract.validFrom,
        contract.validTo,
        season.startDate,
        season.endDate,
      );
      return {
        season,
        existingSheetId: existing?.id,
        disabled: !overlaps,
        reason: overlaps ? undefined : 'Ngoài hiệu lực HĐ',
      };
    });
}

/** Mùa đầu tiên chọn được và chưa có bảng (gợi ý mặc định). */
export function firstFreeSeason(options: SeasonOption[]): SeasonOption | undefined {
  return options.find((o) => !o.disabled && !o.existingSheetId);
}
