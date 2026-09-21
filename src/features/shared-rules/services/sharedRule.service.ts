import { USE_MOCK } from '@/services/config';
import { sharedRuleMockService as mock } from './sharedRule.mock';
import { sharedRuleApiService as real } from './sharedRule.api';
import type { SharedRuleService } from './sharedRule.types';

export const sharedRuleService: SharedRuleService = USE_MOCK ? mock : real;
