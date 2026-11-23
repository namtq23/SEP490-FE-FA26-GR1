import { describe, expect, it } from 'vitest';
import {
  contractBadgeSuffix,
  contractDaysLeft,
  contractSelectable,
  contractStatus,
  pickCurrentContract,
} from './contract-status';
import {
  contractSchema,
  describeContractFile,
  formatFileSize,
  toContractInput,
  toContractValues,
} from './contract-schema';
import { formatApiScale, supplierScale } from './supplier-scale';

describe('Trạng thái HĐ giá', () => {
  const today = '2026-10-06';
  it('tính từ ngày: đàm phán, hiệu lực, sắp hết hạn (≤30 ngày), hết hạn', () => {
    expect(contractStatus({ negotiating: true, validTo: '2027-11-30' }, today)).toBe('negotiating');
    expect(contractStatus({ negotiating: false, validTo: '2027-09-30' }, today)).toBe('active');
    expect(contractStatus({ negotiating: false, validTo: '2026-10-31' }, today)).toBe('expiring');
    expect(contractStatus({ negotiating: false, validTo: '2026-11-05' }, today)).toBe('expiring');
    expect(contractStatus({ negotiating: false, validTo: '2026-11-06' }, today)).toBe('active');
    expect(contractStatus({ negotiating: false, validTo: today }, today)).toBe('expiring');
    expect(contractStatus({ negotiating: false, validTo: '2026-10-05' }, today)).toBe('expired');
    expect(contractDaysLeft({ validTo: '2026-10-31' }, today)).toBe(25);
  });

  it('badge "còn n ngày" chỉ khi Sắp hết hạn; HĐ Hết hạn không chọn được', () => {
    expect(contractBadgeSuffix({ status: 'expiring', daysLeft: 24 })).toBe('· còn 24 ngày');
    expect(contractBadgeSuffix({ status: 'active', daysLeft: 300 })).toBeUndefined();
    expect(contractSelectable('expired')).toBe(false);
    expect(contractSelectable('negotiating')).toBe(true);
  });

  it('HĐ hiện hành: hiệu lực/sắp hết hạn > đàm phán > hết hạn, hết hạn muộn nhất trước', () => {
    const c = (status: 'active' | 'expiring' | 'negotiating' | 'expired', validTo: string) => ({
      status,
      validTo,
    });
    expect(pickCurrentContract([c('expired', '2026-09-30'), c('negotiating', '2027-10-31')])?.status).toBe(
      'negotiating',
    );
    expect(pickCurrentContract([c('negotiating', '2027-10-31'), c('expiring', '2026-10-31')])?.status).toBe(
      'expiring',
    );
    expect(pickCurrentContract([c('active', '2027-06-30'), c('active', '2027-09-30')])?.validTo).toBe(
      '2027-09-30',
    );
    expect(pickCurrentContract([])).toBeNull();
  });
});

describe('Form HĐ giá (ContractForm)', () => {
  const values = {
    ...toContractValues(),
    code: 'STT-2026-03',
    validFrom: '2026-10-01',
    validTo: '2027-09-30',
  };
  it('hợp lệ → input; đến < từ báo lỗi dưới trường', () => {
    expect(contractSchema.safeParse(values).success).toBe(true);
    expect(toContractInput({ ...values, note: ' ' }, 'sup-sontra')).toMatchObject({
      supplierId: 'sup-sontra',
      negotiating: false,
      note: undefined,
      file: undefined,
    });
    const bad = contractSchema.safeParse({ ...values, validTo: '2026-09-01' });
    expect(bad.success ? null : bad.error.issues[0]).toMatchObject({
      path: ['validTo'],
      message: 'Ngày hết hiệu lực phải sau ngày bắt đầu',
    });
  });

  it('file scan: PDF/ảnh ≤ 20MB, lưu tên + dung lượng', () => {
    expect(describeContractFile({ name: 'STT.pdf', size: 2_400_000, type: 'application/pdf' })).toMatchObject(
      {
        name: 'STT.pdf',
        pages: 12,
        mimeType: 'application/pdf',
      },
    );
    expect(describeContractFile({ name: 'a.docx', size: 10, type: 'application/msword' })).toBe(
      'Chỉ nhận PDF hoặc ảnh JPG/PNG',
    );
    expect(describeContractFile({ name: 'big.pdf', size: 21 * 1024 * 1024, type: 'application/pdf' })).toBe(
      'File tối đa 20MB',
    );
    expect(formatFileSize(2_516_582)).toBe('2,4 MB');
    expect(formatFileSize(860 * 1024)).toBe('860 KB');
  });
});

describe('Hạng / quy mô NCC', () => {
  const route = (seats: 16 | 29 | 45, active = true) => ({
    id: `r${seats}`,
    supplierId: 's',
    type: 'vehicle' as const,
    code: `R${seats}`,
    name: 'Tuyến',
    active,
    sortOrder: 1,
    standardKm: 30,
    standardHours: 1,
    seats,
  });
  it('xe: loại ghế các tuyến còn dùng; khách sạn: hạng sao', () => {
    expect(supplierScale('vehicle', [route(45), route(16), route(29), route(16)])).toBe('16/29/45 chỗ');
    expect(supplierScale('vehicle', [route(45, false)])).toBe('—');
    expect(supplierScale('hotel', [], '5★ quốc tế')).toBe('5★ quốc tế');
  });
});

describe('Hạng / quy mô NCC từ API', () => {
  const empty = {
    starRating: null,
    starTierName: null,
    seatCapacities: [],
    mealPrice: null,
    ticketTypes: [],
    visaTypes: [],
  };
  it('định dạng giống bản mock theo loại NCC', () => {
    expect(formatApiScale('hotel', { ...empty, starRating: 5, starTierName: '5★ quốc tế' })).toBe(
      '5★ quốc tế',
    );
    expect(formatApiScale('hotel', { ...empty, starRating: 4 })).toBe('4★');
    expect(formatApiScale('vehicle', { ...empty, seatCapacities: [16, 29, 45] })).toBe('16/29/45 chỗ');
    expect(
      formatApiScale('restaurant', { ...empty, mealPrice: { min: 8, max: 25, currencyCode: 'USD' } }),
    ).toBe('suất 8–25 US$');
    expect(formatApiScale('attraction', { ...empty, ticketTypes: ['Người lớn', 'Trẻ em', 'Cao tuổi'] })).toBe(
      'người lớn + trẻ em +1',
    );
    expect(formatApiScale('visa', { ...empty, visaTypes: ['Visa đoàn'] })).toBe('Visa đoàn');
  });
  it('chưa có dữ liệu → —', () => {
    expect(formatApiScale('vehicle', empty)).toBe('—');
    expect(formatApiScale('hotel', undefined)).toBe('—');
  });
});
