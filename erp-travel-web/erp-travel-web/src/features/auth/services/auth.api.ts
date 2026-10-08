import { httpClient } from '@/lib/http-client';
import type { AuthService } from './auth.service';

export const authApi: AuthService = {
  getSession: () => httpClient.get('/auth/session'),
  loginAs: (userId) => httpClient.post('/auth/demo-login', { userId }),
  logout: () => httpClient.post('/auth/logout'),
  listDemoAccounts: () => httpClient.get('/auth/demo-accounts'),
  resetDemoData: () => httpClient.post('/demo/reset'),
};
