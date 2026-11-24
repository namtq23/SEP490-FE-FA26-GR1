import type { Id, ISODate, ISODateTime } from '@/types/common';

/** Nháp → Đã nộp → Đã nhận xét (state-machines.md). */
export type SurveyStatus = 'draft' | 'submitted' | 'reviewed';

/** ≥4 khuyến nghị · 3–3,99 có điều kiện · <3 không khuyến nghị (service-pricing.md). */
export type SurveyVerdict = 'recommended' | 'conditional' | 'not_recommended';

export type SurveyScoreValue = 1 | 2 | 3 | 4 | 5;

export interface SurveyCriterion {
  id: Id;
  code: string;
  name: string;
  /** Trọng số %, tổng 100 đối với tiêu chí hệ thống, tuỳ chọn với tiêu chí tự thêm. */
  weight?: number;
  sortOrder: number;
  /** Mô tả chi tiết tiêu chí (hướng dẫn chấm điểm) */
  detail?: string;
  /** Tiêu chí do nhân viên tự thêm linh hoạt cho phiếu này */
  isCustom?: boolean;
}

export interface SurveyScore {
  criterionId: Id;
  score: SurveyScoreValue | null;
  note?: string;
  /** Snapshot tên & mô tả tiêu chí khi lưu (đặc biệt hữu ích cho custom criteria) */
  criterionName?: string;
  criterionDetail?: string;
  isCustom?: boolean;
}

export interface Survey {
  id: Id;
  supplierId: Id;
  surveyDate: ISODate;
  surveyorId: Id;
  status: SurveyStatus;
  scores: SurveyScore[];
  generalNote?: string;
  submittedAt?: ISODateTime;
  reviewerId?: Id;
  reviewedAt?: ISODateTime;
  reviewComment?: string;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export type SurveyInput = Pick<Survey, 'supplierId' | 'surveyDate' | 'scores' | 'generalNote'>;
