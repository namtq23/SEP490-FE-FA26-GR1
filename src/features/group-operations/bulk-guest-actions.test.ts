import { describe, expect, it, vi } from 'vitest';
import { bulkGuestActions, runBulk, undeliveredCount } from './bulk-guest-actions';
import type { Detail, Request } from './types';

const guest = (id: number, visaStatus: string, missing: string[] = []) =>
  ({
    id,
    fullName: `G${id}`,
    nationality: 'TW',
    visaStatus,
    evisaMissingFields: missing,
  }) as unknown as Detail['guests'][number];
const req = (status: string, guestIds: number[]) =>
  ({ id: 9, kind: 'VISA', status, revision: 4, details: { guestIds } }) as unknown as Request;

describe('bulkGuestActions', () => {
  it('offers "Đủ hồ sơ" only for selected MISSING guests whose e-visa profile is complete', () => {
    const guests = [
      guest(1, 'MISSING'),
      guest(2, 'MISSING'),
      guest(3, 'MISSING', ['Nơi sinh']),
      guest(4, 'MISSING'),
    ];
    expect(bulkGuestActions(req('ACCEPTED', [1, 2, 3]), guests, true, false)).toEqual([
      { status: 'READY', label: 'Đủ hồ sơ', guestIds: [1, 2] },
    ]);
  });

  it('splits roles while processing: staff records results, seller hands over', () => {
    const guests = [
      guest(1, 'PROCESSING'),
      guest(2, 'PROCESSING'),
      guest(3, 'RESULT_READY'),
      guest(4, 'RESULT_READY'),
    ];
    const r = req('PROCESSING', [1, 2, 3, 4]);
    expect(bulkGuestActions(r, guests, true, false).map((a) => [a.status, a.guestIds])).toEqual([
      ['RESULT_READY', [1, 2]],
    ]);
    expect(bulkGuestActions(r, guests, false, true).map((a) => [a.status, a.guestIds])).toEqual([
      ['DELIVERED', [3, 4]],
    ]);
  });

  it('hides the bulk button when only one guest is left (the row button is enough)', () => {
    expect(
      bulkGuestActions(
        req('PROCESSING', [1, 2]),
        [guest(1, 'PROCESSING'), guest(2, 'DELIVERED')],
        true,
        false,
      ),
    ).toEqual([]);
  });
});

describe('runBulk', () => {
  it('sends guests one by one with the revision returned by the previous call', async () => {
    let revision = 4;
    const act = vi.fn(async () => ({ requests: [{ id: 9, revision: ++revision }] }));
    const ok = await runBulk(
      act,
      req('PROCESSING', [1, 2]),
      { status: 'RESULT_READY', label: '', guestIds: [1, 2] },
      'x',
    );
    expect(ok).toBe(true);
    expect(
      act.mock.calls.map((c) => (c as unknown as [number, { guestId: number; revision: number }])[1]),
    ).toEqual([
      expect.objectContaining({ guestId: 1, revision: 4 }),
      expect.objectContaining({ guestId: 2, revision: 5 }),
    ]);
  });

  it('stops at the first failure', async () => {
    const act = vi.fn(async () => null);
    expect(
      await runBulk(
        act,
        req('PROCESSING', [1, 2]),
        { status: 'RESULT_READY', label: '', guestIds: [1, 2] },
        'x',
      ),
    ).toBe(false);
    expect(act).toHaveBeenCalledTimes(1);
  });
});

describe('undeliveredCount', () => {
  it('counts only guests in the ticket that are not delivered yet', () => {
    const guests = [
      guest(1, 'DELIVERED'),
      guest(2, 'RESULT_READY'),
      guest(3, 'PROCESSING'),
      guest(4, 'MISSING'),
    ];
    expect(undeliveredCount(req('PROCESSING', [1, 2, 3]), guests)).toBe(2);
    expect(undeliveredCount(req('PROCESSING', [1]), guests)).toBe(0);
  });
});
