import { describe, expect, it } from 'vitest';
import { toRouteBody, toRouteItem } from './transport.api';

describe('transport mapping', () => {
  it('maps a BE route to the FE vehicle item', () => {
    const item = toRouteItem(
      {
        id: 3,
        supplierId: 2,
        name: 'Đà Nẵng – Hội An',
        origin: 'Đà Nẵng',
        destination: 'Hội An',
        distanceKm: 30,
        standardHours: null,
      },
      1,
    );
    expect(item).toMatchObject({
      id: '3',
      supplierId: '2',
      type: 'vehicle',
      code: 'TR-3',
      standardKm: 30,
      standardHours: 0,
      origin: 'Đà Nẵng',
      destination: 'Hội An',
      active: true,
    });
  });

  it('sends only the columns the BE stores (no seats, no code)', () => {
    expect(
      toRouteBody({
        supplierId: '2',
        type: 'vehicle',
        code: 'X',
        name: 'A – B',
        active: true,
        sortOrder: 1,
        standardKm: 35.5,
        standardHours: 1.5,
        seats: 16,
        origin: 'A',
        destination: 'B',
      }),
    ).toEqual({ name: 'A – B', origin: 'A', destination: 'B', distanceKm: 35.5, standardHours: 1.5 });
  });
});
