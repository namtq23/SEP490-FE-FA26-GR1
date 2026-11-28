import { describe, expect, it } from 'vitest';
import type { AskCitation } from '../services/ai-qa.types';
import { answerParts, citationTitle, fileUrl, openAction, sourceLabel, warningTexts } from './answer';

const cite = (over: Partial<AskCitation>): AskCitation => ({
  n: 1,
  sourceType: 'CONTRACT_DOC',
  sourceId: 14,
  chunkId: 812,
  tool: null,
  title: 'HĐ FUR-2026-01',
  page: 4,
  quote: 'Compulsory Gala Dinner',
  validTo: '2027-03-31',
  ocr: false,
  open: { kind: 'DOCUMENT', sourceType: 'CONTRACT_DOC', sourceId: 14, page: 4 },
  ...over,
});

describe('câu trả lời có trích dẫn', () => {
  it('tách chữ và [n]; [n] không có trong trích dẫn giữ nguyên là chữ', () => {
    expect(answerParts('Có gala [1], giá 2.500.000 ₫ [2]. Xem [9].', [{ n: 1 }, { n: 2 }])).toEqual([
      { kind: 'text', text: 'Có gala ' },
      { kind: 'cite', n: 1 },
      { kind: 'text', text: ', giá 2.500.000 ₫ ' },
      { kind: 'cite', n: 2 },
      { kind: 'text', text: '. Xem [9].' },
    ]);
    expect(answerParts('Không có trích dẫn.', [])).toEqual([{ kind: 'text', text: 'Không có trích dẫn.' }]);
  });

  it('mở nguồn: tài liệu NCC qua API (kiểm quyền), Kho giá / quy tắc sang màn có sẵn', () => {
    expect(openAction(cite({}))).toEqual({ kind: 'api', sourceType: 'CONTRACT_DOC', sourceId: 14, page: 4 });
    expect(
      openAction(cite({ sourceType: 'PRICE_REPOSITORY', open: { kind: 'PRICE', servicePriceId: 552 } })),
    ).toEqual({ kind: 'route', path: '/rates' });
    expect(openAction(cite({ sourceType: 'PRICING_RULE', open: { kind: 'RULE', ruleId: 5 } }))).toEqual({
      kind: 'route',
      path: '/rules',
    });
  });

  it('PDF mở đúng trang; file khác giữ nguyên URL', () => {
    expect(fileUrl('https://res.cloudinary.com/x/hd.pdf', 4, 'application/pdf')).toBe(
      'https://res.cloudinary.com/x/hd.pdf#page=4',
    );
    expect(fileUrl('https://res.cloudinary.com/x/hd.docx', 4, null)).toBe(
      'https://res.cloudinary.com/x/hd.docx',
    );
    expect(fileUrl('https://res.cloudinary.com/x/hd.pdf', null, 'application/pdf')).toBe(
      'https://res.cloudinary.com/x/hd.pdf',
    );
  });

  it('nhãn nguồn và câu cảnh báo', () => {
    expect(sourceLabel('PRICE_REPOSITORY')).toBe('Kho giá');
    expect(citationTitle(cite({ sourceType: 'PRICE_REPOSITORY', title: 'Kho giá · Demo Transport' }))).toBe(
      'Kho giá · Demo Transport',
    );
    expect(citationTitle(cite({ title: 'HĐ FUR-2026-01 · Furama' }))).toBe(
      'Hợp đồng · HĐ FUR-2026-01 · Furama',
    );
    expect(warningTexts({ warnings: ['unverifiedNumbers', 'la'] })).toEqual([
      'Có số liệu chưa đối chiếu được với nguồn — kiểm lại trước khi dùng.',
    ]);
    expect(warningTexts({ warnings: ['outsideValidity'] })).toEqual([
      'Có nguồn không hiệu lực đúng ngày sử dụng — kiểm lại điều kiện của kỳ đó với bộ phận giá.',
    ]);
  });
});
