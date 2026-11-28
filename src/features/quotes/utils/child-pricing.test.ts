import { describe, expect, it } from 'vitest';
import { childPrice, childPrices, payingGuestsFromRequest } from './child-pricing';
import { printChildRows } from './print-child-rates';
import type { PrintModel } from './print-content';
import { PRINT_LABELS } from './print-labels';

describe('chính sách giá trẻ em', () => {
  it('dưới 3 tuổi miễn phí, 3–6 tuổi 50%, 6–12 tuổi 65%, giường riêng như người lớn', () => {
    expect(childPrices(507.5).map((r) => [r.band, r.price])).toEqual([
      ['UNDER_3', 0],
      ['AGE_3_6', 253.75],
      ['AGE_6_12', 329.88],
      ['OWN_BED', 507.5],
    ]);
  });

  it('giá/khách chưa có (0, âm, NaN) thì giá trẻ là 0', () => {
    expect([childPrice(0, 0.5), childPrice(-10, 0.5), childPrice(NaN, 0.65)]).toEqual([0, 0, 0]);
  });

  it('số khách báo giá từ yêu cầu chỉ gồm người lớn', () => {
    expect([payingGuestsFromRequest(28), payingGuestsFromRequest(null), payingGuestsFromRequest(-1)]).toEqual(
      [28, 0, 0],
    );
  });

  const model = (childRates?: boolean) =>
    ({
      childRates,
      options: [
        { code: 'A', pricePerPaxUsd: 400 },
        { code: 'B', pricePerPaxUsd: 500 },
      ],
    }) as unknown as PrintModel;

  it('bảng bản in: mỗi mức một hàng, giá theo từng phương án', () => {
    const rows = printChildRows(model(), PRINT_LABELS.vi);
    expect(rows.map((r) => [r.rate, r.prices])).toEqual([
      ['Miễn phí', [null, null]],
      ['50% giá đoàn', [200, 250]],
      ['65% giá đoàn', [260, 325]],
      ['Như người lớn', [400, 500]],
    ]);
    expect(printChildRows(model(), PRINT_LABELS.en)[1].rate).toBe('50% of group rate');
  });

  it('tắt "Kèm giá trẻ em" thì không in bảng', () => {
    expect(printChildRows(model(false), PRINT_LABELS.vi)).toEqual([]);
  });
});
