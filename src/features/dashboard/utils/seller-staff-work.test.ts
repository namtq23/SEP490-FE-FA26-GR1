import { describe, expect, it } from 'vitest';
import { departuresLink, sellerWork, type QuoteFact } from './seller-work';
import { findMissingSheets, staffWork, type ContractFact, type SheetFact } from './staff-work';

const DAY = '2026-10-06';

const quote = (over: Partial<QuoteFact>): QuoteFact => ({
  id: 'q',
  code: 'BG-2026-0001',
  revision: 0,
  partnerName: 'Formosa Travel',
  tourName: 'Hà Nội – Hạ Long 5N4Đ',
  status: 'draft',
  departureDate: '2026-12-10',
  pax: 20,
  groupFoc: 1,
  updatedAt: '2026-10-05T07:05:00.000Z',
  pricePerPaxUsd: 507.5,
  ...over,
});

describe('Việc của tôi — Sale', () => {
  const quotes = [
    quote({ id: 'd1', marginWarning: 'Lãi gộp 11,9% — dưới sàn 12% · cần +0,46 US$/pax' }),
    quote({ id: 'd2', departureDate: '2027-03-01' }),
    quote({ id: 's1', status: 'sent', sentAt: '2026-10-01T09:30:00.000Z', code: 'BG-2026-0138' }),
    quote({ id: 's2', status: 'sent', sentAt: '2026-09-20T09:30:00.000Z' }),
    quote({ id: 'c1', status: 'confirmed', departureDate: '2026-10-22' }),
    quote({ id: 'c2', status: 'confirmed', departureDate: '2026-11-18' }),
    quote({ id: 'x1', status: 'cancelled' }),
  ];
  const { todo, departures } = sellerWork(quotes, DAY);

  it('nháp + đã gửi chờ phản hồi, sắp theo khẩn cấp; đi thẳng tới báo giá', () => {
    expect(todo.map((t) => t.id)).toEqual(['qs-s2', 'qs-s1', 'qd-d1', 'qd-d2']);
    expect(todo[0]).toMatchObject({
      urgency: 'danger',
      reason: expect.stringContaining('chờ phản hồi 16 ngày'),
    });
    const draft = todo.find((t) => t.id === 'qd-d1')!;
    expect(draft).toMatchObject({
      urgency: 'warning',
      warning: expect.stringContaining('dưới sàn 12%'),
      action: { to: '/quotes/d1' },
    });
    expect(todo.find((t) => t.id === 'qd-d2')?.urgency).toBe('normal');
    const sent = todo.find((t) => t.id === 'qs-s1')!;
    expect(sent.reason).toBe('Gửi 01/10/2026 · chờ phản hồi 5 ngày · 20+1 khách · 507,50 US$/pax');
    expect(sent.confirmQuote).toEqual({ id: 's1', code: 'BG-2026-0138', partnerName: 'Formosa Travel' });
  });

  it('đoàn sắp khởi hành = Đã xác nhận, trong 30 ngày tới', () => {
    expect(departures.map((d) => [d.id, d.daysLeft])).toEqual([['c1', 16]]);
    expect(departuresLink(DAY)).toBe('/quotes?status=confirmed&from=2026-10-06&to=2026-11-05');
  });
});

const sheet = (over: Partial<SheetFact>): SheetFact => ({
  id: 'sh',
  supplierName: 'Bamboo Sapa',
  seasonName: 'Thu–Đông 2026',
  status: 'draft',
  createdBy: 'u-lan',
  updatedAt: '2026-10-02T02:15:00.000Z',
  filled: 7,
  total: 12,
  ...over,
});

const contract = (over: Partial<ContractFact>): ContractFact => ({
  id: 'ct',
  code: 'FUR-2026-07',
  supplierId: 'sup-furama',
  supplierName: 'Furama Resort Đà Nẵng',
  status: 'active',
  validFrom: '2026-10-01',
  validTo: '2027-09-30',
  ...over,
});

const SEASONS = [
  { id: 'td25', name: 'Thu–Đông 2025', startDate: '2025-10-01', endDate: '2025-12-19' },
  { id: 'td26', name: 'Thu–Đông 2026', startDate: '2026-10-01', endDate: '2026-12-19' },
  { id: 'tet27', name: 'Cao điểm Noel–Tết 2027', startDate: '2026-12-20', endDate: '2027-02-15' },
  { id: 'xuan27', name: 'Xuân 2027', startDate: '2027-02-16', endDate: '2027-04-30' },
];

describe('Việc của tôi — Nhân viên giá', () => {
  it('HĐ hiệu lực chưa có giá mùa hiện tại/kế tiếp; bỏ HĐ đàm phán/hết hạn và mùa ngoài hiệu lực HĐ', () => {
    const contracts = [
      contract({ id: 'fur' }),
      contract({
        id: 'mtl',
        code: 'MTL-2026-03',
        status: 'expiring',
        validFrom: '2025-11-01',
        validTo: '2026-10-31',
      }),
      contract({ id: 'neg', status: 'negotiating' }),
      contract({ id: 'old', status: 'expired', validTo: '2026-09-30' }),
    ];
    const missing = findMissingSheets(contracts, SEASONS, new Set(['fur:tet27', 'mtl:td26']), DAY);
    expect(missing.map((m) => [m.contract.id, m.season.id, m.current])).toEqual([['fur', 'td26', true]]);
  });

  it('bị trả về lên đầu (lý do + người + ô bị gắn), nháp có tiến độ, HĐ thiếu giá dẫn tới tạo bảng điền sẵn', () => {
    const sheets = [
      sheet({ id: 'd1' }),
      sheet({ id: 'd2', createdBy: 'u-khoa' }),
      sheet({
        id: 'r1',
        status: 'returned',
        supplierName: 'Furama Resort Đà Nẵng',
        seasonName: 'Cao điểm Noel–Tết 2027',
        returnInfo: {
          reasonLabel: 'Thiếu phụ thu',
          note: 'Thiếu phụ thu phòng đơn (Ocean Suite). Xem HĐ trang 4.',
          byName: 'Lê Minh',
          at: '2026-10-04T07:20:00.000Z',
          flaggedCount: 4,
        },
      }),
      sheet({ id: 'p1', status: 'pending' }),
    ];
    const missing = findMissingSheets([contract({ id: 'fur' })], SEASONS, new Set(), DAY);
    const work = staffWork({ sheets, missing, surveys: [], userId: 'u-lan', day: DAY });
    expect(work.todo.map((t) => t.id)).toEqual(['ret-r1', 'draft-d1']);
    expect(work.todo[0]).toMatchObject({
      urgency: 'danger',
      reason: expect.stringMatching(
        /^Thiếu phụ thu phòng đơn \(Ocean Suite\) — Lê Minh, 04\/10\/2026 \d\d:\d\d · 4 ô bị gắn$/,
      ),
      action: { label: 'Sửa và gửi lại', to: '/price-sheets/r1' },
    });
    expect(work.todo[1]).toMatchObject({
      progress: { filled: 7, total: 12 },
      action: { label: 'Tiếp tục nhập' },
    });
    expect(work.missing.map((t) => [t.urgency, t.action.to])).toEqual([
      ['warning', '/price-sheets/new?supplierId=sup-furama&contractId=fur&seasonId=td26'],
      ['normal', '/price-sheets/new?supplierId=sup-furama&contractId=fur&seasonId=tet27'],
    ]);
  });
});
