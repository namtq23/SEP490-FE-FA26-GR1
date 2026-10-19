import { HttpError, httpClient } from '@/lib/http-client';
import { clearSession, getAccessToken, setAccessToken } from '@/lib/session';
import { toSession, type LoginResponse, type MeResponse } from './auth.mapper';
import type { AuthService } from './auth.service';

const notSupported = () => Promise.reject(new HttpError(400, 'Chỉ có ở chế độ demo'));

export const authApi: AuthService = {
  getSession: async () => {
    if (!getAccessToken()) return null;
    try {
      return toSession(await httpClient.get<MeResponse>('/auth/me'));
    } catch (error) {
      if (error instanceof HttpError && error.status === 401) return null;
      throw error;
    }
  },
  login: async (credentials) => {
    const { accessToken } = await httpClient.post<LoginResponse>('/auth/login', credentials);
    setAccessToken(accessToken);
    return toSession(await httpClient.get<MeResponse>('/auth/me'));
  },
  // BE dùng JWT không trạng thái, chưa có /auth/logout: bỏ token phía FE là đủ.
  logout: async () => clearSession(),
  loginAs: notSupported,
  listDemoAccounts: () => Promise.resolve([]),
  resetDemoData: notSupported,
};
