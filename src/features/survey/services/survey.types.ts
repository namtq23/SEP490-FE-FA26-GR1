import type { Id } from '@/types/common';

/** Thang điểm mỗi tiêu chí: 1 = Rất kém … 5 = Rất tốt */
export type CriterionScoreValue = 1 | 2 | 3 | 4 | 5;

/** Kết luận khảo sát: đề xuất hợp tác / hợp tác có điều kiện / không đề xuất */
export type SurveyVerdict = 'recommended' | 'conditional' | 'not_recommended';

/** draft: đang soạn · submitted: đã nộp chờ Manager xem · reviewed: Manager đã xác nhận */
export type SurveyStatus = 'draft' | 'submitted' | 'reviewed';

export interface SurveyCriterion {
  id: Id;
  name: string;
  description: string;
  weight: number; // trọng số %, tổng các tiêu chí = 100
}

export interface CriterionScore {
  criterionId: Id;
  score: CriterionScoreValue;
  comment?: string;
}

export interface HotelSurvey extends Record<string, unknown> {
  id: Id;
  code: string;
  hotelId: Id;
  hotelName: string;
  hotelStar: 3 | 4 | 5;
  area: string;
  surveyorId: Id;
  surveyorName: string;
  surveyDate: string; // yyyy-mm-dd
  status: SurveyStatus;
  scores: CriterionScore[];
  overallScore: number; // điểm tổng có trọng số, thang 5, làm tròn 2 số lẻ
  verdict: SurveyVerdict;
  summary: string;
  strengths: string[];
  issues: string[];
  photoCount: number;
  reviewedBy?: string;
  reviewNote?: string;
}

/** Chi tiết 1 lần khảo sát, kèm lần khảo sát trước đó của cùng khách sạn để so sánh */
export interface HotelSurveyDetail extends HotelSurvey {
  previousSurvey?: Pick<HotelSurvey, 'id' | 'surveyDate' | 'overallScore' | 'verdict' | 'scores' | 'surveyorName'>;
}

export interface SurveyService {
  getCriteria(): Promise<SurveyCriterion[]>;
  listSurveysBySurveyor(surveyorId: Id): Promise<HotelSurvey[]>;
  getSurveyDetail(id: Id): Promise<HotelSurveyDetail>;
}
