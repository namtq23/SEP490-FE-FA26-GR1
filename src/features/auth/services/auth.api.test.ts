import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearSession, getAuthToken, onSessionExpired, setAuthToken } from '@/lib/session';
import { httpClient } from '@/lib/http-client';
import { authApi, mapBackendUserToFrontend, type BackendMeResponse } from './auth.api';

describe('auth.api service', () => {
  beforeEach(() => {
    clearSession();
    vi.restoreAllMocks();
  });

  const mockMeResponse: BackendMeResponse = {
    id: 1,
    employeeCode: 'QT-ADMIN',
    firstName: 'Admin',
    middleName: null,
    lastName: 'Dev',
    email: 'admin@bbk.local',
    status: 'ACTIVE',
    lastLoginAt: '2026-10-17T03:00:00.000Z',
    createdAt: '2026-10-17T00:00:00.000Z',
    roles: [{ id: 1, code: 'QUAN_TRI', name: 'Quản trị' }],
    departments: [{ id: 1, code: 'BAN_GIAM_DOC', name: 'Ban giám đốc' }],
    permissions: ['user.admin', 'catalog.manage'],
  };

  it('mapBackendUserToFrontend ánh xạ chính xác thông tin từ Backend', () => {
    const user = mapBackendUserToFrontend(mockMeResponse);
    expect(user).toMatchObject({
      id: '1',
      name: 'Dev Admin',
      shortName: 'Admin',
      email: 'admin@bbk.local',
      role: 'admin',
      department: null,
      status: 'active',
      employeeCode: 'QT-ADMIN',
    });
  });

  it('mapBackendUserToFrontend ánh xạ vai trò và bộ phận chuyên môn', () => {
    const staffResponse: BackendMeResponse = {
      ...mockMeResponse,
      id: 2,
      employeeCode: 'NV-GIA-01',
      firstName: 'Lan',
      middleName: 'Ngọc',
      lastName: 'Phạm',
      roles: [{ id: 2, code: 'NHAN_VIEN_GIA', name: 'Nhân viên giá' }],
      departments: [{ id: 2, code: 'LUU_TRU', name: 'Lưu trú' }],
    };
    const user = mapBackendUserToFrontend(staffResponse);
    expect(user.role).toBe('staff');
    expect(user.department).toBe('accommodation');
    expect(user.name).toBe('Phạm Ngọc Lan');
  });

  it('getSession trả về null nếu chưa có token', async () => {
    const session = await authApi.getSession();
    expect(session).toBeNull();
  });

  it('getSession trả về AuthSession khi có token hợp lệ', async () => {
    setAuthToken('test-jwt-token');
    vi.spyOn(httpClient, 'get').mockResolvedValueOnce(mockMeResponse);

    const session = await authApi.getSession();
    expect(session).not.toBeNull();
    expect(session?.user.email).toBe('admin@bbk.local');
    expect(session?.permissionMatrix).toBeDefined();
    expect(httpClient.get).toHaveBeenCalledWith('/auth/me');
  });

  it('login gọi /auth/login, lưu token và nạp session', async () => {
    vi.spyOn(httpClient, 'post').mockResolvedValueOnce({
      accessToken: 'sample-access-token',
      tokenType: 'Bearer',
      expiresIn: '8h',
    });
    vi.spyOn(httpClient, 'get').mockResolvedValueOnce(mockMeResponse);

    const session = await authApi.login({ login: 'QT-ADMIN', password: 'Dev@123456' });
    expect(httpClient.post).toHaveBeenCalledWith('/auth/login', {
      login: 'QT-ADMIN',
      password: 'Dev@123456',
    });
    expect(getAuthToken()).toBe('sample-access-token');
    expect(session.user.employeeCode).toBe('QT-ADMIN');
  });

  it('logout xoá sạch token khỏi session', async () => {
    setAuthToken('some-token');
    await authApi.logout();
    expect(getAuthToken()).toBeNull();
  });

  it('bắn thông báo hết hạn phiên khi getSession lỗi hoặc tài khoản không active', async () => {
    setAuthToken('expired-token');
    const expiredSpy = vi.fn();
    const unsubscribe = onSessionExpired(expiredSpy);

    vi.spyOn(httpClient, 'get').mockRejectedValueOnce(new Error('401 Unauthorized'));
    const session = await authApi.getSession();

    expect(session).toBeNull();
    expect(expiredSpy).toHaveBeenCalledTimes(1);
    expect(getAuthToken()).toBeNull();

    unsubscribe();
  });
});
