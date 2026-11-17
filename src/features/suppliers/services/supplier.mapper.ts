import { toServiceCategory, toServiceType, type ServiceCategory } from '@/lib/service-category';
import type { SupplierProfile, SupplierSummary } from './supplier-view.types';
import type { Supplier, SupplierContact, SupplierInput, SupplierStatus } from './supplier.types';

/** `Supplier` của BE (`GET /suppliers`). */
export interface ApiSupplier {
  id: number;
  code: string;
  name: string;
  chineseName: string | null;
  serviceCategory: ServiceCategory;
  taxCode: string | null;
  address: string | null;
  status: 'ACTIVE' | 'INACTIVE';
  /** Khu vực (quốc gia) — null với NCC cũ chưa chọn. */
  countryId: number | null;
  countryCode?: string | null;
  countryName?: string | null;
  /** Vùng miền (NCC vận chuyển) — null với NCC chưa chọn. */
  vehicleRegionId?: number | null;
  vehicleRegionName?: string | null;
  /** Tỉnh/thành (0018) — null với NCC chưa chọn. */
  administrativeAreaId?: number | null;
  administrativeAreaName?: string | null;
}

export interface ApiSupplierContact {
  id: number;
  supplierId: number;
  name: string;
  position: string | null;
  phone: string | null;
  email: string | null;
  zaloWechat: string | null;
  isPrimary: boolean;
}

/** `SupplierDetail` của BE (`GET /suppliers/:id`). */
export interface ApiSupplierDetail extends ApiSupplier {
  contacts: ApiSupplierContact[];
}

const opt = (v: string | null | undefined) => v ?? undefined;

export function toContact(c: ApiSupplierContact): SupplierContact {
  // BE chưa tách Zalo/WeChat (BE-SUP-16 sau BE-CORE-19): tạm hiện cả cột vào Zalo.
  return {
    id: String(c.id),
    name: c.name,
    title: opt(c.position),
    phone: opt(c.phone),
    email: opt(c.email),
    zalo: opt(c.zaloWechat),
    isPrimary: c.isPrimary,
  };
}

/**
 * Bản ghi BE → `Supplier` của FE. Trường BE chưa có (khu vực, tên EN, ghi chú, người tạo, mốc thời gian)
 * để trống cho tới khi có gói schema đợt 2 (BE-CORE-19).
 */
export function toSupplier(s: ApiSupplier, contacts: ApiSupplierContact[] = []): Supplier {
  return {
    id: String(s.id),
    code: s.code,
    name: s.name,
    nameZh: opt(s.chineseName),
    type: toServiceType(s.serviceCategory),
    regionId: s.countryId ? String(s.countryId) : '',
    vehicleRegionId: s.vehicleRegionId ? String(s.vehicleRegionId) : undefined,
    areaId: s.administrativeAreaId ? String(s.administrativeAreaId) : undefined,
    areaName: opt(s.administrativeAreaName),
    address: s.address ?? '',
    taxCode: opt(s.taxCode),
    status: s.status === 'ACTIVE' ? 'active' : 'inactive',
    contacts: contacts.map(toContact),
    createdBy: '',
    createdAt: '',
    updatedAt: '',
  };
}

/** Dòng danh sách: phần thống kê (HĐ, bảng giá, khảo sát) chờ BE-SUP-01 `withStats`. */
export function toSummary(s: ApiSupplier): SupplierSummary {
  return {
    supplier: toSupplier(s),
    regionName: s.countryName ?? '',
    scale: '',
    currentContract: null,
    contractCounts: {},
    sheetCounts: {},
    serviceCount: 0,
    latestSurvey: null,
    lastActivityAt: '',
  };
}

/** Hồ sơ NCC: dịch vụ/HĐ/giá chờ BE-SUP-12 (overview) và các bước khách sạn, hợp đồng. */
export function toProfile(s: ApiSupplierDetail): SupplierProfile {
  return {
    ...toSummary(s),
    supplier: toSupplier(s, s.contacts),
    items: [],
    contracts: [],
    createdByName: '',
    itemSeasons: {},
    netPrices: null,
    activeExceptions: [],
  };
}

export function toContactBody(c: Omit<SupplierContact, 'id'>) {
  return {
    name: c.name,
    position: c.title || null,
    phone: c.phone || null,
    email: c.email || null,
    zaloWechat: [c.zalo, c.wechat].filter(Boolean).join(' / ') || null,
    isPrimary: c.isPrimary,
  };
}

/** Body tạo/sửa NCC. Khu vực = quốc gia (countryId). Tên EN, ghi chú chưa có cột ở BE nên chưa gửi. */
export function toSupplierBody(input: SupplierInput) {
  return {
    code: input.code,
    name: input.name,
    chineseName: input.nameZh || null,
    taxCode: input.taxCode || null,
    address: input.address || null,
    countryId: input.regionId ? Number(input.regionId) : undefined,
    // Chỉ NCC vận chuyển có vùng miền; bỏ chọn thì gửi null để xoá.
    vehicleRegionId:
      input.type === 'vehicle' ? (input.vehicleRegionId ? Number(input.vehicleRegionId) : null) : undefined,
    // Tỉnh/thành tuỳ chọn; bỏ chọn thì gửi null để xoá.
    administrativeAreaId: input.areaId ? Number(input.areaId) : null,
  };
}

export const toApiStatus = (status: SupplierStatus) => (status === 'active' ? 'ACTIVE' : 'INACTIVE');
export { toServiceCategory };
