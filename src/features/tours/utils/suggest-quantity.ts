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
 * Tour mẫu không giữ số lượng: dòng không tự tính được (xe, đơn vị lạ) gợi ý 1 để seller tự sửa.
 */
export function suggestQuantity(item: SuggestInput, guests: number): Suggestion {
  const fallback = 1;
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
      return keep('Đơn vị không phải phòng — tự nhập');
    case 'DINING':
      if (item.unit === 'TABLE')
        return {
          quantity: Math.ceil(pax / GUESTS_PER_TABLE),
          auto: true,
          reason: `${pax} khách ÷ ${GUESTS_PER_TABLE}/bàn, làm tròn lên`,
        };
      if (item.unit === 'PAX' || item.unit === 'PERSON')
        return { quantity: pax, auto: true, reason: `1 suất / khách` };
      return keep('Đơn vị lạ — tự nhập');
    case 'ATTRACTION':
    case 'VISA':
      if (item.unit === 'PAX' || item.unit === 'PERSON')
        return { quantity: pax, auto: true, reason: `1 / khách` };
      return keep('Đơn vị lạ — tự nhập');
    case 'TRANSPORT':
      return keep('Xe chọn theo số chỗ — tự nhập số xe / chuyến');
    default:
      return keep('Chưa phân loại — tự nhập');
  }
}
