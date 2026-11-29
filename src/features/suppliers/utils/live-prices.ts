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
  /** Có khi chưa có giá đang hiệu lực: giá đã duyệt sớm nhất sắp áp dụng, bắt đầu từ ngày này. */
  from?: string;
}

/** Kho giá chỉ có VND và USD; tiền tệ lạ coi như VND để không làm vỡ cả bảng. */
const toCurrency = (code: string): Currency => (code === 'USD' ? 'USD' : 'VND');

/**
 * Giá NET thấp nhất đang hiệu lực hôm nay của từng mục dịch vụ, cho cột "Giá NET" ở Tổng quan hồ sơ NCC.
 * Mục chưa có giá hiệu lực nhưng đã có giá sắp áp dụng → lấy giá thấp nhất của đợt sớm nhất, kèm `from`
 * (khớp Kho giá: "Sắp áp dụng từ 01/01"). Giá đã ngừng dùng hoặc hết hạn không tính.
 */
export function liveNetByItem(
  prices: SupplierPrice[] | undefined,
  type: ServiceType,
  now?: string,
): Record<string, LiveNet> {
  const active: Record<string, LiveNet> = {};
  const upcoming: Record<string, LiveNet & { from: string }> = {};
  for (const p of prices ?? []) {
    const net = p.netPrice ?? p.unitPrice;
    const key = priceItemId(p, type);
    if (key === null) continue;
    const status = priceStatus(p, now);
    const currency = toCurrency(p.currencyCode);
    if (status === 'active') {
      if (!active[key] || net < active[key].net) active[key] = { net, currency };
    } else if (status === 'upcoming') {
      const cur = upcoming[key];
      if (!cur || p.validFrom < cur.from || (p.validFrom === cur.from && net < cur.net))
        upcoming[key] = { net, currency, from: p.validFrom };
    }
  }
  return { ...upcoming, ...active };
}
