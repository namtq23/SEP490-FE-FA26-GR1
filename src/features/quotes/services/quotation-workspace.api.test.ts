import { afterEach, describe, expect, it, vi } from 'vitest';
import { httpClient, HttpError } from '@/lib/http-client';
import { toQuotationDetail } from './quotation-detail.api';
import {
  executeQuotationCommand,
  type ApiQuotationItemInput,
  type QuotationCommand,
} from './quotation-workspace.api';

vi.mock('./quotation-detail.api', () => ({ toQuotationDetail: vi.fn() }));
afterEach(() => vi.restoreAllMocks());

const item: ApiQuotationItemInput = {
  name: 'Ăn trưa',
  description: 'Ghi chú',
  quantity: 21,
  unit: 'MEAL',
  occurrenceCount: 2,
  supplierFocQuantity: 1,
  costQuantity: 20,
  saleQuantity: 21,
  unitPrice: 13.8,
  isApplied: true,
};

describe('real quotation workspace endpoints', () => {
  it.each<[QuotationCommand, 'post' | 'patch' | 'put' | 'delete', string, unknown]>([
    [{ kind: 'item', itemId: 3, input: item }, 'patch', '/items/3', item],
    [{ kind: 'add', input: item, optionIds: [1, 2] }, 'post', '/items', { ...item, optionIds: [1, 2] }],
    [{ kind: 'remove', itemId: 3 }, 'delete', '/items/3', undefined],
    [{ kind: 'select', optionId: 2 }, 'post', '/options/2/select', undefined],
    [{ kind: 'optionItems', optionId: 2, itemIds: [3, 4] }, 'put', '/options/2/items', { itemIds: [3, 4] }],
    [
      { kind: 'option', code: 'C', name: 'Mới', itemIds: [3] },
      'post',
      '/options',
      { code: 'C', name: 'Mới', itemIds: [3], isSelected: false },
    ],
    [{ kind: 'send' }, 'post', '/send', {}],
    [{ kind: 'review', reason: 'Đang cân nhắc' }, 'post', '/review', { reason: 'Đang cân nhắc' }],
    [{ kind: 'confirm' }, 'post', '/confirm', {}],
    [{ kind: 'confirm', reason: 'Đồng ý phương án A' }, 'post', '/confirm', { reason: 'Đồng ý phương án A' }],
    [{ kind: 'cancel', reason: 'Đổi lịch' }, 'post', '/cancel', { reason: 'Đổi lịch' }],
    [{ kind: 'versions' }, 'post', '/versions', undefined],
    [
      { kind: 'versions', reason: '  Khách đổi khách sạn  ' },
      'post',
      '/versions',
      { reason: 'Khách đổi khách sạn' },
    ],
  ])('routes $kind to the backend contract', async (command, method, suffix, body) => {
    const raw = { totalAmount: 579.6, totalCostAmount: 480 };
    const request = vi.spyOn(httpClient, method).mockResolvedValue(raw);
    await executeQuotationCommand('12', command);
    expect(request).toHaveBeenCalledWith(
      ...(body === undefined ? [`/quotations/12${suffix}`] : [`/quotations/12${suffix}`, body]),
    );
    // Only the returned server contract is normalized; no client recalculation or optimistic replacement.
    expect(toQuotationDetail).toHaveBeenCalledWith(raw);
  });

  it('preserves rejected edits, including server lock errors', async () => {
    const error = new HttpError(409, 'Báo giá đã gửi, không thể sửa.');
    vi.spyOn(httpClient, 'patch').mockRejectedValue(error);
    await expect(executeQuotationCommand('12', { kind: 'item', itemId: 3, input: item })).rejects.toBe(error);
  });

  it.each(['   ', 'a'.repeat(2001)])('rejects invalid version reasons before sending', async (reason) => {
    const post = vi.spyOn(httpClient, 'post');
    await expect(executeQuotationCommand('12', { kind: 'versions', reason })).rejects.toThrow();
    expect(post).not.toHaveBeenCalled();
  });
});
