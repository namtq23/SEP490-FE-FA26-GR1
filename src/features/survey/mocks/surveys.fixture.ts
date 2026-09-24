import type {
  CriterionScore,
  CriterionScoreValue,
  HotelSurvey,
  SurveyCriterion,
  SurveyStatus,
} from '../services/survey.types';
import { computeOverallScore, verdictFromScore } from '../utils/surveyScore';

/** Bộ tiêu chí khảo sát khách sạn — tổng trọng số 100% */
export const mockCriteria: SurveyCriterion[] = [
  { id: 'c-location', name: 'Vị trí & Giao thông', description: 'Khoảng cách tới điểm tham quan, đường cho xe 29–45 chỗ vào tận sảnh', weight: 15 },
  { id: 'c-room', name: 'Phòng ngủ & Trang thiết bị', description: 'Diện tích, nội thất, điều hoà, cách âm, đúng hạng phòng như hợp đồng', weight: 20 },
  { id: 'c-clean', name: 'Vệ sinh & Bảo trì', description: 'Phòng, WC, hành lang, khu công cộng; mức độ xuống cấp', weight: 15 },
  { id: 'c-service', name: 'Dịch vụ & Thái độ nhân viên', description: 'Lễ tân, buồng phòng, ngoại ngữ, xử lý yêu cầu phát sinh', weight: 15 },
  { id: 'c-fnb', name: 'Ẩm thực (F&B)', description: 'Chất lượng buffet sáng, khả năng phục vụ đoàn, menu Halal / chay', weight: 10 },
  { id: 'c-facility', name: 'Tiện ích & Hội họp', description: 'Hồ bơi, spa, gym, phòng họp MICE, wifi', weight: 10 },
  { id: 'c-safety', name: 'An toàn & PCCC', description: 'Lối thoát hiểm, bình chữa cháy, camera, két an toàn', weight: 10 },
  { id: 'c-group', name: 'Khả năng đón đoàn', description: 'Check-in đoàn, sảnh chờ, bãi đỗ xe khách, kho hành lý', weight: 5 },
];

type Scores8 = [CriterionScoreValue, CriterionScoreValue, CriterionScoreValue, CriterionScoreValue, CriterionScoreValue, CriterionScoreValue, CriterionScoreValue, CriterionScoreValue];

interface SurveySeed {
  id: string;
  hotel: [id: string, name: string, star: 3 | 4 | 5, area: string];
  surveyor?: [id: string, name: string];
  date: string;
  status: SurveyStatus;
  scores: Scores8;
  comments?: Record<string, string>;
  summary: string;
  strengths: string[];
  issues: string[];
  photoCount: number;
  review?: [by: string, note: string];
}

const ME: [string, string] = ['u-staff-01', 'Nguyễn Văn A'];

function build(seed: SurveySeed, index: number): HotelSurvey {
  const scores: CriterionScore[] = mockCriteria.map((c, i) => ({
    criterionId: c.id,
    score: seed.scores[i],
    comment: seed.comments?.[c.id],
  }));
  const overallScore = computeOverallScore(scores, mockCriteria);
  const [surveyorId, surveyorName] = seed.surveyor ?? ME;
  return {
    id: seed.id,
    code: `KS-${seed.date.slice(0, 4)}-${String(index + 1).padStart(3, '0')}`,
    hotelId: seed.hotel[0],
    hotelName: seed.hotel[1],
    hotelStar: seed.hotel[2],
    area: seed.hotel[3],
    surveyorId,
    surveyorName,
    surveyDate: seed.date,
    status: seed.status,
    scores,
    overallScore,
    verdict: verdictFromScore(overallScore),
    summary: seed.summary,
    strengths: seed.strengths,
    issues: seed.issues,
    photoCount: seed.photoCount,
    reviewedBy: seed.review?.[0],
    reviewNote: seed.review?.[1],
  };
}

const FURAMA: SurveySeed['hotel'] = ['h-furama', 'Furama Resort Danang', 5, 'Đà Nẵng'];
const NOVOTEL: SurveySeed['hotel'] = ['h-novotel-dn', 'Novotel Danang Premier Han River', 4, 'Đà Nẵng'];
const BAMBOO: SurveySeed['hotel'] = ['h-bamboo-sapa', 'Bamboo Sapa Hotel', 4, 'Sa Pa'];
const MUONGTHANH: SurveySeed['hotel'] = ['h-muongthanh-hl', 'Mường Thanh Luxury Hạ Long Centre', 5, 'Hạ Long'];
const SALINDA: SurveySeed['hotel'] = ['h-salinda-pq', 'Salinda Resort Phu Quoc Island', 5, 'Phú Quốc'];
const LASIESTA: SurveySeed['hotel'] = ['h-la-siesta-hoi-an', 'La Siesta Hoi An Resort & Spa', 4, 'Hội An'];
const INTERCON: SurveySeed['hotel'] = ['h-intercon-hn', 'InterContinental Hanoi Westlake', 5, 'Hà Nội'];

const REVIEWER = 'Trần Thị Bích (Manager Lưu trú)';

const seeds: SurveySeed[] = [
  {
    id: 'sv-01', hotel: FURAMA, date: '2025-03-12', status: 'reviewed',
    scores: [5, 4, 4, 4, 4, 5, 4, 3],
    comments: { 'c-group': 'Sảnh nhỏ so với đoàn > 40 khách, check-in đoàn mất ~25 phút' },
    summary: 'Resort chuẩn 5★ quốc tế, phù hợp đoàn cao cấp và MICE. Cần báo trước để bố trí check-in đoàn.',
    strengths: ['Bãi biển riêng, khuôn viên rộng', 'Phòng họp 500 khách'], issues: ['Check-in đoàn chậm'],
    photoCount: 42, review: [REVIEWER, 'Đồng ý giữ hợp đồng 2025.'],
  },
  {
    id: 'sv-02', hotel: NOVOTEL, date: '2025-04-02', status: 'reviewed',
    scores: [5, 3, 3, 4, 3, 3, 4, 3],
    comments: { 'c-room': 'Tầng 5–12 thảm cũ, điều hoà ồn', 'c-clean': 'WC một số phòng có vết ố' },
    summary: 'Vị trí trung tâm rất tốt nhưng khối phòng thấp tầng xuống cấp. Chỉ nhận đoàn nếu xếp tầng 15 trở lên.',
    strengths: ['Sát cầu Rồng, đi bộ ra sông Hàn'], issues: ['Phòng tầng thấp xuống cấp', 'Buffet sáng ít món'],
    photoCount: 28, review: [REVIEWER, 'Ghi chú điều kiện xếp tầng vào hợp đồng.'],
  },
  {
    id: 'sv-03', hotel: BAMBOO, date: '2025-05-20', status: 'reviewed',
    scores: [3, 3, 3, 3, 2, 2, 3, 2],
    comments: { 'c-fnb': 'Nhà hàng chỉ 60 chỗ, không phục vụ kịp đoàn 2 xe', 'c-safety': 'Thiếu biển chỉ dẫn thoát hiểm tầng 6' },
    summary: 'Giá cạnh tranh nhưng năng lực đón đoàn lớn hạn chế. Cân nhắc cho đoàn nhỏ dưới 20 khách.',
    strengths: ['View thung lũng Mường Hoa'], issues: ['Nhà hàng nhỏ', 'Đường dốc, xe 45 chỗ không vào được sảnh'],
    photoCount: 19, review: [REVIEWER, 'Tạm dừng nhận đoàn > 20 khách.'],
  },
  {
    id: 'sv-04', hotel: MUONGTHANH, date: '2025-08-08', status: 'reviewed',
    scores: [4, 4, 4, 3, 4, 4, 5, 5],
    summary: 'Phù hợp đoàn khách Á số lượng lớn, bãi xe rộng. Dịch vụ ổn, lễ tân hạn chế tiếng Anh.',
    strengths: ['Bãi đỗ 20 xe khách', 'Nhà hàng 400 chỗ'], issues: ['Lễ tân ít người nói tiếng Anh'],
    photoCount: 31, review: [REVIEWER, 'OK.'],
  },
  {
    id: 'sv-05', hotel: SALINDA, date: '2025-11-15', status: 'reviewed',
    scores: [4, 5, 5, 5, 4, 5, 4, 4],
    summary: 'Resort boutique chất lượng cao, dịch vụ cá nhân hoá tốt. Phù hợp khách Âu – Mỹ, trăng mật.',
    strengths: ['Nhân viên thân thiện, tiếng Anh tốt', 'Spa đạt chuẩn'], issues: ['Cách sân bay 25 phút'],
    photoCount: 36, review: [REVIEWER, 'Ưu tiên cho tour cao cấp Phú Quốc.'],
  },
  {
    id: 'sv-06', hotel: NOVOTEL, date: '2026-03-18', status: 'reviewed',
    scores: [5, 4, 4, 4, 3, 4, 4, 3],
    comments: { 'c-room': 'Đã thay thảm & điều hoà tầng 5–12 (tháng 01/2026)' },
    summary: 'Khách sạn đã cải tạo khối phòng tầng thấp, chất lượng phòng cải thiện rõ so với lần khảo sát 2025.',
    strengths: ['Phòng đã cải tạo', 'Vị trí trung tâm'], issues: ['Buffet sáng vẫn ít món cho khách Á'],
    photoCount: 24, review: [REVIEWER, 'Bỏ điều kiện xếp tầng trong hợp đồng mới.'],
  },
  {
    id: 'sv-07', hotel: FURAMA, date: '2026-04-09', status: 'reviewed',
    scores: [5, 5, 4, 4, 4, 5, 4, 4],
    comments: { 'c-group': 'Đã có quầy check-in đoàn riêng', 'c-room': 'Nâng cấp toàn bộ phòng Deluxe' },
    summary: 'Chất lượng tiếp tục tăng sau nâng cấp phòng và mở quầy check-in đoàn riêng.',
    strengths: ['Quầy check-in đoàn riêng', 'Phòng Deluxe mới'], issues: [],
    photoCount: 38, review: [REVIEWER, 'Gia hạn hợp đồng 2026–2027.'],
  },
  {
    id: 'sv-08', hotel: BAMBOO, date: '2026-06-03', status: 'submitted',
    scores: [3, 3, 2, 3, 2, 2, 2, 2],
    comments: { 'c-clean': 'Nấm mốc trần phòng tầng 3 do mùa mưa', 'c-safety': 'Vẫn chưa bổ sung biển thoát hiểm như lần trước' },
    summary: 'Chất lượng giảm so với 2025, các lỗi lần trước chưa khắc phục. Đề xuất không ký tiếp hợp đồng mùa hè.',
    strengths: ['Giá thấp'], issues: ['Nấm mốc phòng', 'Chưa khắc phục lỗi an toàn', 'Nhà hàng nhỏ'],
    photoCount: 22,
  },
  {
    id: 'sv-09', hotel: LASIESTA, date: '2026-08-21', status: 'submitted',
    scores: [4, 4, 5, 5, 4, 4, 4, 3],
    summary: 'Resort phố cổ, dịch vụ tốt, phù hợp đoàn nhỏ và vừa. Đường vào hẹp nên đoàn lớn phải trung chuyển.',
    strengths: ['Gần phố cổ Hội An', 'Vệ sinh rất tốt'], issues: ['Xe 45 chỗ phải đỗ ngoài, trung chuyển'],
    photoCount: 27,
  },
  {
    id: 'sv-10', hotel: INTERCON, date: '2026-09-19', status: 'draft',
    scores: [4, 5, 5, 5, 5, 5, 5, 4],
    summary: 'Đang hoàn thiện — còn thiếu ảnh khu hội nghị.',
    strengths: ['View hồ Tây'], issues: [],
    photoCount: 12,
  },
  // Khảo sát của nhân viên khác — không hiện trong lịch sử của "Nguyễn Văn A"
  {
    id: 'sv-11', hotel: SALINDA, surveyor: ['u-staff-02', 'Lê Minh Châu'], date: '2026-05-10', status: 'reviewed',
    scores: [4, 5, 5, 4, 4, 5, 4, 4],
    summary: 'Khảo sát định kỳ.', strengths: [], issues: [], photoCount: 20, review: [REVIEWER, 'OK.'],
  },
];

export const mockSurveys: HotelSurvey[] = seeds.map(build);
