import { describe, expect, it } from 'vitest';
import {
  caretAfterDigits,
  digitsBefore,
  formatMoneyInput,
  moneyToInput,
  parseMoneyInput,
} from './money-input';

describe('formatMoneyInput', () => {
  it('ngăn nghìn bằng dấu chấm khi gõ VND, bỏ ký tự lạ và số 0 đầu', () => {
    expect(formatMoneyInput('1250000', 'VND')).toBe('1.250.000');
    expect(formatMoneyInput('001.25a0.000', 'VND')).toBe('1.250.000');
    expect(formatMoneyInput('', 'VND')).toBe('');
  });

  it('VND không nhận phần lẻ', () => {
    expect(formatMoneyInput('1250,5', 'VND')).toBe('12.505');
  });

  it('USD giữ dấu phẩy đang gõ dở và tối đa 2 số lẻ', () => {
    expect(formatMoneyInput('1234,', 'USD')).toBe('1.234,');
    expect(formatMoneyInput('1234,567', 'USD')).toBe('1.234,56');
    expect(formatMoneyInput(',5', 'USD')).toBe('0,5');
  });

  it('giữ dấu âm', () => {
    expect(formatMoneyInput('-1500', 'VND')).toBe('-1.500');
  });
});

describe('parseMoneyInput', () => {
  it('đổi chữ hiển thị về số', () => {
    expect(parseMoneyInput('1.250.000', 'VND')).toBe(1250000);
    expect(parseMoneyInput('1.234,56', 'USD')).toBe(1234.56);
    expect(parseMoneyInput('-1.500', 'VND')).toBe(-1500);
  });

  it('trống → null', () => {
    expect(parseMoneyInput('', 'USD')).toBeNull();
    expect(parseMoneyInput('-', 'USD')).toBeNull();
  });
});

describe('moneyToInput', () => {
  it('định dạng số từ API', () => {
    expect(moneyToInput(1250000, 'VND')).toBe('1.250.000');
    expect(moneyToInput(507.5, 'USD')).toBe('507,5');
    expect(moneyToInput(null, 'USD')).toBe('');
  });
});

describe('vị trí con trỏ', () => {
  it('giữ con trỏ sau cùng số chữ số khi chèn dấu chấm', () => {
    // Gõ "1250" với con trỏ cuối → "1.250": vẫn đứng cuối.
    const count = digitsBefore('1250', 4);
    expect(caretAfterDigits('1.250', count)).toBe(5);
    // Con trỏ sau "12" trong "1250" → sau "1.2" trong "1.250".
    expect(caretAfterDigits('1.250', digitsBefore('1250', 2))).toBe(3);
  });
});
