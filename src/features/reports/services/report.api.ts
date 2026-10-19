import { httpClient } from '@/lib/http-client';
import type { ReportService } from './report.service';

const params = (f: Parameters<ReportService['summary']>[0]) => ({
  period: f.period,
  anchorDate: f.anchorDate,
  serviceTypes: f.serviceTypes,
});

export const reportApi: ReportService = {
  summary: (f) => httpClient.get('/reports/summary', params(f)),
  coverage: (serviceTypes, seasonIds) => httpClient.get('/reports/coverage', { serviceTypes, seasonIds }),
  dashboard: (f) => httpClient.get('/reports/dashboard', params(f)),
};
