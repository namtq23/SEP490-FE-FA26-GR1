import { describe, expect, it } from 'vitest';
import { toContractBody, toContractView, type ApiContract } from './contract.mapper';

const api: ApiContract = {
  id: 2,
  supplierId: 1,
  recordedBy: null,
  contractNumber: 'HD-57-001',
  validFrom: '2027-01-01',
  validTo: '2027-12-31',
  documentUrl: null,
  status: 'EXPIRING',
  daysToExpiry: 20,
};

describe('contract.mapper', () => {
  it('maps BE status and days to the FE contract view', () => {
    expect(toContractView(api)).toMatchObject({
      id: '2',
      supplierId: '1',
      code: 'HD-57-001',
      status: 'expiring',
      daysLeft: 20,
      createdBy: '',
    });
  });

  it('treats an upcoming contract as usable (active)', () => {
    expect(toContractView({ ...api, status: 'UPCOMING' }).status).toBe('active');
    expect(toContractView({ ...api, status: 'EXPIRED' }).status).toBe('expired');
  });

  it('sends only the columns the BE stores', () => {
    expect(
      toContractBody({
        supplierId: '1',
        code: 'HD-1',
        kind: 'seasonal',
        validFrom: '2027-01-01',
        validTo: '2027-06-30',
        negotiating: true,
        note: 'x',
      }),
    ).toEqual({ contractNumber: 'HD-1', validFrom: '2027-01-01', validTo: '2027-06-30' });
  });
});
