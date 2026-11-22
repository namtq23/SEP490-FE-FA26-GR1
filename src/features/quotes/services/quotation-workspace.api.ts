import { httpClient } from '@/lib/http-client';
import type { TourItemInput } from '@/features/tours/services/tours.types';
import { toQuotationDetail, type BackendQuotationDetail } from './quotation-detail.api';
import { versionCreationSchema } from '../utils/version-creation';

export interface ApiQuotationHeaderPatch {
  startDate: string;
  endDate: string;
  payingGuestCount: number;
  focGuestCount: number;
  exchangeRate: number;
  markupPercent: number;
  singleRoomSupplement: number | null;
  validUntil: string;
  isNoShopping: boolean;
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
  unitPrice: number;
  isApplied: boolean;
  priceSource?: 'ESTIMATE' | 'REQUESTED' | 'REPOSITORY';
  sourceUnitPrice?: number;
  sourceCurrencyCode?: string;
  conversionRate?: number;
  costUnitPrice?: number;
}

export type QuotationCommand =
  | { kind: 'day'; dayNumber: number; title: string; description: string | null }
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
  // Lý do kèm theo khi đổi trạng thái (không bắt buộc trừ khi huỷ).
  | { kind: 'send' | 'review' | 'confirm'; reason?: string }
  | { kind: 'cancel'; reason: string };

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
      });
      break;
    case 'duplicate': {
      const current = await httpClient.get<BackendQuotationDetail>(path);
      const item = current.items.find((i) => i.id === command.itemId);
      if (!item) throw new Error('Không tìm thấy dòng để nhân đôi.');
      const { id: _id, itemOrder: _order, ...input } = item;
      // Preserve source references, occurrences, quantities and option memberships.
      raw = await httpClient.post(`${path}/items`, input);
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
