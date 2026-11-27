import type { BackendQuotationDetail } from '../services/quotation-detail.api';
import type { PrintLanguage } from '../services/quotation.types';
import { PRINT_LABELS, type PrintLabels } from './print-labels';

/**
 * Điều khoản gửi khách do Sale soạn (#176), lưu qua PUT /quotations/:id/terms theo từng ngôn ngữ.
 * INCLUSION cộng thêm vào danh sách "Bao gồm" tự sinh; EXCLUSION thay danh sách "Không bao gồm";
 * các loại còn lại in ở khối "Hiệu lực & điều kiện", mỗi dòng có nhãn loại ở đầu.
 */
export const TERM_TYPES = [
  {
    type: 'INCLUSION',
    label: 'Đã bao gồm (thêm)',
    hint: 'In thêm vào danh sách "Bao gồm" tự sinh từ dịch vụ. Vd: Đã bao gồm VAT; Nước suối mỗi ngày.',
  },
  {
    type: 'EXCLUSION',
    label: 'Không bao gồm',
    hint: 'Thay toàn bộ danh sách "Không bao gồm". Vd: Tiền tip HDV và tài xế 5 USD/khách/ngày.',
  },
  { type: 'PAYMENT', label: 'Thanh toán & đặt cọc', hint: 'Vd: Đặt cọc 30% khi xác nhận.' },
  { type: 'CANCELLATION', label: 'Huỷ tour', hint: 'Vd: Huỷ trong 7 ngày trước ngày đến: phí 50%.' },
  { type: 'CHILD', label: 'Chính sách trẻ em', hint: 'Vd: Trẻ 3–6 tuổi không giường: 50% giá người lớn.' },
  { type: 'GIFT', label: 'Quà tặng', hint: 'Vd: Mỗi ngày một chai nước suối, một nón lá.' },
  { type: 'NOTE', label: 'Ghi chú khác', hint: 'Vd: Giá có thể thay đổi vào dịp lễ.' },
] as const;

export type TermType = (typeof TERM_TYPES)[number]['type'];
export type TermDraft = Record<TermType, string[]>;

const ofLang = (detail: Pick<BackendQuotationDetail, 'terms'>, lang: PrintLanguage) =>
  detail.terms.filter((t) => t.languageCode.toLowerCase().startsWith(lang));

const empty = (): TermDraft => ({
  INCLUSION: [],
  EXCLUSION: [],
  PAYMENT: [],
  CANCELLATION: [],
  CHILD: [],
  GIFT: [],
  NOTE: [],
});

/** Mặc định cho ngôn ngữ chưa có điều khoản nào: đúng những dòng bản in đang dùng, để Sale sửa từ đó. */
export function defaultTerms(lang: PrintLanguage): TermDraft {
  const L = PRINT_LABELS[lang];
  const [, payment, note] = L.terms('');
  return { ...empty(), EXCLUSION: [...L.notIncludedItems, L.visaFees], PAYMENT: [payment], NOTE: [note] };
}

/** Bản nháp cho form: điều khoản đã lưu của ngôn ngữ; chưa có thì mặc định. */
export function termDraft(detail: Pick<BackendQuotationDetail, 'terms'>, lang: PrintLanguage): TermDraft {
  const saved = ofLang(detail, lang);
  if (!saved.length) return defaultTerms(lang);
  const draft = empty();
  for (const t of saved) {
    const type = (TERM_TYPES.some((x) => x.type === t.termType) ? t.termType : 'NOTE') as TermType;
    draft[type].push(t.content);
  }
  return draft;
}

/** Thân PUT /terms: giữ nguyên ngôn ngữ khác, thay điều khoản của `lang`. */
export function termsPayload(
  detail: Pick<BackendQuotationDetail, 'terms'>,
  lang: PrintLanguage,
  draft: TermDraft,
): { termType: string; content: string; languageCode: string }[] {
  const others = detail.terms.filter((t) => !t.languageCode.toLowerCase().startsWith(lang));
  const mine = TERM_TYPES.flatMap(({ type }) =>
    draft[type]
      .map((c) => c.trim())
      .filter(Boolean)
      .map((content) => ({ termType: type, content, languageCode: lang })),
  );
  return [...others, ...mine];
}

/** Phần điều khoản của bản in. Chưa lưu gì cho ngôn ngữ này → giữ đúng bản in cũ. */
export function printTerms(
  detail: Pick<BackendQuotationDetail, 'terms'>,
  lang: PrintLanguage,
  L: PrintLabels,
  validUntil: string,
): { extraIncluded: string[]; notIncluded: string[] | null; terms: string[] } {
  const saved = ofLang(detail, lang);
  const defaults = L.terms(validUntil);
  if (!saved.length) return { extraIncluded: [], notIncluded: null, terms: defaults };
  const pick = (type: string) => saved.filter((t) => t.termType === type).map((t) => t.content);
  const exclusions = pick('EXCLUSION');
  const labelled = saved
    .filter((t) => t.termType !== 'INCLUSION' && t.termType !== 'EXCLUSION')
    .map((t) => {
      const label = L.termTypes[t.termType as keyof PrintLabels['termTypes']];
      return label ? `${label}: ${t.content}` : t.content;
    });
  return {
    extraIncluded: pick('INCLUSION'),
    notIncluded: exclusions.length ? exclusions : null,
    // Dòng hiệu lực luôn tự sinh theo ngày hết hạn của báo giá.
    terms: [defaults[0], ...labelled],
  };
}
