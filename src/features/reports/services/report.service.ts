import { USE_MOCK } from '@/services/config';
import { reportMockService as mock } from './report.mock';
import { reportApiService as real } from './report.api';
import type { DeptReportService } from './report.types';

export const reportService: DeptReportService = USE_MOCK ? mock : real;
