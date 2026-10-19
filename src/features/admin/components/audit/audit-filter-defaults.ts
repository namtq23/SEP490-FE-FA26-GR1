/** Bộ lọc mặc định của Nhật ký (ghi lên URL). */
export const AUDIT_FILTER_DEFAULTS = { actor: 'all', area: 'all', from: '', to: '', result: 'all' };
export type AuditFilterValues = typeof AUDIT_FILTER_DEFAULTS;
