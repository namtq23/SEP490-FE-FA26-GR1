/** Dữ liệu và nhãn cho tab "Khách nói gì" của nhà cung cấp. */
export interface InsightQuote {
  feedbackId: number;
  quotationId: number;
  quote: string;
  quoteVi: string | null;
}
export interface Insight {
  marketSegment: { id: number; name: string };
  aspect: string;
  score: number;
  groupCount: number;
  confidence: string;
  quotes: InsightQuote[];
}
export interface ServiceTag {
  id: number;
  tag: string;
  source: string;
  status: string;
  evidence: string | null;
}

export const CONFIDENCE_LABEL: Record<string, string> = {
  STRONG: 'Tin cậy cao',
  MODERATE: 'Tin cậy vừa',
  WEAK: 'Ít dữ liệu',
};

export const TAG_STATUS: Record<string, { label: string; variant: 'success' | 'gold' | 'muted' }> = {
  CONFIRMED: { label: 'Đã duyệt', variant: 'success' },
  SUGGESTED: { label: 'Chờ duyệt', variant: 'gold' },
  REJECTED: { label: 'Đã loại', variant: 'muted' },
};

export const TAG_LABEL: Record<string, string> = {
  VEGETARIAN_OK: 'Có món chay',
  VEGAN_OK: 'Có món thuần chay',
  JAIN_OK: 'Phục vụ được khách Jain',
  HALAL: 'Halal',
  NO_PORK: 'Không thịt heo',
  NO_BEEF: 'Không thịt bò',
  SEAFOOD_HEAVY: 'Nhiều hải sản',
  SPICY: 'Nhiều món cay',
  CHINESE_CUISINE: 'Ẩm thực Trung Hoa',
  INDIAN_CUISINE: 'Ẩm thực Ấn Độ',
  UNVERIFIED_DIET: 'Chế độ ăn chưa xác minh',
  ELDERLY_FRIENDLY: 'Phù hợp khách lớn tuổi',
  KID_FRIENDLY: 'Phù hợp trẻ em',
  WALKING_HEAVY: 'Phải đi bộ nhiều',
  RELIGIOUS_SITE: 'Điểm tôn giáo',
  NIGHT_ACTIVITY: 'Hoạt động buổi tối',
  SHOPPING: 'Mua sắm',
};
export const tagLabel = (tag: string) => TAG_LABEL[tag] ?? tag;

/** Ngưỡng điểm (−1…1) để coi là khen / chê rõ ràng. */
const CLEAR = 0.3;
export type Tone = 'good' | 'bad' | 'mixed';
export const toneOf = (score: number): Tone => (score >= CLEAR ? 'good' : score <= -CLEAR ? 'bad' : 'mixed');
export const percent = (score: number) => `${score > 0 ? '+' : ''}${Math.round(score * 100)}%`;

export interface AspectGroup {
  aspect: string;
  rows: Insight[];
  worst: number;
}

/** Gom theo khía cạnh; khía cạnh có điểm thấp nhất lên trước để Sale thấy rủi ro trước. */
export function groupByAspect(items: Insight[]): AspectGroup[] {
  const map = new Map<string, Insight[]>();
  for (const r of items) map.set(r.aspect, [...(map.get(r.aspect) ?? []), r]);
  return [...map.entries()]
    .map(([aspect, rows]) => ({
      aspect,
      rows: [...rows].sort((a, b) => a.score - b.score),
      worst: Math.min(...rows.map((r) => r.score)),
    }))
    .sort((a, b) => a.worst - b.worst);
}

/** Câu trích không trùng nội dung, kèm thị trường đã nói. */
export function uniqueQuotes(rows: Insight[]) {
  const seen = new Set<string>();
  const out: (InsightQuote & { market: string; tone: Tone })[] = [];
  for (const r of rows)
    for (const q of r.quotes) {
      const key = (q.quoteVi ?? q.quote).trim().toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ ...q, market: r.marketSegment.name, tone: toneOf(r.score) });
    }
  return out;
}

/** Điểm khen / chê rõ (bỏ dòng ít dữ liệu) để tóm tắt nhanh đầu thẻ. */
export function highlights(items: Insight[], tone: 'good' | 'bad', limit = 4) {
  return items
    .filter((r) => r.confidence !== 'WEAK' && toneOf(r.score) === tone)
    .sort((a, b) => (tone === 'good' ? b.score - a.score : a.score - b.score))
    .slice(0, limit);
}
