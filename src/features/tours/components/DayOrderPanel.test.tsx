// @vitest-environment jsdom
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { AuthContext, type AuthContextValue } from '@/features/auth/hooks/auth-context';
import type { User } from '@/features/admin/services/user.types';
import type { TourDetail } from '../services/tours.types';

vi.mock('../services/tours.api', () => ({
  toursService: {
    reorderDays: vi.fn(),
    insertDay: vi.fn(),
  },
}));

import { toursService } from '../services/tours.api';
import { DayOrderPanel } from './DayOrderPanel';

const fakeUser = { id: 'u-1' } as User;
function authValue(): AuthContextValue {
  return {
    user: fakeUser,
    permissionMatrix: null,
    permissionCodes: null,
    isLoading: false,
    signedOut: false,
    login: vi.fn(),
    loginAs: vi.fn(),
    logout: vi.fn(),
    forgotPassword: vi.fn(),
    resetPassword: vi.fn(),
  };
}

function renderPanel(tour: TourDetail) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <AuthContext.Provider value={authValue()}>
        <DayOrderPanel tour={tour} />
      </AuthContext.Provider>
    </QueryClientProvider>,
  );
}

function day(dayNumber: number, title: string, itemCount = 0): TourDetail['days'][number] {
  return {
    id: dayNumber,
    dayNumber,
    title,
    description: null,
    administrativeAreaId: null,
    areaName: null,
    nights: 0,
    items: Array.from({ length: itemCount }, (_, i) => ({ id: i }) as never),
  };
}

function makeTour(days: TourDetail['days']): TourDetail {
  return { id: 1, code: 'T-1', name: 'Tour', durationDays: days.length, days } as TourDetail;
}

beforeEach(() => {
  vi.clearAllMocks();
});
afterEach(cleanup);

describe('DayOrderPanel', () => {
  it('lists the days in order with their titles', () => {
    const tour = makeTour([day(1, 'Hà Nội'), day(2, 'Hạ Long'), day(3, 'Ninh Bình')]);
    renderPanel(tour);
    expect(screen.getByText('Hà Nội')).toBeInTheDocument();
    expect(screen.getByText('Hạ Long')).toBeInTheDocument();
    expect(screen.getByText('Ninh Bình')).toBeInTheDocument();
    expect(screen.queryByText('Lưu thứ tự')).not.toBeInTheDocument();
  });

  it('moves a day down with ArrowDown on its drag handle and shows the save bar', async () => {
    const user = userEvent.setup();
    const tour = makeTour([day(1, 'Hà Nội'), day(2, 'Hạ Long'), day(3, 'Ninh Bình')]);
    renderPanel(tour);
    const handle = screen.getByRole('button', { name: /Kéo để đổi vị trí ngày 1/ });
    handle.focus();
    await user.keyboard('{ArrowDown}');
    // After moving, "Hạ Long" is now N1 and "Hà Nội" is N2 (moved badge visible).
    expect(screen.getByText('từ N1')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Lưu thứ tự' })).toBeInTheDocument();
  });

  it('saves the new order by calling reorderDays with the reordered day numbers', async () => {
    const user = userEvent.setup();
    vi.mocked(toursService.reorderDays).mockResolvedValue(makeTour([]));
    const tour = makeTour([day(1, 'Hà Nội'), day(2, 'Hạ Long')]);
    renderPanel(tour);
    const handle = screen.getByRole('button', { name: /Kéo để đổi vị trí ngày 1/ });
    handle.focus();
    await user.keyboard('{ArrowDown}');
    await user.click(screen.getByRole('button', { name: 'Lưu thứ tự' }));
    expect(toursService.reorderDays).toHaveBeenCalledWith('1', [2, 1]);
  });

  it('cancels a pending reorder back to the original order via "Huỷ"', async () => {
    const user = userEvent.setup();
    const tour = makeTour([day(1, 'Hà Nội'), day(2, 'Hạ Long')]);
    renderPanel(tour);
    const handle = screen.getByRole('button', { name: /Kéo để đổi vị trí ngày 1/ });
    handle.focus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('button', { name: 'Huỷ' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Huỷ' }));
    expect(screen.queryByRole('button', { name: 'Lưu thứ tự' })).not.toBeInTheDocument();
    expect(screen.queryByText('từ N1')).not.toBeInTheDocument();
  });

  it('disables the "Chèn ngày" insert buttons once the order has changed', async () => {
    const user = userEvent.setup();
    const tour = makeTour([day(1, 'Hà Nội'), day(2, 'Hạ Long')]);
    renderPanel(tour);
    const insertButtons = screen.getAllByRole('button', { name: /Chèn ngày trống vào vị trí/ });
    expect(insertButtons[0]).not.toBeDisabled();
    const handle = screen.getByRole('button', { name: /Kéo để đổi vị trí ngày 1/ });
    handle.focus();
    await user.keyboard('{ArrowDown}');
    for (const btn of screen.getAllByRole('button', { name: /Chèn ngày trống vào vị trí/ })) {
      expect(btn).toBeDisabled();
    }
  });

  it('inserts a blank day via the inline "+" button when order is unchanged', async () => {
    const user = userEvent.setup();
    vi.mocked(toursService.insertDay).mockResolvedValue(makeTour([]));
    const tour = makeTour([day(1, 'Hà Nội'), day(2, 'Hạ Long')]);
    renderPanel(tour);
    const insertButtons = screen.getAllByRole('button', { name: /Chèn ngày trống vào vị trí/ });
    await user.click(insertButtons[1]!); // vị trí 2
    expect(toursService.insertDay).toHaveBeenCalledWith('1', 2);
  });
});
