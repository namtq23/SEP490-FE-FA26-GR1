import { priceStatus } from '@/features/price-sheets/utils/price-status';
import type { SupplierPrice } from '@/features/price-sheets/services/supplier-prices.api';
import type { Currency, ServiceType } from '@/types/common';

/** Id mục dịch vụ của hồ sơ NCC mà dòng giá này thuộc về (khớp `item.id` của từng loại NCC). */
export function priceItemId(price: SupplierPrice, type: ServiceType): string | null {
  const id = {
    hotel: price.roomTypeId,
    vehicle: price.vehicleRouteId,
    restaurant: price.menuPackageId,
    attraction: price.ticketTypeId,
    visa: price.visaServiceId,
  }[type];
  return id === null ? null : String(id);
}

/**
 * BE ghép tên dịch vụ `"<nhà cung cấp> – <mục dịch vụ>"` (`"Hoa Sen — Chi nhánh Mỹ Khê – Set 10 USD"`,
 * `"Biển Xanh Resort – Deluxe Twin"`). Bảng giá của hồ sơ NCC đã nằm trong hồ sơ của chính NCC đó, nên
 * cột Dịch vụ hiển thị tên mục (suất ăn / hạng phòng), đẩy tên NCC xuống dòng phụ.
 */
export function splitServiceName(serviceName: string | null): { name: string; sub: string | null } {
  const parts = (serviceName ?? '').split(' – ');
  if (parts.length < 2) return { name: serviceName || 'Dịch vụ', sub: null };
  return { name: parts.slice(1).join(' – '), sub: parts[0] };
}

export interface LiveNet {
  net: number;
  currency: Currency;
}

/** Kho giá chỉ có VND và USD; tiền tệ lạ coi như VND để không làm vỡ cả bảng. */
const toCurrency = (code: string): Currency => (code === 'USD' ? 'USD' : 'VND');

/**
 * Giá NET thấp nhất đang hiệu lực hôm nay của từng mục dịch vụ, cho cột "Giá NET" ở Tổng quan hồ sơ NCC.
 * Giá đã ngừng dùng, hết hạn hoặc chưa tới ngày áp dụng không tính.
 */
export function liveNetByItem(
  prices: SupplierPrice[] | undefined,
  type: ServiceType,
  now?: string,
): Record<string, LiveNet> {
  const out: Record<string, LiveNet> = {};
  for (const p of prices ?? []) {
    const net = p.netPrice ?? p.unitPrice;
    const key = priceItemId(p, type);
    if (key === null || priceStatus(p, now) !== 'active') continue;
    if (!out[key] || net < out[key].net) out[key] = { net, currency: toCurrency(p.currencyCode) };
  }
  return out;
}
