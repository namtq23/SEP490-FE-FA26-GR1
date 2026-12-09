import type { ItineraryDraft } from '../services/itinerary-drafts';
/** Bước xử lý hiển thị lần lượt trong lúc chờ BE (spec §16; BE không trả tiến trình nên đổi theo thời gian). */
export const DRAFT_STEPS = ['Đọc yêu cầu…', 'Chọn dịch vụ…', 'Kiểm tra lịch trình…', 'Tính giá…'];
/** 409 của BE có dạng { details: { conflicts: [...] } }; bản cũ có thể là mảng trực tiếp. */
export function conflictList(details: unknown): unknown[] {
  if (Array.isArray(details)) return details;
  if (typeof details === 'object' && details !== null && 'conflicts' in details) {
    const c = (details as { conflicts: unknown }).conflicts;
    return Array.isArray(c) ? c : [];
  }
  return [];
}
/** BE-AIT §9.1: COMPOSE khi khách không gửi lịch trình và không có chuyến đủ giống (điểm top 1 < 0,55). */
export const COMPOSE_MAX_TOP_SCORE = 0.55;
export function canCompose(hasItinerary: boolean, hasAreas: boolean, scores: number[] | null): boolean {
  if (hasItinerary || !hasAreas || scores === null) return false;
  return scores.length === 0 || Math.max(...scores) < COMPOSE_MAX_TOP_SCORE;
}

/** Nhãn tiếng Việt cho điểm thành phần và nguồn dịch vụ của nháp. */
export const DRAFT_LABELS: Record<string, string> = {
  customerMatch: 'Khớp yêu cầu',
  marketFit: 'Hợp thị trường',
  pace: 'Nhịp độ',
  budget: 'Ngân sách',
  priceCoverage: 'Đủ giá',
  variety: 'Đa dạng',
  REQUEST: 'Yêu cầu khách',
  CUSTOMER: 'Khách chỉ định',
  TEMPLATE: 'Lịch trình mẫu',
  DIETARY: 'Ăn uống',
  MARKET_RISK: 'Giảm rủi ro',
  MARKET_STRENGTH: 'Điểm được khen',
  PRICE: 'Ngân sách',
};

/** Mô tả một thao tác: ngày, dịch vụ thay vào, nguồn và lý do. */
export function opLabel(op: ItineraryDraft['ops'][number]) {
  const parts = [
    op.day ? `Ngày ${op.day}` : null,
    op.to?.name ? `Đổi sang ${op.to.name}` : null,
    `${DRAFT_LABELS[op.source] ?? op.source}: ${op.reason ?? op.op}`,
  ];
  return parts.filter(Boolean).join(' · ');
}
