import type { PermissionEffect, PermissionOverride } from '../services/user-permission.types';

/** Bản nháp quyền riêng của một user: mã quyền → GRANT/REVOKE (không có = theo vai trò). */
export type UserPermissionDraft = Record<string, PermissionEffect>;

/** Quyền hiệu lực = quyền vai trò + GRANT − REVOKE (cùng công thức với BE). */
export function effectivePermissions(
  rolePermissions: readonly string[],
  overrides: readonly PermissionOverride[],
): string[] {
  const set = new Set(rolePermissions);
  for (const o of overrides) if (o.effect === 'GRANT') set.add(o.code);
  for (const o of overrides) if (o.effect === 'REVOKE') set.delete(o.code);
  return [...set].sort();
}

/** Bỏ quyền riêng thừa (GRANT quyền vai trò đã có, REVOKE quyền vai trò không có), trùng mã giữ cái sau. */
export function normalizeOverrides(
  rolePermissions: readonly string[],
  overrides: readonly PermissionOverride[],
): PermissionOverride[] {
  const byCode = new Map(overrides.map((o) => [o.code, o.effect]));
  return [...byCode]
    .filter(([code, effect]) => (effect === 'GRANT') !== rolePermissions.includes(code))
    .map(([code, effect]) => ({ code, effect }))
    .sort((a, b) => a.code.localeCompare(b.code));
}

export function toDraft(overrides: readonly PermissionOverride[]): UserPermissionDraft {
  return Object.fromEntries(overrides.map((o) => [o.code, o.effect]));
}

export function draftToOverrides(draft: UserPermissionDraft): PermissionOverride[] {
  return Object.entries(draft)
    .map(([code, effect]) => ({ code, effect }))
    .sort((a, b) => a.code.localeCompare(b.code));
}

/**
 * Bật/tắt "có quyền" của một dòng: khác với vai trò → GRANT/REVOKE; trùng vai trò → bỏ quyền riêng.
 */
export function toggleDraft(
  draft: UserPermissionDraft,
  rolePermissions: readonly string[],
  code: string,
  checked: boolean,
): UserPermissionDraft {
  const { [code]: _removed, ...rest } = draft;
  if (checked === rolePermissions.includes(code)) return rest;
  return { ...rest, [code]: checked ? 'GRANT' : 'REVOKE' };
}

export interface OverrideChange {
  code: string;
  before: PermissionEffect | null;
  after: PermissionEffect | null;
}

/** Các dòng quyền riêng khác bản đang lưu. */
export function overrideChanges(
  saved: readonly PermissionOverride[],
  draft: UserPermissionDraft,
): OverrideChange[] {
  const before = toDraft(saved);
  const codes = [...new Set([...Object.keys(before), ...Object.keys(draft)])].sort();
  return codes
    .map((code) => ({ code, before: before[code] ?? null, after: draft[code] ?? null }))
    .filter((c) => c.before !== c.after);
}

const effectText = (e: PermissionEffect | null) =>
  e === 'GRANT' ? 'cho thêm' : e === 'REVOKE' ? 'bớt' : 'theo vai trò';

/** "Xem báo giá: theo vai trò → cho thêm". */
export function describeOverrideChange(change: OverrideChange, name = change.code): string {
  return `${name}: ${effectText(change.before)} → ${effectText(change.after)}`;
}
