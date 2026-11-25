/** UC-D08 — báo cáo feedback (BE: GET /feedback-report). Tháng tính theo ngày kết thúc tour. */
export interface FeedbackReportFilter {
  /** YYYY-MM, gồm tháng này. */
  from?: string;
  /** YYYY-MM, gồm tháng này. */
  to?: string;
}

/** Điểm của một nhóm phản hồi. */
export interface FeedbackScoreGroup {
  responses: number;
  /** Điểm TB 1–5 theo mã tiêu chí; null khi chưa ai chấm. */
  averages: Record<string, number | null>;
  /** TB mọi điểm 1–5 của nhóm. */
  overall: number | null;
  /** TB điểm giới thiệu 0–10. */
  averageRecommend: number | null;
}

export interface FeedbackReport {
  criteria: { code: string; name: string }[];
  total: FeedbackScoreGroup & { quotations: number };
  byTour: (FeedbackScoreGroup & {
    quotationId: number;
    quotationNumber: string;
    tourName: string;
    partnerName: string;
    endDate: string;
  })[];
  /** Điểm chung thấp nhất lên đầu. */
  byPartner: (FeedbackScoreGroup & { partnerAgentId: number; partnerName: string; quotations: number })[];
  /** Tháng mới nhất lên đầu. */
  byMonth: (FeedbackScoreGroup & { month: string; quotations: number })[];
  /** Đoàn đã hoàn tất mà không có feedback (UC-D07). */
  completedWithoutFeedback: {
    groupId: number;
    quotationId: number;
    quotationNumber: string;
    tourName: string;
    partnerName: string;
    endDate: string;
    completedAt: string | null;
    reason: string | null;
  }[];
}
