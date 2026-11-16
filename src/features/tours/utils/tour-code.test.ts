import { describe, expect, it } from 'vitest';
import { baseName, copyInfo } from './tour-code';

describe('tour codes', () => {
  it('reads the original tour of a copy', () => {
    expect(copyInfo('TM-0131-BS2')).toEqual({ rootCode: 'TM-0131', rootId: 131, copyNo: 2 });
    expect(copyInfo('TM-0131')).toBeNull();
    expect(copyInfo('T-3db67605-1dcf')).toBeNull();
  });
  it('strips copy and tier suffixes for name suggestions', () => {
    expect(baseName('Huế – Đà Nẵng 3N2Đ Normal – Bản sao 1')).toBe('Huế – Đà Nẵng 3N2Đ');
    expect(baseName('Huế 3N2Đ Premium (bản sao)')).toBe('Huế 3N2Đ');
    expect(baseName('Hà Nội 2N1Đ')).toBe('Hà Nội 2N1Đ');
  });
});
