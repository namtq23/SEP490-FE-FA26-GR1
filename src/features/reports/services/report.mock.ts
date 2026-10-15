import { respond } from '@/mocks/mock-utils';
import { mockStore } from '@/mocks/store';
import { buildDashboard } from '../utils/report-dashboard';
import { coverageGrid } from '../utils/report-metrics';
import type { ReportService } from './report.service';

export const reportMock: ReportService = {
  summary: (filter) =>
    respond(() =>
      mockStore.read((db) => {
        const { current, previous, periodLabel } = buildDashboard(db, filter);
        return { current, previous, periodLabel };
      }),
    ),
  coverage: (serviceTypes, seasonIds) =>
    respond(() =>
      mockStore.read((db) =>
        coverageGrid({
          suppliers: db.suppliers,
          sheets: db.priceSheets,
          regions: db.regions,
          seasons: seasonIds ? db.seasons.filter((s) => seasonIds.includes(s.id)) : db.seasons,
          serviceTypes,
        }),
      ),
    ),
  dashboard: (filter) => respond(() => mockStore.read((db) => buildDashboard(db, filter))),
};
