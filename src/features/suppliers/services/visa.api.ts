import type { SelectOption } from '@/components/common/SearchableSelect';
import { httpClient } from '@/lib/http-client';
import type { Id } from '@/types/common';
import type { VisaService, VisaServiceTier } from './service-item.types';
import type { SupplierProfile } from './supplier-view.types';

/** `VisaService` / `VisaType` của BE (`/suppliers/:id/visa-services`, `/visa-services/:id`, `/visa-types`). */
export interface ApiVisaService {
  id: number;
  supplierId: number;
  visaTypeId: number;
  visaTypeCode: string;
  visaTypeName: string;
  name: string;
  country: string | null;
  countryId?: number | null;
  countryName?: string | null;
  serviceLevel: string | null;
  serviceLocation: string | null;
  processingDays: number | null;
  airportCode?: string | null;
  serviceTier?: VisaServiceTier | null;
  processNotes?: string | null;
}

interface ApiVisaType {
  id: number;
  code: string;
  name: string;
}

/**
 * Dịch vụ visa BE → mục dịch vụ FE. Loại visa theo danh mục visa_type (thay cho visaKind cố định của mock);
 * quốc gia là chữ tự do. Mã, tên EN/中文, ngưng dùng chưa có cột ở BE/DB (BE-VIS-17).
 */
export function toVisaItem(v: ApiVisaService, sortOrder = 0): VisaService {
  return {
    id: String(v.id),
    supplierId: String(v.supplierId),
    type: 'visa',
    code: `VISA-${v.id}`,
    name: v.name,
    active: (v as { isActive?: boolean }).isActive ?? true,
    sortOrder,
    visaKind: 'evisa',
    countries: [v.countryName ?? v.country].filter((c): c is string => !!c),
    countryId: v.countryId ? String(v.countryId) : undefined,
    countryName: v.countryName ?? undefined,
    processingDays: v.processingDays ?? 0,
    visaTypeId: String(v.visaTypeId),
    visaTypeName: v.visaTypeName,
    serviceLocation: v.serviceLocation ?? undefined,
    airportCode: v.airportCode ?? undefined,
    serviceTier: v.serviceTier ?? undefined,
    processNotes: v.processNotes ?? undefined,
  };
}

export const toVisaBody = (item: Omit<VisaService, 'id'>) => ({
  visaTypeId: Number(item.visaTypeId),
  name: item.name,
  countryId: item.countryId ? Number(item.countryId) : null,
  country: item.countryName || item.countries.join(', ') || null,
  serviceLocation: item.serviceLocation ?? null,
  processingDays: item.processingDays || null,
  airportCode: item.airportCode ?? null,
  serviceTier: item.serviceTier ?? null,
  processNotes: item.processNotes ?? null,
});

/** Danh mục loại visa cho dropdown gõ để tìm (danh mục nhỏ → lọc phía FE). Chỉ hiện tên; gõ mã vẫn tìm được. */
export async function fetchVisaTypeOptions(search: string): Promise<SelectOption[]> {
  const types = await httpClient.get<ApiVisaType[]>('/visa-types');
  const q = search.trim().toLowerCase();
  return types
    .filter((t) => !q || `${t.code} ${t.name}`.toLowerCase().includes(q))
    .map((t) => ({ value: String(t.id), label: t.name }));
}

/** Quốc gia đã cấu hình ở Quản trị › Khu vực, dropdown gõ để tìm. */
export async function fetchCountryOptions(search: string): Promise<SelectOption[]> {
  const res = await httpClient.get<{ data: { id: number; code: string; name: string }[] }>('/catalog/countries', {
    search: search.trim() || undefined,
    pageSize: 50,
  });
  return res.data.map((c) => ({ value: String(c.id), label: c.name, hint: c.code }));
}

/** Hồ sơ NCC visa: dịch vụ visa làm tab Dịch vụ. */
export async function withVisaServices(profile: SupplierProfile): Promise<SupplierProfile> {
  const rows = await httpClient.get<ApiVisaService[]>(`/suppliers/${profile.supplier.id}/visa-services`);
  return { ...profile, serviceCount: rows.length, items: rows.map((v, i) => toVisaItem(v, i + 1)) };
}

/** Chi tiết dịch vụ visa (sheet sửa luôn gọi theo id). */
export async function getVisaService(id: Id): Promise<VisaService> {
  return toVisaItem(await httpClient.get<ApiVisaService>(`/visa-services/${id}`));
}

export async function saveVisaService(input: Omit<VisaService, 'id'>, id?: Id): Promise<VisaService> {
  const row = id
    ? await httpClient.patch<ApiVisaService>(`/visa-services/${id}`, toVisaBody(input))
    : await httpClient.post<ApiVisaService>(
        `/suppliers/${input.supplierId}/visa-services`,
        toVisaBody(input),
      );
  return toVisaItem(row, input.sortOrder);
}
