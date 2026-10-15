import { ROLE_LABELS, ROLE_ORDER } from '@/lib/labels';
import {
  isLockedCell,
  PERMISSION_AREAS,
  PERMISSION_LEVEL_SYMBOL,
  type PermissionMatrix,
} from '@/lib/permission-matrix';
import type { PermissionChange } from '../services/admin.service';

/** Các ô đã đổi so với ma trận đã lưu (bỏ ô khoá). */
export function matrixChanges(saved: PermissionMatrix, draft: PermissionMatrix): PermissionChange[] {
  const out: PermissionChange[] = [];
  for (const role of ROLE_ORDER) {
    for (const { area } of PERMISSION_AREAS) {
      if (isLockedCell(role, area)) continue;
      if (draft[role][area] !== saved[role][area]) out.push({ role, area, level: draft[role][area] });
    }
  }
  return out;
}

/** "Quản lý · Danh mục nền (mùa, phân khúc, hạng sao): E → R". */
export function describeChange(saved: PermissionMatrix, c: PermissionChange): string {
  const area = PERMISSION_AREAS.find((a) => a.area === c.area)?.label ?? c.area;
  return `${ROLE_LABELS[c.role]} · ${area}: ${PERMISSION_LEVEL_SYMBOL[saved[c.role][c.area]]} → ${PERMISSION_LEVEL_SYMBOL[c.level]}`;
}
