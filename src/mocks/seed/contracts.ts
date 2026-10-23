import type {
  ContractAddendum,
  ContractKind,
  PriceContract,
} from '@/features/suppliers/services/contract.types';

/**
 * HĐ giá mẫu. Hôm nay demo ≈ 06/10/2026:
 * Sắp hết hạn (≤30 ngày): MTL-2026-03 (31/10/2026), BBS-2026-01 (28/10/2026).
 * Đang đàm phán: STT-2026-02, MTL-2027-01. Hết hạn: các HĐ 2025.
 */
function ct(
  id: string,
  supplierId: string,
  code: string,
  validFrom: string,
  validTo: string,
  extra: {
    kind?: ContractKind;
    negotiating?: boolean;
    pages?: number;
    sizeKb?: number;
    createdBy?: string;
    note?: string;
  } = {},
): PriceContract {
  return {
    id,
    supplierId,
    code,
    kind: extra.kind ?? 'ANNUAL',
    validFrom,
    validTo,
    negotiating: extra.negotiating ?? false,
    file: {
      name: `${code}_${supplierId.replace('sup-', '')}.pdf`,
      sizeBytes: (extra.sizeKb ?? 1_840) * 1024,
      pages: extra.pages ?? 8,
      mimeType: 'application/pdf',
    },
    note: extra.note,
    createdBy: extra.createdBy ?? 'u-lan',
    createdAt: `${validFrom}T02:00:00.000Z`,
  };
}

const DUC = { createdBy: 'u-duc' };
const MAI = { createdBy: 'u-mai' };

export const SEED_CONTRACTS: PriceContract[] = [
  // Khách sạn — Lưu trú
  ct('ct-fur-2025', 'sup-furama', 'FUR-2025-06', '2025-10-01', '2026-09-30', { pages: 10 }),
  {
    ...ct('ct-fur-2026', 'sup-furama', 'FUR-2026-07', '2026-10-01', '2027-09-30', {
      pages: 12,
      sizeKb: 2_458,
    }),
    file: {
      name: 'FUR-2026-07_Furama_2026-27.pdf',
      sizeBytes: 2_516_582,
      pages: 12,
      mimeType: 'application/pdf',
    },
  },
  // Novotel minh hoạ quy trình Lưu trú: một HĐ nguyên tắc ký khung dài hạn, giá chốt bằng các phụ lục
  // offer từng đợt (xem SEED_ADDENDA) — không tạo HĐ offer riêng.
  ct('ct-nov-2025', 'sup-novotel', 'NOV-2025-02', '2025-07-01', '2027-06-30', {
    kind: 'PRINCIPLE',
    note: 'HĐ nguyên tắc: điều khoản chung, giá chốt theo phụ lục offer từng đợt',
  }),
  ct('ct-mtdn-2026', 'sup-mtdn', 'MTD-2026-01', '2026-04-01', '2027-03-31'),
  ct('ct-sala-2026', 'sup-sala', 'SAL-2026-01', '2026-07-01', '2027-06-30'),
  ct('ct-ichn-2025', 'sup-ichn', 'ICH-2025-01', '2025-07-01', '2026-06-30'),
  ct('ct-ichn-2026', 'sup-ichn', 'ICH-2026-04', '2026-07-01', '2027-06-30', { pages: 14 }),
  ct('ct-silk-2026', 'sup-silkpath', 'SPH-2026-01', '2026-07-01', '2027-06-30'),
  ct('ct-mthl-2026', 'sup-mthl', 'MTL-2026-03', '2025-11-01', '2026-10-31'),
  ct('ct-mthl-2027', 'sup-mthl', 'MTL-2027-01', '2026-11-01', '2027-10-31', {
    negotiating: true,
    note: 'Đang chờ NCC gửi bản ký',
  }),
  ct('ct-lasiesta-2026', 'sup-lasiesta', 'LSH-2026-02', '2026-07-01', '2027-06-30'),
  ct('ct-bamboo-2026', 'sup-bamboo', 'BBS-2026-01', '2025-10-29', '2026-10-28'),
  ct('ct-vinpearl-2026', 'sup-vinpearl', 'VPN-2026-01', '2026-07-01', '2027-06-30', { pages: 16 }),
  ct('ct-salinda-2026', 'sup-salinda', 'SLD-2026-01', '2026-07-01', '2027-06-30'),
  // Xe – Visa
  ct('ct-vtr-2025', 'sup-viettrans', 'VTR-2025-01', '2025-07-01', '2026-06-30', DUC),
  ct('ct-vtr-2026', 'sup-viettrans', 'VTR-2026-02', '2026-07-01', '2027-06-30', DUC),
  ct('ct-stt-2026', 'sup-sontra', 'STT-2026-01', '2026-10-01', '2027-09-30', DUC),
  ct('ct-stt-2026b', 'sup-sontra', 'STT-2026-02', '2026-12-01', '2027-11-30', {
    ...DUC,
    negotiating: true,
    kind: 'PROMOTION',
    note: 'Phụ lục xe 45 chỗ mùa cao điểm',
  }),
  ct('ct-saoviet-2026', 'sup-saoviet', 'SVV-2026-01', '2026-01-01', '2027-12-31', DUC),
  // Nhà hàng – Cảnh điểm
  ct('ct-hoasen-2026', 'sup-hoasen', 'HSN-2026-01', '2026-07-01', '2027-06-30', MAI),
  ct('ct-cuavang-2026', 'sup-cuavang', 'CVG-2026-01', '2026-07-01', '2027-06-30', MAI),
  ct('ct-madamelan-2026', 'sup-madamelan', 'MLN-2026-01', '2026-07-01', '2027-06-30', MAI),
  ct('ct-bamuoi-2026', 'sup-bamuoi', 'BMH-2026-01', '2026-07-01', '2027-06-30', MAI),
  ct('ct-banahills-2026', 'sup-banahills', 'BNH-2026-02', '2026-01-01', '2027-12-31', MAI),
  ct('ct-halongcruise-2026', 'sup-halongcruise', 'HLC-2026-01', '2026-07-01', '2027-06-30', MAI),
  ct('ct-hoian-2026', 'sup-hoian', 'HAH-2026-01', '2026-01-01', '2027-12-31', MAI),
  ct('ct-vinwonders-2026', 'sup-vinwonders', 'VWN-2026-01', '2026-07-01', '2027-06-30', MAI),
  ct('ct-nguhanhson-2026', 'sup-nguhanhson', 'NHS-2026-01', '2026-01-01', '2027-12-31', MAI),
];

/**
 * Phụ lục offer của HĐ nguyên tắc Novotel: mỗi đợt NCC chào giá ưu đãi cho một khoảng thời gian là một
 * phụ lục, cùng loại `OFFER` nên version tăng dần — v1 đã bị v2 thay thế (`supersededBy`), còn v2 là
 * bản đang dùng. Nhờ vậy so sánh giá giữa các đợt không cần mở nhiều HĐ.
 */
export const SEED_ADDENDA: ContractAddendum[] = [
  {
    id: 'ad-nov-offer-1',
    contractId: 'ct-nov-2025',
    number: 'PL-01',
    kind: 'OFFER',
    version: 1,
    supersededBy: 'ad-nov-offer-2',
    validFrom: '2025-07-01',
    validTo: '2026-06-30',
    note: 'Đợt chào giá mùa 2025–26',
    documentUrl: null,
  },
  {
    id: 'ad-nov-offer-2',
    contractId: 'ct-nov-2025',
    number: 'PL-02',
    kind: 'OFFER',
    version: 2,
    supersededBy: null,
    validFrom: '2026-07-01',
    validTo: '2027-06-30',
    note: 'Đợt chào giá mùa 2026–27 — giá ưu đãi theo HĐ nguyên tắc NOV-2025-02',
    documentUrl: null,
  },
];
