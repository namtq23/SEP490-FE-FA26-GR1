import type { Id, Paginated, ListQuery } from '@/types/common';
import { MOCK_DELAY_MS } from '@/services/config';
import type {
  PriceRule,
  PriceException,
  CreatePriceRuleInput,
  CreatePriceExceptionInput,
  MarkupDashboardData,
  RuleService,
} from './rule.types';
import { ruleFixtures, exceptionFixtures, markupAnalysisFixtures } from '../mocks/rules.fixture';

const delay = (ms = MOCK_DELAY_MS) => new Promise((r) => setTimeout(r, ms));

const rulesDb: PriceRule[] = [...ruleFixtures];
const exceptionsDb: PriceException[] = [...exceptionFixtures];

export const ruleMockService: RuleService = {
  // === RULES ===
  async listRules(query: ListQuery & { category?: string; status?: string } = {}): Promise<Paginated<PriceRule>> {
    await delay();
    const { page = 1, pageSize = 10, search = '', category, status } = query;

    let filtered = [...rulesDb];

    if (category && category !== 'all') {
      filtered = filtered.filter((r) => r.category === category);
    }

    if (status && status !== 'all') {
      filtered = filtered.filter((r) => r.status === status);
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      filtered = filtered.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.code.toLowerCase().includes(q) ||
          r.scopeDescription.toLowerCase().includes(q)
      );
    }

    const start = (page - 1) * pageSize;
    return {
      items: filtered.slice(start, start + pageSize),
      total: filtered.length,
      page,
      pageSize,
    };
  },

  async getRuleById(id: Id): Promise<PriceRule> {
    await delay();
    const found = rulesDb.find((r) => r.id === id);
    if (!found) throw new Error(`Không tìm thấy quy tắc giá id "${id}"`);
    return JSON.parse(JSON.stringify(found));
  },

  async createRule(input: CreatePriceRuleInput): Promise<PriceRule> {
    await delay();
    const newRule: PriceRule = {
      id: `r-${Date.now()}`,
      code: `RULE-${input.category.toUpperCase()}-${Date.now().toString().slice(-4)}`,
      status: 'active',
      createdBy: 'Trần Thị Bích (Manager)',
      updatedAt: new Date().toISOString(),
      ...input,
    };
    rulesDb.unshift(newRule);
    return JSON.parse(JSON.stringify(newRule));
  },

  async updateRule(id: Id, input: Partial<CreatePriceRuleInput>): Promise<PriceRule> {
    await delay();
    const idx = rulesDb.findIndex((r) => r.id === id);
    if (idx === -1) throw new Error(`Không tìm thấy quy tắc "${id}"`);
    rulesDb[idx] = {
      ...rulesDb[idx],
      ...input,
      updatedAt: new Date().toISOString(),
    };
    return JSON.parse(JSON.stringify(rulesDb[idx]));
  },

  async toggleRuleStatus(id: Id): Promise<PriceRule> {
    await delay();
    const idx = rulesDb.findIndex((r) => r.id === id);
    if (idx === -1) throw new Error(`Không tìm thấy quy tắc "${id}"`);
    const currentStatus = rulesDb[idx].status;
    rulesDb[idx] = {
      ...rulesDb[idx],
      status: currentStatus === 'active' ? 'inactive' : 'active',
      updatedAt: new Date().toISOString(),
    };
    return JSON.parse(JSON.stringify(rulesDb[idx]));
  },

  async removeRule(id: Id): Promise<void> {
    await delay();
    const idx = rulesDb.findIndex((r) => r.id === id);
    if (idx !== -1) {
      rulesDb.splice(idx, 1);
    }
  },

  // === EXCEPTIONS ===
  async listExceptions(query: ListQuery & { status?: string; partnerId?: string } = {}): Promise<Paginated<PriceException>> {
    await delay();
    const { page = 1, pageSize = 10, search = '', status, partnerId } = query;

    let filtered = [...exceptionsDb];

    if (status && status !== 'all') {
      filtered = filtered.filter((e) => e.status === status);
    }

    if (partnerId && partnerId !== 'all') {
      filtered = filtered.filter((e) => e.partnerId === partnerId);
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      filtered = filtered.filter(
        (e) =>
          e.name.toLowerCase().includes(q) ||
          e.code.toLowerCase().includes(q) ||
          e.partnerName.toLowerCase().includes(q) ||
          e.adjustment.toLowerCase().includes(q)
      );
    }

    const start = (page - 1) * pageSize;
    return {
      items: filtered.slice(start, start + pageSize),
      total: filtered.length,
      page,
      pageSize,
    };
  },

  async getExceptionById(id: Id): Promise<PriceException> {
    await delay();
    const found = exceptionsDb.find((e) => e.id === id);
    if (!found) throw new Error(`Không tìm thấy ngoại lệ id "${id}"`);
    return JSON.parse(JSON.stringify(found));
  },

  async createException(input: CreatePriceExceptionInput): Promise<PriceException> {
    await delay();
    const newException: PriceException = {
      id: `exc-${Date.now()}`,
      code: `EXC-${Date.now().toString().slice(-4)}`,
      partnerId: `p-${Date.now().toString().slice(-3)}`,
      status: 'active',
      approvedBy: {
        name: 'Trần Thị Bích',
        role: 'Manager Lưu trú',
      },
      approvedAt: new Date().toISOString(),
      ...input,
    };
    exceptionsDb.unshift(newException);
    return JSON.parse(JSON.stringify(newException));
  },

  async updateException(id: Id, input: Partial<CreatePriceExceptionInput>): Promise<PriceException> {
    await delay();
    const idx = exceptionsDb.findIndex((e) => e.id === id);
    if (idx === -1) throw new Error(`Không tìm thấy ngoại lệ "${id}"`);
    exceptionsDb[idx] = {
      ...exceptionsDb[idx],
      ...input,
    };
    return JSON.parse(JSON.stringify(exceptionsDb[idx]));
  },

  async toggleExceptionStatus(id: Id): Promise<PriceException> {
    await delay();
    const idx = exceptionsDb.findIndex((e) => e.id === id);
    if (idx === -1) throw new Error(`Không tìm thấy ngoại lệ "${id}"`);
    const current = exceptionsDb[idx].status;
    exceptionsDb[idx] = {
      ...exceptionsDb[idx],
      status: current === 'active' ? 'inactive' : 'active',
    };
    return JSON.parse(JSON.stringify(exceptionsDb[idx]));
  },

  async approveException(id: Id, comment?: string): Promise<PriceException> {
    await delay();
    const idx = exceptionsDb.findIndex((e) => e.id === id);
    if (idx === -1) throw new Error(`Không tìm thấy ngoại lệ "${id}"`);
    exceptionsDb[idx] = {
      ...exceptionsDb[idx],
      status: 'active',
      managerDecision: 'approved',
      managerComment: comment || exceptionsDb[idx].managerComment || 'Đã duyệt yêu cầu biệt lệ',
      approvedBy: {
        name: 'Trần Thị Bích',
        role: 'Manager Lưu trú & Định giá',
      },
      approvedAt: new Date().toISOString(),
    };
    return JSON.parse(JSON.stringify(exceptionsDb[idx]));
  },

  async rejectException(id: Id, comment?: string): Promise<PriceException> {
    await delay();
    const idx = exceptionsDb.findIndex((e) => e.id === id);
    if (idx === -1) throw new Error(`Không tìm thấy ngoại lệ "${id}"`);
    exceptionsDb[idx] = {
      ...exceptionsDb[idx],
      status: 'rejected',
      managerDecision: 'rejected',
      managerComment: comment || 'Từ chối cấp ngoại lệ - không đáp ứng ngưỡng bảo toàn tỷ suất lợi nhuận',
    };
    return JSON.parse(JSON.stringify(exceptionsDb[idx]));
  },

  async removeException(id: Id): Promise<void> {
    await delay();
    const idx = exceptionsDb.findIndex((e) => e.id === id);
    if (idx !== -1) {
      exceptionsDb.splice(idx, 1);
    }
  },

  // === MARKUP ANALYSIS DASHBOARD ===
  async getMarkupAnalysis(filters: { season?: string; starRating?: string } = {}): Promise<MarkupDashboardData> {
    await delay();
    let items = [...markupAnalysisFixtures];

    if (filters.season && filters.season !== 'all') {
      items = items.filter((m) => m.seasonName.toLowerCase().includes(filters.season!.toLowerCase()));
    }

    if (filters.starRating && filters.starRating !== 'all') {
      items = items.filter((m) => m.starRating === Number(filters.starRating));
    }

    const totalToursCount = items.reduce((sum, item) => sum + item.tourCount, 0);
    const warningToursCount = items
      .filter((i) => i.status === 'warning')
      .reduce((sum, item) => sum + item.tourCount, 0);
    const criticalToursCount = items
      .filter((i) => i.status === 'critical')
      .reduce((sum, item) => sum + item.tourCount, 0);

    const totalTarget = items.reduce((sum, item) => sum + item.targetMarginPercent * item.tourCount, 0);
    const totalActual = items.reduce((sum, item) => sum + item.actualMarginPercent * item.tourCount, 0);

    const avgTargetMargin = totalToursCount > 0 ? Number((totalTarget / totalToursCount).toFixed(1)) : 14.0;
    const avgActualMargin = totalToursCount > 0 ? Number((totalActual / totalToursCount).toFixed(1)) : 13.5;
    const overallVariance = Number((avgActualMargin - avgTargetMargin).toFixed(1));

    return {
      avgTargetMargin,
      avgActualMargin,
      overallVariance,
      totalToursCount,
      warningToursCount,
      criticalToursCount,
      items,
    };
  },
};
