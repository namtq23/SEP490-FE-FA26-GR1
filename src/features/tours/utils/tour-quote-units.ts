import type { ServiceCategory } from '../services/tours.types';

const defaultUnits: Record<ServiceCategory, string> = {
  DINING: 'Suất',
  ATTRACTION: 'Vé',
  ACCOMMODATION: 'Phòng',
  TRANSPORT: 'Chuyến',
  VISA: 'Khách',
};

const labels: Record<string, string> = {
  PAX: 'Khách',
  PERSON: 'Khách',
  MEAL: 'Suất',
  TICKET: 'Vé',
  TABLE: 'Bàn',
  ROOM: 'Phòng',
  VEHICLE: 'Xe',
  TRIP: 'Chuyến',
  GROUP: 'Đoàn',
};

export function defaultTourQuoteUnit(category: ServiceCategory | null, savedUnit: string | null) {
  if (category === 'DINING' || category === 'ATTRACTION' || category === 'ACCOMMODATION')
    return defaultUnits[category];
  const unit = savedUnit?.trim() ?? '';
  return unit ? (labels[unit.toUpperCase()] ?? unit) : category ? defaultUnits[category] : '';
}
