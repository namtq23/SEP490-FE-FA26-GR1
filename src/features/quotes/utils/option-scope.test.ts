import { describe, expect, it } from 'vitest';
import type { BackendQuotationDetail } from '../services/quotation-detail.api';
import { cloneItemIds, forkMemberships, itemScope, nextOptionCode, optionView } from './option-scope';

const option = (id: number, code: string, itemIds: number[], isSelected = false) => ({
  id,
  code,
  name: `Phương án ${code}`,
  isSelected,
  itemIds,
  totalCostAmount: id * 100,
  totalAmount: id * 120,
  pricePerPerson: id * 10,
});
const item = (id: number, isApplied = true) => ({ id, isApplied }) as BackendQuotationDetail['items'][number];
const detail = {
  items: [item(1), item(2), item(3), item(4, false)],
  options: [option(10, 'A', [1, 2], true), option(11, 'B', [1, 3])],
  totalCostAmount: 0,
  totalAmount: 0,
  pricePerPerson: 0,
} as unknown as BackendQuotationDetail;

describe('optionView', () => {
  it('chỉ giữ dòng của phương án và dòng chưa thuộc phương án nào, tổng theo phương án', () => {
    const view = optionView(detail, 'B');
    expect(view.items.map((i) => i.id)).toEqual([1, 3, 4]);
    expect(view.options).toHaveLength(1);
    expect(view.options[0]).toMatchObject({ code: 'B', isSelected: true });
    expect(view.totalAmount).toBe(11 * 120);
    expect(view.pricePerPerson).toBe(110);
  });
  it('mã không tồn tại thì trả nguyên báo giá', () => {
    expect(optionView(detail, 'C')).toBe(detail);
  });
});

describe('itemScope', () => {
  it('phân biệt dòng chung, riêng và một phần', () => {
    expect(itemScope(detail, 1, 'B')).toEqual({ kind: 'shared' });
    expect(itemScope(detail, 3, 'B')).toEqual({ kind: 'own', code: 'B' });
    const three = { ...detail, options: [...detail.options, option(12, 'C', [2])] };
    expect(itemScope(three, 1, 'A')).toEqual({ kind: 'some', codes: ['A', 'B'] });
  });
});

describe('cloneItemIds / nextOptionCode', () => {
  it('nhân bản dịch vụ của phương án nguồn', () => {
    expect(cloneItemIds(detail, 'B')).toEqual([1, 3]);
    expect(cloneItemIds(detail, null)).toEqual([]);
    expect(nextOptionCode(detail)).toBe('C');
  });
  it('chưa có phương án thì lấy mọi dòng đang áp dụng', () => {
    expect(cloneItemIds({ ...detail, options: [] }, null)).toEqual([1, 2, 3]);
  });
});

describe('forkMemberships', () => {
  it('thay dòng chung bằng bản sao chỉ ở phương án đang sửa', () => {
    // Bản sao (id 5) được BE thêm vào cùng các phương án với dòng gốc.
    const options = [option(10, 'A', [1, 2, 5]), option(11, 'B', [1, 3, 5])];
    expect(forkMemberships(options, 'B', 1, 5)).toEqual([
      { optionId: 10, itemIds: [1, 2] },
      { optionId: 11, itemIds: [5, 3] },
    ]);
  });
  it('không gửi phương án không đổi', () => {
    const options = [option(10, 'A', [1, 2]), option(11, 'B', [5, 3])];
    expect(forkMemberships(options, 'B', 1, 5)).toEqual([]);
  });
});
