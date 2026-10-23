import type { SheetSpec } from './sheet-generator';

/**
 * Bảng giá mẫu ở mọi trạng thái (mock-data.md):
 * Nháp: Bamboo Sapa (Lan, dở), Sơn Trà theo HĐ đang đàm phán (Đức).
 * Chờ duyệt: La Siesta (Lưu trú), Việt Trans Xuân 2027 (Xe–Visa), Madame Lân Hè 2027.
 * Bị trả về: Furama Cao điểm Noel–Tết 2027 (thiếu phụ thu phòng đơn Ocean Suite).
 * Hết hiệu lực: các bảng Thu–Đông 2025. Còn lại Đã duyệt.
 * Furama Thu–Đông 2026 CHƯA có bảng — đó là việc của Lan ở Flow 1.
 */

type Dept = 'hotel' | 'vehicle' | 'food';
const STAFF: Record<Dept, string> = { hotel: 'u-lan', vehicle: 'u-duc', food: 'u-mai' };
const APPROVER: Record<Dept, string> = { hotel: 'u-minh', vehicle: 'u-hung', food: 'u-hang' };

/** Mốc tạo / gửi / duyệt theo mùa. */
const TIMELINE: Record<string, [string, string, string]> = {
  'ss-td25': ['2025-08-18T02:00:00.000Z', '2025-08-20T03:00:00.000Z', '2025-08-21T08:00:00.000Z'],
  'ss-td26': ['2026-08-17T02:00:00.000Z', '2026-08-19T03:00:00.000Z', '2026-08-20T08:00:00.000Z'],
  'ss-tet27': ['2026-09-07T02:00:00.000Z', '2026-09-09T03:00:00.000Z', '2026-09-10T08:00:00.000Z'],
  'ss-xuan27': ['2026-09-14T02:00:00.000Z', '2026-09-16T03:00:00.000Z', '2026-09-17T08:00:00.000Z'],
  'ss-he27': ['2026-09-21T02:00:00.000Z', '2026-09-23T03:00:00.000Z', '2026-09-24T08:00:00.000Z'],
};

const SEASON_KEY: Record<string, string> = {
  'ss-td25': 'td25',
  'ss-td26': 'td26',
  'ss-tet27': 'tet27',
  'ss-xuan27': 'xuan27',
  'ss-he27': 'he27',
};

function approved(
  dept: Dept,
  supplier: string,
  contractId: string,
  seasonId: string,
  extra: Partial<SheetSpec> = {},
): SheetSpec {
  const [createdAt, submittedAt, approvedAt] = TIMELINE[seasonId];
  return {
    id: `sh-${supplier}-${SEASON_KEY[seasonId]}`,
    supplierId: `sup-${supplier}`,
    contractId,
    seasonId,
    status: seasonId === 'ss-td25' ? 'expired' : 'approved',
    createdBy: STAFF[dept],
    createdAt,
    submittedBy: STAFF[dept],
    submittedAt,
    approvedBy: APPROVER[dept],
    approvedAt,
    approvalNote: 'Khớp HĐ',
    ...extra,
  };
}

function many(
  dept: Dept,
  supplier: string,
  contractId: string,
  seasons: string[],
  extra: Partial<SheetSpec> = {},
): SheetSpec[] {
  return seasons.map((s) => approved(dept, supplier, contractId, s, extra));
}

const ALL = ['ss-td26', 'ss-tet27', 'ss-xuan27', 'ss-he27'];
const THREE = ['ss-td26', 'ss-tet27', 'ss-xuan27'];

export const SHEET_SPECS: SheetSpec[] = [
  // ---------- Lưu trú ----------
  approved('hotel', 'furama', 'ct-fur-2025', 'ss-td25', { factor: 1 / 1.12 }),
  {
    id: 'sh-furama-tet27',
    supplierId: 'sup-furama',
    contractId: 'ct-fur-2026',
    seasonId: 'ss-tet27',
    status: 'returned',
    createdBy: 'u-lan',
    createdAt: '2026-10-01T08:20:00.000Z',
    submittedBy: 'u-lan',
    submittedAt: '2026-10-03T03:05:00.000Z',
    sheetFile: true,
    dropSingleSupplement: ['OSU'],
    overrides: [['OSU', 'SEA_DOM', 7_126_000, 8_050_000]],
    returnInfo: {
      reason: 'missing_surcharge',
      note: 'Thiếu phụ thu phòng đơn (Ocean Suite) ở cả 4 phân khúc. Xem HĐ trang 4, mục 2.3.',
      flagged: [
        ['OSU', 'EAST_ASIA'],
        ['OSU', 'EU_US'],
        ['OSU', 'SEA_DOM'],
        ['OSU', 'INDIA_ME'],
      ],
      by: 'u-minh',
      at: '2026-10-04T07:20:00.000Z',
    },
  },
  // Novotel: bảng giá gắn vào phụ lục offer của HĐ nguyên tắc — đợt v1 (mùa 2025–26) rồi đợt v2.
  approved('hotel', 'novotel', 'ct-nov-2025', 'ss-td25', { addendumId: 'ad-nov-offer-1' }),
  ...many('hotel', 'novotel', 'ct-nov-2025', ALL, { addendumId: 'ad-nov-offer-2' }),
  ...many('hotel', 'mtdn', 'ct-mtdn-2026', THREE),
  ...many('hotel', 'sala', 'ct-sala-2026', ['ss-td26', 'ss-tet27']),
  approved('hotel', 'ichn', 'ct-ichn-2025', 'ss-td25'),
  ...many('hotel', 'ichn', 'ct-ichn-2026', ALL),
  ...many('hotel', 'silkpath', 'ct-silk-2026', THREE),
  approved('hotel', 'mthl', 'ct-mthl-2026', 'ss-td26'),
  {
    id: 'sh-lasiesta-td26',
    supplierId: 'sup-lasiesta',
    contractId: 'ct-lasiesta-2026',
    seasonId: 'ss-td26',
    status: 'pending',
    sheetFile: true,
    createdBy: 'u-lan',
    createdAt: '2026-10-01T03:00:00.000Z',
    submittedBy: 'u-lan',
    submittedAt: '2026-10-02T08:30:00.000Z',
  },
  {
    id: 'sh-bamboo-td26',
    supplierId: 'sup-bamboo',
    contractId: 'ct-bamboo-2026',
    seasonId: 'ss-td26',
    status: 'draft',
    fill: 7,
    sheetFile: true,
    createdBy: 'u-lan',
    createdAt: '2026-10-02T02:15:00.000Z',
  },
  ...many('hotel', 'vinpearl', 'ct-vinpearl-2026', ALL),
  ...many('hotel', 'salinda', 'ct-salinda-2026', THREE),

  // ---------- Xe – Visa ----------
  approved('vehicle', 'viettrans', 'ct-vtr-2025', 'ss-td25'),
  ...many('vehicle', 'viettrans', 'ct-vtr-2026', ['ss-td26', 'ss-tet27']),
  {
    id: 'sh-viettrans-xuan27',
    supplierId: 'sup-viettrans',
    contractId: 'ct-vtr-2026',
    seasonId: 'ss-xuan27',
    status: 'pending',
    createdBy: 'u-duc',
    createdAt: '2026-10-05T02:00:00.000Z',
    copiedFrom: { seasonId: 'ss-tet27', percent: -11.5 },
    submittedBy: 'u-duc',
    submittedAt: '2026-10-05T09:10:00.000Z',
    overrides: [['HN-SP-16', 'EU_US', 9_850_000, null]],
  },
  ...many('vehicle', 'sontra', 'ct-stt-2026', THREE),
  {
    id: 'sh-sontra-tet27-b',
    supplierId: 'sup-sontra',
    contractId: 'ct-stt-2026b',
    seasonId: 'ss-tet27',
    status: 'draft',
    fill: 8,
    factor: 1.3,
    createdBy: 'u-duc',
    createdAt: '2026-10-05T07:30:00.000Z',
  },
  ...many('vehicle', 'saoviet', 'ct-saoviet-2026', ALL),

  // ---------- Nhà hàng – Cảnh điểm ----------
  ...many('food', 'hoasen', 'ct-hoasen-2026', ALL),
  ...many('food', 'cuavang', 'ct-cuavang-2026', THREE),
  ...many('food', 'madamelan', 'ct-madamelan-2026', THREE),
  {
    id: 'sh-madamelan-he27',
    supplierId: 'sup-madamelan',
    contractId: 'ct-madamelan-2026',
    seasonId: 'ss-he27',
    status: 'pending',
    createdBy: 'u-mai',
    createdAt: '2026-10-01T02:00:00.000Z',
    submittedBy: 'u-mai',
    submittedAt: '2026-10-02T02:00:00.000Z',
  },
  ...many('food', 'bamuoi', 'ct-bamuoi-2026', THREE),
  ...many('food', 'banahills', 'ct-banahills-2026', ALL),
  ...many('food', 'halongcruise', 'ct-halongcruise-2026', ALL),
  ...many('food', 'hoian', 'ct-hoian-2026', ALL),
  ...many('food', 'vinwonders', 'ct-vinwonders-2026', ALL),
  ...many('food', 'nguhanhson', 'ct-nguhanhson-2026', ALL),
];
