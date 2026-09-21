import type {
  SharedRuleService,
  SharedPriceRule,
  SharedRuleStatsSummary,
  SharedRuleQuery,
  ApproveSharedRuleInput,
  RejectSharedRuleInput,
} from './sharedRule.types';
import type { Paginated, Id } from '@/types/common';
import { mockSharedRules } from '../mocks/sharedRules.fixture';

const delay = (ms = 350) => new Promise((resolve) => setTimeout(resolve, ms));

const rulesState: SharedPriceRule[] = [...mockSharedRules];

export const sharedRuleMockService: SharedRuleService = {
  async getStats(): Promise<SharedRuleStatsSummary> {
    await delay();
    const pendingCount = rulesState.filter((r) => r.status === 'pending').length;
    const approvedCount = rulesState.filter((r) => r.status === 'approved').length;
    const rejectedCount = rulesState.filter((r) => r.status === 'rejected').length;
    const urgentPendingCount = rulesState.filter(
      (r) => r.status === 'pending' && r.urgentLevel === 'urgent'
    ).length;

    return {
      pendingCount,
      approvedCount,
      rejectedCount,
      totalActiveCount: approvedCount,
      urgentPendingCount,
    };
  },

  async listRules(query: SharedRuleQuery = {}): Promise<Paginated<SharedPriceRule>> {
    await delay();
    let list = [...rulesState];

    if (query.search?.trim()) {
      const q = query.search.toLowerCase();
      list = list.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.code.toLowerCase().includes(q) ||
          r.scopeDescription.toLowerCase().includes(q) ||
          r.submittedBy.name.toLowerCase().includes(q)
      );
    }

    if (query.status && query.status !== 'all') {
      list = list.filter((r) => r.status === query.status);
    }

    if (query.department && query.department !== 'all') {
      list = list.filter((r) => r.departmentSource === query.department);
    }

    if (query.category && query.category !== 'all') {
      list = list.filter((r) => r.category === query.category);
    }

    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 10;
    const start = (page - 1) * pageSize;
    const paginatedItems = list.slice(start, start + pageSize);

    return {
      items: paginatedItems,
      total: list.length,
      page,
      pageSize,
    };
  },

  async getRuleById(id: Id): Promise<SharedPriceRule> {
    await delay();
    const rule = rulesState.find((r) => r.id === id);
    if (!rule) {
      throw new Error(`Không tìm thấy quy tắc dùng chung ID: ${id}`);
    }
    return rule;
  },

  async approveRule(input: ApproveSharedRuleInput): Promise<SharedPriceRule> {
    await delay(500);
    const index = rulesState.findIndex((r) => r.id === input.ruleId);
    if (index === -1) {
      throw new Error(`Không tìm thấy quy tắc ID: ${input.ruleId}`);
    }

    const updated: SharedPriceRule = {
      ...rulesState[index],
      status: 'approved',
      effectiveFrom: input.effectiveFrom,
      effectiveTo: input.effectiveTo,
      reviewNote: input.note || 'Đã được Tổng quản ERP phê duyệt áp dụng toàn hệ thống.',
      reviewedBy: {
        name: 'Thái Sơn (Department Head)',
        role: 'Tổng quản ERP',
      },
      reviewedAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
    };

    rulesState[index] = updated;
    return updated;
  },

  async rejectRule(input: RejectSharedRuleInput): Promise<SharedPriceRule> {
    await delay(500);
    const index = rulesState.findIndex((r) => r.id === input.ruleId);
    if (index === -1) {
      throw new Error(`Không tìm thấy quy tắc ID: ${input.ruleId}`);
    }

    const updated: SharedPriceRule = {
      ...rulesState[index],
      status: 'rejected',
      reviewNote: input.reasonDetail,
      reviewedBy: {
        name: 'Thái Sơn (Department Head)',
        role: 'Tổng quản ERP',
      },
      reviewedAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
    };

    rulesState[index] = updated;
    return updated;
  },
};
