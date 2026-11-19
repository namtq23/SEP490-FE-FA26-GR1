import type { Role } from '@/types/common';
import {
  AREA_LEVELS,
  DEFAULT_PERMISSION_MATRIX,
  type PermissionArea,
  type PermissionLevel,
  type PermissionMatrix,
} from './permission-matrix';

/**
 * Đổi mã quyền BE (`/auth/me` → `permissions`, quản trị chỉnh ở màn Vai trò & quyền) thành mức F/E/A/R
 * cho vai trò của người đang đăng nhập, để `can()` — menu, route, nút — theo đúng quyền BE đang áp.
 *
 * Khu vực BE chưa có mã quyền (khảo sát, quy tắc dùng chung, báo cáo) giữ mức mặc định của FE.
 * Mức mặc định còn dùng để chọn sắc thái: có quyền sửa mà mặc định là E (theo bộ phận / của mình) thì giữ E.
 */

interface AreaCodes {
  view: string[];
  edit: string[];
}

const AREA_CODES: Partial<Record<PermissionArea, AreaCodes>> = {
  suppliers: { view: ['supplier.view'], edit: ['supplier.manage'] },
  price_entry: { view: ['price_sheet.view'], edit: ['price_sheet.manage', 'price.manage'] },
  rates: { view: ['price.view'], edit: [] },
  quotes: { view: ['quotation.view'], edit: ['quotation.manage'] },
  rules: { view: ['rule.view'], edit: ['rule.manage'] },
  catalog: { view: ['catalog.view'], edit: ['catalog.manage'] },
};

const EDIT: PermissionLevel[] = ['F', 'E'];
/** Vai trò bị giới hạn theo bộ phận (E thay vì F khi được cấp thêm quyền sửa). */
const SCOPED: Role[] = ['staff', 'manager'];

function allowed(area: PermissionArea, level: PermissionLevel): PermissionLevel {
  const options = AREA_LEVELS[area];
  if (options.includes(level)) return level;
  // Mức không có ở khu vực này (vd Kho giá chỉ R) → hạ xuống R nếu được.
  return level !== 'none' && options.includes('R') ? 'R' : 'none';
}

function areaLevel(area: PermissionArea, role: Role, has: (c: string) => boolean): PermissionLevel {
  const fallback = DEFAULT_PERMISSION_MATRIX[role][area];
  const codes = AREA_CODES[area];
  if (!codes) return fallback;
  if (codes.edit.some(has)) {
    if (EDIT.includes(fallback)) return allowed(area, fallback);
    return allowed(area, SCOPED.includes(role) ? 'E' : 'F');
  }
  if (codes.view.some(has)) return allowed(area, 'R');
  return 'none';
}

/** Mức quyền của vai trò `role` suy từ tập mã quyền BE. */
export function levelsFromCodes(
  role: Role,
  codes: readonly string[],
): Record<PermissionArea, PermissionLevel> {
  const set = new Set(codes);
  const has = (c: string) => set.has(c);
  const d = DEFAULT_PERMISSION_MATRIX[role];

  const levels = { ...d };
  for (const area of Object.keys(AREA_CODES) as PermissionArea[]) levels[area] = areaLevel(area, role, has);

  // Duyệt bảng giá: có quyền duyệt → A; chỉ xem bảng giá thì giữ R cho vai trò vốn thấy màn Duyệt.
  levels.price_approval = has('price_sheet.approve')
    ? 'A'
    : has('price_sheet.view') && d.price_approval !== 'none'
      ? 'R'
      : 'none';

  // Quản trị: user.admin → F; không có thì chỉ giữ R (Nhật ký) nếu mặc định là R.
  levels.admin = has('user.admin') ? 'F' : d.admin === 'R' ? 'R' : 'none';

  // Quản trị không lập báo giá/tour, kể cả khi tài khoản kiêm thêm vai trò Sale (seed QT-ADMIN).
  // Tour dùng chung xem và gỡ qua `tours.moderate` (khu vực admin).
  if (role === 'admin') levels.quotes = 'none';

  // Việc của tôi: hiện khi có việc nghiệp vụ nào đó.
  const business: PermissionArea[] = ['suppliers', 'price_entry', 'price_approval', 'quotes', 'rules'];
  levels.my_work = d.my_work !== 'none' || business.some((a) => levels[a] !== 'none') ? 'R' : 'none';

  return levels;
}

/** Ma trận mặc định, thay hàng của `role` bằng mức suy từ mã quyền BE. */
export function matrixFromCodes(role: Role, codes: readonly string[]): PermissionMatrix {
  return { ...DEFAULT_PERMISSION_MATRIX, [role]: levelsFromCodes(role, codes) };
}
