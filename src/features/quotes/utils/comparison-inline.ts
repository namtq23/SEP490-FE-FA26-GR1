import type { BackendQuotationDetail, BackendQuotationItem as Item } from '../services/quotation-detail.api';
import type { ApiQuotationItemInput } from '../services/quotation-workspace.api';

export const inlineFields = [
  'name',
  'quantity',
  'unit',
  'occurrenceCount',
  'supplierFocQuantity',
  'costQuantity',
  'saleQuantity',
  'costUnitPrice',
  'unitPrice',
  'description',
] as const;
export type InlineField = (typeof inlineFields)[number];
export type InlineDraft = Partial<Record<InlineField, string>>;
export const inlineRowKey = (quotationId: number, itemId: number) => `${quotationId}:${itemId}`;
function toNumber(raw: string) {
  const value = Number(raw);
  if (!raw.trim() || !Number.isFinite(value) || value < 0)
    throw Error('Nhập số hợp lệ; số lượng và số lần/đêm phải lớn hơn 0.');
  return value;
}

export function inlineItemPatch(
  item: Item,
  draft: InlineDraft,
  currency: string,
): Partial<ApiQuotationItemInput> {
  const patch: Partial<ApiQuotationItemInput> = {};
  for (const field of inlineFields) {
    const raw = draft[field];
    if (raw === undefined) continue;
    if (field === 'name' || field === 'unit') {
      const text = raw.trim();
      if (!text)
        throw Error(field === 'name' ? 'Tên dịch vụ không được để trống.' : 'Đơn vị không được để trống.');
      if (text.length > (field === 'name' ? 200 : 50)) throw Error('Tên dịch vụ hoặc đơn vị quá dài.');
      patch[field] = text;
    } else if (field === 'description') patch.description = raw.trim() || null;
    else if (field === 'costUnitPrice') patch.baseCostUnitPrice = toNumber(raw);
    else {
      const value = Number(raw);
      if (
        !raw.trim() ||
        !Number.isFinite(value) ||
        value < 0 ||
        ((field === 'quantity' || field === 'occurrenceCount') && value === 0)
      )
        throw Error('Nhập số hợp lệ; số lượng và số lần/đêm phải lớn hơn 0.');
      patch[field] = value;
    }
  }
  if (
    item.priceSource === 'REPOSITORY' &&
    (patch.baseCostUnitPrice !== undefined || patch.unit !== undefined)
  )
    throw Error('Giá vốn và đơn vị Kho giá phải được đổi cùng nguồn giá trong phiên bản báo giá.');
  const quantity = patch.quantity ?? item.quantity,
    foc = patch.supplierFocQuantity ?? item.supplierFocQuantity;
  if (foc > quantity) throw Error('FOC nhà cung cấp không được lớn hơn số lượng.');
  if (patch.quantity !== undefined || patch.supplierFocQuantity !== undefined)
    patch.costQuantity ??= quantity - foc;
  if (patch.quantity !== undefined) patch.saleQuantity ??= quantity;
  if (patch.baseCostUnitPrice !== undefined) {
    patch.priceSource = 'ESTIMATE';
    patch.servicePriceId = null;
    patch.sourceUnitPrice = patch.baseCostUnitPrice;
    patch.sourceCurrencyCode = currency;
    patch.conversionRate = 1;
  }
  return patch;
}
export function isInlineDraftVersion(detail: Pick<BackendQuotationDetail, 'status' | 'sentAt'>) {
  return !detail.sentAt && ['DRAFT', 'READY'].includes(detail.status);
}
