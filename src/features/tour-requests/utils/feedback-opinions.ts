/** Ý kiến AI tách từ phản hồi của khách (GET /quotations/:id/feedback/opinions). */
export interface Opinion {
  id: number;
  aspect: string;
  polarity: number;
  target: { type: string; id: number | null; name: string | null } | null;
  quote: string | null;
  quoteVi: string | null;
  reviewStatus: string;
}
export interface OpinionsResult {
  pending: boolean;
  responses: { feedbackId: number; opinions: Opinion[] }[];
}
export type Tone = 'neg' | 'pos' | 'neutral';
export type GroupStatus = 'AUTO' | 'CONFIRMED' | 'REJECTED' | 'MIXED';
/** Các ý giống nhau (cùng dịch vụ, khía cạnh, khen/chê) từ nhiều khách gộp thành một dòng. */
export interface OpinionGroup {
  key: string;
  aspect: string;
  tone: Tone;
  target: Opinion['target'];
  ids: number[];
  /** Id các ý còn chờ duyệt trong nhóm. */
  autoIds: number[];
  feedbackIds: number[];
  quotes: string[];
  status: GroupStatus;
}

/** Khớp OPINION_ASPECTS của BE (src/modules/ai/ait/opinion-aspects.ts). */
export const ASPECT_LABELS: Record<string, string> = {
  PACE: 'Nhịp độ tour',
  ROUTE: 'Lịch trình',
  ATTRACTION: 'Điểm tham quan',
  FOOD_TASTE: 'Khẩu vị',
  FOOD_DIETARY: 'Món chay / ăn kiêng',
  FOOD_QUALITY: 'Chất lượng bữa ăn',
  HOTEL_QUALITY: 'Chất lượng khách sạn',
  HOTEL_LOCATION: 'Vị trí khách sạn',
  TRANSPORT: 'Xe, di chuyển',
  SHOPPING: 'Mua sắm',
  GUIDE: 'Hướng dẫn viên',
  VALUE: 'Đáng tiền',
  SAFETY: 'An toàn',
  OVERALL: 'Đánh giá chung',
  OTHER: 'Khác',
};
export const aspectLabel = (aspect: string) => ASPECT_LABELS[aspect] ?? aspect;

export const toneOf = (polarity: number): Tone => (polarity < 0 ? 'neg' : polarity > 0 ? 'pos' : 'neutral');

/** Ý về cả tour hiện "Cả tour" thay cho tên tour dài; thiếu dịch vụ thì nói rõ. */
export function targetLabel(target: Opinion['target']): string {
  if (!target || target.type === 'TOUR') return 'Cả tour';
  return target.name ?? 'Chưa rõ dịch vụ';
}

export const STATUS_META: Record<GroupStatus, { label: string; variant: 'muted' | 'success' | 'neutral' }> = {
  AUTO: { label: 'Chờ duyệt', variant: 'neutral' },
  CONFIRMED: { label: 'Đã xác nhận', variant: 'success' },
  REJECTED: { label: 'Đã loại', variant: 'muted' },
  MIXED: { label: 'Duyệt một phần', variant: 'neutral' },
};

const TONE_ORDER: Record<Tone, number> = { neg: 0, pos: 1, neutral: 2 };

/**
 * Gộp ý trùng từ mọi phản hồi. Thứ tự: chê trước (cần xử lý) → khen → trung lập; trong mỗi loại, ý nhiều khách
 * nhắc tới và có trích dẫn lên trước; nhóm đã loại xuống cuối.
 */
export function groupOpinions(result: OpinionsResult | undefined): OpinionGroup[] {
  const groups = new Map<string, OpinionGroup>();
  const statuses = new Map<string, Set<string>>();
  for (const r of result?.responses ?? [])
    for (const o of r.opinions) {
      const tone = toneOf(o.polarity);
      const key = `${o.target?.type ?? 'NONE'}:${o.target?.id ?? ''}:${o.aspect}:${tone}`;
      const g = groups.get(key) ?? {
        key,
        aspect: o.aspect,
        tone,
        target: o.target,
        ids: [],
        autoIds: [],
        feedbackIds: [],
        quotes: [],
        status: 'AUTO' as GroupStatus,
      };
      g.ids.push(o.id);
      if (o.reviewStatus === 'AUTO') g.autoIds.push(o.id);
      if (!g.feedbackIds.includes(r.feedbackId)) g.feedbackIds.push(r.feedbackId);
      const quote = o.quoteVi ?? o.quote;
      if (quote && !g.quotes.includes(quote)) g.quotes.push(quote);
      groups.set(key, g);
      statuses.set(key, (statuses.get(key) ?? new Set()).add(o.reviewStatus));
    }
  for (const g of groups.values()) {
    const set = statuses.get(g.key)!;
    g.status = set.size === 1 ? ([...set][0] as GroupStatus) : 'MIXED';
  }
  return [...groups.values()].sort(
    (a, b) =>
      Number(a.status === 'REJECTED') - Number(b.status === 'REJECTED') ||
      TONE_ORDER[a.tone] - TONE_ORDER[b.tone] ||
      b.feedbackIds.length - a.feedbackIds.length ||
      Number(!a.quotes.length) - Number(!b.quotes.length) ||
      a.ids[0]! - b.ids[0]!,
  );
}

export function countByTone(groups: OpinionGroup[]): Record<Tone | 'all', number> {
  return {
    all: groups.length,
    neg: groups.filter((g) => g.tone === 'neg').length,
    pos: groups.filter((g) => g.tone === 'pos').length,
    neutral: groups.filter((g) => g.tone === 'neutral').length,
  };
}
