import { describe, expect, it } from 'vitest';
import { toTicketItem } from '../services/attractions.api';
import { columnSummary, itemDetail } from '@/features/price-sheets/utils/cell-display';
import type { PriceCell } from '@/features/price-sheets/services/price-sheet.types';
import { ticketPublishedLabel } from './ticket-published-price';

const ticket = (price: { netPrice: number; currencyCode: string } | null) =>
  toTicketItem(
    {
      id: 1,
      attractionId: 2,
      name: 'Vé trẻ em',
      visitorCategory: 'CHILD',
      eligibilityConditions: 'Từ 6 đến dưới 12 tuổi',
      currentPublishedPrice: price,
    },
    '3',
    'Cảnh điểm A',
  );
describe('ticket price reference preserves meaning and currency', () => {
  it('shows the actual VND published price and guest condition', () => {
    const item = ticket({ netPrice: 500000, currencyCode: 'VND' });
    expect(item.publishedPriceVnd).toBe(500000);
    expect(itemDetail(item)).toContain('500.000');
    expect(itemDetail(item)).toContain('Từ 6 đến dưới 12 tuổi');
  });
  it('does not display unavailable published prices as zero', () => {
    const item = ticket(null);
    expect(item.publishedPriceVnd).toBeNull();
    expect(ticketPublishedLabel(item)).toBe('Chưa có giá công bố');
  });
  it('distinguishes a published free ticket from a missing reference', () => {
    expect(ticketPublishedLabel(ticket({ netPrice: 0, currencyCode: 'VND' }))).toContain('0 ₫');
  });
  it('never compares VND contract prices against a USD reference as the same currency', () => {
    const item = ticket({ netPrice: 20, currencyCode: 'USD' });
    const cell = { currency: 'VND', commonPrice: 400000, offerPrice: null, focPolicy: null } as PriceCell;
    const summary = columnSummary(cell, item, 'commonPrice', true);
    expect(summary.details.join(' ')).toContain('US$');
    expect(summary.details.join(' ')).not.toContain('%');
    expect(item.publishedPriceVnd).toBeNull();
  });
});
