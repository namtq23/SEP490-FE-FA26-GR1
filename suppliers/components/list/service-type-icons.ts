import { BedDouble, Bus, Stamp, Ticket, Utensils, type LucideIcon } from 'lucide-react';
import type { ServiceType } from '@/types/common';

/** Icon loại dịch vụ (DESIGN › itinerary-row: bed/bus/utensils/ticket/stamp). */
export const SERVICE_TYPE_ICONS: Record<ServiceType, LucideIcon> = {
  hotel: BedDouble,
  vehicle: Bus,
  restaurant: Utensils,
  attraction: Ticket,
  visa: Stamp,
};
