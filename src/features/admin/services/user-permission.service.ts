import { USE_MOCK } from '@/lib/config';
import { userPermissionApi } from './user-permission.api';
import { userPermissionMock } from './user-permission.mock';
import type { UserPermissionService } from './user-permission.types';

/** Quyền riêng theo người dùng (Quản trị › Vai trò & quyền › Theo người dùng). */
export const userPermissionService: UserPermissionService = USE_MOCK ? userPermissionMock : userPermissionApi;
