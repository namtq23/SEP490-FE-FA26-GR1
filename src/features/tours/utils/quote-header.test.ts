import { describe, expect, it } from 'vitest';
import { parseDecimal, validateQuoteHeader, type QuoteHeaderInput } from './quote-header';

const ok: QuoteHeaderInput = {
  partnerId: 1,
  segmentId: 5,
  startDate: '2026-12-10',
  paying: 20,
  foc: 1,
  exchangeRate: '25400',
  markupPercent: '15',
  singleRoomSupplement: '',
  validUntil: '2026-11-30',
  today: '2026-11-17',
};

describe('parseDecimal', () => {
  it('reads plain and comma decimals, rejects text', () => {
    expect(parseDecimal(' 45,5 ')).toBe(45.5);
    expect(parseDecimal('')).toBeNull();
    expect(parseDecimal('45k')).toBeNaN();
    expect(parseDecimal('1e3')).toBeNaN();
  });
});

describe('validateQuoteHeader', () => {
  it('accepts a complete header with no single supplement', () => {
    expect(validateQuoteHeader(ok)).toEqual({});
  });
  it('checks the single-room supplement', () => {
    const v = (s: string) => validateQuoteHeader({ ...ok, singleRoomSupplement: s }).singleRoomSupplement;
    expect(v('45')).toBeUndefined();
    expect(v('45,25')).toBeUndefined();
    expect(v('abc')).toMatch('phải là số');
    expect(v('-5')).toMatch('âm');
    expect(v('1.234')).toMatch('2 chữ số');
    expect(v('200000')).toMatch('quá lớn');
  });
  it('catches a thousands-separated exchange rate and bad markup', () => {
    expect(validateQuoteHeader({ ...ok, exchangeRate: '25.400' }).exchangeRate).toMatch('quá nhỏ');
    expect(validateQuoteHeader({ ...ok, exchangeRate: '' }).exchangeRate).toBeDefined();
    expect(validateQuoteHeader({ ...ok, markupPercent: '1200' }).markupPercent).toBeDefined();
  });
  it('requires partner, segment, dates and valid guest counts', () => {
    const e = validateQuoteHeader({
      ...ok,
      partnerId: undefined,
      segmentId: null,
      startDate: '',
      paying: 0,
      foc: null,
      validUntil: '2026-11-01',
    });
    expect(Object.keys(e).sort()).toEqual(['foc', 'partner', 'paying', 'segment', 'startDate', 'validUntil']);
    expect(validateQuoteHeader({ ...ok, startDate: '2026-11-01' }).startDate).toMatch('từ hôm nay');
  });
});
