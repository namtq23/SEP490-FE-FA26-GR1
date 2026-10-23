import { intersectRange } from '@/lib/dates';
import type { Id, ServiceType } from '@/types/common';
import type { Season } from '@/features/settings/services/catalog.types';
import { pickable } from '@/features/settings/utils/pickable';
import {
  isCurrentAddendum,
  type ContractAddendum,
} from '@/features/suppliers/services/contract.types';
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

export interface AddendumOption {
  addendum: ContractAddendum;
  /** Bản đã bị thay thế bởi version mới — xem lại được nhưng không nhập giá mới. */
  disabled: boolean;
  hint?: string;
}

/**
 * Bước "Phụ lục offer": HĐ nguyên tắc chốt giá theo từng đợt NCC chào giá, nên bảng giá gắn vào phụ lục
 * chứ không vào HĐ. Chỉ version hiện hành của mỗi loại phụ lục mới nhập được giá mới.
 */
export function wizardAddenda(addenda: ContractAddendum[]): AddendumOption[] {
  return [...addenda]
    .sort((a, b) => b.version - a.version || a.number.localeCompare(b.number))
    .map((addendum) => ({
      addendum,
      disabled: !isCurrentAddendum(addendum),
      hint: isCurrentAddendum(addendum) ? undefined : 'đã bị thay thế',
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
  sheets: Pick<PriceSheet, 'id' | 'contractId' | 'addendumId' | 'seasonId' | 'status'>[],
  /** Phụ lục offer đã chọn — mùa phải nằm trong khoảng của phụ lục, không chỉ của HĐ. */
  addendum?: Pick<ContractAddendum, 'id' | 'validFrom' | 'validTo'>,
): SeasonOption[] {
  const [from, to] = addendum ? [addendum.validFrom, addendum.validTo] : [contract.validFrom, contract.validTo];
  // Mùa Đã tắt không còn trong bộ chọn (Cấu hình › Tắt mùa).
  return pickable(seasons)
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
    .map((season) => {
      const existing = sheets.find(
        (s) =>
          s.contractId === contract.id &&
          (s.addendumId ?? undefined) === addendum?.id &&
          s.seasonId === season.id &&
          s.status !== 'expired',
      );
      const overlaps = !!intersectRange(from, to, season.startDate, season.endDate);
      return {
        season,
        existingSheetId: existing?.id,
        disabled: !overlaps,
        reason: overlaps ? undefined : addendum ? 'Ngoài hiệu lực phụ lục' : 'Ngoài hiệu lực HĐ',
      };
    });
}

/** Mùa đầu tiên chọn được và chưa có bảng (gợi ý mặc định). */
export function firstFreeSeason(options: SeasonOption[]): SeasonOption | undefined {
  return options.find((o) => !o.disabled && !o.existingSheetId);
}
