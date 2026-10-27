import { BedDouble, Bus, Stamp, Ticket, Utensils, type LucideIcon } from 'lucide-react';
import type { ServiceType } from '@/types/common';
import type { QuotationItem } from '../../services/quotation.types';

/** Icon loại dịch vụ trên dòng lịch trình (DESIGN › itinerary-row: bed/bus/utensils/ticket/stamp). */
export const SERVICE_ICONS: Record<ServiceType, LucideIcon> = {
  hotel: BedDouble,
  vehicle: Bus,
  restaurant: Utensils,
  attraction: Ticket,
  visa: Stamp,
};

/** Đơn vị trong dòng điều chỉnh, vd "140,00 → 161,00 /phòng". */
export const ADJUSTMENT_UNITS: Record<ServiceType, string> = {
  hotel: '/phòng',
  vehicle: '/chuyến',
  restaurant: '/suất',
  attraction: '/vé',
  visa: '/khách',
};

/** Tên chính + phụ: khách sạn = tên KS đậm + hạng phòng; loại khác = dịch vụ đậm + NCC. */
export function itemNames(item: Pick<QuotationItem, 'serviceType' | 'serviceName' | 'supplierName'>) {
  return item.serviceType === 'hotel'
    ? { primary: item.supplierName || item.serviceName, secondary: item.supplierName ? item.serviceName : '' }
    : { primary: item.serviceName, secondary: item.supplierName };
}

/** Cột của bảng lịch trình — dùng chung cho colgroup và các dòng gộp cột. */
export const ITINERARY_COLUMNS = 9;
