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
  kind: 'ANNUAL',
  negotiating: false,
  note: null,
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

  it('passes the catalog kind code through with the negotiating flag', () => {
    expect(toContractView({ ...api, kind: 'PRINCIPLE', negotiating: true, note: 'chờ ký' })).toMatchObject(
      { kind: 'PRINCIPLE', negotiating: true, note: 'chờ ký' },
    );
    // Loại tự thêm trong Cấu hình vẫn đi qua mapper không cần sửa code.
    expect(toContractView({ ...api, kind: 'KHUNG_2026' }).kind).toBe('KHUNG_2026');
  });

  it('sends only the columns the BE stores', () => {
    expect(
      toContractBody({
        supplierId: '1',
        code: 'HD-1',
        kind: 'SEASONAL',
        validFrom: '2027-01-01',
        validTo: '2027-06-30',
        negotiating: true,
        note: 'x',
      }),
    ).toEqual({
      contractNumber: 'HD-1',
      kind: 'SEASONAL',
      validFrom: '2027-01-01',
      validTo: '2027-06-30',
      negotiating: true,
      note: 'x',
    });
  });

  it('sends documentUrl if provided', () => {
    expect(
      toContractBody({
        supplierId: '1',
        code: 'HD-1',
        kind: 'ANNUAL',
        validFrom: '2027-01-01',
        validTo: '2027-12-31',
        negotiating: false,
        file: {
          name: 'hd.pdf',
          sizeBytes: 1000,
          pages: 1,
          mimeType: 'application/pdf',
          url: 'https://res.cloudinary.com/demo/image/upload/hd.pdf',
        },
      }),
    ).toEqual({
      contractNumber: 'HD-1',
      kind: 'ANNUAL',
      validFrom: '2027-01-01',
      validTo: '2027-12-31',
      negotiating: false,
      note: null,
      documentUrl: 'https://res.cloudinary.com/demo/image/upload/hd.pdf',
    });
  });

  it('maps documentUrl from API to file on ContractView', () => {
    const withDoc = { ...api, documentUrl: 'https://res.cloudinary.com/demo/image/upload/hop-dong-2026.pdf' };
    const view = toContractView(withDoc);
    expect(view.documentUrl).toBe('https://res.cloudinary.com/demo/image/upload/hop-dong-2026.pdf');
    expect(view.file).toMatchObject({
      name: 'hop-dong-2026.pdf',
      url: 'https://res.cloudinary.com/demo/image/upload/hop-dong-2026.pdf',
      mimeType: 'application/pdf',
    });
  });
});
