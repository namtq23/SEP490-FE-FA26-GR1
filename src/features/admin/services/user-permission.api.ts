import { httpClient } from '@/lib/http-client';
import type {
  UserPermissionOverride,
  UserPermissionService,
  UserPermissions,
  UserRoleRef,
  UserWithOverrides,
} from './user-permission.types';

interface BeUserPermissions extends Omit<UserPermissions, 'userId'> {
  userId: number;
}

interface BeUserWithOverrides {
  id: number;
  employeeCode: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  email: string;
  status: 'ACTIVE' | 'LOCKED' | 'INACTIVE';
  roles: UserRoleRef[];
  overrides: UserPermissionOverride[];
}

const mapPermissions = (be: BeUserPermissions): UserPermissions => ({ ...be, userId: String(be.userId) });

const mapUser = (be: BeUserWithOverrides): UserWithOverrides => ({
  id: String(be.id),
  employeeCode: be.employeeCode,
  // Tên tiếng Việt: Họ + Tên đệm + Tên (giống admin.api).
  name: [be.lastName, be.middleName, be.firstName].filter(Boolean).join(' '),
  email: be.email,
  status: be.status.toLowerCase() as UserWithOverrides['status'],
  roles: be.roles,
  overrides: be.overrides,
});

export const userPermissionApi: UserPermissionService = {
  listUsersWithOverrides: async () =>
    (await httpClient.get<BeUserWithOverrides[]>('/users/permission-overrides')).map(mapUser),
  getUserPermissions: async (userId) =>
    mapPermissions(await httpClient.get<BeUserPermissions>(`/users/${userId}/permissions`)),
  setUserPermissions: async (userId, overrides) =>
    mapPermissions(await httpClient.put<BeUserPermissions>(`/users/${userId}/permissions`, { overrides })),
};
