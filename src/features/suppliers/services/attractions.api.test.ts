import { describe, expect, it } from 'vitest';
import { toTicketBody, toTicketItem } from './attractions.api';

describe('attractions mapping', () => {
  it('maps a BE ticket type with its venue and current published price', () => {
    const item = toTicketItem(
      {
        id: 1,
        attractionId: 1,
        name: 'Vé người lớn',
        visitorCategory: 'ADULT',
        eligibilityConditions: null,
        currentPublishedPrice: { netPrice: 20, currencyCode: 'USD' },
      },
      '5',
      'Bà Nà Hills',
      1,
    );
    expect(item).toMatchObject({
      id: '1',
      supplierId: '5',
      type: 'attraction',
      code: 'TICKET-1',
      venue: 'Bà Nà Hills',
      visitorCategory: 'ADULT',
      publishedPrice: { netPrice: 20, currencyCode: 'USD' },
    });
    expect(item.eligibilityConditions).toBeUndefined();
  });

  it('sends only the columns the BE stores (no price, no venue)', () => {
    expect(
      toTicketBody({
        supplierId: '5',
        type: 'attraction',
        code: 'X',
        name: 'Vé trẻ em',
        active: true,
        sortOrder: 1,
        venue: 'Bà Nà',
        ticketType: 'Vé trẻ em',
        publishedPriceVnd: 500000,
        visitorCategory: 'CHILD',
      }),
    ).toEqual({ name: 'Vé trẻ em', visitorCategory: 'CHILD', eligibilityConditions: null });
  });
});
