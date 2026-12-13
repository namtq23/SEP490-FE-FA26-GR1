// @vitest-environment jsdom
import { cleanup, render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { ItineraryDraftPanel } from './ItineraryDraftPanel';
import { canCompose, conflictList, opLabel } from '../utils/itinerary-draft';
import { HttpError } from '@/lib/http-client';
import { itineraryDrafts, type ItineraryDraft } from '../services/itinerary-drafts';
vi.mock('../services/itinerary-drafts', () => ({
  itineraryDrafts: { list: vi.fn().mockResolvedValue([]), create: vi.fn(), get: vi.fn(), apply: vi.fn() },
}));
const fixture: ItineraryDraft = {
  id: 55,
  mode: 'FROM_TEMPLATE',
  stale: true,
  score: 0.8,
  scoreParts: { marketFit: 0.8 },
  estimate: null,
  plan: { title: 'Bản cho khách Ấn', days: [], assumptions: [], openQuestions: [] },
  ops: [
    { opId: 'op1', source: 'DIETARY', reason: 'Thay nhà hàng chay', op: 'SWAP_RESOURCE', preselected: true },
  ],
  violations: [],
  warnings: [],
};
function mount() {
  render(
    <MemoryRouter>
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <ItineraryDraftPanel requestId={7} hasItinerary={false} canWrite baseTourId={12} />
      </QueryClientProvider>
    </MemoryRouter>,
  );
}
describe('draft review', () => {
  afterEach(cleanup);
  it('requires explicit stale confirmation and sends selected operations', async () => {
    vi.mocked(itineraryDrafts.create).mockResolvedValue(fixture);
    vi.mocked(itineraryDrafts.apply).mockResolvedValue({ tourId: 418 });
    mount();
    fireEvent.click(screen.getByRole('button', { name: 'Xem bản đã chỉnh' }));
    const button = await screen.findByRole('button', { name: 'Tạo lịch trình từ bản này' });
    expect(button).toBeDisabled();
    fireEvent.click(screen.getByLabelText(/Yêu cầu đã sửa/));
    expect(button).toBeEnabled();
    fireEvent.click(button);
    await waitFor(() => expect(itineraryDrafts.apply).toHaveBeenCalledWith(7, fixture, ['op1'], true));
  });
  it('lists 409 conflicts sent by BE as details.conflicts', async () => {
    vi.mocked(itineraryDrafts.create).mockResolvedValue({ ...fixture, stale: false });
    vi.mocked(itineraryDrafts.apply).mockRejectedValue(
      new HttpError(409, 'Dữ liệu đã đổi kể từ khi tạo nháp', 'CONFLICT', {
        conflicts: [{ code: 'UNKNOWN_REF', message: 'NH Chay An Lạc không còn giá hiệu lực' }],
      }),
    );
    mount();
    fireEvent.click(screen.getByRole('button', { name: 'Xem bản đã chỉnh' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Tạo lịch trình từ bản này' }));
    expect(await screen.findByText('NH Chay An Lạc không còn giá hiệu lực')).toBeTruthy();
  });
  it('shows processing steps while the draft is being built', async () => {
    vi.mocked(itineraryDrafts.create).mockReturnValue(new Promise(() => {}));
    mount();
    fireEvent.click(screen.getByRole('button', { name: 'Xem bản đã chỉnh' }));
    expect(await screen.findByRole('status', { name: 'Các bước dựng lịch trình' })).toBeTruthy();
    expect(screen.getByText(/Đọc yêu cầu/)).toBeTruthy();
    expect(screen.getByText(/Tính giá/)).toBeTruthy();
  });
  it('accepts both array and { conflicts } shapes', () => {
    expect(conflictList([{ message: 'a' }])).toHaveLength(1);
    expect(conflictList({ conflicts: [{ message: 'b' }] })).toHaveLength(1);
    expect(conflictList(null)).toEqual([]);
  });
  it('offers COMPOSE only without a customer itinerary and when no suggestion reaches 0.55', () => {
    expect(canCompose(false, true, [0.5, 0.3])).toBe(true);
    expect(canCompose(false, true, [])).toBe(true);
    expect(canCompose(false, true, [0.55])).toBe(false);
    expect(canCompose(true, true, [0.2])).toBe(false);
    expect(canCompose(false, false, [0.2])).toBe(false);
    // Chưa tính gợi ý → chưa biết điểm top 1.
    expect(canCompose(false, true, null)).toBe(false);
  });
  it('creates a COMPOSE draft and applies the whole plan', async () => {
    const composed = { ...fixture, mode: 'COMPOSE' as const, stale: false, ops: [] };
    vi.mocked(itineraryDrafts.create).mockResolvedValue(composed);
    vi.mocked(itineraryDrafts.apply).mockResolvedValue({ tourId: 501 });
    render(
      <MemoryRouter>
        <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
          <ItineraryDraftPanel requestId={9} hasItinerary={false} canWrite compose listSaved={false} />
        </QueryClientProvider>
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Ghép lịch trình từ ngày mẫu' }));
    await waitFor(() => expect(itineraryDrafts.create).toHaveBeenCalledWith(9, undefined, true));
    fireEvent.click(await screen.findByRole('button', { name: 'Tạo lịch trình từ bản này' }));
    await waitFor(() => expect(itineraryDrafts.apply).toHaveBeenCalledWith(9, composed, [], false));
  });
  it('builds the draft requested from a suggestion card (target) without its own button', async () => {
    vi.mocked(itineraryDrafts.create).mockResolvedValue({ ...fixture, stale: false });
    const ui = (nonce: number | null) => (
      <MemoryRouter>
        <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
          <ItineraryDraftPanel
            requestId={3}
            hasItinerary={false}
            canWrite
            target={nonce === null ? null : { baseTourId: 12, nonce }}
          />
        </QueryClientProvider>
      </MemoryRouter>
    );
    render(ui(null));
    expect(screen.queryByRole('button', { name: /Dựng lịch trình|Xem bản đã chỉnh/ })).toBeNull();
    expect(screen.getByText(/Nháp sẽ hiện tại đây/)).toBeTruthy();
    cleanup();
    render(ui(1));
    await waitFor(() => expect(itineraryDrafts.create).toHaveBeenCalledWith(3, 12, false));
    expect(await screen.findByRole('button', { name: 'Tạo lịch trình từ bản này' })).toBeTruthy();
  });
  it('labels operations with their day and replacement so same-reason swaps differ', () => {
    const base = { opId: 'a', source: 'CUSTOMER', op: 'SWAP_RESOURCE', reason: 'Không có món chay' };
    expect(opLabel({ ...base, day: 2, to: { name: 'An Lạc Chay' } })).toBe(
      'Ngày 2 · Đổi sang An Lạc Chay · Khách chỉ định: Không có món chay',
    );
    expect(opLabel({ ...base, day: 3, to: { name: 'An Lạc Chay' } })).not.toBe(
      opLabel({ ...base, day: 2, to: { name: 'An Lạc Chay' } }),
    );
    expect(opLabel(base)).toBe('Khách chỉ định: Không có món chay');
  });
  it('explains why a draft with hard errors cannot be applied', async () => {
    vi.mocked(itineraryDrafts.create).mockResolvedValue({
      ...fixture,
      stale: false,
      violations: [{ code: 'DAY_COUNT', message: 'Cần đủ 5 ngày, đánh số liên tục.' }],
    });
    mount();
    fireEvent.click(screen.getByRole('button', { name: 'Xem bản đã chỉnh' }));
    expect(await screen.findByRole('button', { name: 'Tạo lịch trình từ bản này' })).toBeDisabled();
    expect(screen.getByRole('alert', { name: '' }).textContent).toContain(
      'Chưa tạo được lịch trình: còn 1 lỗi',
    );
    expect(screen.getByText(/Cần đủ 5 ngày, đánh số liên tục./)).toBeTruthy();
    expect(
      screen.getByText((_, el) => el?.tagName === 'SPAN' && /còn 1 lỗi phải sửa/.test(el.textContent ?? '')),
    ).toBeTruthy();
  });
  it('marks the failing service row and names it, and lists area notices for Sale', async () => {
    vi.mocked(itineraryDrafts.create).mockResolvedValue({
      ...fixture,
      stale: false,
      plan: {
        ...fixture.plan,
        days: [
          {
            dayNumber: 2,
            title: 'Khám phá Quảng Ninh',
            description: '',
            items: [
              { ref: 'R3', kind: 'DINING', name: 'Nhà hàng Vịnh', source: 'REQUEST', meals: ['L'] },
              { ref: 'H1', kind: 'ACCOMMODATION', name: 'Khách sạn Bãi Cháy', source: 'REQUEST' },
            ],
          },
        ],
      },
      violations: [
        {
          code: 'DIETARY',
          day: 2,
          ref: 'R3',
          message: 'chưa được xác nhận phục vụ ăn chay; đổi nhà hàng khác.',
        },
      ],
      warnings: [
        {
          code: 'DIETARY_UNAVAILABLE',
          message: 'Ninh Bình: chưa có nhà hàng nào được xác nhận phục vụ ăn chay.',
        },
      ],
    });
    mount();
    fireEvent.click(screen.getByRole('button', { name: 'Xem bản đã chỉnh' }));
    const day = await screen.findByRole('article', { name: 'Ngày 2' });
    const row = within(day).getByText('Nhà hàng Vịnh').closest('li')!;
    expect(row.textContent).toContain('chưa được xác nhận phục vụ ăn chay');
    expect(within(day).getByText('Khách sạn Bãi Cháy').closest('li')!.textContent).not.toContain('chưa được');
    expect(screen.getByText(/Ngày 2 · Nhà hàng Vịnh: chưa được xác nhận/)).toBeTruthy();
    expect(screen.getByText(/Ninh Bình: chưa có nhà hàng nào/)).toBeTruthy();
  });
  it('shows why the price was not estimated instead of a missing-price count', async () => {
    vi.mocked(itineraryDrafts.create).mockResolvedValue({
      ...fixture,
      stale: false,
      estimate: {
        pricePerPerson: null,
        currency: null,
        missingPriceCount: 14,
        withinBudget: null,
        error: 'Cần xử lý lỗi lịch trình trước khi ước giá.',
      },
    });
    mount();
    fireEvent.click(screen.getByRole('button', { name: 'Xem bản đã chỉnh' }));
    expect(await screen.findByText('Chưa ước giá: Cần xử lý lỗi lịch trình trước khi ước giá.')).toBeTruthy();
    expect(screen.queryByText(/dòng thiếu giá/)).toBeNull();
  });
});
