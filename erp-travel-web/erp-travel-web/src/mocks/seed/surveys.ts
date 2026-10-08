import type { Survey, SurveyScoreValue } from '@/features/surveys/services/survey.types';
import { SEED_SURVEY_CRITERIA } from './catalog';

/** Khảo sát khách sạn mẫu: đủ 3 trạng thái và có lần trước để so sánh ▲▼. */
function scores(values: SurveyScoreValue[], notes: Record<number, string> = {}) {
  return SEED_SURVEY_CRITERIA.map((c, i) => ({ criterionId: c.id, score: values[i], note: notes[i] }));
}

export const SEED_SURVEYS: Survey[] = [
  {
    // Novotel 15/03/2026: 4×15+4×20+4×15+4×15+4×10+3×10+5×5+3×10 = 385 → 3,85 (có điều kiện)
    id: 'sv-novotel-2026-03',
    supplierId: 'sup-novotel',
    surveyDate: '2026-03-15',
    surveyorId: 'u-lan',
    status: 'reviewed',
    scores: scores([4, 4, 4, 4, 4, 3, 5, 3], { 4: 'Bữa sáng ít món Á' }),
    generalNote: 'Vị trí trung tâm, phòng mới; cần cải thiện bữa sáng cho khách Đông Á.',
    submittedAt: '2026-03-16T03:00:00.000Z',
    reviewerId: 'u-minh',
    reviewedAt: '2026-03-17T08:00:00.000Z',
    reviewComment: 'Dùng làm phương án B cho đoàn Đông Á; theo dõi bữa sáng.',
    createdAt: '2026-03-15T09:00:00.000Z',
    updatedAt: '2026-03-17T08:00:00.000Z',
  },
  {
    // Furama 10/02/2026: 4,55 khuyến nghị
    id: 'sv-furama-2026-02',
    supplierId: 'sup-furama',
    surveyDate: '2026-02-10',
    surveyorId: 'u-lan',
    status: 'reviewed',
    scores: scores([5, 5, 5, 4, 4, 5, 4, 4]),
    generalNote: 'Resort biển, dịch vụ đồng đều; phù hợp đoàn cao cấp.',
    submittedAt: '2026-02-11T03:00:00.000Z',
    reviewerId: 'u-minh',
    reviewedAt: '2026-02-12T03:00:00.000Z',
    reviewComment: 'Đồng ý khuyến nghị.',
    createdAt: '2026-02-10T09:00:00.000Z',
    updatedAt: '2026-02-12T03:00:00.000Z',
  },
  {
    // Mường Thanh Luxury Hạ Long 28/09/2026: chờ Quản lý nhận xét
    id: 'sv-mthl-2026-09',
    supplierId: 'sup-mthl',
    surveyDate: '2026-09-28',
    surveyorId: 'u-lan',
    status: 'submitted',
    scores: scores([4, 3, 3, 4, 3, 3, 4, 4], { 1: 'Phòng tầng thấp cũ', 2: 'Thảm hành lang bẩn' }),
    generalNote: 'Giá tốt nhưng chất lượng phòng không đều.',
    submittedAt: '2026-09-29T03:00:00.000Z',
    createdAt: '2026-09-28T09:00:00.000Z',
    updatedAt: '2026-09-29T03:00:00.000Z',
  },
  {
    // La Siesta 12/05/2026: 2,85 không khuyến nghị (trước khi cải tạo)
    id: 'sv-lasiesta-2026-05',
    supplierId: 'sup-lasiesta',
    surveyDate: '2026-05-12',
    surveyorId: 'u-khoa',
    status: 'reviewed',
    scores: scores([4, 3, 2, 3, 3, 2, 3, 3]),
    generalNote: 'Đang cải tạo khu hồ bơi, ồn ban ngày.',
    submittedAt: '2026-05-13T03:00:00.000Z',
    reviewerId: 'u-minh',
    reviewedAt: '2026-05-14T03:00:00.000Z',
    reviewComment: 'Tạm không dùng cho đoàn lớn tới khi cải tạo xong.',
    createdAt: '2026-05-12T09:00:00.000Z',
    updatedAt: '2026-05-14T03:00:00.000Z',
  },
  {
    // Bamboo Sapa: nháp của Lan
    id: 'sv-bamboo-2026-10',
    supplierId: 'sup-bamboo',
    surveyDate: '2026-10-02',
    surveyorId: 'u-lan',
    status: 'draft',
    scores: SEED_SURVEY_CRITERIA.map((c, i) => ({
      criterionId: c.id,
      score: i < 5 ? ([4, 3, 4, 4, 3] as SurveyScoreValue[])[i] : null,
    })),
    createdAt: '2026-10-02T09:00:00.000Z',
    updatedAt: '2026-10-02T09:30:00.000Z',
  },
];
