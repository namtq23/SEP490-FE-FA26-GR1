import type { AuditChange } from '../services/audit.types';

/** Trường cần so khi ghi nhật ký: nhãn tiếng Việt + cách hiển thị giá trị. */
export interface DiffField<T> {
  label: string;
  get: (row: T) => string | undefined;
}

/**
 * So hai bản ghi theo danh sách trường → các thay đổi "Nhãn: cũ → mới".
 * Dùng cho mọi thao tác sửa trong Cấu hình, Quy tắc giá, Quản trị.
 */
export function diffFields<T>(before: T, after: T, fields: DiffField<T>[]): AuditChange[] {
  return fields
    .map((f) => ({ field: f.label, before: f.get(before), after: f.get(after) }))
    .filter((c) => (c.before ?? '') !== (c.after ?? ''));
}

/** Giá trị ban đầu của bản ghi mới (chỉ "mới"). */
export function initialFields<T>(row: T, fields: DiffField<T>[]): AuditChange[] {
  return fields
    .map((f) => ({ field: f.label, after: f.get(row) }))
    .filter((c) => c.after !== undefined && c.after !== '');
}
