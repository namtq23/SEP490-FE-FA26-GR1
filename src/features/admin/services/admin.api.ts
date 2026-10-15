import { httpClient } from '@/lib/http-client';
import type { AdminService } from './admin.service';

export const adminApi: AdminService = {
  listUsers: () => httpClient.get('/admin/users'),
  createUser: (input) => httpClient.post('/admin/users', input),
  updateUser: (id, input) => httpClient.patch(`/admin/users/${id}`, input),
  setUserStatus: (id, status) => httpClient.patch(`/admin/users/${id}/status`, { status }),
  getPermissionMatrix: () => httpClient.get('/admin/permissions'),
  savePermissionChanges: (changes) => httpClient.put('/admin/permissions', { changes }),
  listAuditLogs: (filter) =>
    httpClient.get('/admin/audit-logs', {
      actorId: filter?.actorId,
      area: filter?.area,
      from: filter?.from,
      to: filter?.to,
      result: filter?.result,
    }),
};
