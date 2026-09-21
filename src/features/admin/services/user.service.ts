import { USE_MOCK } from '@/services/config';
import type { UserService } from './user.types';
import { userMockService } from './user.mock';
import { userApiService } from './user.api';

export const userService: UserService = USE_MOCK ? userMockService : userApiService;

export * from './user.types';
