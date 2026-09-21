import { USE_MOCK } from '@/services/config';
import type { AuditLogService } from './audit.types';
import { auditMockService } from './audit.mock';
import { auditApiService } from './audit.api';

export const auditLogService: AuditLogService = USE_MOCK
  ? auditMockService
  : auditApiService;

export * from './audit.types';
