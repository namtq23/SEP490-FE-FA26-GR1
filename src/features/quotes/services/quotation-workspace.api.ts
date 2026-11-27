import { httpClient } from '@/lib/http-client';
import type { TourItemInput } from '@/features/tours/services/tours.types';
import { toQuotationDetail, type BackendQuotationDetail } from './quotation-detail.api';
import { versionCreationSchema } from '../utils/version-creation';

export interface ApiQuotationHeaderPatch {
  startDate: string;
  endDate: string;
  payingGuestCount: number;
  focGuestCount: number;
  markupPercent: number;
  singleRoomSupplement: number | null;
  validUntil: string;
  isNoShopping: boolean;
  /** true = FOC NCC trừ cả vào SL tính bán (lợi ích chuyển cho khách); false = chỉ giảm vốn. */
  supplierFocToCustomer?: boolean;
}

export interface ApiQuotationItemInput {
  resource?: TourItemInput['resource'];
  dayNumber?: number;
  serviceCategory?: string;
  tourItemId?: number | null;
  servicePriceId?: number | null;
  name: string;
  description: string | null;
  quantity: number;
  unit: string;
  occurrenceCount: number;
  supplierFocQuantity: number;
  costQuantity: number;
  saleQuantity: number;
  /** Gửi thì dòng thành giá bán MANUAL (trừ khi salePriceMode = 'AUTO'). */
  unitPrice?: number;
  isApplied: boolean;
  /** E1-06: số phòng đơn của dòng lưu trú (BE tự tính phụ thu và cộng vào tổng). */
  singleRoomCount?: number;
  /** Tổng phụ thu phòng đơn của dòng nhập tay (thay số tự tính); null = tự tính. */
  singleSupplementOverride?: number | null;
  priceSource?: 'ESTIMATE' | 'REQUESTED' | 'REPOSITORY';
  sourceUnitPrice?: number;
  sourceCurrencyCode?: string;
  conversionRate?: number;
  /** Giá vốn gốc (trước quy tắc). BE từ chối tên cũ costUnitPrice. */
  baseCostUnitPrice?: number;
  salePriceMode?: 'AUTO' | 'MANUAL';
  focMode?: 'AUTO' | 'MANUAL';
  /** UC-T03: bữa dịch vụ đảm nhận (B/L/D); BE lưu trên dòng lịch trình của báo giá. Không gửi = giữ nguyên. */
  meals?: string[];
  /** #175: tên lựa chọn tương đương (tối đa 5); [] để xoá. Chỉ hiển thị, không đổi giá. */
  alternatives?: string[];
}

export type QuotationCommand =
  | {
      kind: 'day';
      dayNumber: number;
      title: string;
      description: string | null;
      /** Khu vực / số đêm của ngày (UC-T04); bỏ qua = giữ nguyên, null = xoá khu vực. */
      administrativeAreaId?: number | null;
      nights?: number;
    }
  | { kind: 'duplicate'; itemId: number }
  | { kind: 'header'; input: ApiQuotationHeaderPatch }
  | { kind: 'item'; itemId: number; input: Partial<ApiQuotationItemInput> }
  | { kind: 'add'; input: ApiQuotationItemInput; optionIds: number[] }
  | { kind: 'remove'; itemId: number }
  | { kind: 'select'; optionId: number }
  | { kind: 'option'; code: string; name: string; itemIds: number[] }
  | { kind: 'optionItems'; optionId: number; itemIds: number[] }
  | { kind: 'apply' }
  | { kind: 'versions'; reason?: string }
  // Giá theo quy tắc: áp lại, bật/tắt một quy tắc trên một dòng hoặc cả báo giá (tắt cần lý do).
  | { kind: 'reprice'; itemIds?: number[] }
  | { kind: 'paxTiers'; tiers: { minPayingGuests: number; maxPayingGuests: number }[] }
  // #176: điều kiện & ghi chú gửi khách, thay toàn bộ theo thứ tự mảng.
  | { kind: 'terms'; terms: { termType: string; content: string; languageCode: string }[] }
  | { kind: 'rule'; ruleId: number; itemId?: number; enabled: boolean; reason?: string }
  // Lý do kèm theo khi đổi trạng thái (không bắt buộc trừ khi huỷ).
  | { kind: 'send' | 'review' | 'confirm'; reason?: string }
  | { kind: 'cancel'; reason: string }
  // Duyệt báo giá tùy chọn: Sale gửi duyệt / rút lại; Quản lý duyệt / trả về (bắt buộc lý do).
  | { kind: 'submitApproval' | 'withdrawApproval' }
  | { kind: 'approve'; comment?: string }
  | { kind: 'reject'; comment: string };

/** Real API workspace: return server totals after every atomic mutation. No mock calculation. */
export async function executeQuotationCommand(id: string, command: QuotationCommand) {
  const path = `/quotations/${encodeURIComponent(id)}`;
  let raw: BackendQuotationDetail;
  switch (command.kind) {
    case 'day':
      raw = await httpClient.put(`${path}/itinerary/day`, {
        dayNumber: command.dayNumber,
        title: command.title,
        description: command.description,
        ...(command.administrativeAreaId !== undefined && {
          administrativeAreaId: command.administrativeAreaId,
        }),
        ...(command.nights !== undefined && { nights: command.nights }),
      });
      break;
    case 'duplicate': {
      const current = await httpClient.get<BackendQuotationDetail>(path);
      const item = current.items.find((i) => i.id === command.itemId);
      if (!item) throw new Error('Không tìm thấy dòng để nhân đôi.');
      const {
        id: _id,
        itemOrder: _order,
        costUnitPrice,
        baseCostUnitPrice,
        markupPercent: _markup,
        adjustmentCount: _adjustments,
        unitPrice,
        ...input
      } = item;
      // Preserve source references, occurrences, quantities, price modes and option memberships.
      // Giá vốn gửi lại là giá gốc: gửi giá sau quy tắc sẽ cộng quy tắc hai lần.
      raw = await httpClient.post(`${path}/items`, {
        ...input,
        baseCostUnitPrice: baseCostUnitPrice ?? costUnitPrice,
        ...(item.salePriceMode === 'MANUAL' ? { unitPrice } : { salePriceMode: 'AUTO' }),
      });
      break;
    }
    case 'header':
      raw = await httpClient.patch(path, command.input);
      break;
    case 'item':
      raw = await httpClient.patch(`${path}/items/${command.itemId}`, command.input);
      break;
    case 'add':
      raw = await httpClient.post(`${path}/items`, { ...command.input, optionIds: command.optionIds });
      break;
    case 'remove':
      raw = await httpClient.delete(`${path}/items/${command.itemId}`);
      break;
    case 'select':
      raw = await httpClient.post(`${path}/options/${command.optionId}/select`);
      break;
    case 'option':
      raw = await httpClient.post(`${path}/options`, {
        code: command.code,
        name: command.name,
        itemIds: command.itemIds,
        isSelected: false,
      });
      if (raw.options?.length === 1 && !raw.options[0].isSelected) {
        raw = await httpClient.post(`${path}/options/${raw.options[0].id}/select`);
      }
      break;
    case 'optionItems':
      raw = await httpClient.put(`${path}/options/${command.optionId}/items`, { itemIds: command.itemIds });
      break;
    case 'paxTiers':
      raw = await httpClient.put(`${path}/pax-tiers`, { tiers: command.tiers });
      break;
    case 'terms':
      raw = await httpClient.put(`${path}/terms`, { terms: command.terms });
      break;
    case 'reprice':
      raw = await httpClient.post(`${path}/pricing/reprice`, { itemIds: command.itemIds });
      break;
    case 'rule':
      raw = await httpClient.patch(
        command.itemId === undefined
          ? `${path}/pricing/rules/${command.ruleId}`
          : `${path}/items/${command.itemId}/adjustments/${command.ruleId}`,
        { enabled: command.enabled, ...(command.reason && { reason: command.reason }) },
      );
      break;
    case 'cancel':
      raw = await httpClient.post(`${path}/cancel`, { reason: command.reason });
      break;
    case 'versions':
      raw =
        command.reason === undefined
          ? await httpClient.post(`${path}/versions`)
          : await httpClient.post(
              `${path}/versions`,
              versionCreationSchema.parse({ reason: command.reason }),
            );
      break;
    case 'submitApproval':
      raw = await httpClient.post(`${path}/approval/submit`);
      break;
    case 'withdrawApproval':
      raw = await httpClient.post(`${path}/approval/withdraw`);
      break;
    case 'approve':
      raw = await httpClient.post(
        `${path}/approval/approve`,
        command.comment ? { comment: command.comment } : {},
      );
      break;
    case 'reject':
      raw = await httpClient.post(`${path}/approval/reject`, { comment: command.comment });
      break;
    case 'send':
    case 'review':
    case 'confirm':
      raw = await httpClient.post(
        `${path}/${command.kind}`,
        command.reason ? { reason: command.reason } : {},
      );
      break;
    default:
      raw = await httpClient.post(`${path}/${command.kind}`);
  }
  return toQuotationDetail(raw);
}
