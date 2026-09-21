import type { Id, Paginated, ListQuery } from '@/types/common';

export type SharedRuleStatus = 'pending' | 'approved' | 'rejected' | 'draft';

export type DepartmentSource =
  | 'company_wide'
  | 'accommodation'
  | 'transport'
  | 'restaurant'
  | 'attraction';

export type RuleCategory =
  | 'holiday_surcharge'
  | 'markup_control'
  | 'foc_policy'
  | 'seasonal_fuel'
  | 'child_policy';

export type FormulaType = 'percentage' | 'fixed_amount' | 'tiered' | 'condition';

export interface RuleSubmitter {
  id: Id;
  name: string;
  role: string;
  department: string;
  email: string;
  avatarText: string;
}

export interface SharedPriceRule extends Record<string, unknown> {
  id: Id;
  code: string;
  title: string;
  category: RuleCategory;
  departmentSource: DepartmentSource;
  departmentLabel: string;
  submittedBy: RuleSubmitter;
  submittedAt: string;
  formulaDescription: string;
  formulaType: FormulaType;
  value: number;
  unit: string; // '%', 'VNĐ/khách', 'VNĐ/xe/ngày'
  scopeDescription: string; // 'Tất cả tour nội địa & inbound', 'Đoàn MICE từ 15 pax'
  impactSummary: string; // Đánh giá tác động đến giá thành và biên lợi nhuận
  exampleCalculation: {
    baseScenario: string;
    beforePrice: number;
    adjustmentAmount: number;
    afterPrice: number;
    explanation: string;
  };
  status: SharedRuleStatus;
  reviewedBy?: {
    name: string;
    role: string;
  };
  reviewedAt?: string;
  reviewNote?: string;
  effectiveFrom: string;
  effectiveTo: string;
  urgentLevel: 'normal' | 'urgent';
}

export interface SharedRuleStatsSummary {
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
  totalActiveCount: number;
  urgentPendingCount: number;
}

export interface SharedRuleQuery extends ListQuery {
  status?: SharedRuleStatus | 'all';
  department?: DepartmentSource | 'all';
  category?: RuleCategory | 'all';
  search?: string;
}

export interface ApproveSharedRuleInput {
  ruleId: Id;
  effectiveFrom: string;
  effectiveTo: string;
  note?: string;
}

export interface RejectSharedRuleInput {
  ruleId: Id;
  reasonCategory: 'unreasonable_margin' | 'lack_of_contract' | 'hurts_competitiveness' | 'other';
  reasonDetail: string;
}

export interface SharedRuleService {
  getStats(): Promise<SharedRuleStatsSummary>;
  listRules(query?: SharedRuleQuery): Promise<Paginated<SharedPriceRule>>;
  getRuleById(id: Id): Promise<SharedPriceRule>;
  approveRule(input: ApproveSharedRuleInput): Promise<SharedPriceRule>;
  rejectRule(input: RejectSharedRuleInput): Promise<SharedPriceRule>;
}
