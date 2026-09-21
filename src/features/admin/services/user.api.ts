import type {
  User,
  UserStatsSummary,
  UserQuery,
  CreateUserInput,
  UpdateUserInput,
  LockUserPayload,
  UserService,
  UserStatus,
} from './user.types';
import type { Paginated, Id } from '@/types/common';
import { httpClient } from '@/services/httpClient';

export const userApiService: UserService = {
  async getStats(): Promise<UserStatsSummary> {
    return httpClient<UserStatsSummary>('/api/v1/admin/users/stats');
  },

  async listUsers(query: UserQuery = {}): Promise<Paginated<User>> {
    const params = new URLSearchParams();
    if (query.search) params.append('search', query.search);
    if (query.role && query.role !== 'all') params.append('role', query.role);
    if (query.status && query.status !== 'all') params.append('status', query.status);
    if (query.department && query.department !== 'all') params.append('department', query.department);
    if (query.page) params.append('page', String(query.page));
    if (query.pageSize) params.append('pageSize', String(query.pageSize));

    const qs = params.toString();
    return httpClient<Paginated<User>>(`/api/v1/admin/users${qs ? `?${qs}` : ''}`);
  },

  async getUserById(id: Id): Promise<User> {
    return httpClient<User>(`/api/v1/admin/users/${id}`);
  },

  async createUser(input: CreateUserInput): Promise<User> {
    return httpClient<User>('/api/v1/admin/users', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  async updateUser(input: UpdateUserInput): Promise<User> {
    return httpClient<User>(`/api/v1/admin/users/${input.id}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    });
  },

  async toggleLockUser(payload: LockUserPayload): Promise<{ id: Id; status: UserStatus; lockedReason?: string }> {
    return httpClient<{ id: Id; status: UserStatus; lockedReason?: string }>(
      `/api/v1/admin/users/${payload.id}/toggle-lock`,
      {
        method: 'PATCH',
        body: JSON.stringify({ reason: payload.reason }),
      }
    );
  },

  async deleteUser(id: Id): Promise<{ success: boolean; message?: string }> {
    return httpClient<{ success: boolean; message?: string }>(`/api/v1/admin/users/${id}`, {
      method: 'DELETE',
    });
  },
};
