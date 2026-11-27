import type { BackendQuotationDetail, BackendQuotationOption } from '../services/quotation-detail.api';

export const OPTION_CODES = ['A', 'B', 'C'] as const;

/** Phạm vi của một dòng so với phương án đang sửa (#176). */
export type ItemScope =
  /** Thuộc mọi phương án (hoặc báo giá chưa có phương án). */
  | { kind: 'shared' }
  /** Chỉ thuộc phương án đang sửa. */
  | { kind: 'own'; code: string }
  /** Thuộc phương án đang sửa và một số phương án khác (không phải tất cả). */
  | { kind: 'some'; codes: string[] };

export function optionByCode(detail: BackendQuotationDetail, code: string | undefined) {
  return detail.options.find((o) => o.code === code);
}

/** Phương án đang chọn vào tổng; chưa chọn thì phương án đầu tiên. */
export function selectedOptionCode(detail: BackendQuotationDetail): string | undefined {
  return (detail.options.find((o) => o.isSelected) ?? detail.options[0])?.code;
}

export function nextOptionCode(detail: BackendQuotationDetail): string | undefined {
  return OPTION_CODES.find((code) => !detail.options.some((o) => o.code === code));
}

/**
 * Báo giá nhìn từ một phương án: chỉ còn dòng của phương án đó (và dòng chưa thuộc phương án nào),
 * phương án đó coi như đang chọn và tổng của báo giá lấy theo phương án đó. Bảng lịch trình dùng bản này
 * để seller sửa từng phương án như một báo giá đầy đủ, không phải đọc chữ A/B trên từng dòng.
 */
export function optionView(detail: BackendQuotationDetail, code: string): BackendQuotationDetail {
  const option = optionByCode(detail, code);
  if (!option) return detail;
  const inAnyOption = new Set(detail.options.flatMap((o) => o.itemIds));
  return {
    ...detail,
    items: detail.items.filter((i) => option.itemIds.includes(i.id) || !inAnyOption.has(i.id)),
    options: [{ ...option, isSelected: true }],
    totalCostAmount: option.totalCostAmount,
    totalAmount: option.totalAmount,
    pricePerPerson: option.pricePerPerson,
  };
}

export function itemScope(detail: BackendQuotationDetail, itemId: number, activeCode: string): ItemScope {
  const codes = detail.options.filter((o) => o.itemIds.includes(itemId)).map((o) => o.code);
  if (detail.options.length <= 1 || codes.length === 0 || codes.length === detail.options.length)
    return { kind: 'shared' };
  if (codes.length === 1 && codes[0] === activeCode) return { kind: 'own', code: activeCode };
  return { kind: 'some', codes };
}

/** Dịch vụ cho phương án mới: nhân bản từ phương án nguồn, hoặc mọi dòng đang áp dụng khi chưa có phương án. */
export function cloneItemIds(detail: BackendQuotationDetail, sourceCode: string | null): number[] {
  if (!detail.options.length) return detail.items.filter((i) => i.isApplied).map((i) => i.id);
  if (sourceCode === null) return [];
  return [...(optionByCode(detail, sourceCode)?.itemIds ?? [])];
}

/** Danh sách itemIds mới của từng phương án sau khi thay `oldId` bằng `newId` chỉ ở phương án `code`. */
export function forkMemberships(
  options: BackendQuotationOption[],
  code: string,
  oldId: number,
  newId: number,
): { optionId: number; itemIds: number[] }[] {
  const changes: { optionId: number; itemIds: number[] }[] = [];
  for (const o of options) {
    const next =
      o.code === code
        ? [...new Set(o.itemIds.map((id) => (id === oldId ? newId : id)).concat(newId))]
        : o.itemIds.filter((id) => id !== newId);
    const same = next.length === o.itemIds.length && next.every((id) => o.itemIds.includes(id));
    if (!same) changes.push({ optionId: o.id, itemIds: next });
  }
  return changes;
}
