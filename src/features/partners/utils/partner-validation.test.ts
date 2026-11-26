import { describe, expect, it } from 'vitest';
import {
  suggestPartnerCode,
  validatePartnerCode,
  validatePartnerEmail,
  validatePartnerPhone,
} from './partner-validation';

describe('partner-validation', () => {
  it('suggests partner code from name and optional country', () => {
    expect(suggestPartnerCode('Happy Travel', 'TW')).toBe('TW-HT');
    expect(suggestPartnerCode('Đại lý Á Châu')).toBe('DLAC');
  });

  it('validates partner code and email', () => {
    expect(validatePartnerCode('TW-HT_01')).toBeUndefined();
    expect(validatePartnerCode('TW HT')).toBeDefined();
    expect(validatePartnerEmail('')).toBeUndefined();
    expect(validatePartnerEmail('invalid-email')).toBeDefined();
    expect(validatePartnerEmail('agent@travel.tw')).toBeUndefined();
  });

  it('validates phone numbers per country (TW, CN, SG, HK)', () => {
    expect(validatePartnerPhone('+886 912 345 678', 'TW')).toBeUndefined();
    expect(validatePartnerPhone('0912345678', 'TW')).toBeUndefined();
    expect(validatePartnerPhone('13800138000', 'TW')).toBeDefined();

    expect(validatePartnerPhone('+86 138 0013 8000', 'CN')).toBeUndefined();
    expect(validatePartnerPhone('12345678901', 'CN')).toBeDefined();

    expect(validatePartnerPhone('+65 9123 4567', 'SG')).toBeUndefined();
    expect(validatePartnerPhone('12345678', 'SG')).toBeDefined();

    expect(validatePartnerPhone('+852 9123 4567', 'HK')).toBeUndefined();
    expect(validatePartnerPhone('12345678', 'HK')).toBeDefined();
  });
});
