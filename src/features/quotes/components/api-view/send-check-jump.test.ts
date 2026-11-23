import { describe, expect, it } from 'vitest';
import type { BackendQuotationDetail } from '../../services/quotation-detail.api';
import type { Quotation } from '../../services/quotation.types';
import { rowIdOf, toJumpTarget } from './send-check-jump';

const quote = {
  selectedOption: 'B',
  items: [{ id: '5' }, { id: '7@A' }, { id: '7@B' }],
} as unknown as Quotation;
const detail = { items: [{ id: 9, dayNumber: 3 }] } as unknown as BackendQuotationDetail;

describe('send-check jump targets (UC-Q03)', () => {
  it('prefers the row of the selected option for multi-option items', () => {
    expect(rowIdOf(quote, 7)).toBe('7@B');
    expect(rowIdOf(quote, 5)).toBe('5');
    expect(rowIdOf(quote, 99)).toBeUndefined();
  });

  it('maps item, day and margin issues to builder jump targets', () => {
    expect(toJumpTarget(quote, detail, { code: 'INVALID_PRICE', message: 'x', itemId: 7 })).toMatchObject({
      code: 'line_flag',
      itemId: '7@B',
    });
    // Dòng chờ giá không có trên bảng → cuộn tới ngày của dòng.
    expect(toJumpTarget(quote, detail, { code: 'UNPRICED_ITEM', message: 'x', itemId: 9 })).toMatchObject({
      code: 'night_without_hotel',
      dayNo: 3,
    });
    expect(
      toJumpTarget(quote, detail, { code: 'NIGHT_WITHOUT_HOTEL', message: 'x', dayNumber: 2 }),
    ).toMatchObject({ dayNo: 2 });
    expect(toJumpTarget(quote, detail, { code: 'SALE_BELOW_COST', message: 'x' })).toMatchObject({
      code: 'margin_below_floor',
    });
    expect(toJumpTarget(quote, detail, { code: 'OPTION_NOT_SELECTED', message: 'x' })).toBeNull();
  });
});
