import type { Id, ServiceType } from '@/types/common';
import type {
  MealType,
  ServiceItem,
  ServiceItemInput,
  VehicleSeats,
  VisaKind,
  VisaServiceTier,
} from '../services/service-item.types';
import { SUPPLIERS_API } from './api-mode';
import { emptyMenuItems, toMenuItemsInput, toMenuItemsValues } from './menu-items-schema';
import { parseCountries, type ServiceItemFormValues } from './service-item-schema';
import { parseViNumber, toViInput } from './vi-number';

/** Chuyển giữa giá trị form dịch vụ (chuỗi) và ServiceItem / ServiceItemInput theo loại. */

const n = (text: string) => parseViNumber(text) ?? 0;
const opt = (text: string) => text.trim() || undefined;

export function emptyServiceItemValues(type: ServiceType): ServiceItemFormValues {
  return {
    type,
    code: '',
    name: '',
    nameEn: '',
    nameZh: '',
    isRoh: false,
    capacity: '2',
    areaM2: '',
    description: '',
    standardKm: '',
    standardHours: '',
    seats: '29',
    origin: '',
    destination: '',
    mealType: 'lunch',
    standardUsd: '',
    cuisine: '',
    dietary: [],
    minimumGuests: '',
    menuContent: '',
    menuItems: emptyMenuItems(),
    venue: '',
    ticketType: '',
    publishedPrice: '',
    visitorCategory: '',
    eligibilityConditions: '',
    visaKind: 'group',
    countries: '',
    countryId: '',
    countryName: '',
    processingDays: '',
    visaTypeId: '',
    visaTypeName: '',
    serviceLocation: '',
    airportCode: '',
    serviceTier: '',
    processNotes: '',
  };
}

export function toServiceItemValues(item: ServiceItem): ServiceItemFormValues {
  const v: ServiceItemFormValues = {
    ...emptyServiceItemValues(item.type),
    code: item.code,
    name: item.name,
    nameEn: item.nameEn ?? '',
    nameZh: item.nameZh ?? '',
  };
  switch (item.type) {
    case 'hotel':
      return {
        ...v,
        isRoh: item.isRoh,
        capacity: String(item.capacity),
        areaM2: toViInput(item.areaM2),
        description: item.description ?? '',
      };
    case 'vehicle':
      return {
        ...v,
        standardKm: toViInput(item.standardKm),
        standardHours: toViInput(item.standardHours),
        seats: String(item.seats),
        origin: item.origin ?? '',
        destination: item.destination ?? '',
      };
    case 'restaurant':
      return {
        ...v,
        mealType: item.mealType,
        standardUsd: toViInput(item.standardUsd),
        cuisine: item.cuisine,
        dietary: item.dietarySupport,
        minimumGuests: item.minimumGuests ? String(item.minimumGuests) : '',
        menuContent: item.menuContent ?? '',
        menuItems: toMenuItemsValues(item.menuItems),
      };
    case 'attraction':
      return {
        ...v,
        venue: item.venue,
        ticketType: item.ticketType,
        publishedPrice: item.publishedPriceVnd == null ? '' : String(item.publishedPriceVnd),
        visitorCategory: item.visitorCategory ?? '',
        eligibilityConditions: item.eligibilityConditions ?? '',
      };
    case 'visa':
      return {
        ...v,
        visaKind: item.visaKind,
        countries: item.countries.join(', '),
        countryId: item.countryId ?? '',
        countryName: item.countryName ?? '',
        processingDays: String(item.processingDays),
        visaTypeId: item.visaTypeId ?? '',
        visaTypeName: item.visaTypeName ?? '',
        serviceLocation: item.serviceLocation ?? '',
        airportCode: item.airportCode ?? '',
        serviceTier: item.serviceTier ?? '',
        processNotes: item.processNotes ?? '',
      };
  }
}

/** Giá trị đã kiểm → ServiceItemInput đúng nhánh union của loại. */
export function toServiceItemInput(
  v: ServiceItemFormValues,
  meta: { supplierId: Id; sortOrder: number; active: boolean },
): ServiceItemInput {
  const base = {
    ...meta,
    code: v.code.trim(),
    name: v.name.trim(),
    nameEn: opt(v.nameEn),
    nameZh: opt(v.nameZh),
  };
  switch (v.type) {
    case 'hotel':
      return {
        ...base,
        type: 'hotel',
        isRoh: v.isRoh,
        capacity: n(v.capacity),
        areaM2: v.areaM2.trim() ? n(v.areaM2) : undefined,
        description: opt(v.description),
      };
    case 'vehicle':
      return {
        ...base,
        type: 'vehicle',
        standardKm: n(v.standardKm),
        standardHours: n(v.standardHours),
        seats: Number(v.seats) as VehicleSeats,
        origin: opt(v.origin),
        destination: opt(v.destination),
      };
    case 'restaurant':
      return {
        ...base,
        type: 'restaurant',
        mealType: v.mealType as MealType,
        standardUsd: n(v.standardUsd),
        cuisine: v.cuisine.trim(),
        dietarySupport: v.dietary,
        minimumGuests: v.minimumGuests.trim() ? n(v.minimumGuests) : undefined,
        menuContent: opt(v.menuContent),
        menuItems: toMenuItemsInput(v.menuItems),
      };
    case 'attraction':
      return {
        ...base,
        type: 'attraction',
        venue: v.venue.trim(),
        ticketType: v.ticketType.trim(),
        publishedPriceVnd: n(v.publishedPrice),
        visitorCategory: opt(v.visitorCategory),
        eligibilityConditions: opt(v.eligibilityConditions),
      };
    case 'visa':
      return {
        ...base,
        type: 'visa',
        visaKind: v.visaKind as VisaKind,
        // API thật: quốc gia là chữ tự do (1 giá trị); mock: danh sách mã ISO.
        countries: SUPPLIERS_API
          ? [v.countryName.trim() || v.countries.trim()].filter(Boolean)
          : parseCountries(v.countries),
        countryId: opt(v.countryId),
        countryName: opt(v.countryName),
        processingDays: n(v.processingDays),
        visaTypeId: opt(v.visaTypeId),
        visaTypeName: opt(v.visaTypeName),
        serviceLocation: opt(v.serviceLocation),
        airportCode: opt(v.airportCode)?.toUpperCase(),
        serviceTier: opt(v.serviceTier) as VisaServiceTier | undefined,
        processNotes: opt(v.processNotes),
      };
  }
}
