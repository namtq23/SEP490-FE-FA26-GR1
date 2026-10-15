import { USE_MOCK } from '@/lib/config';
import type { Id } from '@/types/common';
import type { Survey, SurveyCriterion, SurveyInput, SurveyVerdict } from './survey.types';
import { surveyApi } from './survey.api';
import { surveyMock } from './survey.mock';

/** Dòng tab Khảo sát của NCC: ngày, người, điểm, kết luận, ▲▼. */
export interface SurveyRow {
  survey: Survey;
  surveyorName: string;
  score: number | null;
  verdict: SurveyVerdict | null;
  delta: number | null;
}

export interface SurveyDetail {
  survey: Survey;
  supplierName: string;
  criteria: SurveyCriterion[];
  /** Lần khảo sát trước (đã nộp) để so sánh ▲▼. */
  previous: Survey | null;
  surveyorName: string;
  reviewerName?: string;
  previousSurveyorName?: string;
}

/** Khung phiếu mới cho NCC: tiêu chí (trọng số từ danh mục) + lần trước. */
export type SurveyTemplate = Pick<
  SurveyDetail,
  'supplierName' | 'criteria' | 'previous' | 'previousSurveyorName'
>;

/** Khảo sát khách sạn (CAP-19): Nháp → Đã nộp → Đã nhận xét. */
export interface SurveyService {
  listBySupplier(supplierId: Id): Promise<SurveyRow[]>;
  get(id: Id): Promise<SurveyDetail>;
  /** Khung phiếu mới cho NCC (tiêu chí + lần trước). */
  prepare(supplierId: Id): Promise<SurveyTemplate>;
  listCriteria(): Promise<SurveyCriterion[]>;
  create(input: SurveyInput): Promise<Survey>;
  update(id: Id, input: Partial<SurveyInput>): Promise<Survey>;
  /** Chỉ nộp khi đủ 8 điểm. */
  submit(id: Id): Promise<Survey>;
  review(id: Id, comment: string): Promise<Survey>;
}

export const surveyService: SurveyService = USE_MOCK ? surveyMock : surveyApi;
