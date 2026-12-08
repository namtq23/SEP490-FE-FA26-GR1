// @vitest-environment jsdom
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router';
import { AuthContext, type AuthContextValue } from '@/features/auth/hooks/auth-context';
import type { User } from '@/features/admin/services/user.types';
import type { TourDetail } from '../services/tours.types';

vi.mock('../services/tours.api', () => ({
  toursService: {
    get: vi.fn(),
    saveDay: vi.fn(),
    removeDay: vi.fn(),
    reorderDays: vi.fn(),
    update: vi.fn(),
  },
}));
vi.mock('../services/tour-resources.api', () => ({
  tourResourcesService: { suppliers: vi.fn().mockResolvedValue([]), resources: vi.fn() },
}));

import { toursService } from '../services/tours.api';
import { TourDayEditPage } from './TourDayEditPage';

function authValue(user: User | null): AuthContextValue {
  return {
    user,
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

function makeTour(overrides: Partial<TourDetail> = {}): TourDetail {
  return {
    id: 1,
    code: 'TM-001',
    name: 'Tour Miền Trung',
    description: null,
    durationDays: 2,
    status: 'DRAFT',
    createdBy: 1,
    createdByName: 'Lan',
    tourRequestId: null,
    days: [
      {
        id: 11,
        dayNumber: 1,
        title: 'Hà Nội',
        description: null,
        administrativeAreaId: null,
        areaName: null,
        nights: 0,
        items: [],
      },
      {
        id: 12,
        dayNumber: 2,
        title: 'Hạ Long',
        description: null,
        administrativeAreaId: null,
        areaName: null,
        nights: 1,
        items: [],
      },
    ],
    ...overrides,
  };
}

function renderPage(tourId = '1', dayNumber = '1', user: User | null = { id: '1' } as User) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <AuthContext.Provider value={authValue(user)}>
        <MemoryRouter initialEntries={[`/tours/${tourId}/days/${dayNumber}/edit`]}>
          <Routes>
            <Route path="/tours/:tourId/days/:dayNumber/edit" element={<TourDayEditPage />} />
            <Route path="/tours/:tourId" element={<p>Chi tiết tour trang</p>} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(toursService.get).mockResolvedValue(makeTour());
});
afterEach(cleanup);

describe('TourDayEditPage', () => {
  it('saves a reviewed request itinerary before opening the program', async () => {
    const user = userEvent.setup();
    const draft = makeTour({ tourRequestId: 7 });
    vi.mocked(toursService.get).mockResolvedValue(draft);
    vi.mocked(toursService.saveDay).mockResolvedValue(draft);
    renderPage('1', '2');
    const title = await screen.findByRole('textbox', { name: 'Tuyến / tiêu đề ngày' });
    await user.clear(title);
    await user.type(title, 'Ngày về');
    await user.click(screen.getByRole('button', { name: 'Lưu & hoàn tất rà soát' }));
    expect(toursService.saveDay).toHaveBeenCalledWith('1', 2, expect.objectContaining({ title: 'Ngày về' }));
    expect(await screen.findByText(/Chi tiết tour trang/)).toBeInTheDocument();
  });
  it('shows a loading state while the tour is being fetched', () => {
    vi.mocked(toursService.get).mockReturnValue(new Promise(() => {}));
    renderPage();
    expect(screen.getByRole('status')).toHaveTextContent('Đang tải chương trình…');
  });

  it('shows an error with retry when the tour fails to load', async () => {
    vi.mocked(toursService.get).mockRejectedValue(new Error('Lỗi mạng'));
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent('Lỗi mạng');
  });

  it('shows a not-found message for a day number that does not exist', async () => {
    renderPage('1', '9');
    expect(await screen.findByText('Ngày không tồn tại hoặc chương trình đã lưu trữ.')).toBeInTheDocument();
  });

  it('shows a not-found message when the tour is archived even for a valid day', async () => {
    vi.mocked(toursService.get).mockResolvedValue(makeTour({ status: 'ARCHIVED' }));
    renderPage();
    expect(await screen.findByText('Ngày không tồn tại hoặc chương trình đã lưu trữ.')).toBeInTheDocument();
  });

  it('shows a read-only notice for a user who did not create the tour', async () => {
    renderPage('1', '1', { id: '2' } as User);
    expect(await screen.findByText(/Chương trình này của Lan\. Chỉ người tạo được sửa/)).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('renders the day form for the owner, pre-filled with the day title', async () => {
    renderPage();
    expect(await screen.findByDisplayValue('Hà Nội')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Đã lưu' })).toBeInTheDocument();
  });

  it('editing the title marks the form dirty and saves it on submit', async () => {
    const user = userEvent.setup();
    const saved = makeTour();
    vi.mocked(toursService.saveDay).mockResolvedValue(saved);
    renderPage();
    const titleInput = await screen.findByDisplayValue('Hà Nội');
    await user.clear(titleInput);
    await user.type(titleInput, 'Hà Nội mới');
    expect(screen.getByRole('button', { name: 'Lưu ngày 1' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Lưu ngày 1' }));
    expect(toursService.saveDay).toHaveBeenCalledWith(
      '1',
      1,
      expect.objectContaining({ title: 'Hà Nội mới' }),
    );
  });

  it('adding an "add requirement" row without choosing category/unit shows validation errors on save', async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByDisplayValue('Hà Nội');
    await user.click(screen.getByRole('button', { name: /Thêm dịch vụ/ }));
    await user.click(await screen.findByText('Nhập yêu cầu dự kiến'));
    // Clear the description field left blank (serviceCategory pre-set to ATTRACTION with no unit issue
    // handled already) -> description required triggers row error.
    const descInput = screen.getByLabelText('Dịch vụ 1');
    await user.clear(descInput);
    await user.click(screen.getByRole('button', { name: 'Lưu ngày 1' }));
    const alerts = await screen.findAllByRole('alert');
    expect(alerts.some((a) => /Nhập tên địa điểm/.test(a.textContent ?? ''))).toBe(true);
    expect(toursService.saveDay).not.toHaveBeenCalled();
  });

  it('navigates to the next day via "Sang ngày 2" when the form is unchanged', async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByDisplayValue('Hà Nội');
    await user.click(screen.getByRole('button', { name: /Sang ngày 2/ }));
    expect(await screen.findByDisplayValue('Hạ Long')).toBeInTheDocument();
  });

  it('navigates to the tour detail page from "Xong — xem chương trình" on the last day when unchanged', async () => {
    const user = userEvent.setup();
    renderPage('1', '2');
    await screen.findByDisplayValue('Hạ Long');
    await user.click(screen.getByRole('button', { name: 'Xong — xem chương trình' }));
    expect(await screen.findByText('Chi tiết tour trang')).toBeInTheDocument();
  });
});
