import { z } from 'zod';
import type { MealType, VehicleSeats, VisaKind } from '../services/service-item.types';
import { SUPPLIERS_API } from './api-mode';
import { menuItemsSchema, validateMenuItems } from './menu-items-schema';
import { SERVICE_TYPES } from './supplier-schemas';
import { hasMaxDecimals, parseViNumber, toViInput } from './vi-number';

/**
 * Form dịch vụ theo loại (EXPERIENCE › ServiceForm, service-pricing.md). Một hình dạng giá trị chung
 * (chuỗi người dùng gõ) — `superRefine` chỉ kiểm các trường của loại đang sửa.
 */

export const VEHICLE_SEATS = [4, 7, 16, 29, 45] as const satisfies readonly VehicleSeats[];
export const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'set'] as const satisfies readonly MealType[];
export const VISA_KINDS = ['group', 'evisa', 'approval_letter'] as const satisfies readonly VisaKind[];
export const DIETARY_OPTIONS = ['Chay', 'Halal', 'Không gluten', 'Không hải sản'] as const;

export const serviceItemSchema = z
  .object({
    type: z.enum(SERVICE_TYPES),
    // API thật: BE/DB chưa có cột mã dịch vụ (gói schema đợt 2) → mã hiển thị do hệ thống tạo, không nhập.
    code: SUPPLIERS_API
      ? z.string().trim()
      : z
          .string()
          .trim()
          .regex(/^[A-Z0-9][A-Z0-9-]{0,15}$/, 'Mã gồm chữ in hoa, số, gạch ngang (vd DLX, DN-HA-29)'),
    name: z.string().trim().min(1, 'Nhập tên').max(120, 'Tên tối đa 120 ký tự'),
    nameEn: z.string().trim().max(120, 'Tối đa 120 ký tự'),
    nameZh: z.string().trim().max(120, 'Tối đa 120 ký tự'),
    isRoh: z.boolean(),
    capacity: z.string(),
    areaM2: z.string(),
    description: z.string().trim().max(200, 'Mô tả tối đa 200 ký tự'),
    standardKm: z.string(),
    standardHours: z.string(),
    seats: z.string(),
    origin: z.string().trim().max(255, 'Tối đa 255 ký tự'),
    destination: z.string().trim().max(255, 'Tối đa 255 ký tự'),
    mealType: z.string(),
    standardUsd: z.string(),
    cuisine: z.string().trim(),
    dietary: z.array(z.string()),
    minimumGuests: z.string(),
    menuContent: z.string().trim().max(2000, 'Tối đa 2000 ký tự'),
    menuItems: menuItemsSchema,
    venue: z.string().trim().max(255, 'Tối đa 255 ký tự'),
    ticketType: z.string().trim(),
    publishedPrice: z.string(),
    visitorCategory: z.string().trim().max(50, 'Tối đa 50 ký tự'),
    eligibilityConditions: z.string().trim().max(2000, 'Tối đa 2000 ký tự'),
    visaKind: z.string(),
    countries: z.string(),
    countryId: z.string(),
    countryName: z.string(),
    processingDays: z.string(),
    visaTypeId: z.string(),
    visaTypeName: z.string(),
    serviceLocation: z.string().trim().max(200, 'Tối đa 200 ký tự'),
    airportCode: z.string().trim().max(10, 'Tối đa 10 ký tự'),
    serviceTier: z.string(),
    processNotes: z.string().trim().max(5000, 'Tối đa 5000 ký tự'),
  })
  .superRefine((v, ctx) => {
    const fail = (path: string, message: string) => ctx.addIssue({ code: 'custom', path: [path], message });
    const num = (
      path: keyof typeof v,
      label: string,
      min: number,
      max: number,
      decimals: number,
      required = true,
    ) => {
      const raw = String(v[path]).trim();
      if (!raw) return required ? fail(path, `Nhập ${label}`) : undefined;
      const n = parseViNumber(raw);
      if (n === null || n < min || n > max)
        return fail(
          path,
          `${label[0].toUpperCase()}${label.slice(1)} từ ${toViInput(min)} đến ${toViInput(max)}`,
        );
      if (!hasMaxDecimals(n, decimals))
        fail(
          path,
          decimals === 0
            ? `${label[0].toUpperCase()}${label.slice(1)} là số nguyên`
            : `Tối đa ${decimals} số lẻ`,
        );
    };
    switch (v.type) {
      case 'hotel':
        num('capacity', 'sức chứa', 1, 12, 0);
        num('areaM2', 'diện tích', 5, 2000, 1, false);
        break;
      case 'vehicle':
        num('standardKm', 'km chuẩn', 1, 2000, 0);
        num('standardHours', 'giờ chuẩn', 0.5, 48, 1);
        if (SUPPLIERS_API) {
          // API thật: tuyến cần điểm đi/đến; số chỗ nằm ở loại xe của từng giá.
          if (!v.origin) fail('origin', 'Nhập điểm đi');
          if (!v.destination) fail('destination', 'Nhập điểm đến');
        } else if (!VEHICLE_SEATS.map(String).includes(v.seats)) fail('seats', 'Chọn loại ghế');
        break;
      case 'restaurant':
        if (!(MEAL_TYPES as readonly string[]).includes(v.mealType)) fail('mealType', 'Chọn bữa');
        if (SUPPLIERS_API) {
          // API thật: giá suất nhập ở bảng giá; ẩm thực thuộc nhà hàng; gói menu có số khách tối thiểu.
          num('minimumGuests', 'số khách tối thiểu', 1, 1000, 0, false);
          // Danh sách món lưu JSON một cột; luật trùng với zod + CHECK của BE (menu-items-schema.ts).
          for (const issue of validateMenuItems(v.menuItems))
            ctx.addIssue({ code: 'custom', path: ['menuItems', ...issue.path], message: issue.message });
        } else {
          num('standardUsd', 'tiêu chuẩn suất (US$)', 1, 500, 2);
          if (!v.cuisine) fail('cuisine', 'Nhập ẩm thực, vd "Việt", "Hoa"');
        }
        break;
      case 'attraction':
        if (!v.venue) fail('venue', 'Nhập điểm tham quan');
        // API thật: giá công bố nhập ở bảng giá (giá không HĐ); loại vé = tên mục.
        if (!SUPPLIERS_API) {
          if (!v.ticketType) fail('ticketType', 'Nhập loại vé');
          num('publishedPrice', 'giá công bố', 1_000, 50_000_000, 0);
        }
        break;
      case 'visa': {
        if (SUPPLIERS_API) {
          // API thật: loại visa theo danh mục visa_type; quốc gia là chữ tự do (visa_service.country ≤100).
          if (!v.visaTypeId) fail('visaTypeId', 'Chọn loại visa');
          if (v.countries.trim().length > 100) fail('countries', 'Tối đa 100 ký tự');
          num('processingDays', 'số ngày xử lý', 0, 365, 0, false);
          if (!['STANDARD', 'FAST_TRACK', 'VIP'].includes(v.serviceTier))
            fail('serviceTier', 'Chọn gói dịch vụ');
          break;
        }
        if (!(VISA_KINDS as readonly string[]).includes(v.visaKind)) fail('visaKind', 'Chọn loại visa');
        const codes = parseCountries(v.countries);
        if (!codes.length) fail('countries', 'Nhập ít nhất một mã quốc gia, vd TW, CN');
        else if (codes.some((c) => !/^[A-Z]{2}$/.test(c)))
          fail('countries', 'Mã quốc gia gồm 2 chữ cái (ISO), cách nhau bằng dấu phẩy');
        num('processingDays', 'số ngày xử lý', 1, 60, 0);
        break;
      }
    }
  });

export type ServiceItemFormValues = z.infer<typeof serviceItemSchema>;

export function parseCountries(text: string): string[] {
  return [
    ...new Set(
      text
        .split(/[,\s;]+/)
        .map((c) => c.trim().toUpperCase())
        .filter(Boolean),
    ),
  ];
}
