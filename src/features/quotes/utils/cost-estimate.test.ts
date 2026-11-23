import { describe, expect, it } from 'vitest';
import type { CostEstimateDetail, CostEstimateLine } from '../services/cost-estimate.api';
import { buildCostEstimateCsv, groupBySupplier, NO_SUPPLIER } from './cost-estimate';

const line = (over: Partial<CostEstimateLine>): CostEstimateLine => ({
  id: 1,
  quotationItemId: 1,
  dayNumber: 1,
  description: 'Deluxe Sea View',
  categoryCode: 'ACCOMMODATION',
  categoryName: 'Accommodation',
  supplierId: 1,
  supplierName: 'Sea Pearl',
  quantity: 15,
  occurrenceCount: 2,
  unit: 'ROOM',
  unitPrice: 143.5,
  currencyCode: 'USD',
  totalAmount: 4305,
  ...over,
});

const lines = [
  line({ id: 1 }),
  line({ id: 2, supplierId: null, supplierName: null, description: 'Phí nhập tay', totalAmount: 10.1 }),
  line({
    id: 3,
    supplierId: 2,
    supplierName: 'Xe Hạ Long',
    description: 'Xe 35 chỗ, "VIP"',
    totalAmount: 300,
  }),
  line({ id: 4, dayNumber: 2, totalAmount: 0.2 }),
];

describe('cost estimate utils (UC-Q06)', () => {
  it('groups by supplier in order, unknown supplier last, with rounded subtotals', () => {
    const groups = groupBySupplier(lines);
    expect(groups.map((g) => g.supplierName)).toEqual(['Sea Pearl', 'Xe Hạ Long', NO_SUPPLIER]);
    expect(groups[0]).toMatchObject({ subtotal: 4305.2 });
    expect(groups[0]!.lines.map((l) => l.id)).toEqual([1, 4]);
  });

  it('builds an Excel-friendly CSV with BOM, quoting and totals', () => {
    const csv = buildCostEstimateCsv({
      estimateNumber: 'DT-BG-1-v1',
      versionNumber: 1,
      quotationNumber: 'BG-1',
      quotationVersionNumber: 2,
      optionCode: 'A',
      payingGuestCount: 30,
      focGuestCount: 1,
      currencyCode: 'USD',
      exchangeRate: 26000,
      exchangeRateBaseCurrency: 'VND',
      estimatedCost: 4615.3,
      estimatedReceipts: 5300,
      estimatedDifference: 684.7,
      lines,
    } as CostEstimateDetail);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    const rows = csv.slice(1).split('\r\n');
    expect(rows[0]).toBe('Dự toán,DT-BG-1-v1,Phiên bản,1');
    expect(rows).toContain('Sea Pearl,1,Deluxe Sea View,Accommodation,15,2,ROOM,143.50,4305');
    expect(rows).toContain('Xe Hạ Long,1,"Xe 35 chỗ, ""VIP""",Accommodation,15,2,ROOM,143.50,300');
    expect(rows).toContain('Cộng Sea Pearl,,,,,,,,4305.20');
    expect(rows).toContain('Chênh lệch,,,,,,,,684.70');
  });
});
