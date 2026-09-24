import type { Id, Paginated, ListQuery, Role } from '@/types/common';

export type AuditModule =
  | 'AUTH' // Xác thực & Phiên làm việc
  | 'PRICE_SHEET' // Bảng giá phòng đa chiều
  | 'APPROVAL' // Phê duyệt bảng giá
  | 'RULES' // Quy tắc & Ngoại lệ giá
  | 'QUOTATION' // Báo giá tour kinh doanh
  | 'SEGMENTS' // Phân khúc thị trường & Quốc tịch
  | 'PARTNERS' // Đối tác & Khách sạn
  | 'SYSTEM'; // Quản trị hệ thống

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

export interface FieldChange {
  field: string;
  label: string;
  oldValue: string | number | boolean | null;
  newValue: string | number | boolean | null;
}

export interface AuditActor {
  id: Id;
  name: string;
  role: Role;
}

export interface AuditLogEntry extends Record<string, unknown> {
  id: Id;
  timestamp: string; // ISO 8601 string
  actor: AuditActor;
  module: AuditModule;
  moduleLabel: string;
  action: AuditAction;
  actionLabel: string;
  target: string; // Tên đối tượng tác động
  summary: string; // Mô tả ngắn sự kiện
  details: {
    reason?: string; // Lý do thực hiện
    changes?: FieldChange[]; // Giá trị trước / sau khi thay đổi
  };
}

export interface AuditQuery extends ListQuery {
  search?: string;
  module?: AuditModule | 'all';
  dateRange?: 'all' | 'today' | '7days' | '30days';
}

export interface AuditLogService {
  listLogs(query?: AuditQuery): Promise<Paginated<AuditLogEntry>>;
  getLogById(id: Id): Promise<AuditLogEntry | null>;
}
