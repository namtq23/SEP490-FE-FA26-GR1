import type { Id, Paginated, ListQuery, Role } from '@/types/common';

export type UserStatus = 'active' | 'locked' | 'inactive';

export interface User extends Record<string, unknown> {
  id: Id;
  employeeCode: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  department: string;
  position: string;
  status: UserStatus;
  avatarColor?: string;
  lastLoginAt?: string;
  createdAt: string;
  updatedAt: string;
  lockedReason?: string;
  lockedAt?: string;
}

export interface UserStatsSummary {
  totalUsers: number;
  activeUsers: number;
  lockedUsers: number;
  roleCounts: Record<Role, number>;
}

export interface UserQuery extends ListQuery {
  search?: string;
  role?: Role | 'all';
  status?: UserStatus | 'all';
  department?: string | 'all';
}

export interface CreateUserInput {
  employeeCode: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  department: string;
  position: string;
  status?: UserStatus;
  initialPassword?: string;
  avatarColor?: string;
}

export interface UpdateUserInput extends Partial<CreateUserInput> {
  id: Id;
}

export interface LockUserPayload {
  id: Id;
  reason?: string;
}

export interface RolePermissionDetail {
  role: Role;
  roleName: string;
  description: string;
  badgeVariant: 'info' | 'primary' | 'warning' | 'default' | 'success';
  permissions: string[];
}

export interface UserService {
  getStats(): Promise<UserStatsSummary>;
  listUsers(query?: UserQuery): Promise<Paginated<User>>;
  getUserById(id: Id): Promise<User>;
  createUser(input: CreateUserInput): Promise<User>;
  updateUser(input: UpdateUserInput): Promise<User>;
  toggleLockUser(payload: LockUserPayload): Promise<{ id: Id; status: UserStatus; lockedReason?: string }>;
  deleteUser(id: Id): Promise<{ success: boolean; message?: string }>;
}
