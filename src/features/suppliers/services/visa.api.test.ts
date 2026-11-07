import { describe, expect, it } from 'vitest';
import { toVisaBody, toVisaItem } from './visa.api';

describe('visa mapping', () => {
  it('maps a BE visa service with its catalog visa type', () => {
    const item = toVisaItem(
      {
        id: 2,
        supplierId: 3,
        visaTypeId: 1,
        visaTypeCode: 'E-VISA',
        visaTypeName: 'Thị thực điện tử',
        name: 'E-visa 30 ngày',
        country: 'Trung Quốc',
        serviceLevel: null,
        serviceLocation: 'Nội Bài',
        processingDays: 5,
      },
      1,
    );
    expect(item).toMatchObject({
      id: '2',
      supplierId: '3',
      type: 'visa',
      code: 'VISA-2',
      visaTypeId: '1',
      visaTypeName: 'E-VISA — Thị thực điện tử',
      countries: ['Trung Quốc'],
      serviceLocation: 'Nội Bài',
      processingDays: 5,
    });
  });

  it('sends only the columns the BE stores', () => {
    expect(
      toVisaBody({
        supplierId: '3',
        type: 'visa',
        code: 'X',
        name: 'E-visa',
        active: true,
        sortOrder: 1,
        visaKind: 'evisa',
        countries: [],
        processingDays: 0,
        visaTypeId: '1',
      }),
    ).toEqual({
      visaTypeId: 1,
      name: 'E-visa',
      countryId: null,
      country: null,
      serviceLocation: null,
      processingDays: null,
      airportCode: null,
      serviceTier: null,
      processNotes: null,
    });
  });
});
