import type { AskCitation, AskResult } from '../services/ai-qa.types';
import { OPENABLE_SOURCE_TYPES } from '../services/ai-qa.types';

export type AnswerPart = { kind: 'text'; text: string } | { kind: 'cite'; n: number };

/** "Có gala [1], giá 2.500.000 ₫ [2]." → chữ xen số trích dẫn bấm được; [n] không có trong trích dẫn giữ nguyên chữ. */
export function answerParts(answer: string, citations: Pick<AskCitation, 'n'>[]): AnswerPart[] {
  const valid = new Set(citations.map((c) => c.n));
  const parts: AnswerPart[] = [];
  let last = 0;
  for (const m of answer.matchAll(/\[(\d+)\]/g)) {
    const n = Number(m[1]);
    if (!valid.has(n)) continue;
    const at = m.index ?? 0;
    if (at > last) parts.push({ kind: 'text', text: answer.slice(last, at) });
    parts.push({ kind: 'cite', n });
    last = at + m[0].length;
  }
  if (last < answer.length) parts.push({ kind: 'text', text: answer.slice(last) });
  return parts;
}

/** Cách mở một trích dẫn: gọi API mở nguồn (có kiểm quyền) hoặc sang màn sẵn có (Kho giá, quy tắc giá). */
export type OpenAction =
  | { kind: 'api'; sourceType: string; sourceId: number; page: number | null }
  | { kind: 'route'; path: string };

export function openAction(c: AskCitation): OpenAction {
  if ((OPENABLE_SOURCE_TYPES as readonly string[]).includes(c.sourceType))
    return { kind: 'api', sourceType: c.sourceType, sourceId: c.sourceId, page: c.page };
  if (c.open.kind === 'RULE') return { kind: 'route', path: '/rules' };
  return { kind: 'route', path: '/rates' };
}

/** URL file gốc mở ở tab mới, nhảy đúng trang với PDF. */
export function fileUrl(url: string, page: number | null, mime: string | null): string {
  return page && (mime === 'application/pdf' || /\.pdf(\?|$)/i.test(url)) ? `${url}#page=${page}` : url;
}

const SOURCE_LABEL: Record<string, string> = {
  CONTRACT_DOC: 'Hợp đồng',
  ADDENDUM_DOC: 'Phụ lục',
  PRICE_SHEET_DOC: 'Bảng giá NCC',
  SERVICE_CONDITION: 'Điều kiện giá',
  SURVEY_NOTE: 'Khảo sát',
  FEEDBACK_COMMENT: 'Phản hồi khách',
  VISA_NOTE: 'Visa',
  PRICE_REPOSITORY: 'Kho giá',
  PRICING_RULE: 'Quy tắc giá',
};
export const sourceLabel = (sourceType: string) => SOURCE_LABEL[sourceType] ?? sourceType;

/** "Kho giá · Furama · Deluxe" — thêm nhãn loại nguồn chỉ khi tiêu đề chưa có sẵn nhãn đó. */
export function citationTitle(c: Pick<AskCitation, 'sourceType' | 'title'>): string {
  const label = sourceLabel(c.sourceType);
  return c.title.toLowerCase().startsWith(label.toLowerCase()) ? c.title : `${label} · ${c.title}`;
}

const WARNING_TEXT: Record<string, string> = {
  unverifiedNumbers: 'Có số liệu chưa đối chiếu được với nguồn — kiểm lại trước khi dùng.',
  mayBeIncomplete: 'Hỏi trên nhiều nhà cung cấp: câu trả lời có thể chưa đủ.',
  outsideValidity:
    'Có nguồn không hiệu lực đúng ngày sử dụng — kiểm lại điều kiện của kỳ đó với bộ phận giá.',
};
export const warningTexts = (r: Pick<AskResult, 'warnings'>) =>
  r.warnings.map((w) => WARNING_TEXT[w]).filter((t): t is string => !!t);
