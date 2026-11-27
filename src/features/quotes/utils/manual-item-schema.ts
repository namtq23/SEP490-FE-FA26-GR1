import { z } from 'zod';
import type { ManualItemInput } from '../services/quotation.types';
import { parseCellNumber } from './cell-number';
import { normalizeMeals } from '@/features/tours/utils/meals';
import { backendCategory } from '../services/quotation-builder.adapter';

/**
 * Dòng nhập tay (nguồn rủi ro "Ước tính" / "Đang hỏi NCC") khi Kho giá chưa có giá —
 * dòng luôn bị gắn cờ và hiện trong cảnh báo trước khi gửi.
 */
export const manualItemSchema = z.object({
  serviceType: z.enum(['hotel', 'vehicle', 'restaurant', 'attraction', 'visa']),
  source: z.enum(['estimate', 'pending_supplier']),
  supplierName: z.string().trim().min(1, 'Nhập tên nhà cung cấp').max(120),
  serviceName: z.string().trim().min(1, 'Nhập tên dịch vụ').max(160),
  currency: z.enum(['VND', 'USD']),
  net: z.string().refine((v) => {
    const n = parseCellNumber(v, 2);
    return typeof n === 'number' && n > 0;
  }, 'Giá phải là số lớn hơn 0'),
  quantity: z.string().refine((v) => {
    const n = parseCellNumber(v, 0);
    return typeof n === 'number' && n > 0;
  }, 'Số lượng là số nguyên lớn hơn 0'),
  hotelOption: z.enum(['A', 'B', 'C']),
  /** UC-T03: bữa của suất ăn / ăn sáng của khách sạn (in trên bản gửi khách). */
  meals: z.array(z.enum(['B', 'L', 'D'])),
});

export type ManualItemValues = z.infer<typeof manualItemSchema>;

export function toManualInput(values: ManualItemValues, dayNo: number): ManualItemInput {
  return {
    dayNo,
    serviceType: values.serviceType,
    source: values.source,
    supplierName: values.supplierName.trim(),
    serviceName: values.serviceName.trim(),
    currency: values.currency,
    net: parseCellNumber(values.net, 2) ?? 0,
    quantity: parseCellNumber(values.quantity, 0) ?? 1,
    hotelOption: values.serviceType === 'hotel' ? values.hotelOption : undefined,
    meals: normalizeMeals(backendCategory[values.serviceType], values.meals),
  };
}
