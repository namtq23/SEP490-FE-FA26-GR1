import { USE_MOCK } from '@/services/config';
import { approvalMockService } from './approval.mock';
import { approvalApiService } from './approval.api';
import type { ApprovalService } from './approval.types';

export const approvalService: ApprovalService = USE_MOCK
  ? approvalMockService
  : approvalApiService;

export * from './approval.types';
