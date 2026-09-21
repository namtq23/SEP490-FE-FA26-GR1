import type { Id, Paginated, ListQuery } from '@/types/common';

export type RuleCategory = 'surcharge' | 'discount' | 'foc' | 'markup' | 'min_stay';
export type RuleTargetType = 'star_rating' | 'season' | 'market_segment' | 'pax_scale' | 'all';
export type FormulaType = 'percentage' | 'fixed_amount' | 'custom';
export type RuleStatus = 'active' | 'inactive';

export interface PriceRule extends Record<string, unknown> {
  id: Id;
  code: string;
  name: string;
  category: RuleCategory;
  targetType: RuleTargetType;
  scopeDescription: string;
  formulaType: FormulaType;
  value: number;
  unit: string;
  status: RuleStatus;
  createdBy: string;
  updatedAt: string;
  description: string;
  exampleCalculation?: string;
}

export type ExceptionType =
  | 'special_discount'
  | 'mandatory_min_stay'
  | 'special_surcharge'
  | 'exclusive_offer';

export type ExceptionStatus = 'active' | 'inactive' | 'expired';

export interface PriceException extends Record<string, unknown> {
  id: Id;
  code: string;
  name: string;
  partnerId: Id;
  partnerName: string;
  seasonName?: string;
  type: ExceptionType;
  conditions: string;
  adjustment: string;
  status: ExceptionStatus;
  validFrom: string;
  validTo: string;
  approvedBy: {
    name: string;
    role: string;
  };
  approvedAt: string;
  documentRef: string;
  note?: string;
}

export interface CreatePriceRuleInput {
  name: string;
  category: RuleCategory;
  targetType: RuleTargetType;
  scopeDescription: string;
  formulaType: FormulaType;
  value: number;
  unit: string;
  description: string;
  exampleCalculation?: string;
}

export interface CreatePriceExceptionInput {
  name: string;
  partnerName: string;
  seasonName?: string;
  type: ExceptionType;
  conditions: string;
  adjustment: string;
  validFrom: string;
  validTo: string;
  documentRef: string;
  note?: string;
}

export interface RuleService {
  listRules(query?: ListQuery & { category?: string; status?: string }): Promise<Paginated<PriceRule>>;
  getRuleById(id: Id): Promise<PriceRule>;
  createRule(input: CreatePriceRuleInput): Promise<PriceRule>;
  updateRule(id: Id, input: Partial<CreatePriceRuleInput>): Promise<PriceRule>;
  toggleRuleStatus(id: Id): Promise<PriceRule>;
  removeRule(id: Id): Promise<void>;

  listExceptions(query?: ListQuery & { status?: string; partnerId?: string }): Promise<Paginated<PriceException>>;
  getExceptionById(id: Id): Promise<PriceException>;
  createException(input: CreatePriceExceptionInput): Promise<PriceException>;
  updateException(id: Id, input: Partial<CreatePriceExceptionInput>): Promise<PriceException>;
  toggleExceptionStatus(id: Id): Promise<PriceException>;
  removeException(id: Id): Promise<void>;
}
