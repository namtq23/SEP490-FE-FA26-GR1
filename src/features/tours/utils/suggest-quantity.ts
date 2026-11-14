import type { ServiceCategory } from '../services/tours.types';

/** Số khách tối đa một bàn ăn (BBK xếp bàn 10). */
export const GUESTS_PER_TABLE = 10;
/** Phòng đôi/twin: 2 khách một phòng. */
export const GUESTS_PER_ROOM = 2;

export interface SuggestInput {
  serviceCategory: ServiceCategory | null;
  unit: string | null;
  /** Số lượng ghi trong tour mẫu, dùng khi không tự tính được. */
  quantity: number | null;
}

export interface Suggestion {
  quantity: number;
  /** false = giữ theo tour mẫu (xe, đơn vị lạ) — seller tự xem lại. */
  auto: boolean;
  /** Giải thích ngắn hiển thị cạnh ô, vd "⌈22 / 2⌉ phòng". */
  reason: string;
}

/**
 * Gợi ý số lượng theo tổng khách (trả tiền + FOC) — công thức cố định, không AI (SPEC §3).
 * Xe không tự tính vì phụ thuộc loại xe/số chỗ; giữ số trong tour mẫu.
 */
export function suggestQuantity(item: SuggestInput, guests: number): Suggestion {
  const fallback = Math.max(1, Math.round(item.quantity ?? 1));
  const pax = Math.max(1, Math.floor(guests));
  const keep = (reason: string): Suggestion => ({ quantity: fallback, auto: false, reason });
  switch (item.serviceCategory) {
    case 'ACCOMMODATION':
      if (item.unit === 'ROOM')
        return {
          quantity: Math.ceil(pax / GUESTS_PER_ROOM),
          auto: true,
          reason: `${pax} khách ÷ ${GUESTS_PER_ROOM}, làm tròn lên`,
        };
      return keep('Đơn vị không phải phòng — giữ theo tour mẫu');
    case 'DINING':
      if (item.unit === 'TABLE')
        return {
          quantity: Math.ceil(pax / GUESTS_PER_TABLE),
          auto: true,
          reason: `${pax} khách ÷ ${GUESTS_PER_TABLE}/bàn, làm tròn lên`,
        };
      if (item.unit === 'PAX') return { quantity: pax, auto: true, reason: `1 suất / khách` };
      return keep('Đơn vị lạ — giữ theo tour mẫu');
    case 'ATTRACTION':
    case 'VISA':
      if (item.unit === 'PAX') return { quantity: pax, auto: true, reason: `1 / khách` };
      return keep('Đơn vị lạ — giữ theo tour mẫu');
    case 'TRANSPORT':
      return keep('Xe chọn theo số chỗ — tự kiểm tra');
    default:
      return keep('Chưa phân loại — giữ theo tour mẫu');
  }
}
