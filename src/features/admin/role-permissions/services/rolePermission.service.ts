import { USE_MOCK } from '@/services/config';
import { rolePermissionApiService } from './rolePermission.api';
import { rolePermissionMockService } from './rolePermission.mock';
import type { RolePermissionService } from './rolePermission.types';

export const rolePermissionService: RolePermissionService = USE_MOCK ? rolePermissionMockService : rolePermissionApiService;
