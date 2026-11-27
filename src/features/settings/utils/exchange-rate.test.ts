import { describe, expect, it } from 'vitest';
import type { ExchangeRatePeriod } from '../services/exchange-rates.api';
import { coverageWarning, parseRate, periodState, validateRateForm } from './exchange-rate';

const period = (validFrom: string, validTo: string): ExchangeRatePeriod => ({
  id: 1,
  rate: 25400,
  validFrom,
  validTo,
  note: null,
  updatedByName: null,
  updatedAt: '2026-11-01T00:00:00Z',
});

describe('exchange rate utils', () => {
  it('parses rates written with thousand separators', () => {
    expect(parseRate('25.400')).toBe(25400);
    expect(parseRate('25 400')).toBe(25400);
    expect(parseRate('25400,5')).toBe(25400.5);
    expect(parseRate('')).toBeNull();
    expect(parseRate('abc')).toBeNaN();
  });

  it('classifies periods against today', () => {
    expect(periodState(period('2026-11-01', '2026-11-30'), '2026-11-27')).toBe('current');
    expect(periodState(period('2026-12-01', '2026-12-31'), '2026-11-27')).toBe('upcoming');
    expect(periodState(period('2026-10-01', '2026-10-31'), '2026-11-27')).toBe('past');
  });

  it('validates the form and builds the input', () => {
    expect(
      validateRateForm({ rate: '25.4', validFrom: '2026-12-01', validTo: '2026-12-31', note: '' }).errors
        .rate,
    ).toBeDefined();
    expect(
      validateRateForm({ rate: '25400', validFrom: '2026-12-31', validTo: '2026-12-01', note: '' }).errors
        .validTo,
    ).toBeDefined();
    expect(
      validateRateForm({ rate: '25.400', validFrom: '2026-12-01', validTo: '2026-12-31', note: ' ' }).input,
    ).toEqual({ rate: 25400, validFrom: '2026-12-01', validTo: '2026-12-31', note: null });
  });

  it('warns when today is uncovered or the last period ends soon', () => {
    expect(coverageWarning([], '2026-11-27')).toMatch(/chưa có tỷ giá/);
    expect(coverageWarning([period('2026-11-01', '2026-11-30')], '2026-11-27')).toMatch(/3 ngày/);
    expect(coverageWarning([period('2026-11-01', '2026-12-31')], '2026-11-27')).toBeNull();
  });
});
