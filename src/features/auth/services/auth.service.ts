import { USE_MOCK } from '@/services/config';
import { authMockService } from './auth.mock';
import { authApiService } from './auth.api';
import type { AuthService } from './auth.types';

export const authService: AuthService = USE_MOCK ? authMockService : authApiService;
