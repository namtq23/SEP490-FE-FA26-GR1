import { USE_MOCK } from '@/services/config';
import { ruleMockService } from './rule.mock';
import { ruleApiService } from './rule.api';
import type { RuleService } from './rule.types';

export const ruleService: RuleService = USE_MOCK ? ruleMockService : ruleApiService;

export * from './rule.types';
