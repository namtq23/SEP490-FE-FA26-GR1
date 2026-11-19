import { today } from '@/lib/clock';
import { addDays } from '@/lib/dates';
import { DEPARTMENT_LABELS, DEPARTMENT_SERVICE_TYPES, SERVICE_TYPE_ORDER } from '@/lib/labels';
import { getSessionUserId } from '@/lib/session';
import { MockError, respond } from '@/mocks/mock-utils';
import { mockStore } from '@/mocks/store';
import type { MockDb } from '@/mocks/db.types';
import type { ServiceType } from '@/types/common';
import type { User } from '@/features/admin/services/user.types';
import type { ReportPeriod } from '@/features/reports/services/report.types';
import { coverageGrid, periodRange } from '@/features/reports/utils/report-metrics';
import { seasonOn } from '@/features/settings/utils/season-utils';
import {
  coverageView,
  headSharedRuleItems,
  monthlySeries,
  nextSeason,
  pendingByDepartment,
} from '../utils/head-work';
import {
  approvalQueueItems,
  expiringContracts,
  markupAlerts,
  MARKUP_WINDOW_DAYS,
  sharedRuleRows,
  surveyReviewItems,
} from '../utils/manager-work';
import { adminWork } from '../utils/admin-work';
import { departuresLink, sellerWork } from '../utils/seller-work';
import { findMissingSheets, staffWork } from '../utils/staff-work';
import { countTasks, tasksSubtitle } from '../utils/task-helpers';
import { managerKpis, staffKpis } from '../utils/dept-kpis';
import { headKpis, sellerKpis } from '../utils/work-kpis';
import {
  contractFacts,
  pendingSheetFacts,
  quoteFacts,
  sheetFacts,
  surveyDraftFacts,
  surveyReviewFacts,
} from './dashboard-facts.mock';
import type { DashboardService } from './dashboard.service';
import type { CoverageView, HeadWork, ManagerWork, MyWork, SellerWork, StaffWork } from './dashboard.types';

type Db = Readonly<MockDb>;

const deptTypes = (user: User): ServiceType[] =>
  user.department ? DEPARTMENT_SERVICE_TYPES[user.department] : [];

function coverage(
  db: Db,
  seasonId: string | undefined,
  types: ServiceType[] | undefined,
  scope: string,
): CoverageView | null {
  const season = db.seasons.find((s) => s.id === seasonId);
  if (!season) return null;
  const cells = coverageGrid({
    suppliers: db.suppliers,
    sheets: db.priceSheets,
    regions: db.regions,
    seasons: [season],
    serviceTypes: types,
  });
  return coverageView(cells, season, db.regions, scope);
}

function seller(db: Db, user: User): SellerWork {
  const day = today();
  const mine = db.quotations.filter((q) => q.ownerId === user.id && !q.supersededById);
  const { todo, departures } = sellerWork(quoteFacts(db, mine), day);
  return {
    role: 'seller',
    subtitle: tasksSubtitle(todo.length),
    kpis: sellerKpis(mine, day),
    todo,
    departures,
    departuresLink: departuresLink(day),
  };
}

function staff(db: Db, user: User): StaffWork {
  const day = today();
  const types = deptTypes(user);
  const sheets = sheetFacts(db, types);
  const keys = new Set(db.priceSheets.map((s) => `${s.contractId}:${s.seasonId}`));
  const missing = findMissingSheets(contractFacts(db, types), db.seasons, keys, day);
  const work = staffWork({ sheets, missing, surveys: surveyDraftFacts(db, user), userId: user.id, day });
  const cov = coverage(
    db,
    seasonOn(db.seasons, day)?.id,
    types,
    user.department ? DEPARTMENT_LABELS[user.department] : 'mọi bộ phận',
  );
  const raw = db.priceSheets.filter((s) => types.includes(s.serviceType));
  return {
    role: 'staff',
    subtitle: tasksSubtitle(countTasks(work.todo, work.missing)),
    kpis: staffKpis(raw, user.id, cov, day),
    ...work,
    coverage: cov,
  };
}

function manager(db: Db, user: User): ManagerWork {
  const day = today();
  const nowMs = Date.now();
  const types = deptTypes(user);
  const departmentLabel = user.department ? DEPARTMENT_LABELS[user.department] : 'mọi bộ phận';
  const contracts = contractFacts(db, types);
  const expiring = expiringContracts(contracts);
  const typeFilter = types.length === 1 ? `&type=${types[0]}` : '';
  const cov = coverage(db, seasonOn(db.seasons, day)?.id, types, departmentLabel);
  const markupRange = { from: addDays(day, -(MARKUP_WINDOW_DAYS - 1)), to: day };
  return {
    role: 'manager',
    subtitle: `Bộ phận ${departmentLabel}`,
    departmentLabel,
    kpis: managerKpis({
      sheets: db.priceSheets.filter((s) => types.includes(s.serviceType)),
      expiringCount: expiring.length,
      coverage: cov,
      departmentLabel,
      expiringLink: `/suppliers?contract=expiring${typeFilter}`,
      day,
      nowMs,
    }),
    queue: approvalQueueItems(pendingSheetFacts(db, types), day, nowMs),
    reviews: types.includes('hotel') ? surveyReviewItems(surveyReviewFacts(db), day) : [],
    expiring,
    sharedRules: sharedRuleRows(db.sharedRules.filter((r) => r.proposedBy === user.id)),
    markupAlerts: markupAlerts(db.quotations, db.segments, markupRange),
  };
}

function head(db: Db, period: ReportPeriod): HeadWork {
  const day = today();
  const next = nextSeason(db.seasons, day);
  const cov = coverage(db, next?.id, undefined, 'mọi bộ phận');
  const pending = db.priceSheets.filter((s) => s.status === 'pending');
  const floor = db.sharedRules.find(
    (r) => r.kind === 'margin_floor' && r.status === 'approved' && r.validFrom <= day && r.validTo >= day,
  );
  return {
    role: 'department_head',
    subtitle: 'toàn công ty',
    periodLabel: periodRange(period, day).label,
    kpis: headKpis(db.quotations, cov, period, day),
    sharedRules: headSharedRuleItems(
      db.sharedRules
        .filter((r) => r.status === 'pending')
        .map((r) => ({
          id: r.id,
          name: r.name,
          proposedAt: r.proposedAt,
          proposerName: db.users.find((u) => u.id === r.proposedBy)?.name ?? '',
        })),
      day,
    ),
    pendingByDept: pendingByDepartment(pending.filter((s) => SERVICE_TYPE_ORDER.includes(s.serviceType))),
    monthly: monthlySeries(db.quotations, day),
    marginFloorPct: floor ? floor.value.amount : null,
    coverage: cov,
  };
}

function build(db: Db, user: User, period: ReportPeriod): MyWork {
  switch (user.role) {
    case 'seller':
      return seller(db, user);
    case 'staff':
      return staff(db, user);
    case 'manager':
      return manager(db, user);
    case 'department_head':
      return head(db, period);
    case 'admin':
      // Tour mẫu luôn đi API thật, kho mock không có → chỉ việc tài khoản.
      return adminWork({ users: db.users, tours: [], day: today() });
    default:
      return { role: 'none' };
  }
}

export const dashboardMock: DashboardService = {
  myWork: (period = 'month') =>
    respond(() =>
      mockStore.read((db) => {
        const user = db.users.find((u) => u.id === getSessionUserId());
        if (!user) throw new MockError('Phiên đăng nhập đã hết — đăng nhập lại', 'unauthorized');
        return build(db, user, period);
      }),
    ),
};
