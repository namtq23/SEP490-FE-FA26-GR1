import type { AreaItem } from '../../services/visa-exemptions.api';

/** Cùng quy tắc với BE: chữ (có dấu), số, dấu cách, gạch ngang, dấu nháy, chấm, ngoặc. */
const NAME_PATTERN = /^[\p{L}\p{M}0-9 .'’()-]+$/u;

/** Bỏ khoảng trắng thừa ở đầu, cuối và giữa tên. */
export const normalizeAreaName = (name: string) => name.trim().replace(/\s+/g, ' ');

/** Khoá so sánh tên: bỏ dấu, không phân biệt hoa thường ("Phú quốc" = "PHU QUOC"). */
export const areaNameKey = (name: string) =>
  name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

export interface AreaNameCheck {
  /** Lỗi chặn lưu (sai định dạng hoặc trùng tên cùng quốc gia). */
  error: string | null;
  /** Khu vực trùng tên trong cùng quốc gia, để gợi ý chọn lại thay vì tạo mới. */
  duplicate?: AreaItem;
  /** Cảnh báo không chặn: cùng tên đã có ở quốc gia khác (dễ chọn nhầm quốc gia). */
  warning: string | null;
}

/** Kiểm tra tên khu vực trước khi gửi BE; `exceptId` bỏ qua chính khu vực đang sửa. */
export function checkAreaName(
  name: string,
  countryId: string,
  areas: AreaItem[],
  exceptId?: string,
): AreaNameCheck {
  const value = normalizeAreaName(name);
  if (!value) return { error: null, warning: null };
  if (value.length < 2) return { error: 'Tên khu vực tối thiểu 2 ký tự', warning: null };
  if (!NAME_PATTERN.test(value))
    return {
      error:
        'Mỗi lần nhập một khu vực; chỉ dùng chữ, số, dấu cách, gạch ngang (không dùng dấu phẩy hay gạch chéo)',
      warning: null,
    };
  if (!/\p{L}/u.test(value)) return { error: 'Tên khu vực phải có chữ cái', warning: null };
  const key = areaNameKey(value);
  const same = areas.filter((a) => a.id !== exceptId && areaNameKey(a.name) === key);
  const duplicate = same.find((a) => a.countryId === countryId);
  if (duplicate)
    return {
      error: `Đã có khu vực "${duplicate.name}" trong ${duplicate.countryName}`,
      duplicate,
      warning: null,
    };
  const other = same.find((a) => a.countryId !== countryId);
  return {
    error: null,
    warning: other ? `Đã có khu vực cùng tên ở ${other.countryName}. Kiểm tra lại quốc gia đã chọn.` : null,
  };
}
