import {
  PERMISSION_MODULE_ORDER,
  type PermissionDef,
  type RolePermissionChange,
  type RoleWithPermissions,
} from '../services/role-permission.types';

/** Bản nháp: roleId → tập mã quyền. */
export type RolePermissionDraft = Record<number, string[]>;

export function toDraft(roles: RoleWithPermissions[]): RolePermissionDraft {
  return Object.fromEntries(roles.map((r) => [r.id, [...r.permissions]]));
}

const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));

/** Vai trò có bộ quyền khác bản đang lưu. */
export function draftChanges(
  roles: RoleWithPermissions[],
  draft: RolePermissionDraft,
): RolePermissionChange[] {
  return roles
    .filter((r) => draft[r.id] && !sameSet(r.permissions, draft[r.id]!))
    .map((r) => ({ roleId: r.id, permissions: draft[r.id]! }));
}

/** Số ô (vai trò × quyền) đã đổi. */
export function changedCellCount(roles: RoleWithPermissions[], draft: RolePermissionDraft): number {
  return roles.reduce((sum, r) => {
    const next = draft[r.id] ?? r.permissions;
    const added = next.filter((c) => !r.permissions.includes(c)).length;
    const removed = r.permissions.filter((c) => !next.includes(c)).length;
    return sum + added + removed;
  }, 0);
}

/** "Sale: + price_sheet.approve · − quotation.manage". */
export function describeRoleChange(role: RoleWithPermissions, next: string[]): string {
  const added = next.filter((c) => !role.permissions.includes(c)).map((c) => `+ ${c}`);
  const removed = role.permissions.filter((c) => !next.includes(c)).map((c) => `− ${c}`);
  return `${role.name}: ${[...added, ...removed].join(' · ')}`;
}

export function toggleCode(codes: string[], code: string, checked: boolean): string[] {
  if (checked) return codes.includes(code) ? codes : [...codes, code];
  return codes.filter((c) => c !== code);
}

/** Nhóm quyền theo module, theo thứ tự PERMISSION_MODULE_ORDER (nhóm lạ xếp cuối). */
export function groupByModule(permissions: PermissionDef[]): [string, PermissionDef[]][] {
  const groups = new Map<string, PermissionDef[]>();
  for (const p of permissions) groups.set(p.module, [...(groups.get(p.module) ?? []), p]);
  const rank = (m: string) => {
    const i = PERMISSION_MODULE_ORDER.indexOf(m);
    return i === -1 ? PERMISSION_MODULE_ORDER.length : i;
  };
  return [...groups.entries()]
    .sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b))
    .map(([m, list]) => [m, [...list].sort((a, b) => a.code.localeCompare(b.code))]);
}
