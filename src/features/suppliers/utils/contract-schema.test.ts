import { describe, expect, it } from 'vitest';
import type { Department } from '@/types/common';
import {
  annualContractEnd,
  contractKindsFor,
  contractSchema,
  suggestContractCode,
  type ContractFormValues,
} from './contract-schema';

describe('hiệu lực đủ 12 tháng', () => {
  it('kết thúc một ngày trước ngày kỷ niệm và xử lý ngày nhuận', () => {
    expect(annualContractEnd('2026-11-30')).toBe('2027-11-29');
    expect(annualContractEnd('2028-02-29')).toBe('2029-02-28');
    expect(annualContractEnd('')).toBe('');
  });
});

const valid: ContractFormValues = {
  code: 'HGD-2026-01',
  kind: 'ANNUAL',
  validFrom: '2026-01-01',
  validTo: '2026-12-31',
  negotiating: false,
  file: null,
  note: '',
};

const codeError = (code: string) => {
  const res = contractSchema.safeParse({ ...valid, code });
  return res.success ? undefined : res.error.issues.find((i) => i.path[0] === 'code')?.message;
};

describe('Số HĐ <mã NCC>-<năm>-<NN>', () => {
  it('nhận mã đúng quy ước, kể cả HĐ thứ 100+', () => {
    expect(codeError('HGD-2026-01')).toBeUndefined();
    expect(codeError('BBS-2027-12')).toBeUndefined();
    expect(codeError('MTL-2026-101')).toBeUndefined();
  });

  it('từ chối mã thiếu năm, sai thứ tự, chữ thường hay quá nhiều đoạn', () => {
    for (const code of ['HGD-01', 'HGD-2026', '2026-HGD-01', 'hgd-2026-01', 'HGD-2026-01-A', 'HGD-26-01']) {
      expect(codeError(code), code).toMatch(/mã NCC/);
    }
  });

  it('gợi ý mã theo mã NCC, năm và số thứ tự đệm 0', () => {
    expect(suggestContractCode('hgd', 2026)).toBe('HGD-2026-01');
    expect(suggestContractCode('BBS', 2027, 8)).toBe('BBS-2027-08');
    expect(suggestContractCode('MTL', 2026, 101)).toBe('MTL-2026-101');
  });
});

describe('loại HĐ theo bộ phận', () => {
  const CATALOG = [
    { code: 'ANNUAL', name: 'HĐ năm', isAddendum: false },
    { code: 'SEASONAL', name: 'HĐ mùa', isAddendum: false },
    { code: 'PRINCIPLE', name: 'HĐ nguyên tắc', isAddendum: false },
    { code: 'OFFER', name: 'Phụ lục offer', isAddendum: true },
    { code: 'LEGACY', name: 'Loại cũ', isAddendum: false, disabled: true },
  ];
  const codes = (department: Department | null, current?: string) =>
    contractKindsFor(CATALOG, department, current).map((k) => k.code);

  it('chỉ Lưu trú chọn được HĐ nguyên tắc', () => {
    expect(codes('accommodation')).toContain('PRINCIPLE');
    expect(codes('vehicle_visa')).toEqual(['ANNUAL', 'SEASONAL']);
    expect(codes(null)).not.toContain('PRINCIPLE');
  });

  it('bỏ loại phụ lục và loại đã khoá khỏi form HĐ', () => {
    expect(codes('accommodation')).not.toContain('OFFER');
    expect(codes('accommodation')).not.toContain('LEGACY');
  });

  it('giữ loại cũ của HĐ đang sửa để không âm thầm đổi khi lưu lại', () => {
    expect(codes('vehicle_visa', 'PRINCIPLE')).toEqual(['ANNUAL', 'SEASONAL', 'PRINCIPLE']);
    expect(codes('accommodation', 'LEGACY')).toContain('LEGACY');
  });
});
