import { describe, expect, it } from 'vitest';
import { PRINT_LABELS } from './print-labels';
import { defaultTerms, printTerms, termDraft, termsPayload } from './quote-terms';

const L = PRINT_LABELS.vi;

describe('printTerms', () => {
  it('chưa lưu điều khoản cho ngôn ngữ → giữ bản in mặc định', () => {
    const out = printTerms(
      { terms: [{ termType: 'NOTE', content: 'x', languageCode: 'en' }] },
      'vi',
      L,
      '31/12/2026',
    );
    expect(out).toEqual({ extraIncluded: [], notIncluded: null, terms: L.terms('31/12/2026') });
  });

  it('điều khoản Sale soạn: bao gồm thêm, thay không bao gồm, có nhãn loại, luôn giữ dòng hiệu lực', () => {
    const out = printTerms(
      {
        terms: [
          { termType: 'INCLUSION', content: 'Đã bao gồm VAT', languageCode: 'vi' },
          { termType: 'EXCLUSION', content: 'Tiền tip', languageCode: 'vi' },
          { termType: 'PAYMENT', content: 'Đặt cọc 50%', languageCode: 'vi' },
          { termType: 'LEGACY', content: 'Dòng cũ', languageCode: 'vi' },
        ],
      },
      'vi',
      L,
      '31/12/2026',
    );
    expect(out.extraIncluded).toEqual(['Đã bao gồm VAT']);
    expect(out.notIncluded).toEqual(['Tiền tip']);
    expect(out.terms).toEqual([L.terms('31/12/2026')[0], 'Thanh toán: Đặt cọc 50%', 'Dòng cũ']);
  });
});

describe('termDraft / termsPayload', () => {
  it('chưa có gì → bản nháp mặc định gồm dòng đặt cọc đang in', () => {
    const draft = termDraft({ terms: [] }, 'vi');
    expect(draft).toEqual(defaultTerms('vi'));
    expect(draft.PAYMENT[0]).toContain('Đặt cọc 30%');
  });

  it('lưu một ngôn ngữ giữ nguyên ngôn ngữ khác, bỏ dòng trống', () => {
    const detail = {
      terms: [
        { termType: 'NOTE', content: 'cũ', languageCode: 'vi' },
        { termType: 'NOTE', content: 'en note', languageCode: 'en' },
      ],
    };
    const draft = { ...termDraft(detail, 'vi'), INCLUSION: ['Đã bao gồm VAT', '  '], NOTE: [] };
    expect(termsPayload(detail, 'vi', draft)).toEqual([
      { termType: 'NOTE', content: 'en note', languageCode: 'en' },
      { termType: 'INCLUSION', content: 'Đã bao gồm VAT', languageCode: 'vi' },
    ]);
  });
});
