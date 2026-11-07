import { z } from 'zod';
import type { MenuItems } from '../services/service-item.types';
import { parseViNumber, toViInput } from './vi-number';

/**
 * Danh sách món của suất ăn trên form. BE lưu JSON trong MỘT cột `menu_package.menu_items`
 * ({ minPax, maxPax, items: [{ name, note }] }) và có zod + CHECK cùng luật
 * (`src/modules/dining/menu-items.ts` ở BE) — đây là lớp chặn sớm để người nhập thấy lỗi ngay ô sai.
 *
 * Giá/pax KHÔNG nằm trong JSON này: giá nhà hàng tính theo PAX, chia theo phân khúc, nên nhập ở ô
 * bảng giá (suất ăn × phân khúc) rồi mới duyệt. Form giữ số dạng chuỗi như các trường khác.
 */

export const MAX_MENU_ITEMS = 100;

export const menuItemRowSchema = z.object({
  name: z.string().trim().max(255, 'Tên món tối đa 255 ký tự'),
  note: z.string().trim().max(500, 'Ghi chú tối đa 500 ký tự'),
});
export type MenuItemRowValues = z.infer<typeof menuItemRowSchema>;

export const menuItemsSchema = z.object({
  minPax: z.string(),
  maxPax: z.string(),
  items: z.array(menuItemRowSchema).max(MAX_MENU_ITEMS, `Tối đa ${MAX_MENU_ITEMS} món`),
});
export type MenuItemsFormValues = z.infer<typeof menuItemsSchema>;

export const emptyMenuItemRow = (): MenuItemRowValues => ({ name: '', note: '' });
export const emptyMenuItems = (): MenuItemsFormValues => ({ minPax: '', maxPax: '', items: [] });

/** Món trống hoàn toàn (người dùng thêm dòng rồi bỏ) không tính là món — bỏ khi gửi và khi kiểm. */
const isBlankRow = (r: MenuItemRowValues) => !r.name.trim() && !r.note.trim();
const filledRows = (items: MenuItemRowValues[]) => items.filter((r) => !isBlankRow(r));

/** Đã nhập gì vào phần suất ăn chưa — chưa nhập thì để trống (BE nhận null), không báo lỗi. */
export const hasMenuInput = (v: MenuItemsFormValues) =>
  filledRows(v.items).length > 0 || !!v.minPax.trim() || !!v.maxPax.trim();

const pax = (raw: string) => {
  const text = raw.trim();
  if (!text) return { ok: true as const, value: null };
  const n = parseViNumber(text);
  if (n === null || !Number.isInteger(n) || n < 1 || n > 100_000) return { ok: false as const, value: null };
  return { ok: true as const, value: n };
};

export interface MenuIssue {
  /** Đường dẫn tương đối trong `menuItems`, vd `items.0.name`. */
  path: (string | number)[];
  message: string;
}

/**
 * Cùng luật với BE: phải có ít nhất một món, mỗi món phải có tên, maxPax ≥ minPax.
 * Trả danh sách lỗi kèm đường dẫn để `superRefine` của form gắn vào đúng ô.
 */
export function validateMenuItems(v: MenuItemsFormValues): MenuIssue[] {
  const issues: MenuIssue[] = [];
  if (!hasMenuInput(v)) return issues;

  if (filledRows(v.items).length === 0) issues.push({ path: ['items'], message: 'Thêm ít nhất một món' });
  v.items.forEach((row, i) => {
    if (!isBlankRow(row) && !row.name.trim())
      issues.push({ path: ['items', i, 'name'], message: 'Nhập tên món' });
  });

  const min = pax(v.minPax);
  const max = pax(v.maxPax);
  const paxRange = `Số khách là số nguyên từ 1 đến ${toViInput(100_000)}`;
  if (!min.ok) issues.push({ path: ['minPax'], message: paxRange });
  if (!max.ok) issues.push({ path: ['maxPax'], message: paxRange });
  if (min.ok && max.ok && min.value !== null && max.value !== null && max.value < min.value)
    issues.push({ path: ['maxPax'], message: 'Số khách tối đa phải từ số khách tối thiểu trở lên' });

  return issues;
}

/** Form → JSON gửi BE. Chưa nhập gì thì null (BE xoá cột). Món trống và ghi chú rỗng bị bỏ. */
export function toMenuItemsInput(v: MenuItemsFormValues): MenuItems | null {
  if (!hasMenuInput(v)) return null;
  return {
    minPax: pax(v.minPax).value,
    maxPax: pax(v.maxPax).value,
    items: filledRows(v.items).map((r) => ({
      name: r.name.trim(),
      ...(r.note.trim() ? { note: r.note.trim() } : {}),
    })),
  };
}

/** JSON của BE → form. Dòng sai hình BE đã trả null nên chỉ cần lo trường hợp trống. */
export function toMenuItemsValues(menu: MenuItems | null | undefined): MenuItemsFormValues {
  if (!menu) return emptyMenuItems();
  return {
    minPax: menu.minPax == null ? '' : toViInput(menu.minPax),
    maxPax: menu.maxPax == null ? '' : toViInput(menu.maxPax),
    items: menu.items.map((i) => ({ name: i.name, note: i.note ?? '' })),
  };
}
