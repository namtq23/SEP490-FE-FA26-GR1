import { USE_MOCK } from '@/lib/config';
import type { PermissionArea, PermissionLevel, PermissionMatrix } from '@/lib/permission-matrix';
import type { Id, Role } from '@/types/common';
import type { AuditArea, AuditLog, AuditResult } from './audit.types';
import type { RolePermissionData, RoleWithPermissions } from './role-permission.types';
import type { Paginated, User, UserInput, UserListFilter, UserStatus } from './user.types';
import { adminApi } from './admin.api';
import { adminMock } from './admin.mock';

export interface PermissionChange {
  role: Role;
  area: PermissionArea;
  level: PermissionLevel;
}

export interface AuditLogPage {
  data: AuditLog[];
  total: number;
}

export interface AuditFilter {
  actorId?: Id;
  area?: AuditArea;
  from?: string;
  to?: string;
  result?: AuditResult;
}

/** Quản trị (CAP-18): người dùng, ma trận phân quyền, nhật ký. */
export interface AdminService {
  listUsers(filter?: UserListFilter): Promise<Paginated<User>>;
  createUser(input: UserInput): Promise<User>;
  /** Không đổi vai trò / khoá / ngưng được quản trị viên cuối cùng (ghi Nhật ký "Bị chặn"). */
  updateUser(id: Id, input: Partial<UserInput>): Promise<User>;
  /** Hoạt động ⇄ Bị khoá; Ngưng hoạt động. Không khoá/ngưng được quản trị viên cuối cùng. */
  setUserStatus(id: Id, status: UserStatus): Promise<User>;
  /** Xoá vĩnh viễn người dùng (giai đoạn dev). */
  deleteUser(id: Id): Promise<void>;
  getPermissionMatrix(): Promise<PermissionMatrix>;
  /** Lưu các ô đã đổi; ghi Nhật ký "Quân · đổi quyền Quản lý · Danh mục nền: E → R". */
  savePermissionChanges(changes: PermissionChange[]): Promise<PermissionMatrix>;
  listAuditLogs(filter?: AuditFilter): Promise<AuditLog[]>;
  /** Một trang nhật ký (mới nhất trước) — màn Nhật ký dùng để không phải tải hết. */
  listAuditLogPage(filter: AuditFilter, page: number, pageSize: number): Promise<AuditLogPage>;
  /** UC-10: vai trò kèm mã quyền + danh sách quyền (mô hình BE). */
  listRolePermissions(): Promise<RolePermissionData>;
  /** UC-11: thay toàn bộ bộ quyền của một vai trò. Không bỏ được `user.admin` khỏi Quản trị. */
  setRolePermissions(roleId: number, permissions: string[]): Promise<RoleWithPermissions>;
}

export const adminService: AdminService = USE_MOCK ? adminMock : adminApi;
