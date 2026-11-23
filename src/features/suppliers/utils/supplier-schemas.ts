import { z } from 'zod';
import type { ServiceType } from '@/types/common';
import type { Supplier, SupplierContact, SupplierInput } from '../services/supplier.types';

/**
 * Form NCC & liên hệ (EXPERIENCE › SupplierForm, ContactList). Trường là chuỗi người dùng gõ;
 * `toSupplierInput` / `toContactInput` chuyển sang dữ liệu service. Lỗi tiếng Việt dưới trường.
 */

export const SERVICE_TYPES = ['hotel', 'vehicle', 'restaurant', 'attraction', 'visa'] as const;

const CHANNEL_MESSAGE = 'Cần ít nhất 1 kênh: điện thoại, email, Zalo hoặc WeChat';

export const contactFields = z.object({
  name: z.string().trim().min(1, 'Nhập tên người liên hệ').max(80, 'Tên tối đa 80 ký tự'),
  title: z.string().trim().max(80, 'Chức vụ tối đa 80 ký tự'),
  phone: z
    .string()
    .trim()
    .regex(/^(\+?\d[\d .]{7,16}\d)?$/, 'Số điện thoại gồm 9–15 chữ số, có thể bắt đầu bằng +'),
  email: z.union([z.literal(''), z.email('Email không hợp lệ')]),
  zalo: z.string().trim().max(40),
  wechat: z.string().trim().max(40),
  isPrimary: z.boolean(),
});

export const contactSchema = contactFields.refine((c) => !!(c.phone || c.email || c.zalo || c.wechat), {
  path: ['phone'],
  message: CHANNEL_MESSAGE,
});

export type ContactFormValues = z.infer<typeof contactFields>;

export const EMPTY_CONTACT: ContactFormValues = {
  name: '',
  title: '',
  phone: '',
  email: '',
  zalo: '',
  wechat: '',
  isPrimary: false,
};

/** Có nhập gì ở khối liên hệ (form NCC: liên hệ đầu tiên là tuỳ chọn). */
export const contactTouched = (c: ContactFormValues) =>
  !!(c.name || c.title || c.phone || c.email || c.zalo || c.wechat);

const optional = (max: number) => z.string().trim().max(max, `Tối đa ${max} ký tự`);

/** Mã NCC: 2–50 ký tự (cột supplier.code VARCHAR(50)), chữ in hoa / số / gạch ngang. */
export const SUPPLIER_CODE_PATTERN = /^[A-Z0-9][A-Z0-9-]{1,49}$/;

/** Schema form NCC; `allowedTypes` = loại thuộc bộ phận người dùng (null = mọi loại). */
export function supplierSchema(allowedTypes: readonly ServiceType[] | null) {
  return z
    .object({
      name: z.string().trim().min(1, 'Nhập tên nhà cung cấp').max(255, 'Tên tối đa 255 ký tự'),
      nameZh: optional(255),
      code: z
        .string()
        .trim()
        .min(1, 'Nhập mã NCC')
        .regex(
          SUPPLIER_CODE_PATTERN,
          'Mã gồm 2–50 ký tự: chữ in hoa, số, gạch ngang; bắt đầu bằng chữ hoặc số',
        ),
      type: z.enum(SERVICE_TYPES, 'Chọn loại dịch vụ'),
      regionId: z.string().min(1, 'Chọn khu vực'),
      /** Vùng miền — bắt buộc với NCC vận chuyển (quy tắc giá xe khớp theo vùng). */
      vehicleRegionId: z.string(),
      /** Tỉnh/thành — tuỳ chọn, giúp seller lọc NCC theo khu vực khi ghép tour. */
      areaId: z.string(),
      starTierId: z.string(),
      taxCode: z
        .string()
        .trim()
        .regex(/^(\d{10}(-\d{3})?)?$/, 'Mã số thuế gồm 10 số (chi nhánh: 10 số-3 số)'),
      address: z.string().trim().min(1, 'Nhập địa chỉ').max(255, 'Địa chỉ tối đa 255 ký tự'),
      note: optional(500),
      // Liên hệ đầu tiên tuỳ chọn: chỉ kiểm khi người dùng đã nhập (superRefine bên dưới).
      contact: contactFields.extend({ name: optional(80) }),
    })
    .superRefine((v, ctx) => {
      if (allowedTypes && !allowedTypes.includes(v.type))
        ctx.addIssue({ code: 'custom', path: ['type'], message: 'Chỉ chọn được loại thuộc bộ phận của bạn' });
      if (v.type === 'hotel' && !v.starTierId)
        ctx.addIssue({ code: 'custom', path: ['starTierId'], message: 'Chọn hạng sao' });
      if (v.type === 'vehicle' && !v.vehicleRegionId)
        ctx.addIssue({ code: 'custom', path: ['vehicleRegionId'], message: 'Chọn vùng miền' });
      if (contactTouched(v.contact)) {
        if (!v.contact.name)
          ctx.addIssue({ code: 'custom', path: ['contact', 'name'], message: 'Nhập tên người liên hệ' });
        if (!(v.contact.phone || v.contact.email || v.contact.zalo || v.contact.wechat))
          ctx.addIssue({ code: 'custom', path: ['contact', 'phone'], message: CHANNEL_MESSAGE });
      }
    });
}

export type SupplierFormValues = z.infer<ReturnType<typeof supplierSchema>>;

/** Tiền tố mã NCC theo loại dịch vụ — chuẩn mã: tiền tố + số thứ tự 3 chữ số, vd KS-001, NH-012. */
export const SUPPLIER_CODE_PREFIX: Record<ServiceType, string> = {
  hotel: 'KS',
  vehicle: 'XE',
  restaurant: 'NH',
  attraction: 'CD',
  visa: 'VS',
};

/** Mã kế tiếp cho loại dịch vụ: lớn nhất trong các mã đã có cùng tiền tố + 1 ("KS-029" → "KS-030"). */
export function nextSupplierCode(type: ServiceType, existing: Iterable<string>): string {
  const prefix = SUPPLIER_CODE_PREFIX[type];
  const pattern = new RegExp(`^${prefix}-(\\d+)$`);
  let max = 0;
  for (const code of existing) {
    const m = pattern.exec(code);
    if (m) max = Math.max(max, Number(m[1]));
  }
  return `${prefix}-${String(max + 1).padStart(3, '0')}`;
}

const blankToUndef = (v: string) => v.trim() || undefined;

export function toContactInput(c: ContactFormValues): Omit<SupplierContact, 'id'> {
  return {
    name: c.name.trim(),
    title: blankToUndef(c.title),
    phone: blankToUndef(c.phone),
    email: blankToUndef(c.email),
    zalo: blankToUndef(c.zalo),
    wechat: blankToUndef(c.wechat),
    isPrimary: c.isPrimary,
  };
}

export function toContactValues(c?: Partial<SupplierContact>): ContactFormValues {
  return {
    name: c?.name ?? '',
    title: c?.title ?? '',
    phone: c?.phone ?? '',
    email: c?.email ?? '',
    zalo: c?.zalo ?? '',
    wechat: c?.wechat ?? '',
    isPrimary: c?.isPrimary ?? false,
  };
}

/** Giá trị form → SupplierInput. Sửa NCC giữ nguyên danh sách liên hệ (sửa ở tab Liên hệ). */
export function toSupplierInput(v: SupplierFormValues, existing?: Supplier): SupplierInput {
  const contacts = existing
    ? existing.contacts.map(({ id: _id, ...c }) => c)
    : contactTouched(v.contact)
      ? [{ ...toContactInput(v.contact), isPrimary: true }]
      : [];
  return {
    code: v.code.trim(),
    name: v.name.trim(),
    nameEn: existing?.nameEn,
    nameZh: blankToUndef(v.nameZh),
    type: v.type,
    regionId: v.regionId,
    vehicleRegionId: v.type === 'vehicle' ? blankToUndef(v.vehicleRegionId) : undefined,
    areaId: blankToUndef(v.areaId),
    address: v.address.trim(),
    taxCode: blankToUndef(v.taxCode),
    note: blankToUndef(v.note),
    status: existing?.status ?? 'active',
    hotel: v.type === 'hotel' ? { ...existing?.hotel, starTierId: v.starTierId } : undefined,
    contacts,
  };
}

export function toSupplierValues(
  s: Supplier | undefined,
  defaults: Partial<SupplierFormValues>,
): SupplierFormValues {
  return {
    name: s?.name ?? '',
    nameZh: s?.nameZh ?? '',
    code: s?.code ?? '',
    type: s?.type ?? defaults.type ?? 'hotel',
    regionId: s?.regionId ?? defaults.regionId ?? '',
    vehicleRegionId: s?.vehicleRegionId ?? '',
    areaId: s?.areaId ?? '',
    starTierId: s?.hotel?.starTierId ?? '',
    taxCode: s?.taxCode ?? '',
    address: s?.address ?? '',
    note: s?.note ?? '',
    contact: EMPTY_CONTACT,
  };
}
