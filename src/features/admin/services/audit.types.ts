import type { Id, Paginated, ListQuery, Role } from '@/types/common';

export type AuditModule =
  | 'AUTH'          // Xác thực & Phiên làm việc
  | 'PRICE_SHEET'   // Bảng giá phòng đa chiều
  | 'APPROVAL'      // Phê duyệt bảng giá
  | 'RULES'         // Quy tắc & Ngoại lệ giá
  | 'QUOTATION'     // Báo giá tour kinh doanh
  | 'SEGMENTS'      // Phân khúc thị trường & Quốc tịch
  | 'PARTNERS'      // Đối tác & Khách sạn
  | 'SYSTEM';       // Quản trị hệ thống

export type AuditAction =
  | 'LOGIN'
  | 'LOGOUT'
  | 'PASSWORD_RESET'
  | 'CREATE'
  | 'UPDATE'
  | 'DELETE'
  | 'SUBMIT_APPROVAL'
  | 'APPROVE'
  | 'REJECT'
  | 'EXPORT'
  | 'IMPORT'
  | 'CONFIG_CHANGE';

export type AuditSeverity = 'low' | 'medium' | 'high' | 'critical';

export type AuditStatus = 'SUCCESS' | 'FAILED' | 'WARNING';

export interface FieldChange {
  field: string;
  label: string;
  oldValue: string | number | boolean | null;
  newValue: string | number | boolean | null;
}

export interface AuditActor {
  id: Id;
  name: string;
  email: string;
  role: Role;
  avatarText: string;
  department?: string;
}

export interface AuditLogEntry extends Record<string, unknown> {
  id: Id;
  timestamp: string;               // ISO 8601 string
  actor: AuditActor;
  module: AuditModule;
  moduleLabel: string;
  action: AuditAction;
  actionLabel: string;
  target: string;                  // Tên đối tượng tác động
  targetId: string;                // Mã đối tượng (vd: PS-2026-004, RULE-EU-01)
  targetType: string;              // Loại đối tượng (price_sheet, rule, quote, user, hotel...)
  ipAddress: string;
  device: string;                  // Trình duyệt / Hệ điều hành
  status: AuditStatus;
  severity: AuditSeverity;
  summary: string;                 // Mô tả tóm tắt sự kiện
  details: {
    reason?: string;               // Ghi chú / Lý do thực hiện
    changes?: FieldChange[];       // Danh sách trường dữ liệu bị thay đổi (Before / After)
    metadata?: Record<string, unknown>; // Dữ liệu kỹ thuật đi kèm (execution time, payload ID...)
  };
}

export interface AuditStats {
  totalLogs: number;
  todayLogs: number;
  highOrCriticalLogs: number;
  failedLogs: number;
}

export interface AuditQuery extends ListQuery {
  search?: string;
  module?: AuditModule | 'all';
  action?: string | 'all';
  severity?: AuditSeverity | 'all';
  status?: AuditStatus | 'all';
  dateRange?: 'all' | 'today' | '7days' | '30days';
}

export interface AuditLogService {
  getStats(): Promise<AuditStats>;
  listLogs(query?: AuditQuery): Promise<Paginated<AuditLogEntry>>;
  getLogById(id: Id): Promise<AuditLogEntry | null>;
  exportLogs(query?: AuditQuery): Promise<{ downloadUrl: string; totalExported: number; fileName: string }>;
}
