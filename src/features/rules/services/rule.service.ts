import { isMock } from '@/lib/config';
import type { Id, ISODate } from '@/types/common';
import type { PricingContext } from '@/features/quotes/utils/pricing.types';
import type { MarkupAnalysis, MarkupSource } from '../utils/markup-analysis';
import type { RuleSample } from './rule-sample.types';
import type {
  PriceException,
  PriceExceptionInput,
  PriceRule,
  PriceRuleInput,
  RejectSharedInput,
  RuleQuotations,
  RuleStatus,
  SharedRule,
  SharedRuleInput,
} from './rule.types';
import { ruleApi } from './rule.api';
import { ruleMock } from './rule.mock';

export interface ApproveSharedInput {
  validFrom: ISODate;
  validTo: ISODate;
  note?: string;
}

/** Quy tắc giá & ngoại lệ (CAP-14), quy tắc dùng chung (CAP-15). */
export interface RuleService {
  listRules(): Promise<PriceRule[]>;
  saveRule(input: PriceRuleInput, id?: Id): Promise<PriceRule>;
  setRuleStatus(id: Id, status: RuleStatus): Promise<PriceRule>;
  /** Xoá hẳn — BE từ chối (409) nếu quy tắc đã được áp vào báo giá. */
  deleteRule(id: Id): Promise<void>;
  listExceptions(): Promise<PriceException[]>;
  saveException(input: PriceExceptionInput, id?: Id): Promise<PriceException>;
  setExceptionStatus(id: Id, status: RuleStatus): Promise<PriceException>;
  deleteException(id: Id): Promise<void>;
  /** Báo giá đang có dòng điều chỉnh từ quy tắc / ngoại lệ. */
  listRuleQuotations(variant: 'rule' | 'exception', id: Id): Promise<RuleQuotations>;
  listSharedRules(): Promise<SharedRule[]>;
  saveSharedDraft(input: SharedRuleInput, id?: Id): Promise<SharedRule>;
  /** Nháp → Chờ Tổng quản duyệt. */
  proposeShared(id: Id): Promise<SharedRule>;
  approveShared(id: Id, input: ApproveSharedInput): Promise<SharedRule>;
  /** Từ chối: nhóm lý do + ghi chú bắt buộc. */
  rejectShared(id: Id, input: RejectSharedInput): Promise<SharedRule>;
  /** "Nhân bản thành nháp mới" (sau khi bị từ chối). */
  duplicateShared(id: Id): Promise<SharedRule>;
  /** Ngữ cảnh cho bộ tính báo giá (quy tắc đang hiệu lực + sàn lãi gộp). */
  getPricingContext(onDate: ISODate): Promise<PricingContext>;
  /** Dòng mẫu để tính "Ví dụ" trước/sau. */
  listSamples(): Promise<RuleSample[]>;
  /** Markup mục tiêu vs thực tế theo phân khúc × hạng sao × mùa. */
  markupAnalysis(source: MarkupSource): Promise<MarkupAnalysis>;
}

/**
 * Bật API thật bằng cờ `rules` trong `VITE_REAL_API_FEATURES`. Khi bật, chỉ quy tắc chung/riêng KS gọi BE;
 * các phần BE chưa có (dùng chung, ngữ cảnh báo giá, mẫu, markup) vẫn chạy mock.
 */
export const ruleService: RuleService = isMock('rules') ? ruleMock : { ...ruleMock, ...ruleApi };
